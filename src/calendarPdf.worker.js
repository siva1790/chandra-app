import { extractCalendarPdfMonth, generateCalendarPdf } from './calendarPdf.js'
import lightFestival from './assets/calendar-pdf/light-festival.png?inline'
import lightEvent from './assets/calendar-pdf/light-eventstar.png?inline'
import lightEclipse from './assets/calendar-pdf/light-eclipse.png?inline'
import darkFestival from './assets/calendar-pdf/dark-festival.png?inline'
import darkEvent from './assets/calendar-pdf/dark-eventstar.png?inline'
import darkEclipse from './assets/calendar-pdf/dark-eclipse.png?inline'

const art = {
  light: { festival: lightFestival, event: lightEvent, eclipse: lightEclipse },
  dark: { festival: darkFestival, event: darkEvent, eclipse: darkEclipse },
}

async function loadImage(url) {
  if (url.startsWith('data:')) return url
  const response = await fetch(url)
  if (!response.ok) throw new Error('Calendar artwork unavailable')
  return response.arrayBuffer()
}

self.onmessage = async ({ data }) => {
  try {
    let bytes
    if (data.source) {
      const response = await fetch(data.source)
      if (!response.ok) throw new Error('Calendar file unavailable')
      bytes = await extractCalendarPdfMonth(await response.arrayBuffer(), data.month)
    } else {
      const images = await Promise.all(Object.entries(art[data.theme])
        .map(async ([kind, url]) => [kind, await loadImage(url)]))
      const logo = await loadImage('/icons/chandra-mark-topbar-96.png').catch(() => null)
      bytes = await generateCalendarPdf(data, { ...Object.fromEntries(images), logo })
    }
    self.postMessage({ bytes }, [bytes.buffer])
  } catch (error) {
    self.postMessage({ error: error.message })
  }
}
