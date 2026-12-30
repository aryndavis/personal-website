import type { Project } from '../../content/types'
import Picture from '../Picture'

/** Screenshot or title slide on a project's card. Decorative there: the card's title and summary say what it is. */
export default function ProjectCover({ project }: { project: Project }) {
  if (!project.cover) return null
  // Cards are about a third of the page wide on a computer and the full width on a phone.
  return <Picture className="card-cover" src={project.cover.src} alt="" sizes="(min-width: 860px) 400px, 100vw" />
}
