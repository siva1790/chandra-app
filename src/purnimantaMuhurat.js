import { calculateMuhurat2027 } from './teluguMuhurat.js'
import { cities } from './cities.js'
import { multiTraditionMuhuratLocations } from './muhuratLocations.js'

const supportedCities = new Set(['Ujjain', 'Delhi', 'Varanasi', 'Patna', 'Jaipur'])
export const purnimantaMuhuratLocations = {
  ...Object.fromEntries(
    cities.filter(({ name }) => supportedCities.has(name)).map(({ name, lat, lon }) => [name, { lat, lon }]),
  ),
  ...multiTraditionMuhuratLocations,
}

// North Indian planning rules for the supported cities. Month filters use Purnimanta names.
// Lunar days are one-based. Nakshatras and rising signs are zero-based.
const WEEKDAYS = new Set([1, 3, 4, 5])
const CEREMONY_TITHIS = new Set([2, 3, 5, 7, 10, 11, 13])
const EARLY_KRISHNA_TITHIS = new Set([2, 3, 5])

function formalSeason({ month, tithi, solar, planetsClear, chaturmas }) {
  const pitruPaksha = (month === 'Bhadrapada' && tithi === 14) || (month === 'Ashwin' && tithi >= 15)
  return planetsClear && !chaturmas && solar !== 8 && solar !== 11 && !pitruPaksha
}

const PURNIMANTA_RULES = {
  marriage: {
    weekdays: new Set([0, 1, 3, 4, 5, 6]),
    months: new Set(['Chaitra', 'Vaishakha', 'Jyeshtha', 'Ashadha', 'Kartika', 'Margashirsha', 'Pausha', 'Magha', 'Phalguna']),
    tithis: new Set([1, 2, 3, 5, 6, 7, 8, 10, 11, 12, 13, 15]),
    stars: new Set([3, 4, 9, 11, 12, 14, 16, 18, 20, 25, 26]),
    signs: new Set([1, 2, 3, 5, 6, 8, 11]),
    allows: state => formalSeason(state) && !(state.month === 'Phalguna' && state.tithi >= 7 && state.tithi < 15),
  },
  housewarming: {
    weekdays: WEEKDAYS,
    months: new Set(['Magha', 'Phalguna', 'Vaishakha', 'Jyeshtha', 'Kartika', 'Margashirsha']),
    tithis: new Set([2, 3, 5, 7, 10, 11, 12, 13, 15]),
    krishnaTithis: EARLY_KRISHNA_TITHIS,
    stars: new Set([3, 4, 11, 13, 16, 20, 25, 26]),
    signs: new Set([1, 4, 7, 10]),
    allows: formalSeason,
  },
  naming: {
    weekdays: WEEKDAYS,
    tithis: CEREMONY_TITHIS,
    stars: new Set([0, 3, 4, 6, 7, 11, 12, 13, 14, 16, 20, 21, 22, 23, 25, 26]),
    period: 'daylight',
  },
  firstLetters: {
    weekdays: new Set([0, 3, 4, 5]),
    tithis: new Set([2, 3, 5, 6, 10, 11, 12]),
    stars: new Set([0, 4, 6, 7, 12, 13, 14, 16, 21, 22, 23, 26]),
    period: 'throughMadhyahna',
  },
  earPiercing: {
    weekdays: WEEKDAYS,
    tithis: new Set([1, 2, 3, 5, 6, 7, 10, 11, 12, 13]),
    stars: new Set([0, 4, 6, 7, 12, 13, 14, 16, 21, 22, 23, 26]),
    signs: new Set([1, 6, 8, 11]),
    period: 'beforeNoon',
    allows: ({ planetsClear, chaturmas }) => planetsClear && !chaturmas,
  },
  firstFeeding: {
    weekdays: WEEKDAYS,
    tithis: new Set([2, 3, 5, 7, 10, 13, 15]),
    stars: new Set([0, 3, 4, 6, 7, 11, 12, 13, 14, 16, 20, 21, 22, 23, 25, 26]),
    period: 'daylight',
  },
  firstHaircut: {
    weekdays: WEEKDAYS,
    tithis: CEREMONY_TITHIS,
    stars: new Set([0, 4, 6, 7, 12, 13, 14, 17, 21, 22, 23, 26]),
    period: 'beforeNoon',
    uttarayana: true,
    allows: ({ planetsClear, chaturmas }) => planetsClear && !chaturmas,
  },
  sacredThread: {
    weekdays: WEEKDAYS,
    tithis: new Set([2, 3, 5, 10, 11, 12]),
    krishnaTithis: EARLY_KRISHNA_TITHIS,
    stars: new Set([0, 3, 4, 5, 6, 7, 8, 10, 11, 12, 13, 14, 16, 18, 19, 20, 21, 22, 23, 24, 25, 26]),
    period: 'beforeNoon',
    uttarayana: true,
    allows: ({ planetsClear, chaturmas }) => planetsClear && !chaturmas,
  },
}

export function calculatePurnimantaMuhurat2027() {
  return calculateMuhurat2027(purnimantaMuhuratLocations, PURNIMANTA_RULES, { purnimanta: true })
}
