import { CALENDAR_DOWNLOAD_YEAR } from './calendarDownloads.js'

export const A4_WIDTH = 841.8898
export const A4_HEIGHT = 595.2756
export const CALENDAR_WEBSITE = 'https://chandrapanchang.app/'
export const PDF_LAYOUT_SCALE = 0.925

export const PDF_COLORS = {
  light: {
    paper: '#FFFFFF', panel: '#E9EDF3', day: '#FFFFFF', weekend: '#FAFCFC', empty: '#F2F4F8',
    text: '#1D2639', muted: '#414C60', line: '#CCD4E0', gold: '#896315', tint: '#F6EDD5',
    borderGold: '#A47418', blue: '#2B6B99', red: '#AB464B', green: '#2D744F',
    qr: '#74540D', note: '#FFFFFF', noteText: '#1D2639', noteLine: '#ACC4DC',
  },
  dark: {
    paper: '#0B1020', panel: '#151B2F', day: '#1D263C', weekend: '#182036', empty: '#101728',
    text: '#F5F7FA', muted: '#B5BDD1', line: '#3C4762', gold: '#DDBB6A', tint: '#373044',
    borderGold: '#CDA955', blue: '#77B9F1', red: '#EE8585', green: '#80D0AE',
    qr: '#EBC979', note: '#101728', noteText: '#F5F7FA', noteLine: '#3C4762',
  },
}

const phases = ['amavasya', 'purnima']
const eventKinds = ['festival', 'event', 'eclipse']

export function calendarPdfLayout(surface, { months, page, pageCount, locale, edition, theme, qr, showSolarDay, noteColors, format = 'print' }) {
  const c = { ...PDF_COLORS[theme], ...noteColors }
  const W = A4_WIDTH
  const H = A4_HEIGHT
  const print = format === 'print'
  const scale = print ? PDF_LAYOUT_SCALE : 0.97
  const offset = (W - W * scale) / 2
  const top = print ? H - H * scale : (H - H * scale) / 2
  const px = (x) => offset + x * scale
  const py = (y) => top + y * scale
  const box = (x, y, w, h, color, radius = 0, border) =>
    surface.box(px(x), py(y), w * scale, h * scale, color, radius * scale, border)
  const text = (value, x, y, size, color = c.text, align = 'left', bold = false, max) =>
    surface.text(value, px(x), py(y), size * scale, color, align, bold, max && max * scale)
  const rule = (x, y, right, ink = c.line) =>
    surface.line(px(x), py(y), px(right), py(y), ink, .5)
  const icon = (kind, x, y) => {
    if (phases.includes(kind)) {
      surface.circle(px(x), py(y), 3.5 * scale, c.blue, kind === 'purnima')
    } else {
      if (kind === 'event') surface.circle(px(x), py(y), 3.5 * scale, c.gold, false)
      surface.image(kind, px(x), py(y), (kind === 'event' ? 4.3 : 7) * scale)
    }
  }

  surface.box(0, 0, W, H, c.paper, 0)
  if (print) {
    for (const x of [W / 2 - 40 * 72 / 25.4, W / 2 + 40 * 72 / 25.4]) {
      const y = 8.5 * 72 / 25.4
      surface.circle(x, y, 6.9, c.muted, false, [1.8, 1.8])
      surface.line(x - 2.2, y, x + 2.2, y, c.muted, .6)
      surface.line(x, y - 2.2, x, y + 2.2, c.muted, .6)
    }
    surface.text(locale.binding, W / 2, 26.5, 7.8, c.muted, 'center')
  }
  surface.image('logo', px(41), py(38), 26 * scale)
  text(locale.brand, 62, 42, 13, c.text, 'left', true)
  text(edition, W - 30, 42, 11, c.muted, 'right')
  rule(30, 58, W - 30)

  function notes(x, y, w) {
    box(x, y, w, 62, c.note, 9, c.noteLine)
    text(locale.notes, x + 9, y + 14, 10, c.noteText, 'left', true)
    for (const dy of [25, 39, 53]) rule(x + 9, y + dy, x + w - 9, c.noteLine)
  }

  function footer() {
    rule(30, 505, W - 30)
    const side = 22 * 72 / 25.4
    const x = W - side - 30
    const y = 512
    const step = side / (qr.size + 8)
    // Draw contiguous runs as single paths to keep module edges aligned at print resolution.
    const runs = []
    for (let row = 0; row < qr.size; row++) {
      let start = -1
      for (let col = 0; col <= qr.size; col++) {
        const dark = col < qr.size && qr.get(row, col)
        if (dark && start < 0) start = col
        if (!dark && start >= 0) {
          runs.push([px(x + (start + 4) * step), py(y + (row + 4) * step), (col - start) * step * scale, step * scale])
          start = -1
        }
      }
    }
    surface.tiles(runs, c.qr)
    text('chandrapanchang.app', x + side / 2, 585, 7.4, c.muted, 'center')
    text(String(page).padStart(2, '0') + ' / ' + pageCount, x - 23, 583, 8.6, c.muted, 'right')
    if (!print) surface.link?.(px(x - 8), py(y), (side + 16) * scale, 76 * scale, CALENDAR_WEBSITE)
  }

  function overview() {
    text(locale.yearTitle, 30, 104, 33, c.text, 'left', true)
    text(locale.overview, W - 30, 103, 13, c.gold, 'right')
    if (!print) text(locale.openMonth, W - 30, 116, 9.2, c.muted, 'right')
    const cardW = (W - 90) / 4
    for (const [index, month] of months.entries()) {
      const x = 30 + index % 4 * (cardW + 10)
      const y = 122 + Math.floor(index / 4) * 120
      const colW = (cardW - 26) / 7
      box(x, y, cardW, 112, c.panel, 9)
      if (!print) surface.monthLink(px(x), py(y), cardW * scale, 112 * scale, index + 1)
      text(locale.months[index], x + 13, y + 20, 12, c.text, 'left', true)
      for (const [column, day] of locale.shortWeekdays.entries()) {
        text(day, x + 13 + (column + .5) * colW, y + 36, 7.5, column === 0 || column === 6 ? c.green : c.muted, 'center')
      }
      rule(x + 13, y + 41, x + cardW - 13)
      for (const day of month.days) {
        const slot = month.weekday + day.number - 1
        const cx = x + 13 + (slot % 7 + .5) * colW
        const cy = y + 52 + Math.floor(slot / 7) * 10.8
        const festival = day.events.some(event => event.kind === 'festival')
        if (festival) box(cx - 8, cy - 8, 16, 11, c.tint, 3)
        text(String(day.number), cx, cy, 8.3, festival ? c.gold : c.text, 'center', festival)
      }
    }
    text(locale.overviewKey, 30, 494, 9.2, c.muted)
    footer()
    text(locale.sunrise, 30, 533, 9, c.muted)
    text(locale.eclipseNote, 30, 553, 8.6, c.muted, 'left', false, 420)
    notes(466, 512, 220)
  }

  function monthly(month) {
    const monthTitle = locale.months[month.month] + ' ' + CALENDAR_DOWNLOAD_YEAR
    const masa = [...new Set(month.days.map(day => day.masa).filter(Boolean))].map(locale.masa).join('  /  ')
    text(monthTitle, 30, 109, 37, c.text, 'left', true)
    if (masa) text(masa, W - 30, 104, 11, c.gold, 'right', false, 250)
    box(30, 130, 522, 362, c.panel, 10)
    box(566, 130, W - 596, 362, c.panel, 10)
    const cellW = (522 - 16 - 12) / 7
    const rows = Math.ceil((month.weekday + month.days.length) / 7)
    const cellH = (316 - (rows - 1) * 2) / rows
    for (const [column, day] of locale.weekdays.entries()) {
      text(day, 38 + column * (cellW + 2) + cellW / 2, 147, 8.7, column === 0 || column === 6 ? c.green : c.muted, 'center', true, cellW - 8)
    }
    for (let slot = 0; slot < rows * 7; slot++) {
      const day = month.days[slot - month.weekday]
      const column = slot % 7
      const x = 38 + column * (cellW + 2)
      const y = 155 + Math.floor(slot / 7) * (cellH + 2)
      box(x, y, cellW, cellH, day ? (column === 0 || column === 6 ? c.weekend : c.day) : c.empty, 5, day?.startsMonth ? c.borderGold : undefined)
      if (!day) continue
      text(String(day.number), x + 7, y + 16, 14, day.startsMonth ? c.gold : c.text, 'left', true)
      text(locale.tithi(day), x + 7, y + 26, 8.5, day.phase ? c.blue : c.muted, 'left', Boolean(day.phase), cellW - 14)
      if (!day.phase) text(locale.paksha[day.paksha === 'Shukla' ? 0 : 1], x + 7, y + cellH - 6.5, 7.5, c.muted)
      if (showSolarDay && day.solarDay) text(String(day.solarDay), x + cellW - 7, y + cellH - 6.5, 7.5, c.muted, 'right')
      const kinds = new Set(day.events.filter(event => event.id !== day.phase).map(event => event.kind))
      const marks = eventKinds.filter(kind => kinds.has(kind))
      if (day.phase) marks.push(day.phase)
      marks.reverse().forEach((kind, index) => icon(kind, x + cellW - 7.5 - index * 9, y + 11))
    }

    text(locale.events, 579, 152, 13, c.text, 'left', true, W - 622)
    rule(579, 162, W - 43)
    const entries = month.days.flatMap(day => day.events.map(event => ({ ...event, day: day.number })))
    const step = Math.min(13.4, 226 / Math.max(1, entries.length - 1))
    for (const [index, event] of entries.entries()) {
      const y = 179 + index * step
      if (index === 0 || entries[index - 1].day !== event.day) {
        text(String(event.day).padStart(2, '0'), 580, y, 9, c.text, 'left', true)
      }
      if (event.kind === 'festival') icon('festival', 601.5, y - 3)
      text(locale.event(event), 608, y, 9.5, event.kind === 'festival' ? c.gold : event.kind === 'eclipse' ? c.red : c.muted, 'left', event.kind === 'festival', W - 651)
      if (entries[index + 1] && entries[index + 1].day !== event.day) rule(579, y + 4.1, W - 43)
    }
    notes(579, 420, W - 622)
    footer()
    text(locale.sunrise, 30, 527, 9.2, c.muted, 'left', false, 125)
    text(locale.pakshaLegend, 165, 527, 9.2, c.muted, 'left', false, 170)
    text(locale.monthStart, 345, 527, 9.2, c.gold, 'left', false, 190)
    if (showSolarDay) text('Lower right · Solar date', 545, 527, 9, c.muted, 'left', false, 130)
    const legendKinds = [...phases, ...eventKinds]
    const columns = [34, 112, 183, 247, 315]
    for (const [index, kind] of legendKinds.entries()) {
      icon(kind, columns[index], 545)
      text(locale.legend[index], columns[index] + 10, 548, 9.2, c.muted, 'left', false, 62)
    }
    if (entries.some(event => event.kind === 'eclipse')) text(locale.eclipseNote, 30, 568, 8.6, c.muted)
  }

  if (page === 1 && months.length === 12) overview()
  else monthly(months[months.length === 12 ? page - 2 : 0])
}
