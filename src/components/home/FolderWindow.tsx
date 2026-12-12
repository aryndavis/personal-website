import { href } from '../../router'
import { sections, site, type SectionKey } from '../../site'
import PixelIcon, { type IconName } from '../PixelIcon'
import PixelWindow from '../PixelWindow'

export interface Folder {
  key: SectionKey
  icon: IconName
  tone: 'lime' | 'mint' | 'pink'
  entries: { slug: string; title: string; path: string }[]
}

/** A section's folder: what it is and its newest entries. */
export default function FolderWindow({ folder: { key, icon, tone, entries }, onClose }: { folder: Folder; onClose: () => void }) {
  return (
    <PixelWindow title={sections[key].file} tone={tone} className={`folder-window folder-${key}`} movable onClose={onClose}>
      <div className="folder-head">
        <PixelIcon name={icon} size={44} />
        <div>
          <h2>
            <a href={href(sections[key].path)}>{sections[key].label}</a>
          </h2>
          <p>{sections[key].blurb}</p>
        </div>
      </div>
      <p className="folder-recent">{entries.length ? 'Recent:' : 'Nothing here yet. Check back soon!'}</p>
      <ul className="folder-list">
        {entries.map((entry) => (
          <li key={entry.slug}>
            <a href={href(entry.path)}>{entry.title}</a>
          </li>
        ))}
      </ul>
      <div className="folder-actions">
        <a className="pixel-button" href={href(sections[key].path)}>
          Open folder ▶
        </a>
        {key === 'education' && (
          <a className="pixel-button secondary" href={site.substack} target="_blank" rel="noopener noreferrer">
            ✉ Substack ↗
          </a>
        )}
      </div>
    </PixelWindow>
  )
}
