import type { Project } from '../../content/types'

// Web links, or a file on this site (/files/deck.pdf).
const isShownLink = (url: string) => /^https?:\/\//i.test(url) || url.startsWith('/files/')

/** A project's outside links (live demo, code, slides) as buttons. */
export default function ProjectLinks({ project }: { project: Project }) {
  const links = (project.links ?? []).filter((link) => isShownLink(link.href))
  if (!links.length) return null
  return (
    <p className="project-links">
      {links.map((link) => (
        <a key={link.href} className="pixel-button secondary" href={link.href} target="_blank" rel="noopener noreferrer">
          {link.label}
        </a>
      ))}
    </p>
  )
}
