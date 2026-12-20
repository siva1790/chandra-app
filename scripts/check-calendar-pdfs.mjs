import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { calendarSourcePath, CALENDAR_DOWNLOAD_YEAR as year } from '../src/calendarDownloads.js'
import { cities } from '../src/cities.js'
import { getCalendarEvents } from '../src/calendarEvents.js'
import { calendarPdfMonth } from '../src/calendarPdfData.js'
import { CALENDAR_WEBSITE } from '../src/calendarPdfLayout.js'

const manifest = new URL('./calendar-pdfs-' + year + '.json', import.meta.url)
const review = process.argv.includes('--record-reviewed')
const approved = review ? {} : JSON.parse(await readFile(manifest, 'utf8'))
const result = {}

// The translated regional editions include local observances beyond the app's
// regional catalogue. Preserve these reviewed dates explicitly, never infer
// an exception from a changed download. Entries are [month, day].
const editions = {
  en: { city: 'Bengaluru', system: 'amavasyant', omit: [[6, 19]] },
  hi: { city: 'Ujjain', system: 'purnimant' },
  ta: { city: 'Chennai', tradition: 'tamil', extra: [
    [1,14], [1,16], [2,13], [3,15], [5,9], [8,5], [8,13], [8,25], [9,29], [10,8],
  ] },
  te: { city: 'Hyderabad', tradition: 'telugu', extra: [
    [1,14], [1,15], [1,16], [2,13], [5,9], [5,31], [8,13], [8,25], [10,7], [10,8], [10,28],
  ] },
}

function eventData(month, location, { system, tradition }) {
  if (!tradition) return calendarPdfMonth(month, location, system).days
  return Array.from({ length: new Date(year, month + 1, 0).getDate() }, (_, index) => ({
    number: index + 1,
    events: getCalendarEvents(new Date(year, month, index + 1, 12), { ...location, calendarTradition: tradition }),
  }))
}

async function validate(bytes, file, digital, language, months) {
  const task = getDocument({ data: new Uint8Array(bytes), verbosity: 0, isEvalSupported: false })
  try {
    const doc = await task.promise
    assert.equal(doc.numPages, 13, file)
    for (let i = 0; i <= 12; i++) {
      const page = await doc.getPage(i + 1)
      const label = file + ' page ' + (i + 1)
      const links = await page.getAnnotations()
      if (!digital) assert.equal(links.length, 0, label)
      else {
        assert.ok(links.some(a => a.url === CALENDAR_WEBSITE), label + ' website')
        if (!i) {
          const targets = await Promise.all(links.filter(a => a.dest).map(a => doc.getPageIndex(a.dest[0])))
          assert.deepEqual(targets.sort((a,b) => a-b), Array.from({ length: 12 }, (_, n) => n + 1), label)
        }
      }
      if (!i) continue
      // The event ledger has a separate two-digit date column on all four A4 templates.
      const { items } = await page.getTextContent()
      const dates = items.filter(t => Math.abs(t.transform?.[4] - 568) < 1 && /^\d{2}$/.test(t.str))
      assert.deepEqual(dates.map(t => Number(t.str)), months[i-1], label + ' event dates')
      if (i === 3 && year === 2027 && language !== 'ta') {
        const holi = { en: 'Holi', hi: 'होली', te: 'హోలీ' }[language]
        const entries = dates.map(t => [t.str, items.slice(items.indexOf(t)+1, items.indexOf(t)+8)
          .filter(a => Math.abs(a.transform?.[5] - t.transform[5]) < 1).map(a => a.str).join('').trim()])
        assert.ok(entries.some(([d, name]) => d === '22' && name.startsWith(holi)), label + ' Holi')
        if (language !== 'te') assert.ok(entries.some(([d, name]) => d === '21' &&
          name.includes(language === 'en' ? 'Holika Dahan' : 'दहन')), label + ' Holika Dahan')
      }
      page.cleanup()
    }
  } finally {
    await task.destroy()
  }
}

for (const [language, edition] of Object.entries(editions)) {
  const location = cities.find(c => c.name === edition.city)
  assert.ok(location)
  const snapshot = result[language] = { events: [], files: {} }
  const months = Array.from({ length: 12 }, (_, m) => {
    const days = eventData(m, location, edition)
    // Include names and IDs so edits on dates that already have events are caught.
    const events = days.flatMap(d => d.events.map(e => [d.number, e.id, e.name, e.kind ?? e.type]))
    const signature = createHash('sha256').update(JSON.stringify(events)).digest('hex')
    snapshot.events.push(signature)
    if (!review) assert.equal(signature, approved[language].events[m],
      edition.city + ' month ' + (m+1) + ' festival data changed. Review and regenerate affected PDFs.')
    const dates = new Set(events.map(e => e[0]))
    for (const [month, d] of edition.extra ?? []) if (month === m+1) dates.add(d)
    // The reviewed Bengaluru edition prints Vat Purnima once on June 18.
    for (const [month, d] of edition.omit ?? []) if (month === m+1) {
      assert.deepEqual(days[d-1].events.map(e => e.id), ['vat-purnima-vrat'])
      assert.ok(days[d-2].events.some(e => e.id === 'vat-purnima-vrat'))
      dates.delete(d)
    }
    return [...dates].sort((a,b) => a-b)
  })
  for (const theme of ['light', 'dark']) for (const format of ['print', 'digital']) {
    const file = calendarSourcePath({ language, theme, format, location, system: edition.system })
    const bytes = await readFile(new URL('../public' + file, import.meta.url))
    await validate(bytes, file, format === 'digital', language, months)
    const hash = createHash('sha256').update(bytes).digest('hex')
    snapshot.files[file] = hash
    if (!review) assert.equal(hash, approved[language].files[file], file + ' differs from reviewed PDF')
  }
  console.log('Checked ' + edition.city + ' · ' + year + ' · 4 PDFs')
}
if (review) await writeFile(manifest, JSON.stringify(result, null, 2) + '\n')
