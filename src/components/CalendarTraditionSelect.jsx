import { ChevronDown } from 'lucide-react'
import { CALENDAR_TRADITIONS } from '../regionalCalendar.js'

export default function CalendarTraditionSelect({ tradition, onChange }) {
  return (
    <label className="calendar-tradition">
      <span>Calendar tradition</span>
      <span className="calendar-tradition-field">
        <span aria-hidden="true">{CALENDAR_TRADITIONS[tradition]?.name ?? 'Shared festivals'}</span>
        <ChevronDown size={16} strokeWidth={1.75} aria-hidden="true" />
        <select aria-label="Calendar tradition" value={tradition} onChange={event => onChange(event.target.value)}>
          <option value="">Shared festivals</option>
          {Object.entries(CALENDAR_TRADITIONS).map(([id, item]) => <option key={id} value={id}>{item.name}</option>)}
        </select>
      </span>
    </label>
  )
}
