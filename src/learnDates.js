import { DAY_MS, indianDateKey, pickerDateFromKey } from './civilDate.js'
import { getCalendarEvents } from './calendarEvents.js'
import { ANNUAL_FESTIVALS, getFestivalsForDate } from './festivals.js'
import { getMoonPhaseAngle } from './moonUtils.js'

// Limit searches to each festival's season. The calendar engine selects the date.
const seasons = {
  'makar-sankranti': [1, 1, 'makar-sankranti-pongal'],
  'maha-shivaratri': [2, 3],
  'holika-dahan': [2, 3],
  holi: [2, 3],
  'buddha-purnima': [4, 6],
  diwali: [10, 11, 'diwali-deepavali'],
  'vaikunta-ekadashi': [12, 1],
}

function* festivalDates(slug, today, { lat, lon }, endYear) {
  const [first, last, id = slug] = seasons[slug]
  const annualRules = ANNUAL_FESTIVALS.filter(rule => rule.id === id)
  const settings = { lat, lon, calendarSystem: 'Amavasyant', utcOffsetMinutes: 330, annualRules, includeObservances: false }
  const start = Date.parse(today + 'T00:00:00+05:30')
  for (let i = 0; i < 800; i++) {
    const date = new Date(start + i * DAY_MS)
    const key = indianDateKey(date)
    if (endYear && Number(key.slice(0, 4)) > endYear) break
    const month = Number(key.slice(5, 7))
    if (first > last ? month !== first && month !== last : month < first || month > last) continue
    if (slug === 'vaikunta-ekadashi') {
      const angle = getMoonPhaseAngle(date)
      if (angle < 85 || angle > 145) continue
      if (!getCalendarEvents(pickerDateFromKey(key), settings).some(e => e.id === 'ekadashi' && e.type === 'major')) continue
    } else if (!getFestivalsForDate(date, settings).length) continue
    yield key
  }
}

export function learnDates(slug, today, location) {
  const dates = []
  for (const key of festivalDates(slug, today, location)) {
    dates.push(key)
    if (key !== today) break
  }
  return dates
}

export function learnFestivalYears(slug, today, location) {
  const first = Number(today.slice(0, 4)) + 1
  const dates = [...festivalDates(slug, first + '-01-01', location, first + 1)]
  return [first, first + 1].map(year => ({
    year,
    dates: dates.filter(key => key.startsWith(year + '-')),
  }))
}
