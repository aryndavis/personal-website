import type { Project } from '../../content/types'

/** A project's role, audience and format. */
export default function ProjectFacts({ project }: { project: Project }) {
  return (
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
  )
}
