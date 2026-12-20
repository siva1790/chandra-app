import { useId, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import useMediaQuery from '../useMediaQuery.js'
import Disclosure from './ui/Disclosure.jsx'

const TABLET = '(min-width: 600px)'
const DESKTOP = '(min-width: 900px)'

export default function CalendarOptionsPanel({ title, traditionName, tabletInitiallyOpen = true, children }) {
  const contentId = useId()
  const toggleRef = useRef(null)
  const tablet = useMediaQuery(TABLET)
  const desktop = useMediaQuery(DESKTOP)
  const layout = desktop ? 'desktop' : tablet ? 'tablet' : 'mobile'
  const [expanded, setExpanded] = useState({ tablet: tabletInitiallyOpen, mobile: false })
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
            <span className="disclosure" data-open={!open} data-duration="slow" aria-hidden={open || undefined}>
              <span className="disclosure-clip">
                <span className="calendar-options-current">{traditionName}</span>
              </span>
            </span>
          </span>
          <ChevronDown className="disclosure-caret" size={16} strokeWidth={1.75} aria-hidden="true" />
        </button>
      </h2>
      <Disclosure id={contentId} open={open} duration="slow">
        <div className="calendar-options-body">{children}</div>
      </Disclosure>
    </aside>
  )
}
