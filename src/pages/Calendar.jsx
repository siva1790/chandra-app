import FestivalName from '../components/FestivalName.jsx'
import { useState, useLayoutEffect, useMemo, useRef } from 'react'
import { getTithiAtSunrise } from '../moonUtils.js'
import { getAdditionalTithi } from '../panchangCalculations.js'
import { CALENDAR_TRADITIONS, getCalendarTithiName } from '../regionalCalendar.js'
import { INDIA_OFFSET_MINUTES, indianDayFromPicker } from '../civilDate.js'
import { formatRegionalMonth, getCalendarDay, phaseLabel } from '../calendarDay.js'
import { useSettings } from '../SettingsContext'
import DateStrip from '../components/DateStrip'
import CalendarDaySummary from '../components/CalendarDaySummary.jsx'
import CalendarDownloads from '../components/CalendarDownloads.jsx'
import CalendarMasthead from '../components/CalendarMasthead.jsx'
import CalendarTraditionOptions from '../components/CalendarTraditionOptions.jsx'
import { CALENDAR_DOWNLOAD_ANCHOR } from '../calendarDownloads.js'
import Card from '../components/ui/Card'
import { ArrowDown, Calendar as CalendarIcon, List } from 'lucide-react'
import './Calendar.css'

// Full names stay in the accessible day label and the day summary.
const COMPACT_TITHI_NAMES = {
  Chaturdashi: 'Chaturd.', Trayodashi: 'Trayod.', Pratipada: 'Pratip.',
  Dwadashi: 'Dwad.', Amavasya: 'Amav.', Panchami: 'Panch.',
  Shashthi: 'Shash.', Chaturthi: 'Chatur.', Ekadashi: 'Ekad.',
  Ashtami: 'Asht.', Dashami: 'Dash.', Dwitiya: 'Dwiti.', Saptami: 'Sapt.',
}

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

const Calendar = ({ selectedDate, todayKey, onDateChange, onSelectDate, active = true }) => {
  const { settings } = useSettings()
  const tradition = Object.hasOwn(CALENDAR_TRADITIONS, settings.calendarTradition) ? settings.calendarTradition : ''
  // currentDate tracks which month is displayed; initialised from selectedDate
  const [currentDate, setCurrentDate] = useState(() => {
    const initialDate = selectedDate ?? new Date()
    return new Date(initialDate.getFullYear(), initialDate.getMonth(), 1)
  })
  const [previousSelectedDate, setPreviousSelectedDate] = useState(selectedDate)
  const [selectedDay, setSelectedDay] = useState(null)       // for modal
  const [tapSelectedDate, setTapSelectedDate] = useState(null) // set only on explicit tap
  const [preferredDisplayMode, setPreferredDisplayMode] = useState('grid')
  const [gridFits, setGridFits] = useState(true)
  const displayMode = gridFits ? preferredDisplayMode : 'list'
  const [listJump, setListJump] = useState({ day: null, sequence: 0 })
  const pageRef = useRef(null)
  const gridRef = useRef(null)
  const listRef = useRef(null)
  const recoverFocus = useRef(null)
  const scrollPositions = useRef(new Map())
  const handledJump = useRef(null)
  const touchStartX = useRef(null)
  const touchStartY = useRef(null)
  const dayTriggerRef = useRef(null)

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ]
  const monthKey = `${currentDate.getFullYear()}-${currentDate.getMonth()}`

  // Sync with Panchang when it selects a date in another month.
  if (previousSelectedDate !== selectedDate) {
    setPreviousSelectedDate(selectedDate)
    if (selectedDate && (selectedDate.getMonth() !== currentDate.getMonth() ||
      selectedDate.getFullYear() !== currentDate.getFullYear())) {
      setCurrentDate(new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1))
      setTapSelectedDate(null)
      setListJump(previous => ({ day: null, sequence: previous.sequence + 1 }))
    }
  }

  const calendarDays = useMemo(() => {
    const year = currentDate.getFullYear()
    const month = currentDate.getMonth()
    const firstDay = new Date(year, month, 1).getDay()
    const daysInMonth = new Date(year, month + 1, 0).getDate()

    const days = []

    for (let i = 0; i < firstDay; i++) {
      days.push(null)
    }

    const lastDayOfPreviousMonth = getCalendarDay(new Date(year, month, 0), settings, false)
    let previousMonth = lastDayOfPreviousMonth.regionalMonth.name
    for (let d = 1; d <= daysInMonth; d++) {
      const day = getCalendarDay(new Date(year, month, d), settings)
      const { name, day: solarDay } = day.regionalMonth
      const startsMonth = tradition === 'tamil' ? solarDay === 1 : Boolean(name && previousMonth && name !== previousMonth)
      days.push({ ...day, startsMonth })
      previousMonth = name
    }
    const nextMonth = indianDayFromPicker(new Date(year, month + 1, 1))
    const nextMonthTithi = getTithiAtSunrise(nextMonth, settings.lat, settings.lon, INDIA_OFFSET_MINUTES)
    return days.map((day, index) => day && {
      ...day,
      additionalTithi: getAdditionalTithi(days[index - 1]?.tithi ?? lastDayOfPreviousMonth.tithi, day.tithi, days[index + 1]?.tithi ?? nextMonthTithi),
    })
  }, [currentDate, settings, tradition])

  // Size the date area using the actual app chrome, including enlarged
  // navigation text. Short windows and large fonts use natural page scrolling.
  useLayoutEffect(() => {
    if (!active) return
    const page = pageRef.current
    const topbar = document.querySelector('.app-topbar')
    const bottomNav = document.querySelector('.app-bottom-navigation')
    const layout = page.querySelector('.calendar-layout')
    const toolbar = page.querySelector('.calendar-list-toolbar')
    let previousGridFit
    const resize = () => {
      const top = topbar?.getBoundingClientRect().height || 0
      const bottom = bottomNav?.getBoundingClientRect().height || 0
      const pageStyle = getComputedStyle(page)
      const layoutBounds = layout.getBoundingClientRect()
      const rootFontSize = parseFloat(getComputedStyle(document.documentElement).fontSize)
      // Leave room for larger date labels as well as the minimum tap target.
      const target = Math.max(parseFloat(pageStyle.getPropertyValue('--touch-target')), 2.75 * rootFontSize)
      const gap = parseFloat(pageStyle.getPropertyValue('--calendar-grid-gap'))
      const inset = parseFloat(pageStyle.getPropertyValue('--calendar-grid-inset'))
      const scrollbar = parseFloat(pageStyle.getPropertyValue('--calendar-scrollbar-width'))
      const minGridWidth = DAY_NAMES.length * target + (DAY_NAMES.length - 1) * gap + 2 * inset + scrollbar
      const fits = layoutBounds.width >= minGridWidth
      if (fits !== previousGridFit) {
        const focused = document.activeElement
        if (previousGridFit !== undefined && layout.contains(focused)) recoverFocus.current = focused
        previousGridFit = fits
        setGridFits(fits)
      }

      const controlsHeight = layoutBounds.top - page.getBoundingClientRect().top + toolbar.offsetHeight
        + parseFloat(getComputedStyle(toolbar).marginBlockEnd)
      const available = window.innerHeight - top - bottom - controlsHeight - parseFloat(pageStyle.paddingBottom)
      layout.style.setProperty('--calendar-date-height', `${Math.max(0, available)}px`)
      page.classList.toggle('calendar-natural-scroll', available < 240 || rootFontSize > 20)
    }
    const observer = new ResizeObserver(resize)
    ;[topbar, bottomNav, layout, page.querySelector('.calendar-header'), page.querySelector('.calendar-options-panel'), page.querySelector('.calendar-datebar'), toolbar].filter(Boolean).forEach(node => observer.observe(node))
    window.addEventListener('resize', resize)
    resize()
    return () => { observer.disconnect(); window.removeEventListener('resize', resize) }
  }, [active])

  useLayoutEffect(() => {
    if (!active) return
    const pane = (displayMode === 'grid' ? gridRef : listRef).current
    const focused = recoverFocus.current
    recoverFocus.current = null
    if (focused && !focused.getClientRects().length) pane?.focus({ preventScroll: true })
    if (dayTriggerRef.current && !dayTriggerRef.current.getClientRects().length) dayTriggerRef.current = pane
  }, [active, displayMode, gridFits])

  // Allow the final date to reach the top as well as dates earlier in the month.
  useLayoutEffect(() => {
    const pane = listRef.current
    if (!pane || !active || displayMode !== 'list') return
    const resize = () => {
      const lastRow = pane.lastElementChild
      const natural = pageRef.current.classList.contains('calendar-natural-scroll')
      pane.style.paddingBottom = `${!natural && pane.clientHeight && lastRow ? Math.max(6, pane.clientHeight - lastRow.offsetHeight - 4) : 6}px`
    }
    const observer = new ResizeObserver(resize)
    observer.observe(pane)
    resize()
    return () => observer.disconnect()
  }, [active, displayMode, calendarDays])

  useLayoutEffect(() => {
    if (!active || displayMode !== 'list' || !listRef.current?.clientHeight) return
    if (!calendarDays.some(day => day && day.date.getMonth() === currentDate.getMonth() && day.date.getFullYear() === currentDate.getFullYear())) return
    const signature = `${monthKey}:${listJump.sequence}`
    const pane = listRef.current
    if (handledJump.current === signature) {
      pane.scrollTop = scrollPositions.current.get(`${monthKey}:list`) || 0
      return
    }
    const targetDay = listJump.day || calendarDays.find(day => day?.dateKey === todayKey)?.day || 1
    const row = pane.querySelector(`[data-list-day="${targetDay}"]`)
    if (!row) return
    pane.scrollTop += row.getBoundingClientRect().top - pane.getBoundingClientRect().top - 4
    scrollPositions.current.set(`${monthKey}:list`, pane.scrollTop)
    handledJump.current = signature
  }, [active, displayMode, calendarDays, currentDate, monthKey, listJump, todayKey])

  const rememberScroll = (event) => {
    if (event.currentTarget.clientHeight) scrollPositions.current.set(`${monthKey}:list`, event.currentTarget.scrollTop)
  }

  const changeDisplayMode = (mode) => {
    setPreferredDisplayMode(mode)
    if (mode === 'list') setListJump(previous => ({ day: null, sequence: previous.sequence + 1 }))
  }

  // Month navigation helper — called by both DateStrip and swipe/arrow handlers.
  // Only changes the view; does NOT update the global date or carry over a selection.
  const handleMonthChange = (date) => {
    setCurrentDate(new Date(date.getFullYear(), date.getMonth(), 1))
    setTapSelectedDate(null)
    setListJump(previous => ({ day: null, sequence: previous.sequence + 1 }))
  }

  const openModal = (day, trigger) => {
    dayTriggerRef.current = trigger
    setSelectedDay(day)
    setTapSelectedDate(new Date(day.date))  // mark this date as explicitly selected
    onDateChange?.(new Date(day.date))       // update global date on tap
  }

  const handlePickerSelect = (date) => {
    dayTriggerRef.current = pageRef.current?.querySelector('.calendar-datebar [aria-haspopup="dialog"]')
    const pickedDate = new Date(date)
    const pickedDay = getCalendarDay(pickedDate, settings)

    setCurrentDate(new Date(pickedDate.getFullYear(), pickedDate.getMonth(), 1))
    setSelectedDay(pickedDay)
    setTapSelectedDate(new Date(pickedDate))
    onDateChange?.(pickedDate)
  }

  const handleGoToToday = (date) => {
    const todayDate = new Date(date)
    setCurrentDate(new Date(todayDate.getFullYear(), todayDate.getMonth(), 1))
    setTapSelectedDate(new Date(todayDate))
    setSelectedDay(null)
    setListJump(previous => ({ day: todayDate.getDate(), sequence: previous.sequence + 1 }))
    onDateChange?.(todayDate)
  }

  const closeModal = () => {
    setSelectedDay(null)
  }

  const prevMonth = () => {
    const newMonth = currentDate.getMonth() === 0 ? 11 : currentDate.getMonth() - 1
    const newYear  = currentDate.getMonth() === 0 ? currentDate.getFullYear() - 1 : currentDate.getFullYear()
    handleMonthChange(new Date(newYear, newMonth, 1))
  }

  const nextMonth = () => {
    const newMonth = currentDate.getMonth() === 11 ? 0 : currentDate.getMonth() + 1
    const newYear  = currentDate.getMonth() === 11 ? currentDate.getFullYear() + 1 : currentDate.getFullYear()
    handleMonthChange(new Date(newYear, newMonth, 1))
  }

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX
    touchStartY.current = e.touches[0].clientY
  }

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null) return
    const deltaX = e.changedTouches[0].clientX - touchStartX.current
    const deltaY = e.changedTouches[0].clientY - touchStartY.current
    if (Math.abs(deltaX) > 50 && Math.abs(deltaX) > Math.abs(deltaY)) {
      deltaX < 0 ? nextMonth() : prevMonth()
    }
    touchStartX.current = null
  }

  const jumpToPdf = event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    const section = document.getElementById(CALENDAR_DOWNLOAD_ANCHOR)
    if (!section) return
    event.preventDefault()
    section.scrollIntoView({ block: 'start' })
    section.querySelector('select')?.focus({ preventScroll: true })
  }

  return (
    <div ref={pageRef} className="calendar-page wide-app-page mx-auto">
      <CalendarMasthead title="Calendar" subtitle="Hindu Panchang & festival calendar" city={settings.city} />

      <div className="calendar-browse-layout">
        <DateStrip
          date={currentDate}
          onDateChange={handleMonthChange}
          onPickerSelect={handlePickerSelect}
          onTodaySelect={handleGoToToday}
          mode="month"
          responsive
        />

        <CalendarTraditionOptions tradition={tradition} />

        <div className="calendar-main">
        <div className="calendar-layout">
      <div
        id="calendar-view-panel"
        role="region"
        aria-label={`${monthNames[currentDate.getMonth()]} ${currentDate.getFullYear()} calendar`}
        className="calendar-panel calendar-grid-panel"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div className="calendar-list-toolbar">
          <div>
            <h2 className="text-body font-semibold">Days in {monthNames[currentDate.getMonth()]}</h2>
            <p className="text-meta text-chandra-text-secondary">Tithi at local sunrise</p>
          </div>
          <div className="calendar-toolbar-actions">
            {gridFits ? <div className="segmented-control" role="group" aria-label="Calendar display">
              <button type="button" aria-pressed={displayMode === 'grid'} aria-controls="calendar-grid-content" onClick={() => changeDisplayMode('grid')}><CalendarIcon size={16} aria-hidden="true" />Grid</button>
              <button type="button" aria-pressed={displayMode === 'list'} aria-controls="calendar-list-content" onClick={() => changeDisplayMode('list')}><List size={16} aria-hidden="true" />List</button>
            </div> : <span className="text-meta text-chandra-text-secondary">List view</span>}
            <a className="calendar-pdf-jump" href={`#${CALENDAR_DOWNLOAD_ANCHOR}`} onClick={jumpToPdf}>
              Calendar PDF <ArrowDown size={16} strokeWidth={1.75} aria-hidden="true" />
            </a>
          </div>
        </div>
        <div id="calendar-grid-content" ref={gridRef} className="calendar-grid-content calendar-scroll-area" hidden={displayMode !== 'grid'} tabIndex={0} role="region" aria-label="Monthly calendar grid">
        {/* Day Headers */}
        <div className="grid grid-cols-7 mb-2">
          {DAY_NAMES.map(day => (
            <div key={day} className="py-1 text-center text-xs text-chandra-text-secondary">{day}</div>
          ))}
        </div>

        {/* Calendar Grid */}
        <div className="calendar-days grid grid-cols-7">
          {calendarDays.map((day, idx) => {
            if (!day) return <div key={idx} aria-hidden="true" />
                const isSelected = tapSelectedDate !== null &&
                  day.date.toDateString() === tapSelectedDate.toDateString()
                const isToday = day.dateKey === todayKey
                const additionalName = day.additionalTithi && getCalendarTithiName(day.additionalTithi.tithi, tradition)
                return (
              <button
                key={idx}
                onClick={event => openModal(day, event.currentTarget)}
                aria-haspopup="dialog"
                aria-pressed={isSelected}
                aria-current={isToday ? 'date' : undefined}
                aria-label={[`${day.day} ${monthNames[day.date.getMonth()]} ${day.date.getFullYear()}`, day.tithiName, additionalName && `${day.additionalTithi.label} · ${additionalName}`, phaseLabel(day.phaseEmoji), ...day.entryNames].filter(Boolean).join(', ')}
                data-has-additional-tithi={Boolean(additionalName) || undefined}
                className={`
                  calendar-day relative flex flex-col items-center justify-start pt-1 pb-1 rounded-inset min-h-14
                  transition-all duration-150 cursor-pointer hover:bg-chandra-bg-elevated active:bg-chandra-bg-elevated
                  ${isSelected
                      ? 'border border-chandra-focus bg-chandra-indigo-cta text-chandra-text-primary'
                      : isToday
                      ? 'border border-chandra-gold/60 bg-chandra-gold/15'
                      : 'bg-chandra-bg-surface'}
                `}
              >
                <span className={`text-support font-semibold tabular-nums ${isToday && !isSelected ? 'text-chandra-gold' : 'text-chandra-text-primary'}`}>
                  {day.day}
                </span>
                <span className="text-xs" role="img" aria-label={phaseLabel(day.phaseEmoji)}>{day.phaseEmoji}</span>
                <span className="calendar-day-tithi" aria-hidden="true">
                  <span className="calendar-tithi-full">{day.tithiName}</span>
                  <span className="calendar-tithi-short">{COMPACT_TITHI_NAMES[day.tithiName] || day.tithiName}</span>
                </span>
                {additionalName && (
                  <span className="calendar-day-tithi calendar-grid-additional-tithi" aria-hidden="true">
                    <span className="calendar-tithi-full">+ {additionalName}</span>
                    <span className="calendar-tithi-short">+ {COMPACT_TITHI_NAMES[additionalName] || additionalName}</span>
                  </span>
                )}
                {day.entryNames.length > 0 && <span className="calendar-entry-marker" aria-hidden="true" />}
              </button>
                )
          })}
        </div>
        <div className="calendar-legend" aria-label="Calendar legend">
          <span><i className="calendar-today-key" aria-hidden="true" />Today</span>
          <span><i className="calendar-entry-marker" aria-hidden="true" />Festival or event</span>
          {calendarDays.some(day => day?.additionalTithi) && <span className="calendar-legend-additional-tithi"><span aria-hidden="true">+</span>Additional tithi after sunrise</span>}
        </div>
        </div>
        <div id="calendar-list-content" ref={listRef} className="calendar-date-list calendar-scroll-area" hidden={displayMode !== 'list'} onScroll={rememberScroll} tabIndex={0} role="region" aria-label="Daily Panchang for every date in the month">
          {calendarDays.filter(Boolean).map(day => {
            const isToday = day.dateKey === todayKey
            const isCompleted = day.dateKey < todayKey
            const dateLabel = [
              day.date.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
              day.startsMonth && (tradition === 'tamil' ? 'start of Tamil solar month' : 'start of lunar month'),
              isCompleted && 'completed',
            ].filter(Boolean).join(', ')
            const isLunarPhase = day.tithi.adjustedNumber === 15

            return (
              <Card key={day.day} as="article" className={`calendar-list-day ${isToday ? 'calendar-list-today' : ''}`} data-list-day={day.day} data-completed={isCompleted || undefined} data-month-start={day.startsMonth || undefined} aria-label={dateLabel}>
                <div className="calendar-list-date">
                  <h3 className="text-body font-semibold">
                    <button type="button" className="calendar-list-summary" onClick={event => openModal(day, event.currentTarget)} aria-label={`Open day summary for ${dateLabel}`} aria-haspopup="dialog">
                      <time dateTime={day.dateKey}>{day.day} {monthNames[day.date.getMonth()].slice(0, 3)}</time>
                    </button>
                  </h3>
                  <span className="text-support text-chandra-text-secondary">{day.date.toLocaleDateString('en-IN', { weekday: 'long' })}</span>
                  {isToday && <span className="calendar-list-today-badge text-meta text-chandra-gold" aria-current="date">Today</span>}
                </div>
                <dl className="calendar-list-anga">
                  <div>
                    <dt className="text-meta text-chandra-text-secondary">{day.additionalTithi ? 'Tithi at sunrise' : 'Tithi'}</dt>
                    <dd className="text-support font-semibold" data-lunar-phase={isLunarPhase || undefined}>{day.tithiName}</dd>
                  </div>
                  {[
                    ['Nakshatra', day.anga.nakshatra], ['Yoga', day.anga.yoga],
                    ['Karana', day.anga.karana], ['Vara', day.anga.vara],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <dt className="text-meta text-chandra-text-secondary">{label}</dt>
                      <dd className="text-support font-semibold">{value}</dd>
                    </div>
                  ))}
                  <div>
                    <dt className="text-meta text-chandra-text-secondary">{tradition === 'tamil' ? 'Tamil date' : 'Masa'}</dt>
                    <dd className="text-support font-semibold" data-calendar-month>{formatRegionalMonth(day.regionalMonth)}</dd>
                  </div>
                  {day.additionalTithi && (
                    <div className="calendar-list-additional-tithi">
                      <dt className="text-support text-chandra-text-secondary">{day.additionalTithi.label}<span aria-hidden="true"> ·</span></dt>
                      <dd className="text-support font-medium">{getCalendarTithiName(day.additionalTithi.tithi, tradition)}</dd>
                    </div>
                  )}
                </dl>
                {day.entryNames.length > 0 && (
                  <ul className="calendar-list-entries text-support" aria-label="Festivals and events">
                    {day.events.slice(0, 2).map(event => <li key={event.key}><FestivalName event={event} /></li>)}
                    {day.entryNames.length > 2 && (
                      <li>+{day.entryNames.length - 2} more</li>
                    )}
                  </ul>
                )}
              </Card>
            )
          })}
        </div>
      </div>

      </div>
        <CalendarDownloads viewedDate={currentDate} settings={settings} />
        </div>
      </div>

      <CalendarDaySummary day={active ? selectedDay : null} settings={settings} triggerRef={dayTriggerRef}
        onClose={closeModal} onSelectDate={onSelectDate} />
    </div>
  )
}

export default Calendar
