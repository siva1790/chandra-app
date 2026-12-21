import { festivalArticlePath } from '../appRoutes.js'
import { useMemo, useRef, useState } from 'react'
import { BookOpen, ChevronRight, X } from 'lucide-react'
import { getCalendarDay } from '../calendarDay.js'
import { getCalendarEvents } from '../calendarEvents.js'
import { pickerDateFromKey } from '../civilDate.js'
import { eclipseTypeLabel } from '../eclipseUtils.js'
import { formatEventDate, formatEventTime } from '../timeFormatting.js'
import { useSettings } from '../SettingsContext.jsx'
import { CALENDAR_TRADITIONS } from '../regionalCalendar.js'
import CalendarDaySummary from '../components/CalendarDaySummary.jsx'
import CalendarMasthead from '../components/CalendarMasthead.jsx'
import CalendarOptionsPanel from '../components/CalendarOptionsPanel.jsx'
import CalendarTraditionSelect from '../components/CalendarTraditionSelect.jsx'
import DateStrip from '../components/DateStrip.jsx'
import EventFilters from '../components/EventFilters.jsx'
import './Events.css'

const COMMON_FILTERS = [
  ['all', 'All'],
  ['festival', 'Festivals'],
  ['moon-phases', 'Moon phases'],
  ['astronomical', 'Astronomical events'],
]

const DEFAULT_OBSERVANCES = [
  ['ekadashi', 'Ekadashi'],
  ['pradosh', 'Pradosh'],
  ['sankashti-chaturthi', 'Sankashti Chaturthi'],
]

const REGIONAL_OBSERVANCES = {
  tamil: [
    ['pradosh', 'Pradosham'],
    ['ekadashi', 'Ekadasi'],
    ['sashti', 'Sashti'],
    ['sankashti-chaturthi', 'Sankatahara Chaturthi'],
    ['krithigai', 'Krithigai'],
    ['masik-shivaratri', 'Maadha Shivaratri'],
  ],
  telugu: [
    ['ekadashi', 'Ekadashi'],
    ['pradosh', 'Pradosham'],
    ['sankashti-chaturthi', 'Sankatahara Chaturthi'],
    ['masik-shivaratri', 'Masa Shivaratri'],
    ['sashti', 'Subrahmanya Shashti'],
    ['kalashtami', 'Kalabhairava Ashtami'],
  ],
  ujjain: [
    ['ekadashi', 'Ekadashi'],
    ['pradosh', 'Pradosh Vrat'],
    ['sankashti-chaturthi', 'Sankashti Chaturthi'],
    ['vinayaka-chaturthi', 'Vinayaka Chaturti'],
    ['masik-shivaratri', 'Masik Shivaratri'],
    ['masik-durgashtami', 'Masik Durgashtami'],
    ['kalashtami', 'Kalashtami'],
  ],
}

const monthName = new Intl.DateTimeFormat('en-IN', { month: 'long' })
const monthAndYear = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' })
const namesList = new Intl.ListFormat('en-IN', { type: 'conjunction' })

const getObservanceFilters = tradition => Object.hasOwn(REGIONAL_OBSERVANCES, tradition)
  ? REGIONAL_OBSERVANCES[tradition]
  : DEFAULT_OBSERVANCES

export default function Events({ active, todayKey, onSelectDate }) {
  const { settings, updateSettings } = useSettings()
  const { lat, lon, calendarTradition } = settings
  const tradition = Object.hasOwn(CALENDAR_TRADITIONS, calendarTradition) ? calendarTradition : ''
  const traditionName = CALENDAR_TRADITIONS[tradition]?.name ?? 'Shared festivals'
  const [chosenMonth, setChosenMonth] = useState(null)
  const [filterState, setFilterState] = useState(() => ({ tradition, selected: new Set(), notice: '' }))
  const [selectedDay, setSelectedDay] = useState(null)
  const triggerRef = useRef(null)
  const resultsHeading = useRef(null)
  if (!active && selectedDay) setSelectedDay(null)
  const month = chosenMonth ?? pickerDateFromKey(todayKey)
  const year = month.getFullYear()
  const monthIndex = month.getMonth()
  const entries = useMemo(() => {
    if (!active) return []
    const days = new Date(year, monthIndex + 1, 0).getDate()
    return Array.from({ length: days }, (_, index) =>
      getCalendarEvents(new Date(year, monthIndex, index + 1), { lat, lon, calendarTradition })
    ).flat()
  }, [active, year, monthIndex, lat, lon, calendarTradition])
  const observances = getObservanceFilters(tradition)
  const labels = new Map([...COMMON_FILTERS, ...observances])
  const selected = new Set([...filterState.selected].filter(id => labels.has(id)))
  if (filterState.tradition !== tradition) {
    // Calendar and Events share this setting, so reconcile changes from either tab.
    const previousLabels = new Map(getObservanceFilters(filterState.tradition))
    const removed = [...filterState.selected].filter(id => !labels.has(id))
    const outcome = selected.size ? 'Other filters are still active.' : 'Showing all events.'
    const notice = removed.length
      ? `${namesList.format(removed.map(id => previousLabels.get(id) ?? id))} ${removed.length === 1 ? 'is' : 'are'} unavailable for ${traditionName}. ${outcome}`
      : ''
    setFilterState({ tradition, selected, notice })
  }

  const visible = selected.size ? entries.filter(event => event.filters.some(id => selected.has(id))) : entries

  const toggleFilter = (id, returnToResults = false) => {
    if (returnToResults) resultsHeading.current?.focus({ preventScroll: true })
    setFilterState(previous => {
      const next = new Set(previous.selected)
      if (id === 'all') next.clear()
      else if (next.has(id)) next.delete(id)
      else next.add(id)
      return { ...previous, selected: next, notice: '' }
    })
  }

  const changeMonth = date => {
    setChosenMonth(date)
    setFilterState(previous => previous.notice ? { ...previous, notice: '' } : previous)
  }

  const openDaySummary = (date, trigger) => {
    triggerRef.current = trigger
    setSelectedDay(getCalendarDay(date, settings))
  }

  return (
    <section className="events-page wide-app-page mx-auto" aria-labelledby="events-heading">
      <CalendarMasthead title="Events" titleId="events-heading" subtitle="Festivals, vrats & celestial events" city={settings.city} />
      <div className="calendar-browse-layout">
        <DateStrip date={month} onDateChange={changeMonth} onTodaySelect={() => changeMonth(null)} mode="month" monthOnly responsive />
        <CalendarOptionsPanel title="Filters" traditionName={traditionName}>
          <CalendarTraditionSelect tradition={tradition} onChange={id => updateSettings('calendarTradition', id || null)} />
          <EventFilters common={COMMON_FILTERS} observances={observances} selected={selected} onChange={toggleFilter} />
        </CalendarOptionsPanel>

        <section className="events-results" aria-labelledby="events-results-heading">
          <header className="events-results-header">
            <div>
              <h2 ref={resultsHeading} tabIndex={-1} id="events-results-heading" className="text-body font-semibold">
                Events in {monthName.format(month)}
              </h2>
              <p className="text-support text-chandra-text-secondary" role="status">
                {visible.length} {visible.length === 1 ? 'event' : 'events'}
              </p>
            </div>
            {selected.size > 0 && (
              <div className="events-active-filters" role="group" aria-label="Active filters">
                {[...selected].map(id => (
                  <button key={id} type="button" className="events-filter-chip events-active-chip"
                    aria-label={`Remove ${labels.get(id)} filter`} onClick={() => toggleFilter(id, true)}>
                    {labels.get(id)} <X size={14} aria-hidden="true" />
                  </button>
                ))}
                <button type="button" className="events-clear-filters" aria-label="Clear all filters"
                  onClick={() => toggleFilter('all', true)}>Clear all</button>
              </div>
            )}
          </header>
          <div className="events-filter-notice text-support text-chandra-text-secondary" role="status">{filterState.notice}</div>

          {visible.length === 0 ? (
            <div className="events-empty">
              <h3 className="text-body font-semibold">No matching events</h3>
              <p className="text-support text-chandra-text-secondary">
                {selected.size ? 'No events match the selected filters in ' : 'There are no events in '}{monthAndYear.format(month)}.
              </p>
              {selected.size > 0 && <button type="button" className="events-clear-filters"
                onClick={() => toggleFilter('all', true)}>Show all events</button>}
            </div>
          ) : (
            <ol className="events-list">
              {visible.map(event => {
                const date = pickerDateFromKey(event.dateKey)
                const dayLabel = date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })
                const festival = event.filters.includes('festival')
                const article = festivalArticlePath(event)
                return (
                  <li key={event.key} className="events-card">
                    <button type="button" className="events-row" data-festival={festival || undefined} data-article={article ? true : undefined}
                      aria-haspopup="dialog" aria-label={`${festival ? 'Festival: ' : ''}${event.name}, ${dayLabel}. Open day summary`}
                      onClick={click => openDaySummary(date, click.currentTarget)}>
                      <time dateTime={event.dateKey} className="text-support">{dayLabel}</time>
                      <span className="events-row-details">
                        <span className="events-row-title text-body font-semibold">{event.name}</span>
                        {event.eclipse ? <span className="events-row-description text-support text-chandra-text-secondary">
                          {eclipseTypeLabel(event.eclipse)} · Global peak {formatEventTime(event.eclipse.peakTime)}, {formatEventDate(event.eclipse.peakTime)} IST
                        </span> : event.description && <span className="events-row-description text-support text-chandra-text-secondary">{event.description}</span>}
                      </span>
                      <ChevronRight size={16} strokeWidth={1.75} aria-hidden="true" />
                    </button>
                    {article && (
                      <a className="events-article" href={article} aria-label={`Learn about ${event.name}`} title={`Learn about ${event.name}`}>
                        <BookOpen size={20} strokeWidth={1.75} aria-hidden="true" />
                      </a>
                    )}
                  </li>
                )
              })}
            </ol>
          )}
        </section>
      </div>
      <CalendarDaySummary day={active ? selectedDay : null} settings={settings} triggerRef={triggerRef}
        onClose={() => setSelectedDay(null)} onSelectDate={onSelectDate} />
    </section>
  )
}
