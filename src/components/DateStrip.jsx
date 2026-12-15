import { useState, useRef } from 'react'
import DatePickerSheet from './DatePickerSheet'
import Button from './ui/Button'
import { indianDateKey, pickerDateFromKey } from '../civilDate.js'

/**
 * DateStrip — shared date navigation bar used on Day View, Calendar, and Panchang.
 *
 * Props:
 *   date          Date     — currently selected date
 *   onDateChange  fn(Date) — called when date changes (arrow tap, picker selection, "Go to Today")
 *   mode          'day' | 'month'
 *                   'day'   — arrows step ±1 day   (Day View, Panchang)
 *                   'month' — arrows step ±1 month with day clamping (Calendar)
 */
const DateStrip = ({ date, onDateChange, onPickerSelect, onTodaySelect, mode = 'day', monthOnly = false, responsive = false, dateButtonRef }) => {
  const [pickerOpen, setPickerOpen] = useState(false)
  const pickerTriggerRef = useRef(null)
  const stripRef = useRef(null)

  const today = pickerDateFromKey(indianDateKey())
  const isToday = mode === 'month'
    ? date.getMonth() === today.getMonth() && date.getFullYear() === today.getFullYear()
    : date.toDateString() === today.toDateString()

  const prev = () => {
    const d = new Date(date)
    if (mode === 'day') {
      d.setDate(d.getDate() - 1)
    } else {
      const newMonth = d.getMonth() === 0 ? 11 : d.getMonth() - 1
      const newYear  = d.getMonth() === 0 ? d.getFullYear() - 1 : d.getFullYear()
      const maxDay   = new Date(newYear, newMonth + 1, 0).getDate()
      d.setFullYear(newYear, newMonth, Math.min(d.getDate(), maxDay))
    }
    onDateChange(d)
  }

  const next = () => {
    const d = new Date(date)
    if (mode === 'day') {
      d.setDate(d.getDate() + 1)
    } else {
      const newMonth = d.getMonth() === 11 ? 0 : d.getMonth() + 1
      const newYear  = d.getMonth() === 11 ? d.getFullYear() + 1 : d.getFullYear()
      const maxDay   = new Date(newYear, newMonth + 1, 0).getDate()
      d.setFullYear(newYear, newMonth, Math.min(d.getDate(), maxDay))
    }
    onDateChange(d)
  }

  const goToToday = () => {
    const todayDate = today
    if (onTodaySelect) onTodaySelect(todayDate)
    else onDateChange(todayDate)
  }

  // Label format:
  //   day mode   → "Saturday, 9 May 2026"
  //   month mode → "May 2026"
  const label = mode === 'month'
    ? date.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
    : date.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

  function closePicker() {
    if (!pickerTriggerRef.current?.getClientRects().length) {
      pickerTriggerRef.current = Array.from(stripRef.current.querySelectorAll('button[aria-haspopup="dialog"]'))
        .find(button => button.getClientRects().length)
    }
    setPickerOpen(false)
  }

  function renderPicker(placement) {
    return (
      <button
        ref={placement === 'date-strip-inline-picker' ? dateButtonRef : undefined}
        type="button"
        onClick={event => {
          pickerTriggerRef.current = event.currentTarget
          setPickerOpen(true)
        }}
        aria-label={`Selected ${monthOnly ? 'month' : 'date'}: ${label}. Tap to change.`}
        aria-haspopup="dialog"
        className={`${placement} flex flex-1 flex-col items-center gap-0.5 rounded-control px-3 py-1 transition-all hover:bg-chandra-bg-elevated`}
      >
        <p className="text-center text-body font-semibold text-chandra-text-primary">
          {responsive && mode === 'day' ? <>
            <span className="date-strip-full">
              <span className="date-strip-weekday">{date.toLocaleDateString('en-IN', { weekday: 'long' })}</span>
              <span className="date-strip-comma">, </span>
              <span>{date.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
            </span>
            <span className="date-strip-compact hidden" aria-hidden="true">
              <span className="block">{date.toLocaleDateString('en-IN', { weekday: 'short' })}</span>
              {date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
            </span>
          </> : label}
        </p>
        {isToday && !responsive && <p className="text-xs text-chandra-gold">Today</p>}
      </button>
    )
  }

  return (
    <>
      <div ref={stripRef} className={`${responsive ? 'calendar-datebar ' : ''}flex flex-col items-center gap-1 mb-6`}>
        {responsive && monthOnly && renderPicker('date-strip-stacked-picker')}
        {/* Arrows + date label row */}
        <div className="flex w-full items-center justify-between rounded-card border border-white/10 bg-chandra-bg-surface px-1 py-1">
          <button
            onClick={prev}
            aria-label={mode === 'day' ? 'Previous day' : 'Previous month'}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-icon px-3 py-1 text-xl text-chandra-gold transition-colors hover:bg-chandra-bg-elevated"
          >‹</button>

          {renderPicker('date-strip-inline-picker')}

          <button
            onClick={next}
            aria-label={mode === 'day' ? 'Next day' : 'Next month'}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-icon px-3 py-1 text-xl text-chandra-gold transition-colors hover:bg-chandra-bg-elevated"
          >›</button>
        </div>

        {/* Go to Today — only shown when not on today */}
        {responsive ? (
          <button type="button" onClick={goToToday} disabled={isToday} className="calendar-today-button">Today</button>
        ) : !isToday && (
          <Button
            onClick={goToToday}
            className="w-full"
          >
            Go to Today
          </Button>
        )}
      </div>

      <DatePickerSheet
        open={pickerOpen}
        onClose={closePicker}
        selectedDate={date}
        onSelect={(d) => {
          if (onPickerSelect) onPickerSelect(d)
          else onDateChange(d)
          closePicker()
        }}
        triggerRef={pickerTriggerRef}
        monthOnly={monthOnly}
      />
    </>
  )
}

export default DateStrip
