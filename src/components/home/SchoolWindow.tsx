import { assignmentLinks, school } from '../../content/school'
import { href } from '../../router'
import PixelIcon from '../PixelIcon'
import PixelWindow from '../PixelWindow'

const assignments = assignmentLinks()

/** My M.Ed. program: relevant courses and the assignments I can share. */
export default function SchoolWindow({ onClose }: { onClose: () => void }) {
  return (
    <PixelWindow title="school_notes.txt" tone="peach" className="school-window" movable onClose={onClose} labelledBy="school-title">
      <div className="folder-head">
        <PixelIcon name="notebook" size={40} />
        <div>
          <h2 id="school-title">Back in school</h2>
          <p>
            {school.program}, {school.school} · expected {school.expected}
          </p>
        </div>
      </div>
      <p className="folder-recent">Relevant courses:</p>
      <ul className="folder-list">
        {school.courses.map((course) => (
          <li key={course}>{course}</li>
        ))}
      </ul>
      <p className="folder-recent">Assignments:</p>
      {assignments.length ? (
        <ul className="folder-list">
          {assignments.map((assignment) => (
            <li key={assignment.path}>
              {assignment.external ? (
                <a href={assignment.path} target="_blank" rel="noopener noreferrer">
                  {assignment.title}
                </a>
              ) : (
                <a href={href(assignment.path)}>{assignment.title}</a>
              )}
              {assignment.course && <span className="school-course"> · {assignment.course}</span>}
            </li>
          ))}
        </ul>
      ) : (
        <p className="school-soon">Coming soon, once there’s something to share!</p>
      )}
    </PixelWindow>
  )
}
