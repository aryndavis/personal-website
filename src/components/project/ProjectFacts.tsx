import type { Project } from '../../content/types'

/** A project's role, audience and format. */
export default function ProjectFacts({ project }: { project: Project }) {
  // The wrapper is a size container, so the list can switch to rows when its own box is narrow (a card), whatever
  // the window width.
  return (
    <div className="facts-box">
      <dl className="facts">
        <div>
          <dt>Role</dt>
          <dd>{project.role}</dd>
        </div>
        <div>
          <dt>For</dt>
          <dd>{project.audience}</dd>
        </div>
        <div>
          <dt>Format</dt>
          <dd>{project.format}</dd>
        </div>
      </dl>
    </div>
  )
}
