import { useId } from 'react'
import { useSettings } from '../SettingsContext.jsx'
import { CALENDAR_TRADITIONS } from '../regionalCalendar.js'
import CalendarOptionsPanel from './CalendarOptionsPanel.jsx'

const DESCRIPTIONS = {
  '': ['Festivals across India.', 'Your lunar calendar.'],
  tamil: ['Months follow the Sun.', 'Shows Tamil festivals.'],
  telugu: ['Starts after new moon.', 'Shows Telugu festivals.'],
  ujjain: ['Starts after full moon.', 'Ujjain observances.'],
}
const OPTIONS = [['', 'Shared festivals'], ...Object.entries(CALENDAR_TRADITIONS).map(([id, { name }]) => [id, name])]

export default function CalendarTraditionOptions({ tradition }) {
  const { updateSettings } = useSettings()
  const groupId = useId()
  const selectedName = CALENDAR_TRADITIONS[tradition]?.name ?? 'Shared festivals'

  return (
    <CalendarOptionsPanel title="Calendar options" traditionName={selectedName}>
      <fieldset className="calendar-tradition-options">
        <legend className="sr-only">Calendar tradition</legend>
        {OPTIONS.map(([id, name], index) => {
          const nameId = `${groupId}-name-${index}`
          const descriptionId = `${groupId}-description-${index}`
          const [firstLine, secondLine] = DESCRIPTIONS[id]
          return (
            <label key={id} className="calendar-tradition-option">
              <input type="radio" name={groupId} value={id} checked={tradition === id}
                aria-labelledby={nameId} aria-describedby={descriptionId}
                onChange={() => updateSettings('calendarTradition', id || null)} />
              <span>
                <strong id={nameId}>{name}</strong>
                <span id={descriptionId}>{firstLine}<br />{secondLine}</span>
              </span>
            </label>
          )
        })}
      </fieldset>
    </CalendarOptionsPanel>
  )
}
