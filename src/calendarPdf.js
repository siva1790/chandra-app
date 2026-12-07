import { PDFDocument, PDFString, StandardFonts, rgb } from 'pdf-lib'
import QRCode from 'qrcode'
import { CALENDAR_DOWNLOAD_YEAR, DIGITAL_MONTH_PROMPT, MONTH_NAMES, PDF_SYSTEMS } from './calendarDownloads.js'
import { calendarPdfMonth } from './calendarPdfData.js'
import { A4_HEIGHT, A4_WIDTH, CALENDAR_WEBSITE, calendarPdfLayout } from './calendarPdfLayout.js'

const english = {
  brand: 'Chandra Panchang', binding: 'Top binding', notes: 'Notes',
  yearTitle: '2027 Calendar', overview: 'Year at a glance',
  openMonth: DIGITAL_MONTH_PROMPT,
  overviewKey: 'Gold dates mark major festivals and vrats.',
  sunrise: 'Tithi at local sunrise', pakshaLegend: 'S / K  Shukla / Krishna Paksha',
  monthStart: 'Gold border · Calendar month begins',
  eclipseNote: 'Eclipse dates mark the global peak in IST. Visibility varies by location.',
  events: 'Festivals, vrats & eclipses', months: MONTH_NAMES,
  weekdays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  shortWeekdays: ['S', 'M', 'T', 'W', 'T', 'F', 'S'],
  paksha: ['S', 'K'],
  legend: ['Amavasya', 'Purnima', 'Festival', 'Event', 'Eclipse'],
  masa: (name) => name,
  tithi: (day) => day.phase === 'purnima' ? 'Purnima' : day.phase === 'amavasya' ? 'Amavasya' : day.tithi,
  event: (event) => event.name,
}

const rgbCache = new Map()
function pdfColor(hex) {
  if (!hex) return undefined
  if (!rgbCache.has(hex)) {
    const [r, g, b] = [1, 3, 5].map(start => Number.parseInt(hex.slice(start, start + 2), 16) / 255)
    rgbCache.set(hex, rgb(r, g, b))
  }
  return rgbCache.get(hex)
}

function outline(x, y, w, h, r) {
  const right = x + w
  const bottom = y + h
  return r
    ? 'M' + (x + r) + ' ' + y + 'H' + (right - r) + 'Q' + right + ' ' + y + ' ' + right + ' ' + (y + r) +
      'V' + (bottom - r) + 'Q' + right + ' ' + bottom + ' ' + (right - r) + ' ' + bottom +
      'H' + (x + r) + 'Q' + x + ' ' + bottom + ' ' + x + ' ' + (bottom - r) +
      'V' + (y + r) + 'Q' + x + ' ' + y + ' ' + (x + r) + ' ' + y + 'Z'
    : 'M' + x + ' ' + y + 'h' + w + 'v' + h + 'h' + -w + 'Z'
}

function createSurface(document, page, fonts, images) {
  const y = (value) => A4_HEIGHT - value
  function addLink(x, top, width, height, action) {
    const context = document.context
    page.node.addAnnot(context.register(context.obj({
      Type: 'Annot', Subtype: 'Link', Rect: [x, y(top + height), x + width, y(top)],
      Border: [0, 0, 0], ...action,
    })))
  }
  return {
    box(x, top, w, h, fill, radius, border) {
      if (!radius) {
        page.drawRectangle({ x, y: y(top + h), width: w, height: h, color: pdfColor(fill), borderColor: pdfColor(border), borderWidth: border ? .8 : 0 })
        return
      }
      page.drawSvgPath(outline(x, top, w, h, radius), {
        x: 0, y: A4_HEIGHT, color: pdfColor(fill), borderColor: pdfColor(border), borderWidth: border ? .85 : 0,
      })
    },
    text(value, x, top, size, color, align, bold, max) {
      const font = bold ? fonts.bold : fonts.normal
      const width = font.widthOfTextAtSize(value, size)
      const fitted = max && width > max ? size * max / width : size
      const fitWidth = font.widthOfTextAtSize(value, fitted)
      const left = x - (align === 'right' ? fitWidth : align === 'center' ? fitWidth / 2 : 0)
      page.drawText(value, { x: left, y: y(top), color: pdfColor(color), size: fitted, font })
    },
    line(x1, y1, x2, y2, color, thickness) {
      page.drawLine({ start: { x: x1, y: y(y1) }, end: { x: x2, y: y(y2) }, color: pdfColor(color), thickness })
    },
    circle(x, top, radius, color, filled, dashArray) {
      page.drawCircle({
        x, y: y(top), size: filled ? radius : radius - .38,
        color: filled ? pdfColor(color) : undefined,
        borderColor: filled ? undefined : pdfColor(color), borderWidth: filled ? 0 : .75,
        borderDashArray: dashArray,
      })
    },
    image(kind, x, top, size) {
      const image = images[kind]
      if (!image) return
      const height = size * image.height / image.width
      page.drawImage(image, { x: x - size / 2, y: y(top + height / 2), width: size, height })
    },
    tiles(rectangles, color) {
      page.drawSvgPath(rectangles.map(([x, top, w, h]) => outline(x, top, w, h, 0)).join(' '),
        { x: 0, y: A4_HEIGHT, color: pdfColor(color) })
    },
    link(x, top, width, height, url) {
      addLink(x, top, width, height, { A: { Type: 'Action', S: 'URI', URI: PDFString.of(url) } })
    },
    monthLink(x, top, width, height, index) {
      addLink(x, top, width, height, { Dest: [document.getPage(index).ref, 'Fit'] })
    },
  }
}

export async function generateCalendarPdf({ theme, month, location, system, format = 'print' }, pngs) {
  const document = await PDFDocument.create()
  const fonts = {
    normal: await document.embedFont(StandardFonts.Helvetica),
    bold: await document.embedFont(StandardFonts.HelveticaBold),
  }
  const images = Object.fromEntries(await Promise.all(Object.entries(pngs).filter(([, data]) => data)
    .map(async ([kind, data]) => [kind, await document.embedPng(data)])))
  const months = (month === null ? MONTH_NAMES.map((_, index) => index) : [month])
    .map(index => calendarPdfMonth(index, location, system))
  const pageCount = month === null ? 13 : 1
  const edition = [location.name, PDF_SYSTEMS[system], 'IST'].join(' · ')
  const qr = QRCode.create(CALENDAR_WEBSITE, { errorCorrectionLevel: 'M' }).modules
  document.setTitle(CALENDAR_DOWNLOAD_YEAR + ' Calendar | ' + edition)
  document.setAuthor('Chandra Panchang')
  const locale = { ...english, monthStart: system === 'solar'
    ? 'Gold border · Solar month begins'
    : 'Gold border · Lunar month begins' }
  const pages = Array.from({ length: pageCount }, () => document.addPage([A4_WIDTH, A4_HEIGHT]))
  for (const [index, page] of pages.entries()) {
    calendarPdfLayout(createSurface(document, page, fonts, images), {
      months, page: index + 1, pageCount, locale, edition, theme, qr, showSolarDay: system === 'solar', format,
    })
  }
  return document.save()
}

export async function extractCalendarPdfMonth(bytes, month) {
  const source = await PDFDocument.load(bytes)
  const document = await PDFDocument.create()
  const [page] = await document.copyPages(source, [month + 1])
  document.addPage(page)
  document.setTitle(MONTH_NAMES[month] + ' ' + CALENDAR_DOWNLOAD_YEAR + ' | Chandra Panchang')
  document.setAuthor('Chandra Panchang')
  return document.save()
}
