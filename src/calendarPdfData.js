import { CALENDAR_DOWNLOAD_YEAR, MONTH_NAMES } from './calendarDownloads.js'
import { getCalendarDay } from './calendarDay.js'

export function calendarPdfMonth(month, location, system) {
  const year = CALENDAR_DOWNLOAD_YEAR
  const date = (day) => new Date(year, month, day, 12)
  const settings = {
    lat: location.lat,
    lon: location.lon,
    calendarTradition: system === 'solar' ? 'tamil' : null,
    calendarSystem: system === 'purnimant' ? 'Purnimant' : 'Amavasyant',
  }
  let previousMasa = getCalendarDay(date(0), settings, false).regionalMonth.name
  const days = Array.from({ length: new Date(year, month + 1, 0, 12).getDate() }, (_, index) => {
    const day = getCalendarDay(date(index + 1), settings)
    const phase = day.tithi.adjustedNumber === 15
      ? day.tithi.paksha === 'Shukla' ? 'purnima' : 'amavasya'
      : null
    const masa = day.regionalMonth.name
    const startsMonth = system === 'solar' ? day.regionalMonth.day === 1 : Boolean(masa && previousMasa && masa !== previousMasa)
    previousMasa = masa
    const events = day.festivals.map(({ id, name, type }) => ({ id, name, kind: type === 'major' ? 'festival' : 'event' }))
    if (day.eclipse) {
      const kind = day.eclipse.kind
      events.push({ id: 'eclipse', name: kind[0].toUpperCase() + kind.slice(1) + ' ' + day.eclipse.type + ' eclipse', kind: 'eclipse' })
    }
    return {
      number: day.day, masa, solarDay: day.regionalMonth.day, startsMonth, phase,
      tithiNumber: day.tithi.adjustedNumber, tithi: day.tithiName, paksha: day.tithi.paksha,
      events,
    }
  })
  return { month, name: MONTH_NAMES[month], weekday: date(1).getDay(), days }
}
