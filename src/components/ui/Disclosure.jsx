export default function Disclosure({ open, id, className = '', duration, children }) {
  return (
    <div
      id={id}
      className={['disclosure', className].filter(Boolean).join(' ')}
      data-open={open}
      data-duration={duration}
      inert={!open}
      aria-hidden={open ? undefined : true}
    >
      <div className="disclosure-clip">{children}</div>
    </div>
  )
}
