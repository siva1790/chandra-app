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
  console.log('Calendar adaptive layout, view preference, and focus checks passed.')
} finally {
  await browser.close()
}
