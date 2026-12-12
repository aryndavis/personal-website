import type { ReactNode } from 'react'

/** One shelf: a heading, a row of books that scrolls sideways, and the plank. */
export default function Shelf({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <section className="shelf" aria-labelledby={id}>
      <h2 id={id} className="shelf-label">
        {label}
      </h2>
      <div className="shelf-scroll">
        <ul className="shelf-row">{children}</ul>
      </div>
      <div className="shelf-plank" aria-hidden="true" />
    </section>
  )
}
