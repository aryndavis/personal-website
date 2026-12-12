import { href } from '../../router'
import { bookshelf, sections, site } from '../../site'
import PixelIcon from '../PixelIcon'

/** Desktop shortcuts to every section. */
export default function DesktopIcons() {
  return (
    <nav className="desktop-icons" aria-label="Shortcuts">
      <a href={href(sections.portfolio.path)}>
        <PixelIcon name="folder" size={40} />
        <span>Portfolio</span>
      </a>
      <a href={href(sections.education.path)}>
        <PixelIcon name="notebook" size={36} />
        <span>Edu blog</span>
      </a>
      <a href={href(sections.engineering.path)}>
        <PixelIcon name="floppy" size={36} />
        <span>Eng notes</span>
      </a>
      <a href={href(sections.wine.path)}>
        <PixelIcon name="glass" size={30} />
        <span>{sections.wine.label}</span>
      </a>
      <a href={href(bookshelf.path)}>
        <PixelIcon name="books" size={36} />
        <span>Bookshelf</span>
      </a>
      <a href={`mailto:${site.email}`}>
        <PixelIcon name="mail" size={40} />
        <span>Email</span>
      </a>
    </nav>
  )
}
