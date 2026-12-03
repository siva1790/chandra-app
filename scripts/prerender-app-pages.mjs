import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { APP_PATHS } from '../src/appRoutes.js'
import { getCalendarDay } from '../src/calendarDay.js'
import { getCalendarEvents } from '../src/calendarEvents.js'
import { formatIndiaTime, getCityPanchang } from '../src/cityPanchang.js'
import { indianDateKey, indianDayFromPicker, pickerDateFromKey } from '../src/civilDate.js'
import { LEARN_PATH } from '../src/publicLearn.js'
import { getPublicPanchangCity } from '../src/publicPanchangCities.js'

const site = 'https://chandrapanchang.app'
const pages = {
  panchang: {
    title: 'Daily Panchang, Tithi & Moon Timings | Chandra',
    heading: 'Daily Panchang',
    description: 'Check Tithi, Nakshatra, Yoga, Karana, sunrise, moonrise and Rahu Kaal in IST for your Indian city.',
  },
  calendar: {
    title: 'Hindu Calendar, Daily Tithi & Regional Months | Chandra',
    heading: 'Hindu Calendar',
    description: 'Browse daily Tithis and Hindu month dates. Explore Tamil Solar, Telugu Amavasyant and Ujjain Purnimant calendars.',
  },
  events: {
    title: 'Hindu Festivals, Vrats & Eclipses | Chandra Events',
    heading: 'Hindu Festivals, Vrats & Eclipses',
    description: 'Find dates for Hindu festivals, Ekadashi, Pradosh Vrat, new and full moons, and eclipses in Chandra’s monthly Events view.',
  },
}

const escape = (value) => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char])
const time = (key, label) => `<time datetime="${key}">${escape(label)}</time>`

function renderPanchang(dateKey) {
  const day = getCityPanchang('bengaluru', dateKey)
  const values = [
    ['Tithi', `${day.tithi} · ${day.paksha}`],
    ['Nakshatra', day.nakshatra],
    ['Yoga', day.yoga],
    ['Karana', day.karana],
    ['Vara', day.vara],
    ['Sunrise', formatIndiaTime(day.sunrise)],
    ['Moonrise', day.moonrise ? formatIndiaTime(day.moonrise) : 'No moonrise on this date'],
    ['Rahu Kaal', `${formatIndiaTime(day.rahuStart)}–${formatIndiaTime(day.rahuEnd)}`],
  ]
  return `<h2>Bengaluru · ${time(dateKey, day.dateLabel)}</h2>
    <p>Pancha Anga at local sunrise. Times are in IST.</p>
    <dl>${values.map(([name, value]) => `<dt>${name}</dt><dd>${escape(value)}</dd>`).join('')}</dl>`
}

function renderCalendar(days, month, settings) {
  return `<h2>${escape(month)} · Bengaluru</h2>
    <p>Amavasyant month names and Tithi at local sunrise.</p>
    <table><thead><tr><th scope="col">Date</th><th scope="col">Hindu month</th><th scope="col">Tithi</th></tr></thead>
    <tbody>${days.map(date => {
      const { regionalMonth, tithi } = getCalendarDay(date, settings, false)
      const key = indianDateKey(indianDayFromPicker(date))
      return `<tr><th scope="row">${time(key, date.getDate())}</th><td>${escape(regionalMonth.name ?? 'Unavailable')}</td><td>${escape(`${tithi.paksha} ${tithi.name}`)}</td></tr>`
    }).join('')}</tbody></table>`
}

function renderEvents(days, month, settings) {
  const entries = days.flatMap(date => getCalendarEvents(date, settings))
  return `<h2>${escape(month)} · Bengaluru</h2>
    <p>Shared festivals and observances. Dates are in IST.</p>
    <ul>${entries.map(event => `<li>${time(event.dateKey, event.dateKey)} · ${escape(event.name)}</li>`).join('')}</ul>`
}

function renderPage(screen, body) {
  const menu = [
    ['panchang', 'Panchang'],
    ['calendar', 'Calendar'],
    ['events', 'Events'],
  ].map(([id, label]) =>
    `<a href="${APP_PATHS[id]}"${screen === id ? ' aria-current="page"' : ''}>${label}</a>`,
  ).join(' · ')
  return `<main class="panchang-page">
    <nav aria-label="Main navigation">${menu} · <a href="${LEARN_PATH}">Learn Panchang basics</a></nav>
    <h1>${pages[screen].heading}</h1>
    ${body}
    <noscript><p>This is a build-time snapshot. Enable JavaScript to update the date or change the city and calendar tradition.</p></noscript>
  </main>`
}

export async function prerenderAppPages(dateKey) {
  const rootFile = new URL('../dist/index.html', import.meta.url)
  const template = await readFile(rootFile, 'utf8')
  const date = pickerDateFromKey(dateKey)
  const year = date.getFullYear()
  const monthIndex = date.getMonth()
  const month = date.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
  const days = Array.from({ length: new Date(year, monthIndex + 1, 0).getDate() }, (_, index) =>
    new Date(year, monthIndex, index + 1, 12))
  const settings = { ...getPublicPanchangCity('bengaluru'), calendarSystem: 'Amavasyant', calendarTradition: null }
  const snapshots = {
    panchang: renderPanchang(dateKey),
    calendar: renderCalendar(days, month, settings),
    events: renderEvents(days, month, settings),
  }
  for (const [screen, path] of Object.entries(APP_PATHS)) {
    const { title, description } = pages[screen]
    const url = site + path
    const html = template
      .replace(/<title>[^<]*<\/title>/, `<title>${escape(title)}</title>`)
      .replace(/(rel="canonical" href=")[^"]*/, `$1${url}`)
      .replace(/(property="og:url" content=")[^"]*/, `$1${url}`)
      .replace(/((?:property="og:title"|name="twitter:title") content=")[^"]*/g, `$1${escape(title)}`)
      .replace(/((?:name="description"|property="og:description"|name="twitter:description") content=")[^"]*/g, `$1${escape(description)}`)
      .replace('<div id="root"></div>', () => `<div id="root">${renderPage(screen, snapshots[screen])}</div>`)
    const directory = new URL(`../dist${path}/`, import.meta.url)
    await mkdir(directory, { recursive: true })
    await writeFile(new URL('index.html', directory), html)
    // Keep the installed app's launch URL and its legacy fragments usable.
    if (screen === 'panchang') await writeFile(rootFile, html)
  }
}
