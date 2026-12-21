import { mkdir, readFile, writeFile } from 'node:fs/promises'
import articles from '../src/learnArticles.json' with { type: 'json' }
import { LEARN_PATHS, APP_PATHS, festivalArticlePath } from '../src/appRoutes.js'
import { getCalendarDay } from '../src/calendarDay.js'
import { getCalendarEvents } from '../src/calendarEvents.js'
import { formatIndiaTime, getCityPanchang } from '../src/cityPanchang.js'
import { indianDateKey, indianDayFromPicker, pickerDateFromKey } from '../src/civilDate.js'
import { LEARN_PATH } from '../src/publicLearn.js'
import { getPublicPanchangCity } from '../src/publicPanchangCities.js'
import { CALENDAR_DOWNLOAD_ANCHOR, CALENDAR_DOWNLOAD_DESCRIPTION, CALENDAR_DOWNLOAD_TITLE, standardCalendarPath } from '../src/calendarDownloads.js'
import { filterMuhurat, formatMuhuratDate, formatMuhuratTime, MUHURAT_CEREMONIES, MUHURAT_TRADITION, MUHURAT_YEARS } from '../src/muhurat.js'

const site = 'https://chandrapanchang.app'
const pages = {
  panchang: {
    title: 'Daily Panchang, Tithi & Moon Timings | Chandra',
    heading: 'Daily Panchang',
    description: 'Check Tithi, Nakshatra, Yoga, Karana, sunrise, moonrise and Rahu Kaal in IST for your Indian city.',
  },
  calendar: {
    title: '2027 Calendar Free Download & Daily Hindu Panchang | Chandra',
    heading: 'Hindu Calendar',
    description: CALENDAR_DOWNLOAD_DESCRIPTION,
  },
  events: {
    title: 'Hindu Festivals, Vrats & Eclipses | Chandra Events',
    heading: 'Hindu Festivals, Vrats & Eclipses',
    description: 'Find dates for Hindu festivals, Ekadashi, Pradosh Vrat, new and full moons, and eclipses in Chandra’s monthly Events view.',
  },
  learn: {
    title: 'Learn Panchang Terms | Chandra',
    heading: 'A Gentle Guide To Panchang Terms',
    description: 'Explore Tithi, Nakshatra, daily timings and the calendar traditions used in Chandra.',
  },
  muhurat: {
    title: 'Muhurat Calendar & Ceremony Times | Chandra',
    heading: 'Muhurat (Muhurtam)',
    description: 'Find calculated Telugu Amavasyant, North Indian Purnimanta and Tamil Solar dates and times for marriage, housewarming and six other Hindu ceremonies.',
  },
}

const escape = (value) => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char])
const time = (key, label) => `<time datetime="${key}">${escape(label)}</time>`

function festivalName(event) {
  const path = festivalArticlePath(event)
  return path ? `<a href="${path}">${escape(event.name)}</a>` : escape(event.name)
}

function renderPanchang(dateKey, settings) {
  const events = getCalendarEvents(pickerDateFromKey(dateKey), settings)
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
    <dl>${values.map(([name, value]) => `<dt>${name}</dt><dd>${escape(value)}</dd>`).join('')}</dl>
    ${events.map(festivalName).join(' · ')}`
}

function renderCalendar(days, month, settings) {
  return `<h2>${escape(month)} · Bengaluru</h2>
    <p>Amavasyant month names and Tithi at local sunrise.</p>
    <table><thead><tr><th scope="col">Date</th><th scope="col">Hindu month</th><th scope="col">Tithi</th><th scope="col">Events</th></tr></thead>
    <tbody>${days.map(date => {
      const { regionalMonth, tithi, events } = getCalendarDay(date, settings)
      const key = indianDateKey(indianDayFromPicker(date))
      return `<tr><th scope="row">${time(key, date.getDate())}</th><td>${escape(regionalMonth.name ?? 'Unavailable')}</td><td>${escape(`${tithi.paksha} ${tithi.name}`)}</td><td>${events.map(festivalName).join(' · ')}</td></tr>`
    }).join('')}</tbody></table>`
}

function renderCalendarDownloads() {
  const languages = [['ta', 'Tamil Solar'], ['te', 'Telugu Amavasyant'], ['hi', 'Hindi Purnimant']]
  const links = languages.map(([language, name]) => {
    const light = standardCalendarPath(language, 'light')
    const dark = standardCalendarPath(language, 'dark')
    return `<li>${name} · <a href="${light}" download>Light PDF</a> · <a href="${dark}" download>Dark PDF</a></li>`
  }).join('')
  return `<section id="${CALENDAR_DOWNLOAD_ANCHOR}" aria-labelledby="calendar-download-title">
    <h2 id="calendar-download-title">${CALENDAR_DOWNLOAD_TITLE}</h2>
    <p>${CALENDAR_DOWNLOAD_DESCRIPTION}</p>
    <ul>${links}</ul>
  </section>`
}

function renderEvents(days, month, settings) {
  const entries = days.flatMap(date => getCalendarEvents(date, settings))
  return `<h2>${escape(month)} · Bengaluru</h2>
    <p>Shared festivals and observances. Dates are in IST.</p>
    <ul>${entries.map(event => `<li>${time(event.dateKey, event.dateKey)} · ${festivalName(event)}</li>`).join('')}</ul>`
}

function renderMuhurat() {
  const year = MUHURAT_YEARS.at(-1)
  const entries = filterMuhurat({ city: 'Hyderabad', start: `${year}-01-01`, end: `${year}-12-31` })
  return `<h2>Hyderabad · ${escape(MUHURAT_TRADITION)} · ${year}</h2>
    <p>Full 2027 Hyderabad ceremony windows in IST. Chandra calculates all eight ceremonies using Telugu Amavasyant planning rules.</p>
    <ul>${[...entries].map(([date, ceremonies]) => `<li>${time(date, formatMuhuratDate(date))}
      <ul>${ceremonies.map(({ id, times, source }) => `<li>${escape(MUHURAT_CEREMONIES[id].join(' · '))} ·
        ${escape(times.map(slot => formatMuhuratTime(date, slot)).join(', '))}
        · ${source.url ? `<a href="${escape(source.url)}">${escape(source.name)}</a>` : escape(source.name)}</li>`).join('')}</ul></li>`).join('')}</ul>`
}

function renderSnapshot(screen, body) {
  const menu = [
    ['panchang', 'Panchang'],
    ['calendar', 'Calendar'],
    ['events', 'Events'],
    ['muhurat', 'Muhurat'],
    ['learn', 'Learn'],
  ].map(([id, label]) =>
    `<a href="${APP_PATHS[id]}"${screen === id ? ' aria-current="page"' : ''}>${label}</a>`,
  ).join(' · ')
  if (screen === 'learn') {
    return `<main><nav class="p-4 text-center text-chandra-gold" aria-label="Main navigation">${menu}</nav>${body}</main>`
  }
  return `<main class="panchang-page">
    <nav aria-label="Main navigation">${menu} · <a href="${LEARN_PATH}">Learn Panchang basics</a></nav>
    <h1>${pages[screen].heading}</h1>
    ${body}
    <p>This is a build-time snapshot. Enable JavaScript to update the date or change the city and calendar tradition.</p>
  </main>`
}

export async function prerenderAppPages(dateKey, renderLearn) {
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
    panchang: renderPanchang(dateKey, settings),
    calendar: renderCalendar(days, month, settings) + renderCalendarDownloads(),
    events: renderEvents(days, month, settings),
    muhurat: renderMuhurat(),
  }
  for (const [screen, path] of [...Object.entries(APP_PATHS), ...LEARN_PATHS.map(path => ['learn', path])]) {
    const article = articles.find(a => '/learn/' + a.slug === path)
    const { title, description } = article
      ? { title: article.title + ' – Dates, Stories and Traditions | Chandra', description: article.summary }
      : path === '/learn/festivals'
        ? { title: 'Indian Festivals and Events | Chandra', description: 'Explore upcoming festival dates, stories, rituals and regional celebrations across India.' }
        : pages[screen]
    const url = site + path
    const snapshot = renderSnapshot(screen, screen === 'learn'
      ? renderLearn(path, dateKey, { ...settings, city: 'Bengaluru' })
      : snapshots[screen])
    // React replaces the readable guide with its interactive version on mount.
    const markup = screen === 'learn'
      ? `<div id="root">${snapshot}</div>`
      : `<div id="root"></div>\n    <noscript>${snapshot}</noscript>`
    const html = template
      .replace(/<title>[^<]*<\/title>/, `<title>${escape(title)}</title>`)
      .replace(/(rel="canonical" href=")[^"]*/, `$1${url}`)
      .replace(/(property="og:url" content=")[^"]*/, `$1${url}`)
      .replace(/((?:property="og:title"|name="twitter:title") content=")[^"]*/g, `$1${escape(title)}`)
      .replace(/((?:name="description"|property="og:description"|name="twitter:description") content=")[^"]*/g, `$1${escape(description)}`)
      .replace('<div id="root"></div>', () => markup)
    const directory = new URL(`../dist${path}/`, import.meta.url)
    await mkdir(directory, { recursive: true })
    await writeFile(new URL('index.html', directory), html)
    // Keep the installed app's launch URL and its legacy fragments usable.
    if (screen === 'panchang') await writeFile(rootFile, html)
  }
}
