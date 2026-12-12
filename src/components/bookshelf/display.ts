// Links, labels and sizes shared by the bookshelf's pieces.
import type { Book, BookStatus } from '../../content/books'
import { href } from '../../router'
import { bookshelf } from '../../site'

export const newestFirst = (list: Book[]) => [...list].sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''))
export const bookLink = (book: Book) => href(`${bookshelf.path}/${book.slug}`)

export const dateLabel: Record<BookStatus, string> = { reading: 'Started', read: 'Finished', want: 'Want to read' }
// Shown when a book has no date.
export const statusLabel: Record<BookStatus, string> = { reading: 'Currently reading', read: 'Read', want: 'Want to read' }

// Stable, slightly varied spine sizes so the shelf doesn't look machine-made.
export function spineSize(book: Book) {
  let hash = 0
  for (const char of book.slug) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return { height: 150 + (hash % 50), width: Math.min(60, 38 + Math.round(book.title.length / 2)) }
}
