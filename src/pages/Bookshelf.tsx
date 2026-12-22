import BookPopup from '../components/bookshelf/BookPopup'
import Cover from '../components/bookshelf/Cover'
import { bookLink, newestFirst } from '../components/bookshelf/display'
import Shelf from '../components/bookshelf/Shelf'
import Spine from '../components/bookshelf/Spine'
import PixelIcon from '../components/PixelIcon'
import PixelWindow from '../components/PixelWindow'
import { useFocusReturn } from '../components/Popup'
import { books } from '../content/books'
import { href } from '../router'
import { bookshelf, site } from '../site'

export default function BookshelfPage({ slug }: { slug?: string }) {
  useFocusReturn(slug)
  const open = slug ? books.find((book) => book.slug === slug) : undefined
  const reading = newestFirst(books.filter((book) => book.status === 'reading'))
  const read = newestFirst(books.filter((book) => book.status === 'read'))
  const want = books.filter((book) => book.status === 'want')
  const groups = [
    { label: 'Currently reading', list: reading },
    { label: 'Read', list: read },
    { label: 'Want to read', list: want },
  ]

  return (
    <div className="bookshelf-page">
      <section className="page-hero" aria-labelledby="page-title">
        <p className="page-path">
          <a href={href('/')}>C:\HOME</a> \ {bookshelf.file.toUpperCase()}
        </p>
        <h1 id="page-title" className="mega">
          Bookshelf
          <span className="mega-ext">.db</span>
        </h1>
        <PixelWindow title="readme_bookshelf.txt" tone="lilac" className="page-intro">
          <div className="intro-row">
            <PixelIcon name="books" size={56} />
            <div>
              <p>
                {bookshelf.blurb} This is just the highlight reel. My whole collection lives in my library, if you want to snoop!
              </p>
              <a className="pixel-button secondary" href={site.library} target="_blank" rel="noopener noreferrer">
                📚 Browse my full library ↗
              </a>
            </div>
          </div>
        </PixelWindow>
      </section>

      {slug !== undefined && !open && (
        <PixelWindow title="error.exe" tone="pink" className="error-window">
          <p className="error-line" role="alert">
            <span className="error-badge" aria-hidden="true">×</span> ERROR! That book isn’t on the shelf.
          </p>
          <a className="pixel-button" href={href(bookshelf.path)}>
            OK
          </a>
        </PixelWindow>
      )}

      <PixelWindow title={bookshelf.file} tone="cream" className="shelf-window">
        {reading.length > 0 && (
          <Shelf id="shelf-reading" label={`Currently reading (${reading.length})`}>
            {reading.map((book) => (
              <Cover key={book.slug} book={book} />
            ))}
          </Shelf>
        )}
        {read.length > 0 && (
          <Shelf id="shelf-read" label={`Read (${read.length})`}>
            {read.map((book) => (
              <Spine key={book.slug} book={book} />
            ))}
          </Shelf>
        )}
        {want.length > 0 && (
          <Shelf id="shelf-want" label={`Want to read (${want.length})`}>
            {want.map((book) => (
              <Spine key={book.slug} book={book} />
            ))}
          </Shelf>
        )}
      </PixelWindow>

      <PixelWindow title="index.txt" tone="cream" className="archive">
        <h2 className="archive-title">Every book on the shelf</h2>
        {groups.map(
          ({ label, list }) =>
            list.length > 0 && (
              <div key={label} className="archive-group">
                <h3>{label}</h3>
                <ul className="archive-list">
                  {list.map((book) => (
                    <li key={book.slug}>
                      <a href={bookLink(book)}>{book.title}</a>
                      <span className="archive-meta">{book.author}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ),
        )}
      </PixelWindow>

      {open && <BookPopup book={open} />}
    </div>
  )
}
