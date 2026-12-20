import test from 'node:test'
import assert from 'node:assert/strict'
import { cities } from '../src/cities.js'
import { DAY_MS, INDIA_OFFSET_MINUTES, indianDateKey, pickerDateFromKey } from '../src/civilDate.js'
import { ANNUAL_FESTIVALS, getFestivalsForDate } from '../src/festivals.js'
import { getCalendarEvents } from '../src/calendarEvents.js'
import { calendarPdfMonth } from '../src/calendarPdfData.js'
import backend from '../functions/astroUtils.js'

const rules = ANNUAL_FESTIVALS.filter(f => ['holika-dahan', 'holi'].includes(f.id))
const names = ['Holika Dahan', 'Holi']
const day = key => new Date(key + 'T00:00:00+05:30')
const city = name => cities.find(c => c.name === name)
const backendNames = (date, location, system) =>
  backend.getDayInfo(date, location.lat, location.lon, system).datedFestivals
    .map(f => f.name).filter(name => names.includes(name))

// Drik Panchang, Rangwali Holi and Holika Dahan, by city. The 2026
// difference between Mumbai and Bengaluru is intentional.
test('published festival dates and adjacent days agree with calendar and notifications', () => {
  for (const [name, date] of [
    ['Mumbai', '2026-03-02'], ['Chennai', '2026-03-03'], ['Bengaluru', '2026-03-03'],
    ['Delhi', '2026-03-03'], ['Kolkata', '2027-03-21'], ['Bengaluru', '2027-03-21'],
    ['Delhi', '2027-03-21'], ['Delhi', '2028-03-10'], ['Delhi', '2031-03-08'],
    ['Delhi', '2038-03-20'], ['Madurai', '2046-03-21'],
  ]) {
    const location = name === 'Madurai' ? { lat: 9.9252, lon: 78.1198 } : city(name)
    for (const calendarSystem of ['Amavasyant', 'Purnimant']) {
      for (let i = -1; i <= 2; i++) {
        const d = new Date(+day(date) + i * DAY_MS)
        const events = getCalendarEvents(pickerDateFromKey(indianDateKey(d)), { ...location, calendarSystem })
        const expected = names[i] ? [names[i]] : []
        const label = [name, indianDateKey(d), calendarSystem].join(' ')
        assert.deepEqual(events.map(f => f.name).filter(n => names.includes(n)), expected, label)
        assert.deepEqual(backendNames(d, location, calendarSystem), expected, label)
      }
    }
  }
})

test('Bengaluru Holi survives skipped and repeated sunrise Pratipada', () => {
  for (const key of ['2028-03-11', '2032-03-27', '2038-03-21']) {
    const events = getCalendarEvents(pickerDateFromKey(key), city('Bengaluru'))
    assert.deepEqual(events.filter(e => e.id === 'holi').map(e => e.dateKey), [key])
  }
})

test('Holi can coincide with sunrise Purnima in 2027 PDF data', () => {
  for (const system of ['amavasyant', 'purnimant']) {
    const { days } = calendarPdfMonth(2, city('Bengaluru'), system)
    assert.equal(days[21].phase, 'purnima')
    assert.deepEqual(days.flatMap(d => d.events.filter(e => names.includes(e.name))
      .map(e => [d.number, e.id])), [[21, 'holika-dahan'], [22, 'holi']])
  }
})

test('one adjacent festival pair per city per year, 2026–2050, across lunar systems', () => {
  assert.equal(rules.length, 2)
  for (const location of cities) {
    for (let year = 2026; year <= 2050; year++) {
      const label = location.name + ' ' + year
      const options = { ...location, annualRules: rules, includeObservances: false, utcOffsetMinutes: INDIA_OFFSET_MINUTES }
      const dates = []
      const stop = +day((year + 1) + '-01-01')
      for (let ms = +day(year + '-01-01'); ms < stop; ms += DAY_MS) {
        const d = new Date(ms)
        const festivals = getFestivalsForDate(d, { ...options, calendarSystem: 'Amavasyant' })
        const other = getFestivalsForDate(d, { ...options, calendarSystem: 'Purnimant' })
        assert.deepEqual(other, festivals, label)
        for (const f of festivals) dates.push([ms, f.name])
      }
      assert.deepEqual(dates.map(pair => pair[1]), names, label)
      assert.equal(dates[1][0] - dates[0][0], DAY_MS, label)
      for (let i = -1; i <= 2; i++) {
        const date = new Date(dates[0][0] + i * DAY_MS)
        assert.deepEqual(backendNames(date, location, 'Amavasyant'), names[i] ? [names[i]] : [], label)
      }
    }
  }
})
