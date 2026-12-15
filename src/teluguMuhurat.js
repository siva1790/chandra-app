import * as Astronomy from 'astronomy-engine'
import { toSiderealLongitude } from './ayanamsha.js'
import { DAY_MS, INDIA_OFFSET_MINUTES, indianDateKey } from './civilDate.js'
import { getKaranaFromPhase, getDailyTimingRanges, getMoonSiderealLongitude, getYogaAtTime } from './panchangAnga.js'
import { getLunarMonthLabels } from './panchangCalculations.js'
import { getSunriseForDate, getSunsetForDate } from './moonUtils.js'
import { cities } from './cities.js'
import { multiTraditionMuhuratLocations } from './muhuratLocations.js'

const MINUTE = 60_000
const RAD = Math.PI / 180
const YEAR_START = Date.parse('2027-01-01T00:00:00+05:30')
const YEAR_END = Date.parse('2028-01-01T00:00:00+05:30')

export const teluguMuhuratLocations = {
  ...Object.fromEntries([
    ...cities.filter(({ name }) => ['Hyderabad', 'Visakhapatnam'].includes(name)),
    { name: 'Vijayawada', lat: 16.5062, lon: 80.6480 },
    { name: 'Tirupati', lat: 13.6355, lon: 79.4236 },
    { name: 'Warangal', lat: 17.9821, lon: 79.5971 },
  ].map(({ name, lat, lon }) => [name, { lat, lon }])),
  ...multiTraditionMuhuratLocations,
}

// Telugu planning profile. Numbers are one-based lunar days and zero-based
// zodiac signs and nakshatras. See docs/telugu-muhurat-calculation.md.
const SAMSKARA_WEEKDAYS = new Set([1, 3, 4, 5])
const SAMSKARA_TITHIS = new Set([2, 3, 5, 7, 10, 11, 13])
const FIXED_SIGNS = new Set([1, 4, 7, 10])
const TELUGU_RULES = {
  marriage: {
    weekdays: new Set([0, 1, 3, 4, 5, 6]),
    months: new Set(['Magha', 'Phalguna', 'Chaitra', 'Vaishakha', 'Jyeshtha', 'Shravana', 'Ashwin', 'Kartika', 'Margashirsha']),
    tithis: new Set([2, 3, 5, 7, 10, 11, 12, 13]),
    stars: new Set([3, 4, 9, 11, 12, 14, 16, 18, 20, 25, 26]),
    signs: new Set([1, 2, 5, 6, 8, 11]),
    formalSeason: true,
    allows: ({ star, quarter }) => !(([9, 18].includes(star) && quarter === 0) || (star === 26 && quarter === 3)),
  },
  housewarming: {
    weekdays: new Set([1, 3, 4, 5]),
    months: new Set(['Magha', 'Phalguna', 'Vaishakha', 'Jyeshtha', 'Kartika', 'Margashirsha']),
    tithis: new Set([2, 3, 5, 7, 10, 11, 13, 15]),
    stars: new Set([3, 4, 11, 13, 16, 20, 22, 23, 25, 26]),
    signs: FIXED_SIGNS,
    formalSeason: true,
    allows: ({ month, tithi }) => month !== 'Kartika' || tithi >= 11,
  },
  naming: {
    weekdays: SAMSKARA_WEEKDAYS,
    tithis: SAMSKARA_TITHIS,
    stars: new Set([0, 3, 4, 6, 7, 9, 11, 12, 14, 16, 20, 21, 22, 23, 25, 26]),
    signs: FIXED_SIGNS,
    period: 'daylight',
  },
  firstLetters: {
    weekdays: SAMSKARA_WEEKDAYS,
    tithis: new Set([2, 3, 5, 8, 10, 13]),
    stars: new Set([0, 4, 5, 6, 7, 11, 12, 13, 14, 18, 19, 21, 26]),
    signs: new Set([0, 2, 3, 5, 6, 8, 9, 11]),
    period: 'throughMadhyahna',
  },
  earPiercing: {
    weekdays: SAMSKARA_WEEKDAYS,
    tithis: new Set([1, 2, 3, 5, 6, 7, 8, 10, 11, 12, 13, 15]),
    stars: new Set([0, 4, 6, 7, 12, 13, 16, 21, 22, 26]),
    signs: new Set([1, 6, 8, 11]),
    period: 'daylight',
    allows: ({ month, chaturmas }) => !['Chaitra', 'Pausha'].includes(month) && !chaturmas,
  },
  firstFeeding: {
    weekdays: SAMSKARA_WEEKDAYS,
    tithis: SAMSKARA_TITHIS,
    stars: new Set([0, 4, 6, 7, 11, 12, 13, 14, 16, 21, 22, 23]),
    signs: new Set([1, 2, 3, 4, 5, 6, 8, 9, 10]),
    period: 'daylight',
  },
  firstHaircut: {
    weekdays: SAMSKARA_WEEKDAYS,
    tithis: SAMSKARA_TITHIS,
    stars: new Set([0, 4, 6, 7, 12, 13, 21, 22, 26]),
    signs: new Set([1, 2, 3, 5, 6, 9, 11]),
    period: 'beforeNoon',
    shuklaOnly: true,
    uttarayana: true,
    formalSeason: true,
  },
  sacredThread: {
    weekdays: new Set([3, 4, 5]),
    tithis: new Set([2, 3, 5, 8, 10, 13]),
    stars: new Set([0, 3, 4, 6, 7, 9, 11, 12, 14, 16, 20, 21, 25, 26]),
    signs: new Set([0, 1, 2, 3, 4, 10, 11]),
    period: 'beforeNoon',
    shuklaOnly: true,
    uttarayana: true,
    formalSeason: true,
  },
}
const EXCLUDED_YOGAS = new Set(['Vishkambha', 'Atiganda', 'Shula', 'Ganda', 'Vyaghata', 'Vajra', 'Vyatipata', 'Parigha', 'Vaidhriti'])
const DURMUHURTHAM_DAY = [[14], [9, 12], [4], [8], [6, 12], [4, 9], [1, 2]]
const VARJYAM_STARTS = [
  [50], [24], [30], [40], [14], [21], [30], [20], [32], [30], [20], [18], [21], [20],
  [14], [14], [10], [14], [20, 56], [24], [20], [10], [10], [18], [16], [24], [30],
]

const eclipticLongitude = (body, time) => Astronomy.Ecliptic(Astronomy.GeoVector(body, new Date(time), true)).elon
const solarSign = time => Math.floor(toSiderealLongitude(eclipticLongitude('Sun', time), new Date(time)) / 30)
const angularDifference = (a, b) => ((a - b + 540) % 360) - 180
const pada = time => Math.floor(getMoonSiderealLongitude(new Date(time)) * 108 / 360)
const karanaIndex = time => Math.floor(Astronomy.MoonPhase(new Date(time)) / 6)

function planetsClear(time) {
  const sun = eclipticLongitude('Sun', time)
  if (Math.abs(angularDifference(eclipticLongitude('Jupiter', time), sun)) < 11) return false
  const venus = eclipticLongitude('Venus', time)
  const direct = angularDifference(
    eclipticLongitude('Venus', time + 6 * 60 * MINUTE),
    eclipticLongitude('Venus', time - 6 * 60 * MINUTE),
  ) >= 0
  return Math.abs(angularDifference(venus, sun)) >= (direct ? 10 : 8)
}

export function teluguLagnaAt(time, { lat, lon }) {
  const date = new Date(time)
  const theta = (Astronomy.SiderealTime(date) * 15 + lon) * RAD
  const latitude = lat * RAD
  const zenith = [Math.cos(latitude) * Math.cos(theta), Math.cos(latitude) * Math.sin(theta), Math.sin(latitude)]
  const skyTime = Astronomy.MakeTime(date)
  const eclipticZenith = Astronomy.RotateVector(
    Astronomy.Rotation_EQD_ECT(skyTime), new Astronomy.Vector(...zenith, skyTime),
  )
  // The eastward intersection of the ecliptic and local horizon is pole × zenith.
  const longitude = Math.atan2(eclipticZenith.x, -eclipticZenith.y) / RAD
  return Math.floor(toSiderealLongitude(longitude, date) / 30)
}

// Track one state at a time so closely spaced transitions in different
// quantities cannot hide one another. The step is below a full sign/pada/etc.
// Bisection locates the first millisecond of the next state.
function transitions(start, end, step, stateAt) {
  const changes = [{ at: start, value: stateAt(start) }]
  for (let before = start; before < end;) {
    const after = Math.min(before + step, end)
    const old = changes.at(-1).value
    const next = stateAt(after)
    if (next !== old) {
      let low = before
      let high = after
      while (high - low > 1) {
        const mid = Math.floor((low + high) / 2)
        if (stateAt(mid) === old) low = mid
        else high = mid
      }
      changes.push({ at: high, value: next })
    }
    before = after
  }
  return changes
}

function lunarMonths(start, end) {
  const first = Astronomy.SearchMoonPhase(0, new Date(start), -35)
  if (!first) throw new Error('Unable to find the first Muhurat lunation')
  const changes = []
  let opening = +first.date
  while (opening < end) {
    const closing = Astronomy.SearchMoonPhase(0, new Date(opening + DAY_MS), 35)
    if (!closing) throw new Error('Unable to find the next Muhurat lunation')
    const midpoint = Math.floor((opening + +closing.date) / 2)
    // Ask for both names for this lunation. The tithi track selects the
    // applicable label at the full-moon boundary.
    const labels = getLunarMonthLabels(new Date(midpoint), 'Krishna Paksha')
    if (!labels.amavasyant || !labels.purnimant) throw new Error('Unable to name the Muhurat lunation')
    changes.push({ at: opening, value: labels })
    opening = +closing.date
  }
  return changes
}

function varjyamRanges(padas) {
  const starChanges = padas.slice(1).filter(({ value }) => value % 4 === 0)
  return starChanges.slice(0, -1).flatMap(({ at, value }, index) => {
    const ghati = (starChanges[index + 1].at - at) / 60
    return VARJYAM_STARTS[value / 4].map(offset => [at + ghati * offset, at + ghati * (offset + 4)])
  })
}

function dailyExclusions(sunrise, sunset, nextSunrise, weekday) {
  const { rahuKaal, yamagandam } = getDailyTimingRanges(sunrise, sunset, weekday)
  const daySlot = (sunset - sunrise) / 15
  const durmuhurtham = DURMUHURTHAM_DAY[weekday].map(slot => [sunrise + (slot - 1) * daySlot, sunrise + slot * daySlot])
  const ranges = [rahuKaal, yamagandam, ...durmuhurtham]
  if (weekday === 2) {
    const nightSlot = (nextSunrise - sunset) / 15
    ranges.push([sunset + 6 * nightSlot, sunset + 7 * nightSlot])
  }
  return ranges
}

function prepareCelestialCalendar() {
  // Padding supplies complete nakshatras for Varjyam and the last sunrise day.
  const start = YEAR_START - 2 * DAY_MS
  const end = YEAR_END + 3 * DAY_MS
  const padas = transitions(start, end, 60 * MINUTE, pada)
  return {
    varjyam: varjyamRanges(padas),
    karanas: transitions(start, end, 120 * MINUTE, karanaIndex),
    padas,
    yogas: transitions(start, end, 120 * MINUTE, time => getYogaAtTime(new Date(time))),
    months: lunarMonths(start, end),
    solar: transitions(start, end, 6 * 60 * MINUTE, solarSign),
    combustion: transitions(start, end, 6 * 60 * MINUTE, planetsClear),
  }
}

function isChaturmas(month, tithi) {
  return (month === 'Ashadha' && tithi >= 10) ||
    ['Shravana', 'Bhadrapada', 'Ashwin'].includes(month) ||
    (month === 'Kartika' && tithi < 10)
}

function matchesCeremony(rules, state, purnimanta) {
  const star = Math.floor(state.padas / 4)
  const tithi = Math.floor(state.karanas / 2)
  const month = purnimanta && tithi >= 15 ? state.months.purnimant : state.months.amavasyant
  const karana = getKaranaFromPhase(state.karanas * 6 + 3)
  const eligibleTithis = tithi >= 15 && rules.krishnaTithis ? rules.krishnaTithis : rules.tithis
  if (month.startsWith('Adhik ') || (rules.months && !rules.months.has(month)) ||
    tithi === 29 || karana === 'Vishti' || EXCLUDED_YOGAS.has(state.yogas) || !eligibleTithis.has(tithi % 15 + 1) ||
    !rules.stars.has(star) || (rules.signs && !rules.signs.has(state.lagna))) return false
  if (rules.formalSeason && (!state.combustion || state.solar === 8)) return false
  if (rules.shuklaOnly && tithi >= 15) return false
  if (rules.uttarayana && state.solar >= 3 && state.solar < 9) return false
  return !rules.allows || rules.allows({
    month, tithi, star, quarter: state.padas % 4, solar: state.solar, planetsClear: state.combustion,
    chaturmas: isChaturmas(state.months.amavasyant, tithi),
  })
}

function buildCityCalendar(location, celestial, ceremonyRules, { purnimanta, getRegionalDate }) {
  const { varjyam, ...tracks } = celestial
  const observer = [location.lat, location.lon, INDIA_OFFSET_MINUTES]
  const dates = Object.fromEntries(Object.keys(ceremonyRules).map(ceremony => [ceremony, []]))
  let sunrise = +getSunriseForDate(new Date(YEAR_START), ...observer)
  for (let day = YEAR_START; day < YEAR_END; day += DAY_MS) {
    const date = new Date(day)
    const end = +getSunriseForDate(new Date(day + DAY_MS), ...observer)
    const sunset = +getSunsetForDate(date, ...observer)
    const regionalDate = getRegionalDate?.(date, location)
    if (getRegionalDate && !regionalDate) throw new Error(`Unable to calculate regional Muhurat date for ${indianDateKey(date)}`)
    const noon = (sunrise + sunset) / 2
    const endOfMadhyahna = sunrise + (sunset - sunrise) * 3 / 5
    const periodEnd = { beforeNoon: noon, throughMadhyahna: endOfMadhyahna, daylight: sunset }
    const weekday = new Date(day + 12 * 60 * MINUTE).getUTCDay()
    const lagna = transitions(sunrise, end, 20 * MINUTE, time => teluguLagnaAt(time, location))
    const excluded = [...dailyExclusions(sunrise, sunset, end, weekday), ...varjyam.filter(([a, b]) => a < end && b > sunrise)]
    const dailyTracks = Object.fromEntries(Object.entries({ ...tracks, lagna }).map(([key, points]) => [
      key, [points.findLast(({ at }) => at <= sunrise), ...points.filter(({ at }) => at > sunrise && at < end)],
    ]))
    const boundaries = [...new Set([sunrise, end, ...Object.values(periodEnd), ...excluded.flat(),
      ...Object.values(dailyTracks).flat().map(({ at }) => at)])]
      .filter(at => at >= sunrise && at <= end).sort((a, b) => a - b)

    const clearIntervals = []
    for (let i = 1; i < boundaries.length; i++) {
      const start = boundaries[i - 1], finish = boundaries[i]
      const mid = (start + finish) / 2
      if (excluded.some(([a, b]) => a <= mid && mid < b)) continue
      const state = Object.fromEntries(Object.entries(dailyTracks).map(([key, points]) =>
        [key, points.findLast(({ at }) => at <= mid).value]))
      clearIntervals.push({ start, finish, state })
    }
    for (const [ceremony, rules] of Object.entries(ceremonyRules)) {
      if (!rules.weekdays.has(weekday) || (rules.allowsDate && !rules.allowsDate(regionalDate))) continue
      const ranges = []
      const latest = periodEnd[rules.period] ?? end
      for (const { start, finish, state } of clearIntervals) {
        if (finish > latest || !matchesCeremony(rules, state, purnimanta)) continue
        if (ranges.at(-1)?.[1] === start) ranges.at(-1)[1] = finish
        else ranges.push([start, finish])
      }
      const windows = ranges.map(([start, finish]) => [Math.ceil(start - day), Math.floor(finish - day)])
        .filter(([start, finish]) => finish - start >= 15 * MINUTE)
      if (windows.length) dates[ceremony].push([indianDateKey(date), windows])
    }
    sunrise = end
  }
  return dates
}

export function calculateMuhurat2027(locations, ceremonyRules, options = {}) {
  const celestial = prepareCelestialCalendar()
  return Object.fromEntries(Object.entries(locations).map(([city, location]) =>
    [city, buildCityCalendar(location, celestial, ceremonyRules, options)]))
}

export function calculateTeluguMuhurat2027() {
  return calculateMuhurat2027(teluguMuhuratLocations, TELUGU_RULES)
}
