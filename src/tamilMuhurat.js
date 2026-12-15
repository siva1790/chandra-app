import { cities } from './cities.js'
import { getTamilSolarDate } from './tamilSolarCalendar.js'
import { calculateMuhurat2027 } from './teluguMuhurat.js'
import { multiTraditionMuhuratLocations } from './muhuratLocations.js'

export const tamilMuhuratLocations = {
  ...Object.fromEntries([
    ...cities.filter(({ name }) => name === 'Chennai' || name === 'Coimbatore'),
    { name: 'Madurai', lat: 9.9252, lon: 78.1198 },
  ].map(({ name, lat, lon }) => [name, { lat, lon }])),
  ...multiTraditionMuhuratLocations,
}

// The Tamil solar date follows the local sunset ingress convention.
const CLOSED_MONTHS = new Set(['Aadi', 'Purattasi', 'Margazhi'])
const KARI_NAAL = {
  Chithirai: [6, 15], Vaikasi: [7, 16, 17], Aani: [1, 6], Aadi: [2, 10, 20],
  Avani: [2, 9, 28], Purattasi: [16, 29], Aippasi: [6, 20], Karthigai: [1, 10, 17],
  Margazhi: [6, 9, 11], Thai: [1, 2, 3, 11, 17], Maasi: [15, 16, 17], Panguni: [6, 15, 19],
}

function allowsFormalDate({ month, day }) {
  return !CLOSED_MONTHS.has(month) && day !== 1 && !KARI_NAAL[month].includes(day)
}

// These are Tamil planning rules. Tithis are one-based and stars and
// rising signs are zero-based. See docs/chennai-muhurat-verification.md.
const WEEKDAYS = new Set([1, 3, 4, 5])
const GOOD_TITHIS = new Set([2, 3, 5, 7, 10, 11, 13])
const EARLY_THEIPIRAI = new Set([2, 3, 5])
const LEARNING_STARS = new Set([0, 4, 6, 7, 12, 13, 14, 16, 21, 22, 23, 26])
const planetsClear = state => state.planetsClear

const TAMIL_RULES = {
  marriage: {
    weekdays: new Set([0, 1, 3, 4, 5]),
    tithis: GOOD_TITHIS,
    krishnaTithis: EARLY_THEIPIRAI,
    stars: new Set([3, 4, 9, 11, 12, 14, 16, 18, 20, 25, 26]),
    signs: new Set([1, 2, 3, 5, 6, 8, 11]),
    period: 'daylight',
    allowsDate: allowsFormalDate,
    allows: planetsClear,
  },
  housewarming: {
    weekdays: WEEKDAYS,
    tithis: new Set([2, 3, 5, 7, 10, 11, 12, 13, 15]),
    krishnaTithis: EARLY_THEIPIRAI,
    stars: new Set([3, 4, 11, 12, 13, 16, 20, 21, 25, 26]),
    signs: new Set([1, 4, 7, 10]),
    allowsDate: allowsFormalDate,
    allows: planetsClear,
  },
  naming: {
    weekdays: WEEKDAYS,
    tithis: new Set([1, ...GOOD_TITHIS]),
    stars: new Set([0, 3, 4, 6, 7, 12, 13, 14, 16, 21, 22, 23, 26]),
    period: 'daylight',
  },
  firstLetters: {
    weekdays: new Set([0, 3, 4, 5]),
    tithis: new Set([2, 3, 5, 6, 10, 11, 12]),
    stars: LEARNING_STARS,
    period: 'throughMadhyahna',
  },
  earPiercing: {
    weekdays: WEEKDAYS,
    tithis: new Set([1, 2, 3, 5, 6, 7, 10, 11, 12, 13]),
    stars: LEARNING_STARS,
    signs: new Set([1, 6, 8, 11]),
    period: 'beforeNoon',
    allows: planetsClear,
  },
  firstFeeding: {
    weekdays: WEEKDAYS,
    tithis: new Set([2, 3, 5, 7, 10, 13, 15]),
    stars: new Set([0, 3, 4, 6, 7, 11, 12, 13, 14, 16, 20, 21, 22, 23, 25, 26]),
    period: 'daylight',
  },
  firstHaircut: {
    weekdays: WEEKDAYS,
    tithis: GOOD_TITHIS,
    stars: new Set([0, 4, 6, 7, 12, 13, 14, 17, 21, 22, 23, 26]),
    period: 'beforeNoon',
    uttarayana: true,
    allows: planetsClear,
  },
  sacredThread: {
    weekdays: WEEKDAYS,
    tithis: new Set([2, 3, 5, 10, 11, 12]),
    stars: new Set([0, 3, 4, 5, 6, 7, 8, 10, 11, 12, 13, 14, 16, 18, 19, 20, 21, 22, 23, 24, 25, 26]),
    period: 'beforeNoon',
    shuklaOnly: true,
    uttarayana: true,
    allows: planetsClear,
  },
}

export function calculateTamilMuhurat2027() {
  return calculateMuhurat2027(tamilMuhuratLocations, TAMIL_RULES, { getRegionalDate: getTamilSolarDate })
}
