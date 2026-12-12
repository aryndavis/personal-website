import { site } from '../../site'
import PixelIcon from '../PixelIcon'
import PixelWindow from '../PixelWindow'

/** How to reach me. */
export default function MailWindow({ onClose }: { onClose: () => void }) {
  return (
    <PixelWindow title="mail.exe" tone="blue" className="mail-window" movable onClose={onClose}>
      <div className="folder-head">
        <PixelIcon name="mail" size={44} />
        <p>
          Have a project, a question, or a bottle recommendation?
          <br />
          <a href={`mailto:${site.email}`}>{site.email}</a>
          <br />
          Or find me on{' '}
          <a href={site.linkedin} target="_blank" rel="noopener noreferrer">
            LinkedIn
          </a>{' '}
          and, for creative stuff,{' '}
          <a href={site.instagram} target="_blank" rel="noopener noreferrer">
            Instagram
          </a>
          .
        </p>
      </div>
    </PixelWindow>
  )
}
