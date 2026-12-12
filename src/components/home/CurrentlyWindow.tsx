import { currentlyReading } from '../../content/books'
import type { Project } from '../../content/types'
import { href } from '../../router'
import { bookshelf, projectPath, sections } from '../../site'
import PixelWindow from '../PixelWindow'

/** What I'm building, reading and sipping right now. */
export default function CurrentlyWindow({ building, onClose }: { building?: Project; onClose: () => void }) {
  return (
    <PixelWindow title="currently.txt" tone="lilac" className="currently-window" movable onClose={onClose}>
      <dl className="currently">
        <div>
          <dt>Building</dt>
          <dd>
            <a href={href(building ? projectPath(building) : sections.portfolio.path)}>{building?.title ?? 'something new'}</a>
          </dd>
        </div>
        <div>
          <dt>Reading</dt>
          <dd>
            {currentlyReading.length > 0 ? (
              currentlyReading.map((book, i) => (
                <span key={book.slug}>
                  {i > 0 && ' & '}
                  <a href={href(`${bookshelf.path}/${book.slug}`)}>{book.title}</a>
                </span>
              ))
            ) : (
              <a href={href(bookshelf.path)}>between books</a>
            )}
          </dd>
        </div>
        <div>
          <dt>Sipping</dt>
          <dd>something interesting</dd>
        </div>
      </dl>
    </PixelWindow>
  )
}
