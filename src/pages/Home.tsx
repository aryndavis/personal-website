import { useEffect, useRef, useState } from 'react'
import AboutWindow from '../components/home/AboutWindow'
import BootWindow from '../components/home/BootWindow'
import CurrentlyWindow from '../components/home/CurrentlyWindow'
import DesktopIcons from '../components/home/DesktopIcons'
import FeaturedProject from '../components/home/FeaturedProject'
import FolderWindow, { type Folder } from '../components/home/FolderWindow'
import MailWindow from '../components/home/MailWindow'
import SchoolWindow from '../components/home/SchoolWindow'
import { educationPosts } from '../content/education'
import { projects } from '../content/portfolio'
import { newestFirst, type Entry } from '../content/types'
import { winePosts } from '../content/wine'
import { projectPath, sections, type SectionKey } from '../site'

const latest = <T extends Entry>(entries: T[], count = 2) => newestFirst(entries).slice(0, count)
// The featured build is the newest software project people can open and try: one with a live web link, not just a PDF.
// Curriculum work can have web links too (a video, a slide deck), but it isn't a build.
const featuredProject = latest(
  projects.filter((project) => project.track === 'software' && project.links?.some((link) => /^https?:\/\//.test(link.href))),
  1,
)[0]

const inSection = (key: SectionKey) => (entry: Entry) => ({ slug: entry.slug, title: entry.title, path: `${sections[key].path}/${entry.slug}` })

const folders: Folder[] = [
  { key: 'portfolio', icon: 'folder', tone: 'lime', entries: latest(projects).map((project) => ({ slug: project.slug, title: project.title, path: projectPath(project) })) },
  { key: 'education', icon: 'notebook', tone: 'mint', entries: latest(educationPosts).map(inSection('education')) },
  { key: 'wine', icon: 'glass', tone: 'pink', entries: latest(winePosts).map(inSection('wine')) },
]

type WindowId = 'about' | 'currently' | 'school' | 'mail' | SectionKey

/** The home page: the hero, then a desktop of windows that can be closed and reopened. */
export default function Home() {
  const [closed, setClosed] = useState<WindowId[]>([])
  const close = (id: WindowId) => () => setClosed((list) => [...list, id])
  // The close button goes away with its window, so focus moves to "Reopen", which stays put.
  const reopen = useRef<HTMLButtonElement>(null)
  const closedCount = useRef(0)
  useEffect(() => {
    if (closed.length > closedCount.current) reopen.current?.focus()
    closedCount.current = closed.length
  }, [closed.length])
  const isOpen = (id: WindowId) => !closed.includes(id)
  const featured = featuredProject

  return (
    <>
      <section className="home-hero" aria-labelledby="hero-title">
        <ul className="hero-tags">
          <li>/ Software engineering</li>
          <li>/ Instructional design</li>
          <li>/ Education writing</li>
          <li>/ Wine notes</li>
        </ul>

        <BootWindow />

        <h1 id="hero-title" className="mega hero-headline">
          Curious
          <br />
          by design
        </h1>

        {featured && <FeaturedProject featured={featured} />}
      </section>

      <section className="desktop" aria-labelledby="desktop-title">
        <h2 id="desktop-title" className="sr-only">
          Desktop
        </h2>
        <div className="desktop-windows">
          {isOpen('about') && <AboutWindow onClose={close('about')} />}

          {folders.map((folder) => isOpen(folder.key) && <FolderWindow key={folder.key} folder={folder} onClose={close(folder.key)} />)}

          {isOpen('currently') && <CurrentlyWindow building={featured} onClose={close('currently')} />}

          {isOpen('school') && <SchoolWindow onClose={close('school')} />}

          {isOpen('mail') && <MailWindow onClose={close('mail')} />}

          {closed.length > 0 && (
            <button type="button" className="pixel-button reopen" ref={reopen} onClick={() => setClosed([])}>
              ↺ Reopen {closed.length} {closed.length === 1 ? 'window' : 'windows'}
            </button>
          )}
        </div>

        <DesktopIcons />
      </section>
    </>
  )
}
