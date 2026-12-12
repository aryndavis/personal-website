import ProjectCover from '../components/project/ProjectCover'
import ProjectFacts from '../components/project/ProjectFacts'
import ProjectLinks from '../components/project/ProjectLinks'
import { projectsIn } from '../content/portfolio'
import type { Track } from '../content/types'
import { href } from '../router'
import { portfolioTracks } from '../site'
import Collection from './Collection'

/** /portfolio/curriculum and /portfolio/software. */
export default function PortfolioTrackPage({ track, slug }: { track: Track; slug?: string }) {
  const curriculum = track === 'curriculum'
  return (
    <Collection
      sectionKey="portfolio"
      part={portfolioTracks[track]}
      entries={projectsIn(track)}
      ordered
      slug={slug}
      layout="windows"
      fileExtension="cur"
      icon={curriculum ? 'notebook' : 'folder'}
      longTitle={curriculum}
      headline={
        <>
          {curriculum ? 'Curriculum' : 'Software'}
          <span className="mega-ext">.exe</span>
        </>
      }
      intro={
        <p>
          {curriculum
            ? 'Courses, clubs and classes I’ve designed and taught, and learning platforms I’ve analyzed. Each case study covers who it was for, the goals, the design decisions (or the analysis), my role, and how it went.'
            : 'Things I’ve designed and built, most with a live demo and the code on GitHub.'}{' '}
          <a href={href(portfolioTracks[curriculum ? 'software' : 'curriculum'].path)}>See {curriculum ? 'my software' : 'my curriculum design'} work ▶</a>
        </p>
      }
      openLabel={() => (curriculum ? 'Open case study ▶' : 'Open project ▶')}
      cardExtra={(project) => (
        <>
          <ProjectCover project={project} />
          <ProjectFacts project={project} />
        </>
      )}
      dialogMeta={(project) => (
        <>
          <ProjectFacts project={project} />
          <ProjectLinks project={project} />
        </>
      )}
    />
  )
}
