import { useId } from 'react'
import type { Book } from '../../content/books'
import { formatDate } from '../../content/types'
import { bookshelf } from '../../site'
import Popup from '../Popup'
import Rating from '../Rating'
import { dateLabel, statusLabel } from './display'

/** One book's pop-up: when I read it, my rating and note, and what it's about. */
export default function BookPopup({ book }: { book: Book }) {
  const titleId = useId()
  return (
    <Popup fileName={`bookshelf/${book.slug}.book`} closePath={bookshelf.path} titleId={titleId} contentKey={book.slug}>
      <p className="post-date">
        {book.status === 'want' || !book.date ? (
          statusLabel[book.status]
        ) : (
          <>
            {dateLabel[book.status]} <time dateTime={book.date}>{formatDate(book.date)}</time>
          </>
        )}
      </p>
      <div className="book-detail">
        <div className={`cover cover-static spine-${book.color}`} aria-hidden="true">
          <span className="cover-title">{book.title}</span>
          <span className="cover-author">{book.author}</span>
        </div>
        <div>
          <h2 id={titleId} tabIndex={-1} className="post-title">
            {book.title}
          </h2>
          <p className="book-author">by {book.author}</p>
          {book.rating !== undefined ? (
            <Rating value={book.rating} />
          ) : (
            book.status === 'reading' && (
              <p className="book-rating-pending">
                <span aria-hidden="true">
                  <Rating value={0} />
                </span>
                Rating: when I finish
              </p>
            )
          )}
          {book.note && <p className="book-note">{book.note}</p>}
          {book.summary && (
            <section className="book-section">
              <h3>About the book</h3>
              <p className="book-note">{book.summary}</p>
            </section>
          )}
        </div>
      </div>
    </Popup>
  )
}
