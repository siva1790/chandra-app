import { createHoliResolver } from '../functions/holi.mjs'
import * as Astronomy from 'astronomy-engine'
import { toSiderealLongitude } from './ayanamsha.js'
import { startOfCivilDay } from './civilDate.js'
import {
  getMasaForDate,
  getMoonPhaseAngle,
  getSunriseForDate,
  getSunsetForDate,
  getTithiFromAngle,
} from './moonUtils.js'

const DAY_MS = 24 * 60 * 60 * 1000
const HOUR_MS = 60 * 60 * 1000

const festival = (id, name, emoji, description, rule) => ({
  id,
  name,
  emoji,
  description,
  type: 'major',
  ...rule,
})

// Rules are intentionally data, not dated rows. Most Hindu festivals are not
// chosen by sunrise tithi alone, so each rule declares the ritual window that
// matters for that observance.
export const ANNUAL_FESTIVALS = [
  festival('makar-sankranti-pongal', 'Makar Sankranti / Pongal', '\uD83E\uDE81', "Sun's transition into Capricorn - harvest festival", {
    kind: 'solarIngress',
    sunLon: 270,
  }),

  festival('ugadi-gudi-padwa', 'Ugadi / Gudi Padwa', '\uD83C\uDF8A', 'Hindu New Year - celebrated across South and West India', {
    masa: 'Chaitra',
    paksha: 'Shukla',
    tithi: 1,
    window: 'day',
    firstOccurrence: true,
  }),
  festival('chaitra-navratri-begins', 'Chaitra Navratri Begins', '\uD83E\uDE94', 'Ghatasthapana, first day of spring Navratri', {
    masa: 'Chaitra',
    paksha: 'Shukla',
    tithi: 1,
    window: 'day',
    firstOccurrence: true,
  }),
  festival('ram-navami', 'Ram Navami', '\uD83C\uDFF9', 'Birthday of Lord Rama', {
    masa: 'Chaitra',
    paksha: 'Shukla',
    tithi: 9,
    window: 'madhyahna',
  }),
  festival('mahavir-jayanti', 'Mahavir Jayanti', '\uD83D\uDE4F', 'Birthday of Lord Mahavir, founder of Jainism', {
    masa: 'Chaitra',
    paksha: 'Shukla',
    tithi: 13,
    window: 'sunrise',
  }),
  festival('hanuman-jayanti', 'Hanuman Jayanti', '\uD83D\uDE4F', 'Birthday of Lord Hanuman', {
    masa: 'Chaitra',
    paksha: 'Shukla',
    tithi: 15,
    window: 'sunrise',
  }),

  festival('akshaya-tritiya', 'Akshaya Tritiya', '\u2728', 'Most auspicious day - gold, new beginnings, weddings', {
    masa: 'Vaishakha',
    paksha: 'Shukla',
    tithi: 3,
    window: 'sunrise',
    suppressDuplicateWithinDays: 45,
  }),
  festival('buddha-purnima', 'Buddha Purnima', '\u2638\uFE0F', 'Birthday of Gautama Buddha - Vaishakha Purnima', {
    masa: 'Vaishakha',
    paksha: 'Shukla',
    tithi: 15,
    window: 'sunrise',
  }),

  festival('vat-savitri-vrat', 'Vat Savitri Vrat', '\uD83C\uDF33', "Married women fast for husband's longevity - Jyeshtha Amavasya", {
    amantaMasa: 'Vaishakha',
    purnimantaMasa: 'Jyeshtha',
    paksha: 'Krishna',
    tithi: 15,
    window: 'sunrise',
    suppressDuplicateWithinDays: 45,
  }),
  festival('vat-purnima-vrat', 'Vat Purnima Vrat', '\uD83C\uDF33', "Married women fast for husband's longevity - Jyeshtha Purnima", {
    masa: 'Jyeshtha',
    paksha: 'Shukla',
    tithi: 15,
    window: 'sunrise',
    adhikaName: 'Adhik Vat Purnima Vrat',
    adhikaDescription: "Adhik Jyeshtha Purnima - married women fast for husband's longevity",
  }),

  festival('guru-purnima', 'Guru Purnima', '\uD83D\uDE4F', 'Honouring spiritual teachers - Ashadha Purnima', {
    masa: 'Ashadha',
    paksha: 'Shukla',
    tithi: 15,
    window: 'sunrise',
  }),

  festival('nag-panchami', 'Nag Panchami', '\uD83D\uDC0D', 'Worship of serpent deities', {
    masa: 'Shravana',
    paksha: 'Shukla',
    tithi: 5,
    window: 'sunrise',
  }),
  festival('raksha-bandhan', 'Raksha Bandhan', '\uD83E\uDEA2', 'Bond of protection between siblings - Shravana Purnima', {
    masa: 'Shravana',
    paksha: 'Shukla',
    tithi: 15,
    window: 'sunrise',
  }),

  festival('janmashtami', 'Janmashtami', '\uD83E\uDD9A', 'Birthday of Lord Krishna', {
    masa: 'Shravana',
    paksha: 'Krishna',
    tithi: 8,
    window: 'nishita',
  }),
  festival('ganesh-chaturthi', 'Ganesh Chaturthi', '\uD83D\uDC18', '10-day festival celebrating Lord Ganesha', {
    masa: 'Bhadrapada',
    paksha: 'Shukla',
    tithi: 4,
    window: 'madhyahna',
  }),

  festival('sharad-navratri-begins', 'Sharad Navratri Begins', '\uD83E\uDE94', 'Nine nights of Goddess Durga worship', {
    masa: 'Ashwin',
    paksha: 'Shukla',
    tithi: 1,
    window: 'sunrise',
  }),
  festival('maha-navami', 'Maha Navami', '\uD83E\uDE94', 'Ninth night of Sharad Navratri - Durga Puja culmination', {
    masa: 'Ashwin',
    paksha: 'Shukla',
    tithi: 9,
    window: 'sunrise',
  }),
  festival('dussehra-vijayadashami', 'Dussehra (Vijayadashami)', '\uD83C\uDFF9', 'Victory of Lord Rama over Ravana', {
    masa: 'Ashwin',
    paksha: 'Shukla',
    tithi: 10,
    window: 'aparahna',
    firstOccurrence: true,
  }),
  festival('sharad-purnima', 'Sharad Purnima', '\uD83C\uDF15', 'Full moon of autumn - Kojagari Purnima', {
    masa: 'Ashwin',
    paksha: 'Shukla',
    tithi: 15,
    window: 'moonrise',
  }),

  festival('karwa-chauth', 'Karwa Chauth', '\uD83C\uDF19', "Fasting by married women for husband's long life", {
    amantaMasa: 'Ashwin',
    purnimantaMasa: 'Kartika',
    paksha: 'Krishna',
    tithi: 4,
    window: 'moonrise',
  }),
  festival('dhanteras', 'Dhanteras', '\uD83D\uDCB0', 'Festival of wealth - buy gold and silver', {
    amantaMasa: 'Ashwin',
    purnimantaMasa: 'Kartika',
    paksha: 'Krishna',
    tithi: 13,
    window: 'pradoshOrSunrise',
    firstOccurrence: true,
  }),
  festival('naraka-chaturdashi', 'Naraka Chaturdashi', '\uD83E\uDE94', 'Choti Diwali - day before Diwali', {
    amantaMasa: 'Ashwin',
    purnimantaMasa: 'Kartika',
    paksha: 'Krishna',
    tithi: 14,
    window: 'sunrise',
  }),
  festival('diwali-deepavali', 'Diwali (Deepavali)', '\uD83E\uDE94', 'Festival of lights - Lakshmi Puja during Pradosh Kaal', {
    amantaMasa: 'Ashwin',
    purnimantaMasa: 'Kartika',
    paksha: 'Krishna',
    tithi: 15,
    window: 'pradoshOrSunrise',
    firstOccurrence: true,
  }),
  festival('govardhan-puja', 'Govardhan Puja', '\uD83D\uDC04', 'Lord Krishna lifting Govardhan hill', {
    masa: 'Kartika',
    paksha: 'Shukla',
    tithi: 1,
    window: 'sunrise',
    preferFirstAfter: { paksha: 'Krishna', tithi: 15 },
  }),
  festival('bhai-dooj', 'Bhai Dooj', '\uD83D\uDC6B', 'Celebration of brother-sister bond', {
    masa: 'Kartika',
    paksha: 'Shukla',
    tithi: 2,
    window: 'sunrise',
  }),
  festival('chhath-puja', 'Chhath Puja', '\uD83C\uDF05', 'Sun god worship - sacred bathing and offerings', {
    masa: 'Kartika',
    paksha: 'Shukla',
    tithi: 6,
    window: 'sunrise',
  }),
  festival('dev-diwali-kartik-purnima', 'Dev Diwali / Kartik Purnima', '\uD83E\uDE94', 'Kartik full moon - lamps lit on riverbanks; Guru Nanak Jayanti', {
    masa: 'Kartika',
    paksha: 'Shukla',
    tithi: 15,
    window: 'moonrise',
  }),

  festival('vasant-panchami', 'Vasant Panchami', '\uD83D\uDCDA', 'Worship of Goddess Saraswati - first day of spring', {
    masa: 'Magha',
    paksha: 'Shukla',
    tithi: 5,
    window: 'sunrise',
  }),
  festival('maha-shivaratri', 'Maha Shivaratri', '\uD83D\uDD49\uFE0F', 'Great night of Lord Shiva', {
    masa: 'Magha',
    paksha: 'Krishna',
    tithi: 14,
    window: 'nishita',
  }),

  festival('holika-dahan', 'Holika Dahan', '\uD83D\uDD25', 'Bonfire night - burning of evil', {
    kind: 'holi', dayOffset: 0,
  }),
  festival('holi', 'Holi', '\uD83C\uDFA8', 'Festival of colours - morning after Holika Dahan', {
    kind: 'holi', dayOffset: 1,
  }),
]

export const MONTHLY_FESTIVALS = [
  { name: 'Ekadashi', paksha: 'Shukla', tithi: 11, emoji: '\uD83D\uDE4F', type: 'observance', description: 'Fasting day dedicated to Lord Vishnu' },
  { name: 'Ekadashi', paksha: 'Krishna', tithi: 11, emoji: '\uD83D\uDE4F', type: 'observance', description: 'Fasting day dedicated to Lord Vishnu' },
  { name: 'Purnima', paksha: 'Shukla', tithi: 15, emoji: '\uD83C\uDF15', type: 'observance', description: 'Full moon - auspicious for prayers and rituals' },
  { name: 'Amavasya', paksha: 'Krishna', tithi: 15, emoji: '\uD83C\uDF11', type: 'observance', description: 'New moon - day for ancestral offerings (Pitru Tarpan)' },
  { name: 'Pradosh Vrat', paksha: 'Shukla', tithi: 13, emoji: '\uD83D\uDD49\uFE0F', type: 'observance', description: 'Fasting dedicated to Lord Shiva' },
  { name: 'Pradosh Vrat', paksha: 'Krishna', tithi: 13, emoji: '\uD83D\uDD49\uFE0F', type: 'observance', description: 'Fasting dedicated to Lord Shiva' },
  { name: 'Sankashti Chaturthi', paksha: 'Krishna', tithi: 4, emoji: '\uD83D\uDC18', type: 'observance', description: 'Ganesha fast for removal of obstacles' },
  { name: 'Masik Shivaratri', paksha: 'Krishna', tithi: 14, emoji: '\uD83D\uDD49\uFE0F', type: 'observance', description: 'Monthly night of Lord Shiva' },
  { name: 'Kalashtami', paksha: 'Krishna', tithi: 8, emoji: '\u2694\uFE0F', type: 'observance', description: 'Dedicated to Lord Bhairava / Goddess Durga' },
]

const atStartOfDay = startOfCivilDay

const addMs = (date, ms) => new Date(date.getTime() + ms)

const tithiAt = (date) => getTithiFromAngle(getMoonPhaseAngle(date))

const sunSiderealLongitude = (date) => {
  const sunPos = Astronomy.GeoVector('Sun', date, true)
  const sunEcl = Astronomy.Ecliptic(sunPos)
  return toSiderealLongitude(sunEcl.elon, date)
}

const crossedLongitude = (prevLon, nextLon, targetLon) => {
  const prev = (prevLon - targetLon + 360) % 360
  const next = (nextLon - targetLon + 360) % 360
  return prev > next
}

export const findSolarIngressTime = (start, end, targetLon, longitudeAt = sunSiderealLongitude) => {
  const startLongitude = longitudeAt(start)
  if (!crossedLongitude(startLongitude, longitudeAt(end), targetLon)) {
    return null
  }

  let low = start.getTime()
  let high = end.getTime()
  for (let i = 0; i < 40; i++) {
    const mid = new Date((low + high) / 2)
    if (crossedLongitude(startLongitude, longitudeAt(mid), targetLon)) {
      high = mid.getTime()
    } else {
      low = mid.getTime()
    }
  }
  return new Date(high)
}

const isSolarIngressObservedOnDate = (date, festival, lat, lon, offset) => {
  const start = atStartOfDay(date, offset)
  const end = addMs(start, DAY_MS)
  const todayIngress = findSolarIngressTime(start, end, festival.sunLon)

  if (todayIngress) {
    if (typeof lat !== 'number' || typeof lon !== 'number') return true
    return todayIngress <= getSunsetForDate(start, lat, lon, offset)
  }

  if (typeof lat !== 'number' || typeof lon !== 'number') return false
  const previousStart = addMs(start, -DAY_MS)
  const previousIngress = findSolarIngressTime(previousStart, start, festival.sunLon)
  return previousIngress ? previousIngress > getSunsetForDate(previousStart, lat, lon, offset) : false
}

const getSolarFestivalsForDate = (date, lat, lon, offset, rules) => {
  return rules.filter(
    f => f.kind === 'solarIngress' && isSolarIngressObservedOnDate(date, f, lat, lon, offset)
  )
}

const getMoonriseForDate = (date, lat, lon, offset) => {
  try {
    if (typeof lat === 'number' && typeof lon === 'number') {
      const observer = new Astronomy.Observer(lat, lon, 0)
      const moonrise = Astronomy.SearchRiseSet('Moon', observer, +1, atStartOfDay(date, offset), 1)
      if (moonrise) return moonrise.date
    }
  } catch (_) {}
  const fallback = addMs(atStartOfDay(date, offset), 20 * HOUR_MS)
  return fallback
}

const getWindow = (date, window, lat, lon, offset) => {
  if (window === 'sunrise') return { sample: getSunriseForDate(date, lat, lon, offset) }
  if (window === 'moonrise') return { sample: getMoonriseForDate(date, lat, lon, offset) }
  const start = atStartOfDay(date, offset)
  const end = addMs(start, DAY_MS)
  if (window === 'day') return { start, end }
  if (window === 'nishita') return { start: addMs(end, -HOUR_MS), end: addMs(end, HOUR_MS) }
  const sunrise = getSunriseForDate(date, lat, lon, offset)
  const sunset = getSunsetForDate(date, lat, lon, offset)
  const noon = new Date((sunrise.getTime() + sunset.getTime()) / 2)

  switch (window) {
    case 'madhyahna':
      return { start: addMs(noon, -2 * HOUR_MS), end: addMs(noon, 2 * HOUR_MS) }
    case 'aparahna':
      return { start: addMs(noon, HOUR_MS), end: sunset }
    case 'pradosh':
      return { start: sunset, end: addMs(sunset, 2.4 * HOUR_MS) }
    case 'pradoshOrSunrise':
      return { fallbackSample: sunrise, start: sunset, end: addMs(sunset, 2.4 * HOUR_MS) }
    default:
      return { start, end }
  }
}

const tithiMatches = (tithi, rule) =>
  tithi.paksha === rule.paksha && tithi.adjustedNumber === rule.tithi

const ruleMatchesWindow = (date, rule, lat, lon, offset) => {
  const window = getWindow(date, rule.window || 'sunrise', lat, lon, offset)
  if (window.sample) {
    return tithiMatches(tithiAt(window.sample), rule) ? window.sample : null
  }

  let cursor = new Date(window.start)
  const step = 20 * 60 * 1000
  while (cursor <= window.end) {
    if (tithiMatches(tithiAt(cursor), rule)) return cursor
    cursor = addMs(cursor, step)
  }

  if (window.fallbackSample && tithiMatches(tithiAt(window.fallbackSample), rule)) {
    return window.fallbackSample
  }

  return null
}

const nextMasa = (masa) => {
  const masaNames = [
    'Chaitra', 'Vaishakha', 'Jyeshtha', 'Ashadha',
    'Shravana', 'Bhadrapada', 'Ashwin', 'Kartika',
    'Margashirsha', 'Pausha', 'Magha', 'Phalguna',
  ]
  const index = masaNames.indexOf(masa)
  return index >= 0 ? masaNames[(index + 1) % masaNames.length] : masa
}

const previousMasa = (masa) => {
  const masaNames = [
    'Chaitra', 'Vaishakha', 'Jyeshtha', 'Ashadha',
    'Shravana', 'Bhadrapada', 'Ashwin', 'Kartika',
    'Margashirsha', 'Pausha', 'Magha', 'Phalguna',
  ]
  const index = masaNames.indexOf(masa)
  return index >= 0 ? masaNames[(index + masaNames.length - 1) % masaNames.length] : masa
}

const getCalendarMasaForRule = (sampleTime, calendarSystem) => {
  const amantaMasa = getMasaForDate(sampleTime)
  const tithi = tithiAt(sampleTime)
  const system = (calendarSystem || 'Amavasyant').toLowerCase()

  if (system === 'purnimant' && tithi.paksha === 'Krishna') {
    return nextMasa(amantaMasa)
  }

  return amantaMasa
}

const selectedMasaForRule = (rule, calendarSystem) => {
  if (rule.masa) return rule.masa
  const system = (calendarSystem || 'Amavasyant').toLowerCase()
  if (system === 'purnimant' && rule.purnimantaMasa) return rule.purnimantaMasa
  return rule.amantaMasa || rule.purnimantaMasa
}

const displayMasaForRule = (date, sampleTime, rule, calendarSystem) => {
  if (rule.masa) {
    const sample = sampleTime || date
    return getMasaForDate(sample) === rule.masa ||
      (rule.adhikaName && isAdhikaMasaDate(sample, rule.masa))
  }
  if (rule.amantaMasa || rule.purnimantaMasa) {
    const calendarMasa = getCalendarMasaForRule(sampleTime || date, calendarSystem)
    return calendarMasa === selectedMasaForRule(rule, calendarSystem)
  }
  return true
}

const hasEarlierMatchingDate = (date, rule, lat, lon, calendarSystem, daysBack, offset) => {
  for (let i = 1; i <= daysBack; i++) {
    const previous = addMs(atStartOfDay(date, offset), -i * DAY_MS)
    const sample = ruleMatchesWindow(previous, rule, lat, lon, offset)
    if (sample && displayMasaForRule(previous, sample, rule, calendarSystem)) return true
  }
  return false
}

const hadPreviousTithi = (date, rule, lat, lon, offset) => {
  if (!rule.preferFirstAfter) return true
  for (let i = 1; i <= 16; i++) {
    const previous = addMs(atStartOfDay(date, offset), -i * DAY_MS)
    const sample = ruleMatchesWindow(previous, {
      ...rule,
      paksha: rule.preferFirstAfter.paksha,
      tithi: rule.preferFirstAfter.tithi,
      window: 'day',
    }, lat, lon, offset)
    if (sample) return true
  }
  return false
}

const searchMoonPhaseDate = (phase, start, days) => {
  try {
    return Astronomy.SearchMoonPhase(phase, start, days)?.date || null
  } catch (_) {
    return null
  }
}

const isAdhikaMasaDate = (sampleTime, masa) => {
  const currentMasa = getMasaForDate(sampleTime)
  const nextSearchStart = addMs(sampleTime, 2 * DAY_MS)
  const nextPurnima = searchMoonPhaseDate(180, nextSearchStart, 35)
  if (!nextPurnima) return false
  const nextPurnimaMasa = getMasaForDate(nextPurnima)

  return (
    (currentMasa === masa && nextPurnimaMasa === currentMasa) ||
    (currentMasa === previousMasa(masa) && nextPurnimaMasa === masa)
  )
}

const withComputedFestivalMetadata = (rule, sampleTime) => {
  if (rule.adhikaName && rule.masa && isAdhikaMasaDate(sampleTime, rule.masa)) {
    return {
      ...rule,
      name: rule.adhikaName,
      description: rule.adhikaDescription || rule.description,
      isAdhikaMasa: true,
    }
  }
  return rule
}

const holiOffset = createHoliResolver(Astronomy, sunSiderealLongitude, atStartOfDay, getSunriseForDate, getSunsetForDate)

const resolveAnnualFestivalForDate = (date, rule, lat, lon, calendarSystem, offset) => {
  if (rule.kind === 'solarIngress') return false
  if (rule.kind === 'holi') return holiOffset(date, lat, lon, offset) === rule.dayOffset ? rule : false
  const sample = ruleMatchesWindow(date, rule, lat, lon, offset)
  if (!sample) return false
  if (!displayMasaForRule(date, sample, rule, calendarSystem)) return false
  if (rule.firstOccurrence && hasEarlierMatchingDate(date, rule, lat, lon, calendarSystem, 2, offset)) return false
  if (
    rule.suppressDuplicateWithinDays &&
    hasEarlierMatchingDate(date, rule, lat, lon, calendarSystem, rule.suppressDuplicateWithinDays, offset)
  ) {
    return false
  }
  return hadPreviousTithi(date, rule, lat, lon, offset)
    ? withComputedFestivalMetadata(rule, sample)
    : false
}

const getObservancesForDate = (date, tithiNumber, paksha, lat, lon, offset) => {
  const sunrise = getWindow(date, 'sunrise', lat, lon, offset).sample
  const sunriseTithi = tithiAt(sunrise)
  const effectiveTithi = tithiNumber && paksha
    ? { adjustedNumber: tithiNumber, paksha }
    : sunriseTithi

  return MONTHLY_FESTIVALS.filter(
    f => f.tithi === effectiveTithi.adjustedNumber && f.paksha === effectiveTithi.paksha
  )
}

export const getFestivalsForDate = (date, tithiNumberOrOptions, pakshaArg) => {
  const options = typeof tithiNumberOrOptions === 'object' && tithiNumberOrOptions !== null
    ? tithiNumberOrOptions
    : {}
  const tithiNumber = typeof tithiNumberOrOptions === 'number'
    ? tithiNumberOrOptions
    : options.tithiNumber
  const paksha = typeof pakshaArg === 'string' ? pakshaArg : options.paksha
  const lat = options.lat
  const lon = options.lon
  const calendarSystem = options.calendarSystem
  const offset = options.utcOffsetMinutes
  const rules = options.annualRules ?? ANNUAL_FESTIVALS

  const solar = getSolarFestivalsForDate(date, lat, lon, offset, rules)
  const annual = rules
    .map(f => resolveAnnualFestivalForDate(date, f, lat, lon, calendarSystem, offset))
    .filter(Boolean)
  const major = [...solar, ...annual]
  const observances = major.length > 0 || options.includeObservances === false ? [] : getObservancesForDate(date, tithiNumber, paksha, lat, lon, offset)

  return [...major, ...observances]
}

export const getDatedFestivalsForDate = (_date) => []
export const getMonthlyFestivalsForTithi = (_tithi, _paksha) => []
export const festivals = MONTHLY_FESTIVALS
