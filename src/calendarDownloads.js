import { APP_PATHS } from './appRoutes.js'

export const CALENDAR_DOWNLOAD_YEAR = 2027
export const CALENDAR_DOWNLOAD_TITLE = '2027 Calendar free download'
export const CALENDAR_DOWNLOAD_DESCRIPTION = 'Download a free 2027 Hindu calendar with sunrise Tithi, major festivals, vrats, and eclipses. Choose an interactive digital PDF or a high-quality printable PDF for the full year or just the month you need.'
export const DIGITAL_MONTH_PROMPT = 'Select a month to open its calendar.'
export const CALENDAR_DOWNLOAD_ANCHOR = 'calendar-downloads'
export const CALENDAR_SHARE_URL = 'https://chandrapanchang.app' + APP_PATHS.calendar + '#' + CALENDAR_DOWNLOAD_ANCHOR
export const CALENDAR_SHARE_TEXT = 'Make 2027 yours with a free Hindu calendar from Chandra Panchang. Pick your calendar type, go Light or Dark, and choose an interactive Digital PDF or a print-ready version. Download the whole year or just the month you need.'

export const PDF_SYSTEMS = {
  solar: 'Solar',
  amavasyant: 'Lunar · Amavasyant',
  purnimant: 'Lunar · Purnimant',
}

export const PDF_EDITIONS = {
  en: { label: 'English', locale: 'en-IN' },
  ta: { label: 'தமிழ் (Tamil)', locale: 'ta-IN', system: 'solar', file: 'Tamil-Solar' },
  te: { label: 'తెలుగు (Telugu)', locale: 'te-IN', system: 'amavasyant', file: 'Telugu-Amavasyant' },
  hi: { label: 'हिन्दी (Hindi)', locale: 'hi-IN', system: 'purnimant', file: 'Hindi-Purnimant' },
}

export const MONTH_NAMES = Array.from({ length: 12 }, (_, month) =>
  new Date(Date.UTC(CALENDAR_DOWNLOAD_YEAR, month, 1)).toLocaleDateString('en-IN', { month: 'long', timeZone: 'UTC' }))

const assetPath = '/downloads/calendar-2027/'
const providerFile = (name, theme, format) => 'Chandra-Panchang-2027-' + name
  + (theme === 'dark' ? '-Dark' : '') + (format === 'digital' ? '-Digital' : '') + '.pdf'

export function standardCalendarPath(language, theme, format) {
  const edition = PDF_EDITIONS[language]
  return edition?.file ? assetPath + providerFile(edition.file, theme, format) : null
}

export function calendarSourcePath({ language, theme, location, system, format }) {
  return standardCalendarPath(language, theme, format)
    ?? (location?.name === 'Bengaluru' && location.lat === 12.9716 && location.lon === 77.5946 && system === 'amavasyant'
      ? assetPath + providerFile('Bengaluru-Amavasyant', theme, format)
      : null)
}

export function calendarDownloadName({ language, theme, location, system, month, format }) {
  const name = PDF_EDITIONS[language].file ?? [location.name, system[0].toUpperCase() + system.slice(1)].join('-')
  const period = month === null ? '' : '-' + MONTH_NAMES[month]
  return providerFile(name + period, theme, format)
}
