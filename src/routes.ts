// Every page's address, title and description, for the browser tab, the prerendered pages
// (scripts/prerender.mjs) and the sitemap. Posts and projects get their own entries.
import { books } from './content/books'
import { engineeringNotes } from './content/engineeringNotes'
import { educationPosts } from './content/education'
import { projects, projectsIn } from './content/portfolio'
import { newestFirst, type Block, type Entry, type Project, type Track, type WineDetails } from './content/types'
import { winePosts } from './content/wine'
import { bookshelf, movedWinePosts, portfolioTracks, projectPath, sections, site, winePreview } from './site'

export interface PageMeta {
  path: string
  /** The full <title>, e.g. "Gen Z With A Glass · Aryn Davis". */
  title: string
  /** For search results and link previews; trimmed to fit. */
  description: string
  /** The page's main heading, for the plain-HTML version. */
  heading: string
  /** Links shown under it in the plain-HTML version: a section's posts, or the way back. */
  links: { href: string; text: string }[]
  /** Posts and projects are articles; sections and the home page aren't. */
  article: boolean
  /** A link-preview card other than the site's own (absolute path), with its description. */
  image?: { src: string; alt: string }
  /** The link-preview title, when it differs from the page's <title>. */
  previewTitle?: string
  /** A post's or project's own writing, for the plain-HTML version and its structured data. */
  post?: PagePost
  /** The newest date on the page (a post's date, or a section's newest post), for the sitemap. */
  lastmod?: string
}

/** What the plain-HTML version shows of a post, and what its structured data describes. */
export interface PagePost {
  /** 'tasting' is a wine review; 'project' a portfolio project; 'post' everything else that's written. */
  kind: 'post' | 'guide' | 'tasting' | 'project'
  date: string
  /** Shown instead of the date for work that spans time. */
  period?: string
  subtitle?: string
  tags: string[]
  body: Block[]
  wine?: WineDetails
  /** A project's role, audience and format, and its links (the live site, the code). */
  facts?: { label: string; value: string }[]
  projectLinks?: { label: string; href: string }[]
}

const MAX_DESCRIPTION = 160

/** Cuts long text at a word, with an ellipsis, so it fits a search result. */
export function trimDescription(text: string, max = MAX_DESCRIPTION) {
  const flat = text.replace(/\s+/g, ' ').trim()
  const chars = [...flat]
  if (chars.length <= max) return flat
  // Cut between characters, never inside an emoji.
  const cut = chars.slice(0, max - 1).join('')
  return `${cut.slice(0, cut.lastIndexOf(' ') > 0 ? cut.lastIndexOf(' ') : cut.length).replace(/[\s,.;:–—-]+$/, '')}…`
}

const titled = (name: string) => `${name} · ${site.name}`

type Listed = { slug: string; title: string; summary: string; date?: string }

/** A written entry's content for its page, or undefined for entries without a body (books). */
function pagePost(entry: Listed, kind: PagePost['kind']): PagePost | undefined {
  if (!('body' in entry)) return undefined
  const full = entry as Entry
  const post: PagePost = { kind, date: full.date, period: full.period, subtitle: full.subtitle, tags: full.tags, body: full.body }
  if (kind === 'project') {
    const project = entry as Project
    post.facts = [
      { label: 'Role', value: project.role },
      { label: 'Audience', value: project.audience },
      { label: 'Format', value: project.format },
    ].filter((fact) => fact.value)
    post.projectLinks = project.links?.map((link) => ({ label: link.label.replace(/\s*↗$/, ''), href: link.href }))
  }
  return post
}

/** The newest date among these entries. */
const newestDate = (entries: Listed[]) => entries.map((entry) => entry.date ?? '').sort().at(-1) || undefined

function sectionPages(path: string, label: string, blurb: string, entries: Listed[], kind: PagePost['kind'] = 'post'): PageMeta[] {
  return [
    {
      path,
      title: titled(label),
      description: trimDescription(blurb),
      heading: label,
      links: entries.map((entry) => ({ href: `${path}/${entry.slug}`, text: entry.title })),
      article: false,
      lastmod: newestDate(entries),
    },
    ...entries.map((entry) => ({
      path: `${path}/${entry.slug}`,
      title: titled(entry.title),
      description: trimDescription(entry.summary || blurb),
      heading: entry.title,
      links: [{ href: path, text: `More from ${label}` }],
      article: true,
      post: pagePost(entry, kind),
      lastmod: entry.date,
    })),
  ]
}

const entryPages = (key: keyof typeof sections, entries: Entry[]) => {
  const section = sections[key]
  return sectionPages(section.path, section.label, section.blurb, newestFirst(entries))
}

/** /portfolio links to its two tracks, and each track is a section of its own. */
function portfolioPages(): PageMeta[] {
  const portfolio = sections.portfolio
  const tracks = Object.entries(portfolioTracks) as [Track, (typeof portfolioTracks)[Track]][]
  return [
    {
      path: portfolio.path,
      title: titled(portfolio.label),
      description: trimDescription(portfolio.blurb),
      heading: portfolio.label,
      links: tracks.map(([, track]) => ({ href: track.path, text: track.label })),
      article: false,
      lastmod: newestDate(projects),
    },
    ...tracks.flatMap(([key, track]) =>
      sectionPages(track.path, track.label, track.blurb, projectsIn(key), 'project'),
    ),
  ]
}

/** Projects taken off the site: their old address opens their track instead of "not found". */
const retiredProjects: { slug: string; track: Track }[] = [{ slug: 'made-space-hand-sewing', track: 'curriculum' }]

/**
 * Addresses that moved. Projects used to live at /portfolio/<slug>, before the portfolio split into
 * tracks, and a project under the wrong track (one that changed tracks) belongs under its own. Netlify
 * sends a 301 for each (dist/_redirects, from prerender.mjs) and the app follows old #/ links the same way.
 */
export function portfolioRedirects() {
  const tracks = Object.keys(portfolioTracks) as Track[]
  return [
    ...projects.flatMap((project) =>
      [`${sections.portfolio.path}/${project.slug}`, ...tracks.filter((track) => track !== project.track).map((track) => `${portfolioTracks[track].path}/${project.slug}`)].map(
        (from) => ({ from, to: projectPath(project) }),
      ),
    ),
    ...retiredProjects.map(({ slug, track }) => ({ from: `${sections.portfolio.path}/${slug}`, to: portfolioTracks[track].path })),
  ]
}

let redirects: Map<string, string> | undefined

/** Where an old project or wine post address went, or undefined. */
export function movedTo(path: string) {
  redirects ??= new Map([
    ...portfolioRedirects().map(({ from, to }) => [from, to] as const),
    ...movedWinePosts.map(({ from, to }) => [`${sections.wine.path}/${from}`, `${sections.wine.path}/${to}`] as const),
  ])
  return redirects.get(path)
}

/** Every page on the site, home first. */
export function allPages(): PageMeta[] {
  return [
    {
      path: '/',
      title: `${site.name} · ${site.tagline}`,
      description: '',
      heading: site.name,
      links: [],
      article: false,
    },
    ...portfolioPages(),
    ...entryPages('education', educationPosts),
    ...entryPages('engineering', engineeringNotes),
    ...winePages(),
    ...sectionPages(
      bookshelf.path,
      bookshelf.label,
      bookshelf.blurb,
      books.map((book) => ({ slug: book.slug, title: `${book.title} by ${book.author}`, summary: book.note || book.summary || '', date: book.date })),
    ),
  ]
}

/** Gen Z With A Glass has its own voice in search and link previews (see winePreview in site.ts). */
function winePages(): PageMeta[] {
  const wine = sections.wine
  const image = { src: winePreview.image, alt: winePreview.imageAlt }
  const subtitle = winePreview.subtitle.charAt(0).toLowerCase() + winePreview.subtitle.slice(1)
  const posts = newestFirst(winePosts)
  return [
    {
      path: wine.path,
      title: `${wine.label} · ${winePreview.tagline}`,
      description: trimDescription(`${winePreview.tagline}: ${subtitle}`),
      heading: wine.label,
      links: posts.map((post) => ({ href: `${wine.path}/${post.slug}`, text: post.title })),
      article: false,
      image,
      lastmod: newestDate(posts),
    },
    ...posts.map((post) => ({
      path: `${wine.path}/${post.slug}`,
      title: `${post.title} · ${wine.label}`,
      // A shared tasting note says which wine's card it is.
      previewTitle: post.kind === 'tasting' ? `Tasting card: ${post.title} · ${wine.label}` : undefined,
      // The post's own summary, shortened if needed so the sign-off always fits.
      description: [trimDescription(post.summary, MAX_DESCRIPTION - winePreview.postSignoff.length - 1), winePreview.postSignoff].filter(Boolean).join(' '),
      heading: post.title,
      links: [{ href: wine.path, text: `More from ${wine.label}` }],
      article: true,
      image,
      post: { ...pagePost(post, post.kind)!, wine: post.wine },
      lastmod: post.date,
    })),
  ]
}

let byPath: Map<string, PageMeta> | undefined

/** The page at this path, or undefined if there's no such page. */
export function pageAt(path: string) {
  byPath ??= new Map(allPages().map((page) => [page.path, page]))
  return byPath.get(path)
}
