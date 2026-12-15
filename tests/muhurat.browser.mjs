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
  const page = await browser.newPage({ viewport: { width: 1200, height: 900 }, timezoneId: 'America/Los_Angeles' })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto(base + '/muhurat?city=hyderabad')
  await page.getByRole('heading', { name: 'Muhurat (Muhurtam)' }).waitFor()
  const filters = page.getByRole('complementary', { name: 'Muhurat filters' })
  const results = page.getByRole('region', { name: 'Muhurat results' })
  const occasion = name => filters.getByRole('radio', { name: new RegExp(`^${name} \\(`) })
  const all = filters.getByRole('radio', { name: 'All occasions', exact: true })
  const apply = filters.getByRole('button', { name: 'Apply filters' })
  const year = results.getByLabel('Year', { exact: true })
  const view = results.getByRole('group', { name: 'Results view' })
  const assertFilterOrder = async () => {
    const [dateRange, calendarType, occasionType, button] = await Promise.all([
      filters.getByRole('group', { name: 'Date range' }).boundingBox(),
      filters.getByLabel('Calendar type').boundingBox(),
      filters.getByRole('group', { name: 'Occasion type' }).boundingBox(),
      apply.boundingBox(),
    ])
    assert.ok(dateRange.y < calendarType.y && calendarType.y < occasionType.y && occasionType.y + occasionType.height <= button.y)
  }
  const [panelBox, resultsBox, yearBox, viewBox] = await Promise.all(
    [filters, results, year, view].map(locator => locator.boundingBox()),
  )
  assert.ok(panelBox.x + panelBox.width < resultsBox.x)
  assert.ok(yearBox.x > viewBox.x + viewBox.width && Math.abs(yearBox.y - viewBox.y) < 8)
  await assertFilterOrder()
  await filters.getByLabel('Calendar type').focus()
  await page.keyboard.press('Tab')
  assert.equal(await all.evaluate(element => document.activeElement === element), true)
  await page.keyboard.press('Tab')
  assert.equal(await apply.evaluate(element => document.activeElement === element), true)
  assert.equal(await page.getByText('Jump to', { exact: true }).count(), 0)
  assert.equal(await filters.getByLabel('Calendar type').inputValue(), 'telugu')
  assert.deepEqual(await filters.getByLabel('Calendar type').locator('option').evaluateAll(options =>
    options.map(({ text, disabled }) => [text, disabled])), [
    ['Telugu Amavasyant', false],
    ['North Indian Purnimanta', false],
    ['Tamil Solar', false],
  ])
  assert.equal(await page.locator('.muhurat-month').count(), 12)
  assert.equal(await page.locator('.muhurat-day-match').count(), 118)
  assert.equal(await filters.getByRole('group', { name: 'Occasion type' }).getByRole('radio').count(), 9)
  const marriage = occasion('Marriage')
  await marriage.check()
  assert.equal(await page.getByRole('dialog').count(), 0)
  assert.equal(await page.locator('.muhurat-day-match').count(), 56)
  const trigger = page.getByRole('button', { name: /10 February 2027.*Marriage/ })
  await trigger.click()
  const dialog = page.getByRole('dialog')
  await dialog.waitFor()
  assert.match(await dialog.innerText(), /3:06 AM.*5:05 AM.*11 Feb/)
  await dialog.getByText('Chandra-calculated windows').waitFor()
  assert.equal(await dialog.getByRole('link').count(), 0)
  assert.match(await dialog.innerText(), /Maghamu.*Shukla Paksha/)
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'hidden' })
  assert.equal(await trigger.evaluate(element => document.activeElement === element), true)

  await all.check()
  await page.getByLabel('From', { exact: true }).fill('2026-12-30')
  await page.getByLabel('To', { exact: true }).fill('2027-01-01')
  await page.getByRole('button', { name: 'Apply filters' }).click()
  assert.equal(await page.locator('.muhurat-list-row').count(), 2)
  assert.equal(await year.isVisible(), true)
  await occasion('First feeding').check()
  const item = page.getByRole('button', { name: /30 December 2026.*First feeding/ })
  await item.click()
  await dialog.getByText('Published ceremony times').waitFor()
  await page.mouse.click(5, 80)
  await dialog.waitFor({ state: 'hidden' })
  assert.equal(await item.evaluate(element => document.activeElement === element), true)

  await page.getByRole('button', { name: 'Clear dates' }).click()
  await page.getByRole('button', { name: 'Year', exact: true }).click()
  await page.getByLabel('Ceremony city').selectOption('Vijayawada')
  await occasion('Housewarming').check()
  await page.getByRole('button', { name: /11 February 2027.*Housewarming/ }).click()
  await dialog.getByText(/0?8:02 AM.*0?8:25 AM/i).waitFor()
  await dialog.getByRole('button', { name: 'Close' }).click()
  await dialog.waitFor({ state: 'hidden' })
  await marriage.check()
  assert.equal(await page.locator('.muhurat-day-match').count(), 56)
  await page.getByRole('button', { name: /10 March 2027.*Marriage/ }).click()
  await dialog.getByText('Vijayawada · Telugu Amavasyant · IST').waitFor()
  await dialog.getByRole('button', { name: 'Close' }).click()
  await page.getByLabel('Ceremony city').selectOption('Kolkata')
  await results.getByText(/Full 2027 coverage for Kolkata/).waitFor()
  assert.equal(await page.locator('.muhurat-day-match').count(), 53)
  assert.deepEqual(errors, [])

  await page.getByLabel('Ceremony city').selectOption('Hyderabad')
  await all.check()
  for (const width of [320, 390, 768, 1200]) {
    await page.setViewportSize({ width, height: 850 })
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `Page overflows at ${width}px`)
  }
  await page.goto(base + '/muhurat?city=vijayawada')
  await page.getByText(/Full 2027 coverage for Vijayawada/).waitFor()
  assert.equal(await page.getByLabel('Ceremony city').inputValue(), 'Vijayawada')
  assert.equal(await page.locator('.muhurat-day-match').count(), 119)
  await occasion('Naming ceremony').check()
  assert.equal(await page.locator('.muhurat-day-match').count(), 54)
  await page.getByRole('button', { name: 'Friday, 15 January 2027, Naming ceremony', exact: true }).click()
  await dialog.getByText('Chandra-calculated windows').waitFor()
  assert.equal(await dialog.getByRole('link').count(), 0)
  await dialog.getByText(/8:32 AM.*8:54 AM/).waitFor()
  await dialog.getByRole('button', { name: 'Close' }).click()
  await page.goto(base + '/muhurat?city=visakhapatnam')
  await page.getByText(/Full 2027 coverage for Visakhapatnam/).waitFor()
  assert.equal(await page.getByLabel('Ceremony city').inputValue(), 'Visakhapatnam')
  assert.equal(await page.locator('.muhurat-day-match').count(), 118)
  await marriage.check()
  assert.equal(await page.locator('.muhurat-day-match').count(), 55)
  await page.getByRole('button', { name: 'Sunday, 25 April 2027, Marriage', exact: true }).click()
  await dialog.getByText(/3:24 AM.*5:00 AM.*26 Apr/).waitFor()
  await dialog.getByRole('button', { name: 'Close' }).click()
  await all.check()

  await page.goto(base + '/muhurat?city=tirupati')
  await page.getByText(/Full 2027 coverage for Tirupati/).waitFor()
  assert.equal(await page.getByLabel('Ceremony city').inputValue(), 'Tirupati')
  assert.equal(await page.locator('.muhurat-day-match').count(), 119)
  await marriage.check()
  await page.getByRole('button', { name: /10 February 2027.*Marriage/ }).click()
  await dialog.getByText(/3:06 AM.*4:55 AM.*11 Feb/).waitFor()
  await dialog.getByRole('button', { name: 'Close' }).click()
  await occasion('Housewarming').check()
  await page.getByRole('button', { name: /11 February 2027.*Housewarming/ }).click()
  await dialog.getByText(/8:04 AM.*8:30 AM/).waitFor()
  await dialog.getByRole('button', { name: 'Close' }).click()

  await page.goto(base + '/muhurat?city=warangal')
  await page.getByText(/Full 2027 coverage for Warangal/).waitFor()
  assert.equal(await page.getByLabel('Ceremony city').inputValue(), 'Warangal')
  assert.equal(await page.locator('.muhurat-day-match').count(), 119)
  await marriage.check()
  await page.getByRole('button', { name: /10 February 2027.*Marriage/ }).click()
  await dialog.getByText(/3:06 AM.*5:02 AM.*11 Feb/).waitFor()
  await dialog.getByRole('button', { name: 'Close' }).click()
  await occasion('Housewarming').check()
  await page.getByRole('button', { name: /11 February 2027.*Housewarming/ }).click()
  await dialog.getByText(/8:07 AM.*8:30 AM/).waitFor()
  await dialog.getByRole('button', { name: 'Close' }).click()

  for (const city of ['Hyderabad', 'Vijayawada', 'Visakhapatnam', 'Tirupati', 'Warangal']) {
    await page.getByLabel('Ceremony city').selectOption(city)
    for (const ceremony of ['Naming ceremony', 'First letters', 'Ear piercing', 'First feeding', 'First haircut', 'Sacred thread']) {
      await occasion(ceremony).check()
      await page.locator('.muhurat-day-match').first().click()
      await dialog.getByText('Chandra-calculated windows').waitFor()
      await dialog.getByText(city + ' · Telugu Amavasyant · IST').waitFor()
      assert.equal(await dialog.getByRole('link').count(), 0)
      await dialog.getByRole('button', { name: 'Close' }).click()
    }
  }
  await all.check()
  if (process.env.MUHURAT_SCREENSHOT) await page.screenshot({ path: process.env.MUHURAT_SCREENSHOT })

  await page.goto(base + '/muhurat?city=ujjain')
  await results.getByText(/Full 2027 coverage for Ujjain/).waitFor()
  const calendarType = filters.getByLabel('Calendar type')
  assert.equal(await calendarType.inputValue(), 'purnimanta')
  assert.equal(await page.locator('.muhurat-day-match').count(), 134)
  await occasion('Naming ceremony').check()
  await page.getByRole('button', { name: 'Friday, 1 January 2027, Naming ceremony', exact: true }).click()
  await dialog.getByText(/Pausha.*Krishna Paksha/).waitFor()
  await dialog.getByText('Ujjain · Ujjain Purnimanta · IST').waitFor()
  await dialog.getByRole('button', { name: 'Close' }).click()
  await calendarType.selectOption('telugu')
  assert.equal(await page.getByLabel('Ceremony city').inputValue(), 'Ujjain')
  await results.getByText(/Full 2027 coverage for Ujjain/).waitFor()
  await calendarType.selectOption('purnimanta')
  await filters.getByLabel('From', { exact: true }).fill('2027-01-01')
  await filters.getByLabel('To', { exact: true }).fill('2027-01-01')
  await filters.getByRole('button', { name: 'Apply filters' }).click()
  assert.equal(await page.locator('.muhurat-list-row').count(), 1)

  for (const [city, distinctDates, timing] of [
    ['Delhi', 135, /3:27 AM.*5:31 AM.*11 Feb/],
    ['Varanasi', 135, /3:06 AM.*5:02 AM.*11 Feb/],
    ['Patna', 135, /3:06 AM.*4:54 AM.*11 Feb/],
    ['Jaipur', 134, /3:29 AM.*5:34 AM.*11 Feb/],
  ]) {
    await page.goto(base + '/muhurat?city=' + city.toLowerCase())
    await results.getByText(new RegExp('Full 2027 coverage for ' + city)).waitFor()
    assert.equal(await calendarType.inputValue(), 'purnimanta')
    assert.equal(await page.locator('.muhurat-day-match').count(), distinctDates)
    await marriage.check()
    await page.getByRole('button', { name: 'Wednesday, 10 February 2027, Marriage', exact: true }).click()
    await dialog.getByText(timing).waitFor()
    await dialog.getByText(city + ' · ' + city + ' Purnimanta · IST').waitFor()
    await dialog.getByRole('button', { name: 'Close' }).click()
  }

  await page.goto(base + '/muhurat?city=chennai')
  await results.getByText(/Full 2027 coverage for Chennai/).waitFor()
  assert.equal(await page.getByLabel('Ceremony city').inputValue(), 'Chennai')
  assert.equal(await calendarType.inputValue(), 'tamil')
  assert.equal(await page.locator('.muhurat-month').count(), 12)
  assert.equal(await page.locator('.muhurat-day-match').count(), 110)
  await occasion('Housewarming').check()
  await filters.getByLabel('From', { exact: true }).fill('2027-02-11')
  await filters.getByLabel('To', { exact: true }).fill('2027-02-11')
  await filters.getByRole('button', { name: 'Apply filters' }).click()
  assert.equal(await page.locator('.muhurat-list-row').count(), 1)
  await page.locator('.muhurat-list-row').click()
  await dialog.getByText('Thai 28 · Valarpirai · Panjami at sunrise', { exact: true }).waitFor()
  await dialog.getByText('Chennai · Tamil Solar · IST', { exact: true }).waitFor()
  await dialog.getByText(/11:54 AM.*1:51 PM/).waitFor()
  await dialog.getByText(/12:28 AM.*2:40 AM.*12 Feb/).waitFor()
  await dialog.getByRole('button', { name: 'Close' }).click()
  await calendarType.selectOption('purnimanta')
  await results.getByText(/Full 2027 coverage for Chennai/).waitFor()
  assert.equal(await page.locator('.muhurat-list-row').count(), 1)
  await calendarType.selectOption('tamil')
  await results.getByText(/Full 2027 coverage for Chennai/).waitFor()
  assert.equal(await page.locator('.muhurat-list-row').count(), 1)
  for (const [city, midday, overnight] of [
    ['Madurai', /12:07 PM.*2:00 PM/, /12:32 AM.*2:43 AM.*12 Feb/],
    ['Coimbatore', /12:10 PM.*2:05 PM/, /12:38 AM.*2:49 AM.*12 Feb/],
  ]) {
    await page.getByLabel('Ceremony city').selectOption(city)
    await results.getByText(`Full 2027 coverage for ${city}.`, { exact: false }).waitFor()
    await page.locator('.muhurat-list-row').click()
    await dialog.getByText(`${city} · Tamil Solar · IST`, { exact: true }).waitFor()
    await dialog.getByText(midday).waitFor()
    await dialog.getByText(overnight).waitFor()
    await dialog.getByRole('button', { name: 'Close' }).click()
  }

  await page.goto(base + '/muhurat?city=madurai')
  await results.getByText(/Full 2027 coverage for Madurai/).waitFor()
  assert.equal(await calendarType.inputValue(), 'tamil')
  assert.equal(await page.locator('.muhurat-month').count(), 12)
  assert.equal(await page.locator('.muhurat-day-match').count(), 109)

  await page.goto(base + '/muhurat?city=coimbatore')
  await results.getByText(/Full 2027 coverage for Coimbatore/).waitFor()
  assert.equal(await calendarType.inputValue(), 'tamil')
  assert.equal(await page.locator('.muhurat-month').count(), 12)
  assert.equal(await page.locator('.muhurat-day-match').count(), 109)

  for (const [city, defaultTradition, dateCounts] of [
    ['Bengaluru', 'telugu', { telugu: 118, purnimanta: 134, tamil: 109 }],
    ['Chennai', 'tamil', { telugu: 119, purnimanta: 136, tamil: 110 }],
    ['Mumbai', 'telugu', { telugu: 120, purnimanta: 135, tamil: 111 }],
    ['Pune', 'telugu', { telugu: 121, purnimanta: 135, tamil: 111 }],
    ['Delhi', 'purnimanta', { telugu: 118, purnimanta: 135, tamil: 112 }],
  ]) {
    await page.goto(base + '/muhurat?city=' + city.toLowerCase())
    await results.getByText(new RegExp('Full 2027 coverage for ' + city)).waitFor()
    assert.equal(await page.getByLabel('Ceremony city').inputValue(), city)
    assert.equal(await calendarType.inputValue(), defaultTradition)
    for (const [tradition, count] of Object.entries(dateCounts)) {
      await calendarType.selectOption(tradition)
      await results.getByText(new RegExp('Full 2027 coverage for ' + city)).waitFor()
      assert.equal(await page.locator('.muhurat-day-match').count(), count, city + ' ' + tradition)
    }
  }

  const cityPicker = page.getByLabel('Ceremony city')
  const allCityOptions = await cityPicker.locator('option').evaluateAll(options =>
    options.map(option => option.value))
  assert.equal(allCityOptions.length, 36)
  for (const city of allCityOptions) {
    await cityPicker.selectOption(city)
    for (const tradition of ['telugu', 'purnimanta', 'tamil']) {
      await calendarType.selectOption(tradition)
      await results.getByText(`Full 2027 coverage for ${city}.`, { exact: false }).waitFor()
      assert.ok(await page.locator('.muhurat-day-match').count() > 0, city + ' ' + tradition)
    }
  }

  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 850 })
    await page.goto(base + '/muhurat?city=warangal')
    const toggle = filters.getByRole('button', { name: /^Filters/ })
    await toggle.waitFor()
    assert.equal(await toggle.getAttribute('aria-expanded'), 'false')
    assert.equal(await filters.getByLabel('Calendar type').isVisible(), false)
    const [mobileYear, mobileView] = await Promise.all([year.boundingBox(), view.boundingBox()])
    assert.ok(mobileYear.x > mobileView.x + mobileView.width && Math.abs(mobileYear.y - mobileView.y) < 8)
    await toggle.click()
    assert.equal(await toggle.getAttribute('aria-expanded'), 'true')
    await assertFilterOrder()
    await marriage.check()
    await apply.click()
    assert.equal(await view.getByRole('button', { name: 'Year', exact: true }).getAttribute('aria-pressed'), 'true')
    assert.equal(await toggle.getAttribute('aria-expanded'), 'false')
    assert.equal(await toggle.evaluate(element => document.activeElement === element), true)
    await toggle.click()
    await filters.getByLabel('From', { exact: true }).fill('2027-02-10')
    assert.equal(await filters.getByLabel('To', { exact: true }).evaluate(element => element.validity.valueMissing), true)
    await filters.getByLabel('To', { exact: true }).fill('2027-02-11')
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `Open filters overflow at ${width}px`)
    await apply.click()
    const list = view.getByRole('button', { name: 'List', exact: true })
    assert.equal(await list.getAttribute('aria-pressed'), 'true')
    assert.equal(await list.evaluate(element => document.activeElement === element), true)
    assert.equal(await toggle.getAttribute('aria-expanded'), 'false')
    assert.equal(await page.locator('.muhurat-list-row').count(), 2)
    await year.selectOption('2026')
    await results.getByText('Muhurat coverage is unavailable for this selection.').waitFor()
    assert.equal(await page.locator('.muhurat-list-row').count(), 0)
  }
  assert.deepEqual(errors, [])
  console.log('Muhurat browser checks passed.')
} finally {
  await browser.close()
}
