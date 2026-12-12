import PixelIcon from '../components/PixelIcon'
import PixelWindow from '../components/PixelWindow'
import { projectsIn } from '../content/portfolio'
import type { Track } from '../content/types'
import { href } from '../router'
import { portfolioTracks, projectPath, sections } from '../site'
import PageHero from '../components/PageHero'

const tracks = Object.keys(portfolioTracks) as Track[]

/** /portfolio: a door into each track. */
export default function PortfolioHome() {
  return (
    <div className="collection collection-portfolio">
      <PageHero
        sectionKey="portfolio"
        trail={[sections.portfolio]}
        icon="folder"
        headline={
          <>
            Portfolio
            <span className="mega-ext">.exe</span>
          </>
        }
        intro={<p>Two kinds of work, each in its own folder: the courses, clubs and classes I’ve designed and taught, and software I’ve designed and built.</p>}
      />
      <ul className="portfolio-doors">
        {tracks.map((track, i) => {
          const folder = portfolioTracks[track]
          const list = projectsIn(track)
          return (
            <li key={track}>
              <PixelWindow as="section" title={folder.file} tone={i === 0 ? 'mint' : 'lime'} labelledBy={`door-${track}`}>
                <div className="folder-head">
                  <PixelIcon name={track === 'curriculum' ? 'notebook' : 'folder'} size={44} />
                  <div>
                    <h2 id={`door-${track}`}>
                      <a href={href(folder.path)}>{folder.label}</a>
                    </h2>
                    <p>{folder.blurb}</p>
                  </div>
                </div>
                <p className="folder-recent">Inside:</p>
                <ul className="folder-list">
                  {list.map((project) => (
                    <li key={project.slug}>
                      <a href={href(projectPath(project))}>{project.title}</a>
                    </li>
                  ))}
                </ul>
                <div className="folder-actions">
                  <a className="pixel-button" href={href(folder.path)}>
                    Open folder ▶
                  </a>
                </div>
              </PixelWindow>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
