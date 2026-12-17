import assert from 'node:assert/strict'
import { isAbsolute } from 'node:path'
import { pathToFileURL } from 'node:url'

const modulePath = process.env.PLAYWRIGHT_MODULE || 'playwright'
const { chromium } = await import(isAbsolute(modulePath) ? pathToFileURL(modulePath).href : modulePath)
const browser = await chromium.launch({
  headless: true,
  ...(process.env.CHROMIUM_EXECUTABLE ? { executablePath: process.env.CHROMIUM_EXECUTABLE } : {}),
})
const base = process.env.TEST_BASE_URL || 'http://127.0.0.1:4173'

try {
  const page = await browser.newPage({ viewport: { width: 390, height: 900 }, serviceWorkers: 'block', timezoneId: 'Asia/Kolkata' })
  await page.clock.setFixedTime(new Date('2026-11-08T06:30:00Z'))
  await page.goto(base + '/events')
  const events = page.locator('.events-page')
  const picker = events.getByRole('button', { name: /^Selected month:/ })
  const dialog = page.getByRole('dialog', { name: 'Select month and year' })
  const year = dialog.getByRole('combobox', { name: 'Year', exact: true })
  const assertYearControl = async () => {
    await page.keyboard.press('Tab')
    const layout = await year.evaluate(select => {
      const style = getComputedStyle(select)
      const ring = parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset)
      const scroller = select.closest('[role="dialog"]')
      const clip = scroller.getBoundingClientRect()
      const header = scroller.firstElementChild.getBoundingClientRect()
      const bounds = select.getBoundingClientRect()
      const availableLeft = clip.left + scroller.clientLeft
      return {
        focused: select === document.activeElement && select.matches(':focus-visible'),
        caretPosition: style.backgroundPositionX,
        caretVisible: style.backgroundImage !== 'none',
        outsideMonthScroller: select.closest('.overflow-y-auto') === scroller,
        ringVisible: style.outlineStyle === 'solid' &&
          bounds.left - ring >= availableLeft - 0.5 &&
          bounds.right + ring <= availableLeft + scroller.clientWidth + 0.5 &&
          bounds.top - ring >= header.bottom + 2 &&
          bounds.bottom + ring <= clip.top + scroller.clientTop + scroller.clientHeight + 0.5,
      }
    })
    assert.match(layout.caretPosition, /^(right 12px|calc\(100% - 12px\))$/)
    assert.equal(layout.caretVisible, true)
    assert.equal(layout.focused, true)
    assert.equal(layout.outsideMonthScroller, true)
    assert.equal(layout.ringVisible, true)
  }
  await picker.click()
  await dialog.waitFor()
  await assertYearControl()

  await page.evaluate(() => { document.documentElement.style.fontSize = '200%' })
  const stacked = events.locator('.date-strip-stacked-picker')
  await stacked.waitFor()
  assert.equal(await picker.count(), 1)
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'hidden' })
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  assert.equal(await stacked.evaluate(button => button === document.activeElement), true)
  await page.keyboard.press('Tab')
  const previous = events.getByRole('button', { name: 'Previous month' })
  assert.equal(await previous.evaluate(button => button === document.activeElement), true)
  await page.keyboard.press('Enter')
  assert.match(await picker.getAttribute('aria-label'), /October 2026/)
  await events.getByRole('button', { name: 'Today', exact: true }).click()
  assert.match(await picker.getAttribute('aria-label'), /November 2026/)

  const filters = events.getByRole('complementary', { name: 'Filters', exact: true })
  const toggle = filters.getByRole('button', { name: /^Filters/ })
  const tradition = filters.getByRole('combobox', { name: 'Calendar tradition' })
  const filter = name => filters.getByRole('button', { name, exact: true })
  const activeFilters = events.getByRole('group', { name: 'Active filters' })
  const next = events.getByRole('button', { name: 'Next month' })

  assert.equal(await toggle.getAttribute('aria-expanded'), 'false')
  await toggle.click()
  await tradition.selectOption('ujjain')
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
  await page.keyboard.press('Escape')
  assert.equal(await toggle.getAttribute('aria-expanded'), 'false')
  assert.equal(await toggle.evaluate(button => button === document.activeElement), true)
  assert.match(await toggle.innerText(), /Ujjain tradition · Purnimant/)

  await page.evaluate(() => { document.documentElement.style.fontSize = '' })
  await next.click()
  await toggle.click()
  await tradition.selectOption('telugu')
  await filter('Festivals').click()
  await filter('Subrahmanya Shashti').click()
  await filter('Ekadashi').click()
  assert.equal(await events.locator('.events-row').count(), 4)
  assert.equal(await events.locator('.events-row').filter({ hasText: 'Subrahmanya Shashti' }).count(), 1)
  assert.equal(await activeFilters.getByRole('button').count(), 4)
  await toggle.click()
  await activeFilters.getByRole('button', { name: 'Remove Subrahmanya Shashti filter' }).click()
  assert.equal(await events.locator('.events-row').count(), 4)
  await activeFilters.getByRole('button', { name: 'Clear all filters' }).click()
  assert.equal(await activeFilters.count(), 0)
  assert.equal(await events.locator('.events-row').count(), 11)

  await toggle.click()
  assert.equal(await filter('All').getAttribute('aria-pressed'), 'true')
  const allChip = await filter('All').boundingBox()
  assert.ok(allChip.width > allChip.height && allChip.height >= 44)
  await tradition.selectOption('tamil')
  await filter('Ekadasi').click()
  await filter('Krithigai').click()
  await tradition.selectOption('ujjain')
  await activeFilters.getByRole('button', { name: 'Remove Ekadashi filter' }).waitFor()
  await events.getByText(/Krithigai is unavailable/).waitFor()
  assert.equal(await events.locator('.events-row').count(), 2)
  await filter('All').click()
  await tradition.selectOption('')
  await filter('Astronomical events').click()
  await filter('Festivals').click()
  await events.getByRole('heading', { name: 'No matching events' }).waitFor()
  await events.getByRole('button', { name: 'Show all events' }).click()
  assert.equal(await filter('All').getAttribute('aria-pressed'), 'true')

  for (const width of [320, 390, 768, 900, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
    const sidebar = await filters.boundingBox()
    const results = await events.locator('.events-results').boundingBox()
    assert.equal(sidebar.x < results.x, width >= 900)
    if (width >= 768) {
      const logo = await page.getByRole('link', { name: 'Go to Panchang home' }).boundingBox()
      assert.equal(Math.round(logo.x), Math.round(sidebar.x))
    }
  }
  await picker.click()
  await dialog.waitFor()
  await assertYearControl()
  console.log('Events month picker, responsive layout, multi-select, tradition changes, and empty state checks passed.')

} finally {
  await browser.close()
}
