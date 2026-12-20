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
  const page = await browser.newPage({ serviceWorkers: 'block' })
  page.setDefaultTimeout(5000)
  for (const path of ['/learn/festivals', '/panchang/bengaluru', '/learn/panchang-basics']) {
    await page.goto(base + path, { waitUntil: 'networkidle' })
    for (const width of [320, 375, 767, 768, 900, 1024, 1366]) {
      await page.setViewportSize({ width, height: 720 })
      const compact = width < 768
      const nav = page.getByRole('navigation', { name: 'Main navigation' })
      const more = page.getByRole('button', { name: 'More options' })
      const muhurat = await nav.getByRole('link', { name: 'Muhurat' }).boundingBox()
      const trigger = await more.boundingBox()
      if (path === "/panchang/bengaluru") assert.ok(await page.getByLabel("Change city", { exact: true }).evaluate(el => el.getBoundingClientRect().right <= innerWidth))
      assert.equal(trigger.y > 600, compact)
      assert.ok(trigger.x >= muhurat.x + muhurat.width - 1 && trigger.x + trigger.width <= width, path + width)
      const learn = nav.getByRole('link', { name: 'Learn', exact: true })
      assert.equal(await learn.count(), compact ? 0 : 1)
      if (!compact) {
        assert.equal(await learn.getAttribute('href'), '/learn')
        const box = await learn.boundingBox()
        assert.ok(box.x >= muhurat.x + muhurat.width - 1 && box.x + box.width <= trigger.x + 1)
      }
      await more.click()
      const menu = page.getByRole('menu')
      const bounds = await menu.boundingBox()
      assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= width)
      assert.ok(compact ? bounds.y + bounds.height <= trigger.y : bounds.y >= trigger.y + trigger.height)
      assert.deepEqual(await menu.getByRole('menuitem').allTextContents(),
        compact ? ['Learn', 'About Chandra', 'Privacy policy'] : ['About Chandra', 'Privacy policy'])
      await page.keyboard.press('Escape')
      assert.ok(await more.evaluate(button => document.activeElement === button))
    }
    console.log('Navigation passed', path)
  }
} finally {
  await browser.close()
}
