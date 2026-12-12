import type { Project } from '../../content/types'

/** Screenshot or title slide on a project's card. Decorative there: the card's title and summary say what it is. */
export default function ProjectCover({ project }: { project: Project }) {
  if (!project.cover) return null
  return <img className="card-cover" src={`${import.meta.env.BASE_URL}${project.cover.src}`} alt="" loading="lazy" />
}
