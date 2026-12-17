const Toggle = ({ on, onToggle, label, disabled = false, size = 'md' }) => {
  const compact = size === 'sm'
  const trackClass = compact ? 'h-5 w-9 rounded-pill' : 'h-[26px] w-11 rounded-pill'
  const knobClass = compact
    ? `left-0.5 h-4 w-4 ${on ? 'translate-x-[13px]' : 'translate-x-0'}`
    : `left-[3px] h-5 w-5 ${on ? 'translate-x-4' : 'translate-x-0'}`

  return (
    <button
      type="button"
      onClick={onToggle}
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      className={[
        'relative inline-flex shrink-0 items-center p-0 toggle-track',
        'border-[1.5px] border-white/15',
        'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-chandra-focus',
        'disabled:cursor-not-allowed disabled:opacity-45',
        on ? 'bg-chandra-gold' : 'bg-[#2A3050]',
        trackClass,
      ].join(' ')}
    >
      <span
        aria-hidden="true"
        className={[
          'toggle-thumb absolute top-1/2 block -translate-y-1/2 rounded-pill bg-chandra-text-primary shadow-[0_1px_4px_rgba(0,0,0,0.45)]',
          knobClass,
        ].join(' ')}
      />
    </button>
  )
}

export default Toggle
