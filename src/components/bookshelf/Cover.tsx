import type { Book } from '../../content/books'
import { bookLink } from './display'

/** A book I'm reading, shown face out with a "now reading" ribbon. */
export default function Cover({ book }: { book: Book }) {
  return (
    <li className={`cover spine-${book.color}`}>
      <a className="cover-link" href={bookLink(book)} data-slug={book.slug}>
        <span className="cover-title">{book.title}</span>
        <span className="cover-author">{book.author}</span>
      </a>
      <span className="cover-ribbon" aria-hidden="true">
        now reading
      </span>
    </li>
  )
}
