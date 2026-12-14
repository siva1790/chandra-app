import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Download, FileDown, Info, Share2 } from 'lucide-react'
import { cities } from '../cities.js'
import {
  CALENDAR_DOWNLOAD_ANCHOR, CALENDAR_DOWNLOAD_DESCRIPTION, CALENDAR_DOWNLOAD_TITLE, CALENDAR_DOWNLOAD_YEAR,
  CALENDAR_SHARE_TEXT, CALENDAR_SHARE_URL,
  MONTH_NAMES, PDF_EDITIONS, PDF_SYSTEMS, calendarDownloadName,
} from '../calendarDownloads.js'
import { loadCalendarPdf } from '../calendarPdfFile.js'
import './CalendarDownloads.css'

const CalendarPdfPage = lazy(() => import('./CalendarPdfPage.jsx'))

const byName = new Map(cities.map(city => [city.name, city]))
const cityOptions = [...byName.values()].sort((a, b) => a.name.localeCompare(b.name))
const icon = { size: 16, strokeWidth: 1.75, 'aria-hidden': true }
const shareMessage = CALENDAR_SHARE_TEXT + '\n\n' + CALENDAR_SHARE_URL

function selectShareMessage(field) {
  field?.focus()
  field?.select()
}

function saveFile(url, name) {
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
}

function SegmentedOptions({ label, name, options, value, onChange }) {
  return (
    <fieldset className="calendar-download-toggle">
      <legend>{label}</legend>
      <div className="segmented-control">
        {options.map(([key, text]) => (
          <label key={key}>
            <input type="radio" name={name} value={key} checked={value === key} onChange={() => onChange(key)} />
            <span>{text}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

function CalendarPreview({ edition, options, page, setPage, result, retry }) {
  const fullYear = options.month === null
  const shownMonth = fullYear ? page - 1 : options.month
  const label = shownMonth < 0 ? '2027 year overview' : MONTH_NAMES[shownMonth] + ' 2027'

  return (
    <aside className="calendar-download-preview" aria-label="PDF preview">
      <div className="calendar-download-preview-heading">
        <span>PDF preview</span>
        {fullYear && <div className="calendar-download-preview-nav">
          <button type="button" aria-label="Previous preview page" disabled={page === 0} onClick={() => setPage(page - 1)}>
            <ChevronLeft {...icon} />
          </button>
          <span aria-live="polite">{page + 1} / 13</span>
          <button type="button" aria-label="Next preview page" disabled={page === 12} onClick={() => setPage(page + 1)}>
            <ChevronRight {...icon} />
          </button>
        </div>}
      </div>
      {result?.error ? (
        <div className="calendar-download-preview-message">
          <p role="status">The calendar PDF could not be loaded.</p>
          <button className="calendar-download-button" type="button" onClick={retry}>Try again</button>
        </div>
      ) : result?.bytes ? (
        <Suspense fallback={<p className="calendar-download-preview-message" role="status">Loading PDF preview…</p>}>
          <CalendarPdfPage bytes={result.bytes} pageIndex={fullYear ? page : 0}
            label={label} locale={edition.locale} onPageChange={setPage} />
        </Suspense>
      ) : (
        <p className="calendar-download-preview-message" role="status">Preparing PDF…</p>
      )}
      <p className="calendar-download-preview-details">
        <strong>{edition.label} · {PDF_SYSTEMS[options.system]}</strong>
        <span>{options.location?.name || 'Standard edition'} · A4 landscape</span>
      </p>
    </aside>
  )
}

export default function CalendarDownloads({ viewedDate, settings }) {
  const [language, setLanguage] = useState('en')
  const [theme, setTheme] = useState('light')
  const [period, setPeriod] = useState('year')
  const [format, setFormat] = useState('print')
  const [page, setPage] = useState(0)
  const [chosenCity, setChosenCity] = useState(null)
  const [chosenSystem, setChosenSystem] = useState(null)
  const [monthChoice, setMonthChoice] = useState(null)
  const [loadPreview, setLoadPreview] = useState(false)
  const [documentResult, setDocumentResult] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const [savedOptions, setSavedOptions] = useState(null)
  const [shareStatus, setShareStatus] = useState(null)
  const sectionRef = useRef(null)

  useEffect(() => {
    if (window.location.hash === '#' + CALENDAR_DOWNLOAD_ANCHOR) {
      const frame = window.requestAnimationFrame(() => sectionRef.current?.scrollIntoView({ block: 'start' }))
      return () => window.cancelAnimationFrame(frame)
    }
  }, [])

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setLoadPreview(true)
        observer.disconnect()
      }
    }, { rootMargin: '300px' })
    observer.observe(sectionRef.current)
    return () => observer.disconnect()
  }, [])

  const viewKey = viewedDate.getFullYear() + '-' + viewedDate.getMonth()
  const month = monthChoice?.viewKey === viewKey ? monthChoice.month
    : viewedDate.getFullYear() === CALENDAR_DOWNLOAD_YEAR ? viewedDate.getMonth() : 0
  const edition = PDF_EDITIONS[language]
  const custom = language === 'en'
  const location = byName.get(chosenCity ?? settings.city) ?? byName.get('Bengaluru')
  const system = edition.system ?? chosenSystem ?? (settings.calendarTradition === 'tamil'
    ? 'solar'
    : settings.calendarTradition === 'ujjain' || settings.calendarSystem === 'Purnimant' ? 'purnimant' : 'amavasyant')

  const selectedMonth = period === 'year' ? null : month
  const pdfLocation = custom ? location : undefined
  const options = useMemo(() => ({
    language, theme, location: pdfLocation, system, month: selectedMonth, format,
  }), [language, theme, pdfLocation, system, selectedMonth, format])
  const result = documentResult?.options === options && documentResult.attempt === attempt ? documentResult : null

  useEffect(() => {
    if (!loadPreview) return
    const controller = new AbortController()
    loadCalendarPdf(options, controller.signal).then(
      bytes => {
        if (!controller.signal.aborted) setDocumentResult({ options, attempt, bytes })
      },
      () => {
        if (!controller.signal.aborted) setDocumentResult({ options, attempt, error: true })
      },
    )
    return () => controller.abort()
  }, [loadPreview, options, attempt])

  function download() {
    setShareStatus(null)
    const url = URL.createObjectURL(new Blob([result.bytes], { type: 'application/pdf' }))
    saveFile(url, calendarDownloadName(options))
    window.setTimeout(() => URL.revokeObjectURL(url), 30000)
    setSavedOptions(options)
  }

  async function shareCalendar() {
    setShareStatus(null)
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: 'Free 2027 Hindu calendar', text: CALENDAR_SHARE_TEXT, url: CALENDAR_SHARE_URL })
        return
      } catch (error) {
        if (error.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(shareMessage)
      setShareStatus('copied')
    } catch {
      setShareStatus('manual')
    }
  }

  return (
    <section id={CALENDAR_DOWNLOAD_ANCHOR} className="calendar-downloads" ref={sectionRef} aria-labelledby="calendar-download-title">
      <div className="calendar-download-inner">
        <div>
          <header className="calendar-download-intro">
            <span className="calendar-download-icon"><FileDown {...icon} /></span>
            <div>
              <h2 id="calendar-download-title">{CALENDAR_DOWNLOAD_TITLE}</h2>
              <p>{CALENDAR_DOWNLOAD_DESCRIPTION}</p>
            </div>
          </header>
          <fieldset className="calendar-download-form">
            <legend className="sr-only">Calendar PDF options</legend>
            <label className="calendar-download-field">
              <span>PDF language</span>
              <select className="chandra-select" value={language} onChange={event => setLanguage(event.target.value)}>
                {Object.entries(PDF_EDITIONS).map(([code, option]) => <option key={code} value={code}>{option.label}</option>)}
              </select>
            </label>
            <SegmentedOptions label="PDF appearance" name="calendar-pdf-appearance" value={theme}
              options={[[ 'light', 'Light' ], [ 'dark', 'Dark' ]]}
              onChange={setTheme} />

            {custom ? (
              <>
                <label className="calendar-download-field calendar-download-location-field">
                  <span>Calendar system</span>
                  <select className="chandra-select" value={system} onChange={event => setChosenSystem(event.target.value)}>
                    {Object.entries(PDF_SYSTEMS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </label>
                <label className="calendar-download-field calendar-download-location-field">
                  <span>Calculation city</span>
                  <select className="chandra-select" value={location.name} onChange={event => setChosenCity(event.target.value)}>
                    {cityOptions.map(place => <option key={place.name}>{place.name}</option>)}
                  </select>
                </label>
              </>
            ) : (
              <p className="calendar-download-standard">
                <Info {...icon} />
                <span><strong>Standard edition · {PDF_SYSTEMS[system]}</strong>Uses a fixed calculation location.</span>
              </p>
            )}
            <SegmentedOptions label="Download range" name="calendar-pdf-range" value={period}
              options={[[ 'year', 'Full year' ], [ 'month', 'Single month' ]]}
              onChange={value => { setPeriod(value); setPage(0) }} />
            <SegmentedOptions label="PDF format" name="calendar-pdf-format" value={format}
              options={[[ 'digital', 'Digital' ], [ 'print', 'Print' ]]}
              onChange={setFormat} />
            <div className="calendar-download-actions">
              {period === 'month' && (
                <label className="calendar-download-field calendar-download-month-field">
                  <span>Month</span>
                  <select className="chandra-select" value={month} onChange={event => setMonthChoice({ viewKey, month: Number(event.target.value) })}>
                    {MONTH_NAMES.map((name, index) => <option key={name} value={index}>{name} {CALENDAR_DOWNLOAD_YEAR}</option>)}
                  </select>
                </label>
              )}
              <button type="button" className="calendar-download-button calendar-download-share"
                aria-label="Share 2027 calendar" onClick={shareCalendar}>
                <Share2 {...icon} />Share
              </button>
              <button type="button" className="calendar-download-button calendar-download-primary" onClick={download} disabled={!result?.bytes}>
                <Download {...icon} />{period === 'year' ? 'Download 2027 calendar' : 'Download month'}
              </button>
            </div>
          </fieldset>
          {shareStatus === 'manual' && (
            <label className="calendar-download-field calendar-download-share-message">
              <span>Copy this message and link to share</span>
              <textarea ref={selectShareMessage} readOnly value={shareMessage} rows={5} />
            </label>
          )}
          <div className="calendar-download-status" role="status">
            {shareStatus === 'copied' ? 'Share message and link copied.' : savedOptions === options ? 'Calendar PDF ready.' : null}
          </div>
        </div>
        <CalendarPreview edition={edition} options={options} page={page} setPage={setPage}
          result={result} retry={() => setAttempt(value => value + 1)} />
      </div>
    </section>
  )
}
