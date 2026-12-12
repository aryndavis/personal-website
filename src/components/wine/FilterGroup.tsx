/** One row of filter buttons. Only choices that some bottle on the rack has are shown. */
export default function FilterGroup<T extends string>({ label, options, labels, chosen, onToggle }: {
  label: string
  options: readonly T[]
  labels?: Record<T, string>
  chosen: T[]
  onToggle: (option: T) => void
}) {
  if (!options.length) return null
  return (
    <div className="filter-group" role="group" aria-label={label}>
      <span className="filter-label">{label}</span>
      <div className="filter-chips">
        {options.map((option) => (
          <button key={option} type="button" className="filter-chip" aria-pressed={chosen.includes(option)} onClick={() => onToggle(option)}>
            {labels?.[option] ?? option}
          </button>
        ))}
      </div>
    </div>
  )
}
