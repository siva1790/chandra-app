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
  await page.goto(base + '/calendar')

  const calendar = page.locator('.calendar-page')
  const switcher = calendar.getByRole('group', { name: 'Calendar display' })
  const grid = calendar.getByRole('region', { name: 'Monthly calendar grid' })
  const list = calendar.getByRole('region', { name: 'Daily Panchang for every date in the month' })
  const today = grid.locator('button[aria-current="date"]')
  await today.waitFor()
  const options = calendar.getByRole('complementary', { name: 'Calendar options' })
  const optionsToggle = options.getByRole('button', { name: /^Calendar options/ })
  assert.equal(await optionsToggle.getAttribute('aria-expanded'), 'false')
  assert.match(await optionsToggle.innerText(), /Shared festivals/)
  assert.equal(await options.getByRole('radio', { name: 'Shared festivals' }).count(), 0)
  const tile = await today.boundingBox()
  assert.ok(tile.width >= 44 && tile.height >= 44)

  await today.focus()
  await page.setViewportSize({ width: 320, height: 900 })
  await list.waitFor()
  assert.equal(await switcher.isVisible(), false)
  assert.equal(await list.evaluate(element => element === document.activeElement), true)
  await calendar.getByRole('button', { name: 'Previous month' }).click()
  await calendar.getByRole('heading', { name: 'Days in October', exact: true }).waitFor()
  await list.getByRole('button', { name: /31 October 2026/ }).waitFor()
  await calendar.getByRole('button', { name: 'Next month' }).click()
  await calendar.getByRole('heading', { name: 'Days in November', exact: true }).waitFor()

  await page.setViewportSize({ width: 390, height: 900 })
  await today.waitFor()
  await switcher.getByRole('button', { name: 'List', exact: true }).click()
  await page.setViewportSize({ width: 320, height: 900 })
  await switcher.waitFor({ state: 'hidden' })
  await page.setViewportSize({ width: 390, height: 900 })
  await switcher.waitFor()
  assert.equal(await switcher.getByRole('button', { name: 'List', exact: true }).getAttribute('aria-pressed'), 'true')

  await switcher.getByRole('button', { name: 'Grid', exact: true }).click()
  await today.click()
  const dialog = page.getByRole('dialog')
  await dialog.getByText('Diwali (Deepavali)', { exact: true }).waitFor()
  await page.setViewportSize({ width: 320, height: 900 })
  await switcher.waitFor({ state: 'hidden' })
  await dialog.getByRole('button', { name: 'Close' }).click()
  assert.equal(await list.evaluate(element => element === document.activeElement), true)

  await page.setViewportSize({ width: 390, height: 900 })
  await today.waitFor()
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%' })
  await list.waitFor()
  assert.equal(await switcher.isVisible(), false)
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
  await page.evaluate(() => { document.documentElement.style.fontSize = '' })
  await optionsToggle.click()
  assert.equal(await options.getByRole('radio', { name: 'Shared festivals' }).isChecked(), true)
  await options.getByRole('radio', { name: 'Tamil · Solar' }).check()
  assert.equal(await options.getByRole('radio', { name: 'Tamil · Solar' }).isChecked(), true)
  await options.getByRole('radio', { name: 'Ujjain tradition · Purnimant' }).check()
  await options.getByRole('button', { name: 'Calendar options', exact: true }).click()
  await options.getByRole('button', { name: /Calendar options.*Ujjain tradition · Purnimant/ }).waitFor()

  for (const width of [320, 390, 768, 900, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
    const sidebar = await options.boundingBox()
    const results = await calendar.locator('.calendar-layout').boundingBox()
    assert.equal(sidebar.x < results.x, width >= 900)
    if (width === 768) assert.equal(await optionsToggle.getAttribute('aria-expanded'), 'true')
    if (width >= 768) {
      const logo = await page.getByRole('link', { name: 'Go to Panchang home' }).boundingBox()
      assert.equal(Math.round(logo.x), Math.round(sidebar.x))
    }
    if (width >= 900) {
      const descriptions = await options.locator('.calendar-tradition-option strong + span').evaluateAll(nodes =>
        nodes.map(node => Math.round(node.getBoundingClientRect().height / parseFloat(getComputedStyle(node).lineHeight))))
      assert.deepEqual(descriptions, [2, 2, 2, 2])
    }
  }

  const pdf = calendar.getByRole('region', { name: '2027 Calendar free download' })
  await calendar.getByRole('link', { name: 'Calendar PDF' }).click()
  const language = pdf.getByRole('combobox', { name: 'PDF language' })
  assert.equal(await language.evaluate(element => element === document.activeElement), true)
  await pdf.getByRole('complementary', { name: 'PDF preview' }).locator('canvas').waitFor({ timeout: 20000 })
  console.log('Calendar adaptive layout, view preference, tradition choices, focus, and PDF checks passed.')

} finally {
  await browser.close()
}
