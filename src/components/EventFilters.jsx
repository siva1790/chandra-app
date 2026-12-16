export default function EventFilters({ common, observances, selected, onChange }) {
  const isSelected = id => id === 'all' ? selected.size === 0 : selected.has(id)
  const renderFilters = filters => filters.map(([id, label]) => (
    <button key={id} type="button" className="events-filter-chip"
      data-filter={id} aria-pressed={isSelected(id)} onClick={() => onChange(id)}>
      {label}
    </button>
  ))

  return (
    <div className="events-filter-groups">
      <fieldset>
        <legend>Event type</legend>
        <div className="events-filters">{renderFilters(common)}</div>
      </fieldset>
      <fieldset>
        <legend>Observances</legend>
        <div className="events-filters">{renderFilters(observances)}</div>
      </fieldset>
    </div>
  )
}
