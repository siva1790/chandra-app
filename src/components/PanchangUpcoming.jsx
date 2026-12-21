import '../components/FestivalName.css'
import { useId, useMemo, useState } from 'react'
import { BookOpen, ChevronDown } from 'lucide-react'
import useMediaQuery from '../useMediaQuery.js'
import Disclosure from './ui/Disclosure.jsx'
import { APP_PATHS, festivalArticlePath } from '../appRoutes.js'
import { getCalendarEvents } from '../calendarEvents.js'
import { DAY_MS, indianDateKey, indianDayFromPicker, pickerDateFromKey } from '../civilDate.js'

const TABLET_QUERY = '(min-width: 600px)'
const UPCOMING_DATE_COUNT = 6
const shortDate = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' })
const fullDate = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })

function getUpcomingDates(todayKey, settings) {
  const start = +indianDayFromPicker(pickerDateFromKey(todayKey))
  const dates = []
  // Bound the scan defensively if a future event catalog contains very sparse data.
  for (let offset = 0; offset < 366 && dates.length < UPCOMING_DATE_COUNT; offset++) {
    const key = indianDateKey(new Date(start + offset * DAY_MS))
    const day = pickerDateFromKey(key)
    const entries = getCalendarEvents(day, settings)
    if (entries.length) dates.push({ key, day, entries })
  }
  return dates
}

export default function PanchangUpcoming({ todayKey, selectedDateKey, lat, lon, tradition, onSelectDate, onOpenEvents }) {
  const contentId = useId()
  const wide = useMediaQuery(TABLET_QUERY)
  const layout = wide ? 'wide' : 'mobile'
  const [expanded, setExpanded] = useState({ wide: true, mobile: false })
  const open = expanded[layout]
  const dates = useMemo(() => {
    try {
      return getUpcomingDates(todayKey, { lat, lon, calendarTradition: tradition })
    } catch {
      return null
    }
  }, [todayKey, lat, lon, tradition])

  return (
    <aside className="panchang-upcoming rounded-card" aria-label="Upcoming events">
      <h2>
        <button type="button" className="panchang-upcoming-toggle rounded-control"
          aria-expanded={open} aria-controls={contentId}
          onClick={() => setExpanded(previous => ({ ...previous, [layout]: !open }))}>
          <span>Upcoming events</span>
          {dates?.length > 0 && <span className="panchang-upcoming-count">{dates.length} {dates.length === 1 ? 'date' : 'dates'}</span>}
          <ChevronDown className="disclosure-caret" size={16} strokeWidth={1.75} aria-hidden="true" />
        </button>
      </h2>
      <Disclosure id={contentId} open={open} duration="slow">
        <div className="panchang-upcoming-content">
          {!dates?.length ? (
            <p className="text-support text-chandra-text-secondary">
              {dates ? 'No upcoming events found.' : 'Upcoming events could not be loaded.'}
            </p>
          ) : (
            <ul className="panchang-upcoming-list">
              {dates.map(({ key, day, entries }) => (
                <li key={key}>
                  <div className="panchang-upcoming-date festival-date-row rounded-control" aria-current={key === selectedDateKey ? 'date' : undefined}>
                    <button type="button" aria-current={key === selectedDateKey ? 'date' : undefined}
                      aria-label={fullDate.format(day) + ': ' + entries.map(event => event.name + (event.eclipse ? ' (global)' : '')).join(', ')}
                      onClick={() => {
                        if (!wide) setExpanded(previous => ({ ...previous, mobile: false }))
                        onSelectDate(day, !wide)
                      }}>
                      <time dateTime={key}>{shortDate.format(day)}</time>
                    </button>
                    <span>
                      {entries.map(event => {
                        const article = festivalArticlePath(event)
                        return (
                          <span key={event.key} className="panchang-upcoming-entry">
                            <span>{event.name}{event.eclipse && ' (global)'}</span>
                            {article && (
                              <a className="panchang-upcoming-article" href={article}
                                aria-label={`Learn about ${event.name}`} title={`Learn about ${event.name}`}>
                                <BookOpen size={20} strokeWidth={1.75} aria-hidden="true" />
                              </a>
                            )}
                          </span>
                        )
                      })}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <a className="panchang-upcoming-events rounded-control" href={APP_PATHS.events} onClick={onOpenEvents}>View all events</a>
        </div>
      </Disclosure>
    </aside>
  )
}
