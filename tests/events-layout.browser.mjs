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
  await picker.click()
  const dialog = page.getByRole('dialog', { name: 'Select month and year' })
  await dialog.waitFor()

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

  const more = events.getByRole('button', { name: 'More filters' })
  await more.click()
  const gap = await events.locator('.events-filter-extra').evaluate(extra => {
    const lastChip = Math.max(...Array.from(extra.parentElement.querySelectorAll(':scope > button.events-filter-chip'), button => button.getBoundingClientRect().bottom))
    return Math.round(extra.getBoundingClientRect().top - lastChip)
  })
  assert.equal(gap, 16)
  await page.keyboard.press('Escape')
  assert.equal(await more.getAttribute('aria-expanded'), 'false')
  assert.equal(await more.evaluate(button => button === document.activeElement), true)
  await events.getByRole('button', { name: 'Astronomical events', exact: true }).click()
  await events.getByText('No matching events this month.').waitFor()
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
  console.log('Events enlarged-text month picker, keyboard order, filter disclosure, and empty state checks passed.')
} finally {
  await browser.close()
}
