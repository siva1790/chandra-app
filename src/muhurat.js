import { INDIA_TIME_ZONE, indianDateKey } from './civilDate.js'
import { formatEventDate, formatEventRange, formatEventTime } from './timeFormatting.js'
import { TELUGU_MUHURAT_2027 } from './teluguMuhurat2027.js'
import { PURNIMANTA_MUHURAT_2027 } from './purnimantaMuhurat2027.js'
import { TAMIL_MUHURAT_2027 } from './tamilMuhurat2027.js'

export const MUHURAT_TRADITION = 'Telugu Amavasyant'
export const MUHURAT_TRADITIONS = {
  telugu: MUHURAT_TRADITION, purnimanta: 'North Indian Purnimanta', tamil: 'Tamil Solar',
}
export const MUHURAT_YEARS = [2026, 2027]
export const MUHURAT_DEFAULT_CITY = 'Hyderabad'
const annualCalendars = { telugu: TELUGU_MUHURAT_2027, purnimanta: PURNIMANTA_MUHURAT_2027, tamil: TAMIL_MUHURAT_2027 }
const preferredTraditions = new Map([
  ['Chennai', 'tamil'], ['Coimbatore', 'tamil'], ['Madurai', 'tamil'],
  ['Delhi', 'purnimanta'], ['Jaipur', 'purnimanta'], ['Patna', 'purnimanta'],
  ['Ujjain', 'purnimanta'], ['Varanasi', 'purnimanta'],
])
export const MUHURAT_CITIES = [...new Set(Object.values(annualCalendars).flatMap(Object.keys))].sort()
export const getMuhuratTraditionForCity = city =>
  preferredTraditions.get(city) ??
  Object.keys(annualCalendars).find(tradition => Object.hasOwn(annualCalendars[tradition], city)) ?? 'telugu'
export const getMuhuratCitiesForTradition = tradition => Object.keys(annualCalendars[tradition] ?? {})
export const getMuhuratTraditionLabel = (tradition, city) =>
  tradition === 'purnimanta' && Object.hasOwn(PURNIMANTA_MUHURAT_2027, city)
    ? `${city} Purnimanta`
    : MUHURAT_TRADITIONS[tradition]
export const MUHURAT_CEREMONIES = {
  marriage: ['Marriage', 'Vivaham'],
  naming: ['Naming ceremony', 'Namakaranam'],
  housewarming: ['Housewarming', 'Griha Pravesham'],
  firstLetters: ['First letters', 'Aksharabhyasam / Vidyarambham'],
  earPiercing: ['Ear piercing', 'Karnavedha'],
  firstFeeding: ['First feeding', 'Annaprashanam'],
  firstHaircut: ['First haircut', 'Mundan / Chudakarana / Chaulam'],
  sacredThread: ['Sacred thread', 'Upanayanam'],
}

const manaPandit = ceremony => ({
  name: 'Mana Pandit · Telugu Panchangam',
  url: 'https://www.manapandit.com/en/muhurtham/' + ceremony,
})
const exampleSources = {
  marriage: manaPandit('marriage'),
  housewarming: manaPandit('gruhapravesam'),
  naming: manaPandit('namakaranam'),
  firstLetters: manaPandit('aksharabhyasam'),
  firstFeeding: manaPandit('annaprasana'),
}

// Selected published examples for the local preview. A single time is a
// published moment. Hours 24+ encode the following civil date in IST.
const hyderabadExamples = [
  ['2026-12-11', 'marriage', ['13:18', '14:52']],
  ['2026-12-11', 'housewarming', ['13:18', '16:58', '19:19']],
  ['2026-12-11', 'naming', ['13:18', '14:52', '16:58']],
  ['2026-12-11', 'firstLetters', ['13:18', '14:52']],
  ['2026-12-11', 'firstFeeding', ['13:18', '14:52', '16:58']],
  ['2026-12-14', 'marriage', ['16:46']],
  ['2026-12-30', 'firstFeeding', ['10:45']],
]
const toInstant = (date, clock) => {
  const midnight = Date.parse(date + 'T00:00:00+05:30')
  if (typeof clock === 'number') return new Date(midnight + clock)
  const [hours, minutes] = clock.split(':').map(Number)
  return new Date(midnight + (hours * 60 + minutes) * 60000)
}

export const hasMuhuratExamples = (city, tradition) => city === 'Hyderabad' && tradition === 'telugu'

const records = Object.fromEntries(Object.entries(annualCalendars).map(([tradition, calendar]) => {
  return [tradition, Object.fromEntries(Object.entries(calendar).map(([city, ceremonies]) => {
    const source = { name: `Chandra · ${getMuhuratTraditionLabel(tradition, city)} planning rules`, calculated: true }
    const dates = Object.keys(MUHURAT_CEREMONIES).flatMap(id => ceremonies[id].map(
      ([date, times]) => [date, id, times, source],
    ))
    if (hasMuhuratExamples(city, tradition)) dates.push(...hyderabadExamples.map(
      ([date, id, times]) => [date, id, times, exampleSources[id]],
    ))
    return [city, dates.sort(([a], [b]) => a.localeCompare(b))]
  }))]
}))

export function getMuhuratCoverage({ city, tradition = 'telugu', start, end }) {
  const first = '2027-01-01'
  const last = '2027-12-31'
  if (!getMuhuratCitiesForTradition(tradition).includes(city) || start > last) return 'unavailable'
  if (end < first) return hasMuhuratExamples(city, tradition) ? 'examples' : 'unavailable'
  return start >= first && end <= last ? 'annual' : 'partial'
}
export function filterMuhurat({ city, tradition = 'telugu', ceremony = 'all', start, end }) {
  const byDate = new Map()
  const byCity = Object.hasOwn(records, tradition) ? records[tradition] : {}
  for (const [date, id, times, source] of Object.hasOwn(byCity, city) ? byCity[city] : []) {
    if (date < start || date > end || (ceremony !== 'all' && ceremony !== id)) continue
    if (!byDate.has(date)) byDate.set(date, [])
    byDate.get(date).push({
      id,
      source,
      times: times.map(time => Array.isArray(time)
        ? { start: toInstant(date, time[0]), end: toInstant(date, time[1]) }
        : { start: toInstant(date, time) }),
    })
  }
  return byDate
}

export const formatMuhuratDate = date => new Intl.DateTimeFormat('en-IN', {
  timeZone: INDIA_TIME_ZONE, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
}).format(toInstant(date, '12:00'))

export function formatMuhuratTime(date, { start, end }) {
  if (end && indianDateKey(start) !== indianDateKey(end)) return formatEventRange(start, end)
  const label = end ? formatEventRange(start, end) : formatEventTime(start)
  return indianDateKey(start) === date ? label : `${label}, ${formatEventDate(start)}`
}
