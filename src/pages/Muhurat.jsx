import { useEffect, useRef, useState } from 'react'
import { CalendarDays, ChevronDown, List, MapPin, X } from 'lucide-react'
import { cities } from '../cities.js'
import Disclosure from '../components/ui/Disclosure.jsx'
import useMediaQuery from '../useMediaQuery.js'
import { getPanchaAngaAtSunrise } from '../panchangAnga.js'
import { getCalendarTithiName, getRegionalMonth } from '../regionalCalendar.js'
import { INDIA_OFFSET_MINUTES } from '../civilDate.js'
import { muhuratLocations } from '../muhuratLocations.js'
import {
  filterMuhurat, formatMuhuratDate, formatMuhuratTime, getMuhuratCoverage,
  getMuhuratCitiesForTradition, getMuhuratTraditionForCity, getMuhuratTraditionLabel, hasMuhuratExamples,
  MUHURAT_CEREMONIES, MUHURAT_CITIES, MUHURAT_DEFAULT_CITY, MUHURAT_TRADITIONS, MUHURAT_YEARS,
} from '../muhurat.js'
import './Muhurat.css'

const months = Array.from({ length: 12 }, (_, month) =>
  new Date(Date.UTC(2027, month, 1)).toLocaleDateString('en-IN', { month: 'long', timeZone: 'UTC' }))
const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const filterSanskritNames = {
  firstLetters: 'Aksharabhyasam',
  firstHaircut: 'Chudakarana / Chaulam',
}
const cityNames = [...new Set([...MUHURAT_CITIES, ...cities.map(city => city.name)])].sort()
const earliest = `${MUHURAT_YEARS[0]}-01-01`
const latest = `${MUHURAT_YEARS.at(-1)}-12-31`

function MonthCard({ year, month, matches, onOpen }) {
  const prefix = `${year}-${String(month + 1).padStart(2, '0')}`
  const offset = new Date(Date.UTC(year, month, 1)).getUTCDay()
  const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  const count = [...matches.keys()].filter(date => date.startsWith(prefix)).length

  return <section className="muhurat-month" aria-labelledby={`muhurat-month-title-${month}`}>
    <header className="muhurat-month-header">
      <h2 id={`muhurat-month-title-${month}`}>{months[month]}</h2>
      <span>{count ? `${count} ${count === 1 ? 'date' : 'dates'}` : 'No dates listed'}</span>
    </header>
    <div className="muhurat-month-grid">
      {weekdays.map(day => <span className="muhurat-weekday" key={day}>{day}</span>)}
      {Array.from({ length: offset }, (_, index) => <span aria-hidden="true" key={`empty-${index}`} />)}
      {Array.from({ length: days }, (_, index) => {
        const day = index + 1
        const date = `${prefix}-${String(day).padStart(2, '0')}`
        const entries = matches.get(date)
        if (!entries) return <span className="muhurat-day" key={date}>{day}</span>
        const names = entries.map(entry => MUHURAT_CEREMONIES[entry.id][0]).join(', ')
        return <button type="button" className="muhurat-day muhurat-day-match" key={date}
          aria-haspopup="dialog" aria-label={`${formatMuhuratDate(date)}, ${names}`}
          onClick={event => onOpen(date, entries, event.currentTarget)}>
          {day}<span className="muhurat-day-mark" aria-hidden="true">{entries.length > 1 ? entries.length : '•'}</span>
        </button>
      })}
    </div>
  </section>
}

function MuhuratDetails({ selection, city, tradition, onClose }) {
  const dialogRef = useRef(null)
  const { date, entries, trigger } = selection
  const tamil = tradition === 'tamil'
  const location = {
    ...muhuratLocations[city],
    utcOffsetMinutes: INDIA_OFFSET_MINUTES,
    calendarSystem: tradition === 'purnimanta' ? 'Purnimant' : 'Amavasyant',
  }
  const day = new Date(date + 'T00:00:00+05:30')
  const snapshot = getPanchaAngaAtSunrise(day, location)
  const month = getRegionalMonth(day, snapshot, location, tradition === 'purnimanta' ? undefined : tradition, location.calendarSystem)
  const regionalDate = month.day ? `${month.name} ${month.day}` : month.name
  const fortnight = !tamil ? `${snapshot.tithi.paksha} Paksha` : snapshot.tithi.paksha === 'Shukla' ? 'Valarpirai' : 'Theipirai'
  const tithi = getCalendarTithiName(snapshot.tithi, tradition)

  useEffect(() => {
    const dialog = dialogRef.current
    dialog.showModal()
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      if (dialog.open) dialog.close()
      document.body.style.overflow = overflow
      if (trigger.isConnected) trigger.focus({ preventScroll: true })
    }
  }, [trigger])

  return <dialog ref={dialogRef} className="muhurat-dialog" aria-labelledby="muhurat-dialog-title"
    onCancel={event => { event.preventDefault(); onClose() }} onClick={event => {
      const dialog = event.currentTarget
      const bounds = dialog.getBoundingClientRect()
      if (event.target === dialog && (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom)) onClose()
    }}>
    <div className="muhurat-dialog-heading">
      <div>
        <h2 id="muhurat-dialog-title">{formatMuhuratDate(date)}</h2>
        <p>{regionalDate ?? 'Masa unavailable'} · {fortnight} · {tithi} at sunrise</p>
        <p>{city} · {getMuhuratTraditionLabel(tradition, city)} · IST</p>
      </div>
      <button type="button" className="muhurat-control muhurat-close" onClick={onClose}>
        <X size={16} strokeWidth={1.75} aria-hidden="true" /> Close
      </button>
    </div>
    <div className="muhurat-dialog-body">
      {entries.map(({ id, source, times }) => <section className="muhurat-slot" key={id}>
        <h3>{MUHURAT_CEREMONIES[id][0]}</h3>
        <p>{MUHURAT_CEREMONIES[id][1]}</p>
        <p className="muhurat-time-type">{source.calculated ? 'Chandra-calculated windows' : times[0].end ? 'Published windows' : 'Published ceremony times'}</p>
        <ul>{times.map(time => <li key={+time.start}>{formatMuhuratTime(date, time)}</li>)}</ul>
        {source.url ? <a href={source.url} target="_blank" rel="noreferrer">{source.name}</a> : <p>{source.name}</p>}
      </section>)}
      <p>These are general planning references. Confirm the final time with your family priest.</p>
    </div>
  </dialog>
}

export default function Muhurat({ settings }) {
  const [city, setCity] = useState(() => {
    const requested = new URLSearchParams(window.location.search).get('city')?.toLowerCase()
    const linkedCity = MUHURAT_CITIES.find(name => name.toLowerCase() === requested)
    return linkedCity || (MUHURAT_CITIES.includes(settings.city) ? settings.city : MUHURAT_DEFAULT_CITY)
  })
  const [year, setYear] = useState(MUHURAT_YEARS.at(-1))
  const [calendarChoice, setCalendarChoice] = useState(null)
  const [ceremony, setCeremony] = useState('all')
  const [view, setView] = useState('year')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [range, setRange] = useState(null)
  const [selection, setSelection] = useState(null)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const desktop = useMediaQuery('(min-width: 900px)')
  const filtersToggleRef = useRef(null)
  const listButtonRef = useRef(null)
  const start = view === 'list' && range ? range.start : `${year}-01-01`
  const end = view === 'list' && range ? range.end : `${year}-12-31`
  const tradition = calendarChoice ?? getMuhuratTraditionForCity(city)
  const traditionLabel = getMuhuratTraditionLabel(tradition, city)
  const matches = filterMuhurat({ city, tradition, ceremony, start, end })
  const openDetails = (date, entries, trigger) => setSelection({ date, entries, trigger })
  const coverage = getMuhuratCoverage({ city, tradition, start, end })
  const supportedCities = getMuhuratCitiesForTradition(tradition)

  function clearDates() {
    setFrom('')
    setTo('')
    setRange(null)
  }

  function applyFilters(event) {
    event.preventDefault()
    const hasDateRange = Boolean(from && to)
    if (hasDateRange) {
      setRange({ start: from, end: to })
      if (from.slice(0, 4) === to.slice(0, 4)) setYear(Number(from.slice(0, 4)))
      setView('list')
    }
    setFiltersOpen(false)
    if (!desktop && filtersOpen) {
      const focusTarget = hasDateRange ? listButtonRef : filtersToggleRef
      focusTarget.current?.focus()
    }
  }

  return <div className="muhurat-page">
    <header className="muhurat-heading">
      <div>
        <h1 className="text-page-title">Muhurat (Muhurtam)</h1>
        <p>{traditionLabel} · IST</p>
      </div>
      <div className="muhurat-location">
        <label><MapPin size={16} strokeWidth={1.75} aria-hidden="true" /> Ceremony city
          <select className="muhurat-control chandra-select" value={city} onChange={event => setCity(event.target.value)}>
            {cityNames.map(name => <option key={name} value={name}>{name}</option>)}
          </select>
        </label>
      </div>
    </header>

    <div className="muhurat-layout">
      <aside className="muhurat-filters" aria-label="Muhurat filters" onKeyDown={event => {
        if (event.key !== 'Escape' || event.defaultPrevented || desktop || !filtersOpen) return
        event.preventDefault()
        setFiltersOpen(false)
        filtersToggleRef.current?.focus()
      }}>
        <button ref={filtersToggleRef} type="button" className="muhurat-filter-toggle" aria-expanded={desktop || filtersOpen} aria-controls="muhurat-filter-panel"
          onClick={() => setFiltersOpen(open => !open)}>
          <span>Filters</span>
          <span className="muhurat-filter-summary">{ceremony === 'all' ? 'All occasions' : MUHURAT_CEREMONIES[ceremony][0]}</span>
          <ChevronDown className="disclosure-caret" size={16} aria-hidden="true" />
        </button>
        <Disclosure id="muhurat-filter-panel" open={desktop || filtersOpen} duration="slow">
          <form className="muhurat-filter-panel" onSubmit={applyFilters}>
            <h2 className="muhurat-filter-heading">Filters</h2>
            <fieldset>
              <legend>Date range</legend>
              <div className="muhurat-date-fields">
                <label className="muhurat-field">From <input className="muhurat-control" type="date" required={Boolean(to)} min={earliest} max={to || latest} value={from} onChange={event => setFrom(event.target.value)} /></label>
                <label className="muhurat-field">To <input className="muhurat-control" type="date" required={Boolean(from)} min={from || earliest} max={latest} value={to} onChange={event => setTo(event.target.value)} /></label>
              </div>
              {(from || to || range) && <button type="button" className="muhurat-clear-dates" onClick={clearDates}>Clear dates</button>}
            </fieldset>
            <div className="muhurat-field muhurat-calendar-type">
              <label htmlFor="muhurat-calendar-type">Calendar type</label>
              <select id="muhurat-calendar-type" className="muhurat-control chandra-select" value={tradition}
                onChange={event => setCalendarChoice(event.target.value)}>
                {Object.entries(MUHURAT_TRADITIONS).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
              </select>
            </div>
            <fieldset className="muhurat-ceremonies">
              <legend>Occasion type</legend>
              <label className="muhurat-occasion">
                <input type="radio" name="muhurat-occasion" checked={ceremony === 'all'} onChange={() => setCeremony('all')} />
                All occasions
              </label>
              {Object.entries(MUHURAT_CEREMONIES).map(([id, [label, sanskrit]]) =>
                <label className="muhurat-occasion" key={id}>
                  <input type="radio" name="muhurat-occasion" checked={ceremony === id} onChange={() => setCeremony(id)} />
                  <span>{label} <span className="muhurat-sanskrit">({filterSanskritNames[id] ?? sanskrit})</span></span>
                </label>)}
            </fieldset>
            <button className="muhurat-control muhurat-apply" type="submit">Apply filters</button>
          </form>
        </Disclosure>
      </aside>

      <section className="muhurat-results" aria-label="Muhurat results">
        <div className="muhurat-toolbar">
          <div className="segmented-control" role="group" aria-label="Results view">
            <button type="button" aria-pressed={view === 'year'} onClick={() => setView('year')}><CalendarDays size={16} aria-hidden="true" /> Year</button>
            <button ref={listButtonRef} type="button" aria-pressed={view === 'list'} onClick={() => setView('list')}><List size={16} aria-hidden="true" /> List</button>
          </div>
          <div className="muhurat-year-picker">
            <label htmlFor="muhurat-year">Year</label>
            <select id="muhurat-year" className="muhurat-control chandra-select" value={year} onChange={event => {
              setYear(Number(event.target.value))
              clearDates()
            }}>
              {MUHURAT_YEARS.map(option => <option key={option}>{option}</option>)}
            </select>
          </div>
        </div>

        <div className="muhurat-results-note" aria-live="polite">
          <p>{matches.size} {matches.size === 1 ? 'date' : 'dates'}{ceremony !== 'all' ? ` for ${MUHURAT_CEREMONIES[ceremony][1]}` : ''}.</p>
          {view === 'list' && range && <p>{formatMuhuratDate(range.start)} to {formatMuhuratDate(range.end)}</p>}
          {coverage === 'annual' && <p>Full 2027 coverage for {city}. Chandra calculates all eight ceremonies using {traditionLabel} planning rules.</p>}
          {coverage === 'examples' && <p>2026 contains selected examples.</p>}
          {coverage === 'partial' && <p>Full coverage applies to 2027. {hasMuhuratExamples(city, tradition) ? '2026 contains selected examples.' : '2026 data is unavailable for this selection.'}</p>}
          {coverage === 'unavailable' && <p>Muhurat coverage is unavailable for this selection.</p>}
          {coverage === 'unavailable' && !supportedCities.includes(city) && <p>{traditionLabel} is available for {supportedCities.join(', ')}.</p>}
          {view === 'year' && <p className="muhurat-legend"><span aria-hidden="true">•</span> Muhurat available. A number shows how many ceremonies match.</p>}
        </div>
        {view === 'year' ? <div className="muhurat-year">
          {months.map((name, month) => <MonthCard key={name} year={year} month={month} matches={matches} onOpen={openDetails} />)}
        </div> : <div className="muhurat-list">
          {!matches.size && coverage !== 'unavailable' && <p>No listed dates match these filters.</p>}
          {[...matches].map(([date, entries]) => <button type="button" className="muhurat-list-row" key={date}
            aria-haspopup="dialog" onClick={event => openDetails(date, entries, event.currentTarget)}>
            <strong>{formatMuhuratDate(date)}</strong>
            {entries.map(({ id, times }) => <span key={id}>
              {MUHURAT_CEREMONIES[id][0]} · {formatMuhuratTime(date, times[0])} IST{times.length > 1 ? ` · +${times.length - 1} more` : ''}
            </span>)}
          </button>)}
        </div>}
      </section>
    </div>
    {selection && <MuhuratDetails selection={selection} city={city} tradition={tradition} onClose={() => setSelection(null)} />}
  </div>
}
