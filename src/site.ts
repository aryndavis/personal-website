import type { Track } from './content/types'

// Site-wide details. Edit these first.
export const site = {
  name: 'Aryn Davis',
  /** Every page's address and preview card hang off this. */
  url: 'https://arynlynn.com',
  shortName: 'ARYN DAVIS',
  roles: ['Software engineer', 'Instructional designer', 'Educator'],
  /** After the name in the home page's title (keep in step with index.html). */
  tagline: 'Software Engineer & Instructional Designer',
  // Forwards to my personal inbox (email forwarding on the domain), so the real address stays private.
  email: 'hello@arynlynn.com',
  linkedin: 'https://www.linkedin.com/in/aryn-davis',
  instagram: 'https://www.instagram.com/aryn.creates',
  substack: 'https://arynlynn.substack.com',
  /** The full personal library app (its own repo: aryndavis/bookshelf). */
  library: 'https://library.arynlynn.com',
  year: new Date().getFullYear(),
}

/** The home page's search and link-preview text, and the card every page shares unless it has its own (index.html must match; a test checks). */
export const homePreview = {
  description:
    'Aryn Davis: software engineer and instructional designer in New York City. Former Microsoft engineer, M.Ed. student at Teachers College, Columbia.',
  previewDescription: 'Software engineer and instructional designer in New York City. Portfolio, an education blog, and a wine blog.',
  card: { src: '/images/social-card.png', alt: 'Aryn Davis: software engineer, instructional designer, educator. arynlynn.com' },
}

/**
 * How Gen Z With A Glass links look when shared (and in search results). Its own voice: no day-job details.
 * The tagline is also drawn on the preview card, so after changing it run `npm run social-cards`.
 */
export const winePreview = {
  tagline: 'Grand cru taste, grad school budget',
  subtitle: 'Grapes and gossip from a young, aspiring sommelier in New York City.',
  /** Added after each wine post's own summary. */
  postSignoff: 'Grapes and gossip from Gen Z With A Glass.',
  image: '/images/social-card-wine.png',
  imageAlt: 'Gen Z With A Glass: grand cru taste, grad school budget. Grapes and gossip from a young, aspiring sommelier in New York City.',
}

export const bookshelf = {
  path: '/bookshelf',
  label: 'Bookshelf',
  file: 'bookshelf.db',
  blurb: 'What I’m reading now, what I’ve finished, and what’s up next. Pick any book to see my notes.',
}

export type SectionKey = 'portfolio' | 'education' | 'wine' | 'engineering'

export const sections: Record<SectionKey, { path: string; label: string; file: string; blurb: string }> = {
  portfolio: {
    path: '/portfolio',
    label: 'Portfolio',
    file: 'portfolio.exe',
    blurb: 'The courses, clubs and classes I’ve designed and taught, and software I’ve built.',
  },
  education: {
    path: '/education',
    label: 'Education blog',
    file: 'edu_notes.txt',
    blurb: 'Notes on teaching, learning, and designing for real classrooms.',
  },
  engineering: {
    path: '/engineering-notes',
    label: 'Engineering notes',
    file: 'engineering_notes.md',
    blurb: 'How I build the things on this site, step by step, with the code.',
  },
  wine: {
    path: '/wine',
    label: 'Gen Z With A Glass',
    file: 'wine_cellar.dat',
    blurb: 'Honest tasting notes and easy wine guides.',
  },
}

/**
 * Gen Z With A Glass's own domain. The wine section lives there: genzwithaglass.com/<post> is the app's
 * /wine/<post>. Netlify serves it from this same site (public/_redirects and the rules prerender.mjs writes).
 */
export const wineDomain = { host: 'genzwithaglass.com', url: 'https://genzwithaglass.com', name: 'Gen Z With A Glass' }

/**
 * Wine posts whose address changed when their wine's name was fixed (a post's address comes from the wine's name and
 * vintage). The old address keeps working: genzwithaglass.com sends it to the new one with a 301.
 */
export const movedWinePosts: readonly { from: string; to: string }[] = [
  // Texted as "Frisk, Prickly Riesling, 2026", which read Prickly Riesling (the wine's name) as its grape.
  { from: 'frisk-2026', to: 'frisk-prickly-riesling-2026' },
]

/**
 * Gen Z With A Glass's monthly email, sent on Substack. The sign-up box under the rack is a link to the
 * publication's subscribe page, so the site has no form and its CSP keeps form-action 'none'. Set substackUrl to the
 * publication's address; setting it to '' hides the box.
 * `npm run wine-digest` drafts each month's post.
 */
export const wineNewsletter = { substackUrl: 'https://genzwithaglass.substack.com' }

/** The Substack page where readers subscribe, or '' while no publication is set. */
export const newsletterSubscribeUrl = (substackUrl: string) => (substackUrl ? `${substackUrl.replace(/\/+$/, '')}/subscribe` : '')

/** Whether an app path is in the wine section (/wine or /wine/<post>). */
export const isWinePath = (path: string) => path === sections.wine.path || path.startsWith(`${sections.wine.path}/`)

/** The address people see for an app path: wine pages on Gen Z With A Glass's own domain, everything else here. */
export const publicUrl = (path: string) =>
  isWinePath(path) ? `${wineDomain.url}${path.slice(sections.wine.path.length) || '/'}` : `${site.url}${path}`

/** The portfolio's two halves, each its own page under /portfolio, in the order they're shown. */
export const portfolioTracks: Record<Track, { path: string; label: string; file: string; blurb: string }> = {
  curriculum: {
    path: '/portfolio/curriculum',
    label: 'Curriculum design',
    file: 'curriculum.exe',
    blurb: 'Courses, clubs and classes I’ve designed and taught, from middle school coding clubs to adult cohorts, plus analysis of learning platforms.',
  },
  software: {
    path: '/portfolio/software',
    label: 'Software engineering',
    file: 'software.exe',
    blurb: 'Web apps, tools and experiments I’ve designed and built.',
  },
}

/** A project's address: /portfolio/<track>/<slug>. */
export const projectPath = (project: { track: Track; slug: string }) => `${portfolioTracks[project.track].path}/${project.slug}`

/** A wine post's public address (on genzwithaglass.com), as the feed and the monthly digest link to it. */
export const winePostUrl = (slug: string) => publicUrl(`${sections.wine.path}/${slug}`)
