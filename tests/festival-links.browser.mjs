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
  for (const width of [390, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 850 }, serviceWorkers: 'block', timezoneId: 'Asia/Kolkata' })
    page.setDefaultTimeout(5000)
    await page.clock.setFixedTime(new Date('2027-03-21T06:30:00Z'))
    const visit = path => page.goto(base + path, { waitUntil: 'domcontentloaded' })
    const link = (parent, slug) => page.locator(parent + ' a[href="/learn/' + slug + '"]')
    await visit('/panchang')
    await link('.panchang-festival-description', 'holika-dahan').waitFor()
    if (width < 600) await page.locator('.panchang-upcoming-toggle').click()
    const upcoming = page.locator('.panchang-upcoming-list')
    const name = upcoming.getByText('Holi', { exact: true })
    await upcoming.evaluate(list => Promise.all(list.closest(".disclosure").getAnimations().map(animation => animation.finished)))
    await name.scrollIntoViewIfNeeded()
    const bounds = await name.boundingBox()
    await page.mouse.click(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2)
    await link('.panchang-festival-description', 'holi').waitFor()
    assert.equal(new URL(page.url()).pathname, '/panchang')
    if (width < 600) await page.locator('.panchang-upcoming-toggle').click()
    const upcomingBook = upcoming.getByRole('link', { name: 'Learn about Holi', exact: true })
    const target = await upcomingBook.boundingBox()
    assert.ok(target.width >= 44 && target.height >= 44)
    await upcomingBook.click()
    assert.equal(new URL(page.url()).pathname, '/learn/holi')
    await visit('/events')
    await link('.events-card', 'holika-dahan').waitFor()
    const book = page.getByRole('link', { name: 'Learn about Holi', exact: true })
    const box = await book.boundingBox()
    assert.ok(box.width >= 44 && box.height >= 44)
    assert.equal(await page.locator('.events-row-title a').count(), 0)
    await page.locator('.events-row-title').filter({ hasText: /^Holi$/ }).click()
    await link('.calendar-day-sheet-section', 'holi').waitFor()
    await page.keyboard.press('Escape')
    await book.click()
    assert.equal(new URL(page.url()).pathname, '/learn/holi')
    await visit('/calendar')
    if (width > 600) {
      await page.locator('.calendar-day[aria-label*="Holika Dahan"]').click()
      await link('.calendar-day-sheet-section', 'holika-dahan').waitFor()
      await page.keyboard.press('Escape')
    }
    const list = page.getByRole('button', { name: 'List', exact: true })
    if (await list.isVisible()) await list.click()
    await link('.calendar-list-entries', 'holi').click()
    assert.equal(new URL(page.url()).pathname, '/learn/holi')
    console.log('Festival links passed', width)
    await page.close()
  }
} finally {
  await browser.close()
}
