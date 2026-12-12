import type { Project } from '../../content/types'
import { href } from '../../router'
import { projectPath } from '../../site'
import PixelIcon from '../PixelIcon'
import PixelWindow from '../PixelWindow'

/** The newest project people can open and try. */
export default function FeaturedProject({ featured }: { featured: Project }) {
  return (
    <PixelWindow title="featured_project.cur" tone="cream" className="featured">
      <div className="featured-screen" aria-hidden="true">
        <span className="eq">
          {Array.from({ length: 12 }, (_, i) => (
            <i key={i} />
          ))}
        </span>
        <PixelIcon name="star" size={40} />
      </div>
      <p className="featured-label">▶ Latest build</p>
      <a className="featured-link" href={href(projectPath(featured))}>
        {featured.title}
      </a>
    </PixelWindow>
  )
}
