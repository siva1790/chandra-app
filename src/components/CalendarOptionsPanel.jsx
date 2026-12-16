import { useId, useRef, useState, useSyncExternalStore } from 'react'
import { ChevronDown } from 'lucide-react'

const TABLET = '(min-width: 600px)'
const DESKTOP = '(min-width: 900px)'

function subscribeToLayout(update) {
  const queries = [window.matchMedia(TABLET), window.matchMedia(DESKTOP)]
  queries.forEach(query => query.addEventListener('change', update))
  return () => queries.forEach(query => query.removeEventListener('change', update))
}

function getLayout() {
  if (window.matchMedia(DESKTOP).matches) return 'desktop'
  return window.matchMedia(TABLET).matches ? 'tablet' : 'mobile'
}

export default function CalendarOptionsPanel({ title, traditionName, children }) {
  const contentId = useId()
  const toggleRef = useRef(null)
  const layout = useSyncExternalStore(subscribeToLayout, getLayout, () => 'mobile')
  const [expanded, setExpanded] = useState({ tablet: true, mobile: false })
  const open = layout === 'desktop' || expanded[layout]

  function handleEscape(event) {
    if (event.key !== 'Escape' || event.defaultPrevented || layout === 'desktop' || !open) return
    event.preventDefault()
    setExpanded(previous => ({ ...previous, [layout]: false }))
    toggleRef.current?.focus()
  }

  return (
    <aside className="calendar-options-panel" aria-label={title} onKeyDown={handleEscape}>
      <h2 className="calendar-options-heading">
        <span className="calendar-options-title">{title}</span>
        <button ref={toggleRef} type="button" className="calendar-options-toggle"
          aria-expanded={open} aria-controls={contentId}
          onClick={() => setExpanded(previous => ({ ...previous, [layout]: !open }))}>
          <span>
            <span>{title}</span>
            {!open && <span className="calendar-options-current">{traditionName}</span>}
          </span>
          <ChevronDown size={16} strokeWidth={1.75} aria-hidden="true" />
        </button>
      </h2>
      <div id={contentId} className="calendar-options-body" hidden={!open}>{children}</div>
    </aside>
  )
}
