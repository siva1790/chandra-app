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
const page = await browser.newPage({ viewport: { width: 390, height: 900 }, serviceWorkers: 'block' })
await page.route('**/*', route => new URL(route.request().url()).origin === base ? route.continue() : route.abort())

// Observe the real CSS transition immediately after activation. Measuring only the
// computed duration can pass even when a hidden element never actually animates.
async function assertMotion(trigger, target, property, duration, pseudo = null) {
  const actual = await trigger.evaluate(async (button, { target, property, pseudo }) => {
    const element = document.querySelector(target)
    getComputedStyle(element, pseudo).getPropertyValue(property)
    button.click()

    // React may finish the click update after this function yields to the renderer.
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    getComputedStyle(element, pseudo).getPropertyValue(property)
    const transition = element.getAnimations({ subtree: Boolean(pseudo) }).find(animation => animation.transitionProperty === property)
    const duration = transition?.effect.getTiming().duration ?? 0
    await transition?.finished.catch(() => {})
    return duration
  }, { target, property, pseudo })
  assert.equal(actual, duration, `${target} ${property}`)
}

async function assertDisclosure(button, duration, initiallyOpen) {
  const id = await button.getAttribute('aria-controls')
  const target = `[id="${id}"]`
  for (const open of [!initiallyOpen, initiallyOpen]) {
    await assertMotion(button, target, 'grid-template-rows', duration)
    assert.equal(await button.getAttribute('aria-expanded'), String(open))
    assert.equal(await page.locator(target).evaluate(panel => panel.inert), !open)
    if (!open) assert.equal((await page.locator(target).boundingBox()).height, 0)
  }
}

async function assertNativeMotion(topic, duration) {
  const observed = await topic.evaluate(async element => {
    const initialHeight = element.getBoundingClientRect().height
    element.querySelector('summary').click()
    const opening = element.open
    const duration = parseFloat(getComputedStyle(element, '::details-content').transitionDuration) * 1000
    const heights = []
    const end = performance.now() + (duration || 0) + 70
    while (performance.now() < end) {
      await new Promise(requestAnimationFrame)
      heights.push(element.getBoundingClientRect().height)
    }
    const finalHeight = heights.at(-1)
    const lowest = Math.min(initialHeight, finalHeight)
    const highest = Math.max(initialHeight, finalHeight)
    return {
      opening,
      duration,
      changed: opening ? finalHeight > initialHeight : finalHeight < initialHeight,
      inBetween: heights.some(height => height > lowest + 1 && height < highest - 1),
    }
  })
  assert.equal(observed.duration, duration)
  assert.equal(observed.changed, true)
  assert.equal(observed.inBetween, duration > 0)
  return observed.opening
}

async function assertPicker(root, duration) {
  const button = root.getByRole('button', { name: /^Selected (date|month):/ }).filter({ visible: true })
  const selector = await root.evaluate(element => '.' + element.classList[0] + ' .date-picker-sheet')
  await assertMotion(button, selector, 'transform', duration)
  const dialog = root.getByRole('dialog', { name: /^Select (date|month and year)$/ })
  const box = await dialog.boundingBox()
  const { width, height } = page.viewportSize()
  assert.ok(box.y >= 0 && box.y + box.height <= height + 1)
  if (width < 768) assert.ok(Math.abs(box.y + box.height - height) < 1)
  else assert.ok(Math.abs(box.y + box.height / 2 - height / 2) < 1)
  const close = dialog.getByRole('button', { name: 'Close', exact: true })
  assert.equal(await close.evaluate(element => element === document.activeElement), true)
  await assertMotion(close, selector, 'transform', duration)
  assert.equal(await root.locator('.date-picker-sheet').evaluate(sheet => sheet.inert), true)
  assert.equal(await button.evaluate(element => element === document.activeElement), true)
}

try {
  for (const reducedMotion of ['no-preference', 'reduce']) {
    await page.emulateMedia({ reducedMotion })
    const duration = time => reducedMotion === 'reduce' ? 0 : time
    await page.goto(base)
    const panchang = page.locator('.panchang-page')
    await panchang.getByRole('button', { name: 'Pancha Anga — Five Limbs', exact: true }).waitFor()
    await assertDisclosure(panchang.locator('.panchang-context-picker'), duration(200), false)
    await assertDisclosure(panchang.locator('.panchang-upcoming-toggle'), duration(300), false)
    for (const panel of await panchang.locator('.panchang-panel').all()) {
      await assertDisclosure(panel.getByRole('heading').getByRole('button'), duration(200), true)
    }
    await assertPicker(panchang, duration(300))

    await page.goto(base + '/calendar')
    const calendar = page.locator('.calendar-page')
    await assertDisclosure(calendar.locator('.calendar-options-toggle'), duration(300), false)
    await assertPicker(calendar, duration(300))
    const calendarView = calendar.getByRole('group', { name: 'Calendar display' })
    await assertMotion(calendarView.getByRole('button', { name: 'List' }), '.calendar-toolbar-actions .segmented-control', 'transform', duration(200), '::before')
    assert.equal(await calendarView.getByRole('button', { name: 'List' }).getAttribute('aria-pressed'), 'true')
    for (const [label, option] of [['PDF appearance', 'Dark'], ['Download range', 'Single month'], ['PDF format', 'Digital']]) {
      const group = calendar.getByRole('group', { name: label, exact: true })
      const input = group.getByRole('radio', { name: option, exact: true })
      const name = await input.getAttribute('name')
      await assertMotion(input, `.segmented-control:has(input[name="${name}"])`, 'transform', duration(200), '::before')
      assert.equal(await input.isChecked(), true)
    }

    await page.setViewportSize({ width: 800, height: 900 })
    try {
      await page.goto(base + '/events')
      const events = page.locator('.events-page')
      await assertDisclosure(events.locator('.calendar-options-toggle'), duration(300), true)
      await assertPicker(events, duration(300))

      await page.goto(base + '/muhurat')
      const muhurat = page.locator('.muhurat-page')
      await assertDisclosure(muhurat.locator('.muhurat-filter-toggle'), duration(300), false)
      const view = muhurat.getByRole('group', { name: 'Results view' })
      await assertMotion(view.getByRole('button', { name: 'List' }), '.muhurat-toolbar .segmented-control', 'transform', duration(200), '::before')
      assert.equal(await view.getByRole('button', { name: 'List' }).getAttribute('aria-pressed'), 'true')
    } finally {
      await page.setViewportSize({ width: 390, height: 900 })
    }

    await page.goto(base + '/learn/panchang-basics')
    const topic = page.locator('details#pancha-anga')
    assert.equal(await assertNativeMotion(topic, duration(200)), true)
    await assertDisclosure(topic.getByRole('button', { name: /^15 Tithi names/i }), duration(200), false)
    assert.equal(await assertNativeMotion(topic, duration(200)), false)
  }
  await page.goto(base)
  const panchang = page.locator('.panchang-page')
  for (const width of [320, 390, 767, 768, 800, 1023, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await assertPicker(panchang, 0)
    assert.equal(await panchang.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
  }

  const noScript = await browser.newPage({ javaScriptEnabled: false })
  await noScript.goto(base + '/learn/panchang-basics')
  const topic = noScript.locator('details#pancha-anga')
  await topic.locator('summary').click()
  assert.equal(await topic.locator('.learn-topic-content').isVisible(), true)
  await noScript.close()
  console.log('Chandra motion and Reduce Motion checks passed')
} finally {
  await browser.close()
}
