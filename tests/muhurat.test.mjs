import test from 'node:test'
import assert from 'node:assert/strict'
import { filterMuhurat, formatMuhuratTime, getMuhuratCoverage, getMuhuratTraditionForCity, MUHURAT_CEREMONIES, MUHURAT_CITIES, MUHURAT_TRADITIONS } from '../src/muhurat.js'
import { muhuratLocations } from '../src/muhuratLocations.js'
import { calculateTeluguMuhurat2027 } from '../src/teluguMuhurat.js'
import { TELUGU_MUHURAT_2027 } from '../src/teluguMuhurat2027.js'
import { calculatePurnimantaMuhurat2027 } from '../src/purnimantaMuhurat.js'
import { PURNIMANTA_MUHURAT_2027 } from '../src/purnimantaMuhurat2027.js'
import { calculateTamilMuhurat2027 } from '../src/tamilMuhurat.js'
import { TAMIL_MUHURAT_2027 } from '../src/tamilMuhurat2027.js'
import { getTamilSolarDate } from '../src/tamilSolarCalendar.js'
import { INDIA_OFFSET_MINUTES, indianDateKey } from '../src/civilDate.js'
import { getSunriseForDate, getSunsetForDate } from '../src/moonUtils.js'

const annual = { city: 'Hyderabad', start: '2027-01-01', end: '2027-12-31' }
const hyderabadExpected = {
  marriage: [[0, 4, 11, 8, 10, 6, 0, 0, 0, 7, 8, 2], 114],
  naming: [[2, 5, 4, 4, 3, 5, 5, 3, 6, 3, 6, 7], 83],
  housewarming: [[0, 4, 6, 2, 5, 3, 0, 0, 0, 0, 4, 4], 54],
  firstLetters: [[1, 3, 3, 4, 1, 2, 4, 1, 3, 4, 5, 7], 65],
  earPiercing: [[1, 5, 5, 2, 6, 2, 1, 0, 0, 0, 5, 5], 50],
  firstFeeding: [[4, 4, 3, 4, 4, 4, 5, 2, 3, 5, 7, 6], 97],
  firstHaircut: [[2, 2, 4, 0, 0, 2, 0, 0, 0, 0, 0, 0], 17],
  sacredThread: [[1, 2, 3, 1, 0, 0, 0, 0, 0, 0, 0, 0], 13],
}
const vijayawadaExpected = {
  marriage: [[0, 4, 11, 8, 11, 6, 0, 0, 0, 6, 8, 2], 114],
  naming: [[2, 5, 4, 4, 3, 5, 6, 3, 6, 3, 6, 7], 83],
  housewarming: [[0, 4, 7, 2, 5, 3, 0, 0, 0, 0, 4, 4], 56],
  firstLetters: [[1, 3, 3, 4, 1, 2, 4, 1, 3, 4, 5, 7], 63],
  earPiercing: [[1, 5, 5, 2, 6, 2, 1, 0, 0, 0, 5, 5], 50],
  firstFeeding: [[4, 4, 3, 4, 4, 4, 5, 2, 3, 5, 7, 6], 95],
  firstHaircut: [[2, 2, 4, 0, 0, 2, 0, 0, 0, 0, 0, 0], 17],
  sacredThread: [[1, 2, 3, 1, 0, 0, 0, 0, 0, 0, 0, 0], 13],
}
const visakhapatnamExpected = {
  marriage: [[0, 4, 10, 8, 11, 6, 0, 0, 0, 6, 8, 2], 115],
  naming: [[2, 5, 4, 4, 2, 5, 6, 3, 6, 3, 6, 7], 80],
  housewarming: [[0, 4, 7, 2, 5, 3, 0, 0, 0, 0, 4, 4], 55],
  firstLetters: [[1, 3, 3, 4, 1, 2, 4, 1, 3, 3, 5, 7], 62],
  earPiercing: [[1, 5, 5, 2, 4, 2, 1, 0, 0, 0, 5, 5], 50],
  firstFeeding: [[4, 4, 3, 4, 2, 4, 5, 2, 3, 5, 7, 6], 95],
  firstHaircut: [[2, 2, 4, 0, 0, 2, 0, 0, 0, 0, 0, 0], 17],
  sacredThread: [[1, 2, 3, 1, 0, 0, 0, 0, 0, 0, 0, 0], 13],
}

const tirupatiExpected = {
  marriage: [[0, 4, 11, 8, 10, 6, 0, 0, 0, 7, 8, 2], 110],
  naming: [[2, 5, 4, 4, 3, 5, 5, 3, 6, 3, 6, 7], 84],
  housewarming: [[0, 4, 7, 2, 5, 3, 0, 0, 0, 0, 4, 4], 55],
  firstLetters: [[1, 3, 3, 4, 1, 2, 4, 1, 3, 4, 5, 7], 64],
  earPiercing: [[1, 5, 5, 2, 6, 2, 1, 0, 0, 0, 5, 5], 51],
  firstFeeding: [[4, 4, 3, 4, 4, 4, 5, 2, 3, 5, 7, 6], 98],
  firstHaircut: [[2, 2, 4, 0, 0, 2, 0, 0, 0, 0, 0, 0], 17],
  sacredThread: [[1, 2, 3, 1, 0, 0, 0, 0, 0, 0, 0, 0], 13],
}

const warangalExpected = {
  marriage: [[0, 4, 11, 8, 10, 6, 0, 0, 0, 7, 8, 2], 115],
  naming: [[2, 5, 4, 4, 3, 5, 5, 3, 6, 3, 6, 7], 82],
  housewarming: [[0, 4, 7, 2, 5, 3, 0, 0, 0, 0, 4, 4], 55],
  firstLetters: [[1, 3, 3, 4, 1, 2, 4, 1, 3, 4, 5, 7], 64],
  earPiercing: [[1, 5, 5, 2, 6, 2, 1, 0, 0, 0, 5, 5], 50],
  firstFeeding: [[4, 4, 3, 4, 4, 4, 5, 2, 3, 5, 7, 6], 96],
  firstHaircut: [[2, 2, 4, 0, 0, 2, 0, 0, 0, 0, 0, 0], 17],
  sacredThread: [[1, 2, 3, 1, 0, 0, 0, 0, 0, 0, 0, 0], 13],
}

for (const [city, expected] of Object.entries({
  Hyderabad: hyderabadExpected,
  Vijayawada: vijayawadaExpected,
  Visakhapatnam: visakhapatnamExpected,
  Tirupati: tirupatiExpected,
  Warangal: warangalExpected,
})) {
  for (const ceremony of Object.keys(MUHURAT_CEREMONIES)) {
    test(`${city} 2027 ${ceremony} matches the expected monthly date and annual window counts`, () => {
      const days = filterMuhurat({ ...annual, city, ceremony })
      const monthlyCounts = Array(12).fill(0)
      let windows = 0
      let previous = ''
      for (const [date, items] of days) {
        assert.ok(date > previous)
        previous = date
        monthlyCounts[Number(date.slice(5, 7)) - 1] += 1
        assert.equal(items.length, 1)
        assert.equal(items[0].id, ceremony)
        assert.equal(items[0].source.calculated, true)
        assert.equal(items[0].source.url, undefined)
        const { lat, lon } = muhuratLocations[city]
        const localDate = new Date(date + 'T00:00:00+05:30')
        const sunrise = +getSunriseForDate(localDate, lat, lon, INDIA_OFFSET_MINUTES)
        const sunset = +getSunsetForDate(localDate, lat, lon, INDIA_OFFSET_MINUTES)
        const latest = {
          naming: sunset, firstLetters: sunrise + (sunset - sunrise) * 3 / 5,
          earPiercing: sunset, firstFeeding: sunset, firstHaircut: (sunrise + sunset) / 2,
          sacredThread: (sunrise + sunset) / 2,
        }[ceremony]
        let previousEnd = 0
        for (const { start, end } of items[0].times) {
          assert.ok(indianDateKey(start) >= date)
          assert.ok(+start >= previousEnd && end > start)
          assert.ok(end - start >= 15 * 60_000)
          assert.ok(+start >= sunrise)
          if (latest !== undefined) assert.ok(+end <= latest)
          previousEnd = +end
          windows += 1
        }
      }
      assert.deepEqual([monthlyCounts, windows], expected[ceremony])
    })
  }
}

test('annual coverage includes all calculation cities and distinguishes earlier dates', () => {
  assert.equal(filterMuhurat(annual).size, 118)
  const vijayawada = { ...annual, city: 'Vijayawada' }
  assert.equal(filterMuhurat(vijayawada).size, 119)
  assert.equal(getMuhuratCoverage(annual), 'annual')
  assert.equal(getMuhuratCoverage(vijayawada), 'annual')
  assert.equal(getMuhuratCoverage({ ...vijayawada, start: '2026-01-01', end: '2026-12-31' }), 'unavailable')
  assert.equal(getMuhuratCoverage({ ...vijayawada, start: '2026-12-30' }), 'partial')
  assert.equal(getMuhuratCoverage({ ...annual, start: '2026-01-01', end: '2026-12-31' }), 'examples')
  assert.equal(getMuhuratCoverage({ ...annual, city: 'Bengaluru' }), 'annual')
  assert.equal(getMuhuratCoverage({ ...annual, city: 'Kolkata' }), 'annual')
  assert.equal(getMuhuratCoverage({ ...annual, city: 'Unknown city' }), 'unavailable')
  const visakhapatnam = { ...annual, city: 'Visakhapatnam' }
  assert.equal(filterMuhurat(visakhapatnam).size, 118)
  assert.equal(getMuhuratCoverage(visakhapatnam), 'annual')
  assert.equal(getMuhuratCoverage({ ...visakhapatnam, start: '2026-01-01', end: '2026-12-31' }), 'unavailable')
  const tirupati = { ...annual, city: 'Tirupati' }
  assert.equal(filterMuhurat(tirupati).size, 119)
  assert.equal(getMuhuratCoverage(tirupati), 'annual')
  assert.equal(getMuhuratCoverage({ ...tirupati, start: '2026-01-01', end: '2026-12-31' }), 'unavailable')
  const warangal = { ...annual, city: 'Warangal' }
  assert.equal(filterMuhurat(warangal).size, 119)
  assert.equal(getMuhuratCoverage(warangal), 'annual')
  assert.equal(getMuhuratCoverage({ ...warangal, start: '2026-01-01', end: '2026-12-31' }), 'unavailable')
})

test('ceremony and city filters apply to the inclusive IST date range', () => {
  const options = { ceremony: 'housewarming', start: '2027-02-11', end: '2027-02-11' }
  const firstTime = city => filterMuhurat({ ...options, city }).get(options.start)?.[0]?.times[0]
  assert.match(formatMuhuratTime(options.start, firstTime('Hyderabad')), /8:11 AM.*8:34 AM/)
  assert.match(formatMuhuratTime(options.start, firstTime('Vijayawada')), /8:02 AM.*8:25 AM/)
  assert.match(formatMuhuratTime(options.start, firstTime('Visakhapatnam')), /7:52 AM.*8:15 AM/)
  assert.match(formatMuhuratTime(options.start, firstTime('Tirupati')), /8:04 AM.*8:30 AM/)
  assert.match(formatMuhuratTime(options.start, firstTime('Warangal')), /8:07 AM.*8:30 AM/)
  assert.match(formatMuhuratTime(options.start, firstTime('Bengaluru')), /8:11 AM.*8:37 AM/)
  assert.match(formatMuhuratTime(options.start, firstTime('Kolkata')), /7:36 AM.*7:55 AM/)
  assert.equal(firstTime('Unknown city'), undefined)
  const namingOptions = { ceremony: 'naming', start: '2027-01-15', end: '2027-01-15' }
  const namingTime = city => filterMuhurat({ ...namingOptions, city }).get(namingOptions.start)[0].times[0]
  assert.match(formatMuhuratTime(namingOptions.start, namingTime('Vijayawada')), /8:32 AM.*8:54 AM/)
  assert.match(formatMuhuratTime(namingOptions.start, namingTime('Visakhapatnam')), /8:23 AM.*8:45 AM/)
  const crossYear = filterMuhurat({ city: 'Hyderabad', start: '2026-12-30', end: '2027-01-01' })
  assert.deepEqual([...crossYear.keys()], ['2026-12-30', '2027-01-01'])
})

test('overnight slots retain actual dates while published moments have no invented end', () => {
  const days = filterMuhurat({ ...annual, start: '2026-12-11' })
  const firstSlot = (date, id) => days.get(date).find(entry => entry.id === id).times[0]
  const afterMidnight = firstSlot('2027-02-10', 'marriage')
  assert.equal(indianDateKey(afterMidnight.start), '2027-02-11')
  assert.equal(indianDateKey(afterMidnight.end), '2027-02-11')
  assert.match(formatMuhuratTime('2027-02-10', afterMidnight), /3:06 AM.*5:05 AM.*11 Feb/)
  assert.equal(firstSlot('2026-12-11', 'firstLetters').end, undefined)
  const midnight = days.get('2027-04-25').find(entry => entry.id === 'marriage').times.find(
    ({ start, end }) => indianDateKey(start) !== indianDateKey(end),
  )
  assert.match(formatMuhuratTime('2027-04-25', midnight), /10:08 PM.*25 Apr.*12:14 AM.*26 Apr/)
})

test('generated calendar matches the independent rule engine', () => {
  assert.deepEqual(calculateTeluguMuhurat2027(), TELUGU_MUHURAT_2027)
  assert.deepEqual(calculatePurnimantaMuhurat2027(), PURNIMANTA_MUHURAT_2027)
  assert.deepEqual(calculateTamilMuhurat2027(), TAMIL_MUHURAT_2027)
})

test('all 36 cities have 2027 windows for every ceremony in each tradition', () => {
  assert.equal(MUHURAT_CITIES.length, 36)
  assert.deepEqual(MUHURAT_CITIES, Object.keys(muhuratLocations).sort())
  for (const city of MUHURAT_CITIES) {
    for (const tradition of Object.keys(MUHURAT_TRADITIONS)) {
      const options = { ...annual, city, tradition }
      assert.equal(getMuhuratCoverage(options), 'annual')
      const days = filterMuhurat(options)
      const ceremonies = new Set([...days.values()].flat().map(entry => entry.id))
      assert.deepEqual(ceremonies, new Set(Object.keys(MUHURAT_CEREMONIES)), `${city} ${tradition}`)
      const priorYear = { ...options, start: '2026-01-01', end: '2026-12-31' }
      const hasExamples = city === 'Hyderabad' && tradition === 'telugu'
      assert.equal(getMuhuratCoverage(priorYear), hasExamples ? 'examples' : 'unavailable')
      assert.equal(filterMuhurat(priorYear).size > 0, hasExamples)
    }
  }
})

for (const [city, distinctDates, expected, overnight] of [
  ['Chennai', 110, [[23, 41], [64, 138], [20, 42], [43, 72], [40, 51], [64, 143], [17, 27], [11, 20]], /12:28 AM.*2:40 AM.*12 Feb/],
  ['Madurai', 109, [[23, 40], [63, 140], [18, 40], [43, 73], [39, 50], [64, 143], [17, 27], [11, 20]], /12:32 AM.*2:43 AM.*12 Feb/],
  ['Coimbatore', 109, [[23, 40], [63, 140], [18, 40], [43, 73], [39, 50], [64, 143], [17, 27], [11, 20]], /12:38 AM.*2:49 AM.*12 Feb/],
]) test(`${city} has year-round Tamil Solar coverage with solar month rules for formal ceremonies`, () => {
  const options = { ...annual, city, tradition: 'tamil' }
  assert.equal(getMuhuratTraditionForCity(city), 'tamil')
  assert.equal(getMuhuratCoverage(options), 'annual')
  assert.equal(getMuhuratCoverage({ ...options, start: '2026-01-01', end: '2026-12-31' }), 'unavailable')
  assert.equal(filterMuhurat(options).size, distinctDates)
  const counts = Object.keys(MUHURAT_CEREMONIES).map(ceremony => {
    const dates = filterMuhurat({ ...options, ceremony })
    const windows = [...dates.values()].flatMap(([entry]) => entry.times)
    assert.ok(windows.every(({ start, end }) => end - start >= 15 * 60_000))
    return [dates.size, windows.length]
  })
  assert.deepEqual(counts, expected)

  for (const ceremony of ['marriage', 'housewarming']) {
    const dates = filterMuhurat({ ...options, ceremony })
    for (const date of dates.keys()) {
      const tamilDate = getTamilSolarDate(new Date(date + 'T00:00:00+05:30'), muhuratLocations[city])
      assert.ok(!['Aadi', 'Purattasi', 'Margazhi'].includes(tamilDate.month))
      assert.notEqual(tamilDate.day, 1)
    }
    assert.ok(dates.has('2027-02-11'))
    assert.ok(!dates.has('2027-05-31')) // Vaikasi 17, a Kari Naal.
  }
  assert.ok(filterMuhurat({ ...options, ceremony: 'firstLetters' }).has('2027-10-10'))
  const [housewarming] = filterMuhurat({ ...options, ceremony: 'housewarming' }).get('2027-02-11')
  assert.match(formatMuhuratTime('2027-02-11', housewarming.times.at(-1)), overnight)
})

test('Ujjain has independent Purnimanta coverage across 2027', () => {
  const ujjain = { ...annual, city: 'Ujjain', tradition: 'purnimanta' }
  const expected = {
    marriage: [67, 162], housewarming: [19, 36], naming: [67, 152], firstLetters: [43, 71],
    earPiercing: [33, 41], firstFeeding: [64, 140], firstHaircut: [17, 27], sacredThread: [16, 28],
  }
  assert.equal(getMuhuratCoverage(ujjain), 'annual')
  assert.equal(getMuhuratCoverage({ ...ujjain, year: 2026, start: '2026-01-01', end: '2026-12-31' }), 'unavailable')
  assert.equal(getMuhuratTraditionForCity('Ujjain'), 'purnimanta')
  assert.equal(filterMuhurat(ujjain).size, 134)
  for (const [ceremony, counts] of Object.entries(expected)) {
    const dates = filterMuhurat({ ...ujjain, ceremony })
    let windows = 0
    for (const [date, [entry]] of dates) {
      assert.equal(entry.source.name, 'Chandra · Ujjain Purnimanta planning rules')
      for (const { start, end } of entry.times) {
        assert.ok(end - start >= 15 * 60_000)
        assert.ok(indianDateKey(start) >= date)
        windows++
      }
    }
    assert.deepEqual([dates.size, windows], counts)
  }
  const marriage = filterMuhurat({ ...ujjain, ceremony: 'marriage' })
  assert.ok([...marriage.keys()].every(date => date < '2027-07-14' || date >= '2027-11-10'))
  assert.ok(![...marriage.keys()].some(date => date >= '2027-03-16' && date <= '2027-04-13'))
  const date = '2027-02-10'
  assert.match(formatMuhuratTime(date, marriage.get(date)[0].times[0]), /3:21 AM.*5:26 AM.*11 Feb/)
})

for (const [city, distinctDates, expected, overnight] of [
  ['Delhi', 135, [[67, 159], [67, 152], [19, 35], [43, 73], [35, 43], [64, 141], [17, 27], [16, 28]], /3:27 AM.*5:31 AM.*11 Feb/],
  ['Varanasi', 135, [[68, 159], [66, 152], [18, 38], [42, 73], [35, 43], [63, 142], [17, 27], [17, 29]], /3:06 AM.*5:02 AM.*11 Feb/],
  ['Patna', 135, [[68, 164], [66, 155], [18, 39], [42, 76], [35, 44], [63, 145], [17, 28], [17, 30]], /3:06 AM.*4:54 AM.*11 Feb/],
  ['Jaipur', 134, [[67, 157], [67, 153], [19, 36], [43, 71], [33, 41], [64, 141], [17, 27], [16, 28]], /3:29 AM.*5:34 AM.*11 Feb/],
]) {
  test(`${city} has city-specific Purnimanta windows for all eight ceremonies`, () => {
    const options = { ...annual, city, tradition: 'purnimanta' }
    assert.equal(getMuhuratCoverage(options), 'annual')
    assert.equal(filterMuhurat(options).size, distinctDates)
    assert.equal(getMuhuratTraditionForCity(city), 'purnimanta')
    const actual = Object.keys(MUHURAT_CEREMONIES).map(ceremony => {
      const dates = filterMuhurat({ ...options, ceremony })
      let count = 0
      for (const [date, [entry]] of dates) {
        assert.equal(entry.source.name, `Chandra · ${city} Purnimanta planning rules`)
        for (const { start, end } of entry.times) {
          assert.ok(end - start >= 15 * 60_000)
          assert.ok(indianDateKey(start) >= date)
          count++
        }
      }
      return [dates.size, count]
    })
    assert.deepEqual(actual, expected)
    const date = '2027-02-10'
    const [marriage] = filterMuhurat({ ...options, ceremony: 'marriage' }).get(date)
    assert.match(formatMuhuratTime(date, marriage.times[0]), overnight)
  })
}
