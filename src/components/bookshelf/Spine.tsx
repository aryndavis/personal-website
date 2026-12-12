import type { CSSProperties } from 'react'
import type { Book } from '../../content/books'
import { bookLink, spineSize } from './display'

/** A book on the shelf, spine out. */
export default function Spine({ book }: { book: Book }) {
  const { height, width } = spineSize(book)
  return (
    <li className={`spine spine-${book.color}`} style={{ '--spine-h': `${height}px`, '--spine-w': `${width}px` } as CSSProperties}>
      <a className="spine-link" href={bookLink(book)} data-slug={book.slug}>
        <span className="spine-title">{book.title}</span>
        <span className="sr-only">, by {book.author}</span>
      </a>
    </li>
  )
}
