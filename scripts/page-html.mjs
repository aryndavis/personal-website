// Builds each page's HTML from the built index.html: its own title, description, address and link-preview
// tags, plus a plain-HTML version of the page that search engines (and AI search tools, which mostly don't run
// JavaScript) can read before the app starts: a post's whole text, a wine's tasting card, and structured data
// saying what the page is. Used by prerender.mjs.

import { previewTags } from '../src/previewTags.ts'
import { isWinePath, movedWinePosts, publicUrl, sections, site, wineDomain, winePostUrl, winePreview } from '../src/site.ts'

export const ORIGIN = site.url

/** Separate static pages (public/), listed in the sitemap alongside the app's pages. */
export const STATIC_PAGES = ['/sms/', '/terms/', '/privacy/']

// Characters XML 1.0 forbids. One in the RSS feed makes readers reject the whole feed, so they never reach a page.
const NOT_XML = /[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu

const escape = (text) =>
  String(text).replace(NOT_XML, '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char])

/**
 * Replaces exactly one match, so a template change can't silently skip a tag. `replacement` is a function
 * (given the match and its groups) or text used exactly as written: never a replace() pattern, where "$$"
 * would become "$" (as in a wine's price).
 */
function replaceOnce(html, pattern, replacement, what) {
  const matches = html.match(new RegExp(pattern.source, `${pattern.flags.replace('g', '')}g`))
  if (matches?.length !== 1) throw new Error(`index.html should have exactly one ${what}, found ${matches?.length ?? 0}`)
  return html.replace(pattern, typeof replacement === 'function' ? replacement : () => replacement)
}

/** Sets the text between a tag's two captured halves, e.g. a meta tag's content. */
const between = (value) => (_, start, end) => `${start}${value}${end}`

const PRERENDER = /<main class="prerender">[\s\S]*?<\/main>/

/** The plain-HTML summary in one of the site's pixel windows, so the moment before the app starts looks like the site. */
const prerendered = (body) => `<main class="prerender">
        <div class="pixel-window tone-cream">
          <div class="titlebar" aria-hidden="true"><span class="titlebar-name">index.txt</span><span class="titlebar-stripes"></span></div>
          <div class="window-body">
            ${body}
          </div>
        </div>
      </main>`
const STRUCTURED_DATA = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/

// ---------- A post's writing as plain HTML ----------

// Web links as they are, pages on this site (/portfolio/...) as full addresses, anything else as '#'.
const safeHref = (href) => (/^https?:\/\//i.test(href) ? href : /^\/(?![/\\\s])/.test(href) ? `${ORIGIN}${href}` : '#')
const imageUrl = (src) => `${ORIGIN}/${String(src).replace(/^\//, '')}`

/** Paragraph text: plain, a link, italic or code (see Inline in src/content/types.ts). */
function inline(text) {
  if (typeof text === 'string') return escape(text)
  return text
    .map((part) => {
      if (typeof part === 'string') return escape(part)
      if (part.href) return `<a href="${escape(safeHref(part.href))}">${escape(part.text)}</a>`
      if (part.em) return `<em>${escape(part.text)}</em>`
      if (part.code) return `<code>${escape(part.text)}</code>`
      return escape(part.text)
    })
    .join('')
}

const figure = (images, caption) =>
  `<figure>${images.map(({ src, alt }) => `<img src="${escape(imageUrl(src))}" alt="${escape(alt)}" loading="lazy" />`).join('')}${caption ? `<figcaption>${escape(caption)}</figcaption>` : ''}</figure>`

/** A post's body (Block[] in src/content/types.ts). Its headings are h2s under the page's h1. */
export function bodyHtml(blocks = []) {
  const html = (block) => {
    switch (block.type) {
      case 'p':
        return `<p>${inline(block.text)}</p>`
      case 'h':
        return `<h2>${escape(block.text)}</h2>`
      case 'list':
        return `<ul>${block.items.map((item) => `<li>${inline(item)}</li>`).join('')}</ul>`
      case 'quote':
        return `<blockquote><p>${escape(block.text)}</p></blockquote>`
      case 'code':
        return `<pre><code>${escape(block.text)}</code></pre>`
      case 'image':
        return figure([block], block.caption)
      case 'compare':
        return figure([{ src: block.before.src, alt: `Before: ${block.before.alt}` }, { src: block.after.src, alt: `After: ${block.after.alt}` }], block.caption)
      default:
        return ''
    }
  }
  return blocks.map(html).filter(Boolean).map((line) => `        ${line}`).join('\n')
}

const PRICE = { $: 'under $20', $$: '$20–30', $$$: '$30–50', $$$$: '$50+' }
const BUY_AGAIN = { yes: 'Yes', maybe: 'Maybe', no: 'No' }

/** A wine's tasting card as plain text: the same facts the app's card shows. */
export function tastingCardHtml(wine) {
  if (!wine) return ''
  const ideas = (list) => list.map((idea) => `${idea.food} (${idea.why})`).join('; ')
  const classic = (wine.pairingIdeas ?? []).filter((idea) => !idea.snack)
  const snacks = (wine.pairingIdeas ?? []).filter((idea) => idea.snack)
  const more = wine.suggestedPairings?.join(', ')
  const facts = [
    ['Wine', `${wine.name} ${wine.vintage}`],
    ['Producer', wine.producer],
    ['Grape', wine.grape],
    ['Region', wine.region],
    ['Style', wine.style],
    ['Bought at', wine.boughtAt],
    ['Price', wine.price && `${wine.price} (${PRICE[wine.price]})`],
    ['Rating', wine.rating !== undefined && `${wine.rating} out of 5`],
    ['Would I buy it again?', wine.buyAgain && BUY_AGAIN[wine.buyAgain]],
    ['Sweetness', wine.sweetness],
    ['Body', wine.body],
    ['Acidity', wine.acidity],
    ['Tannin', wine.tannin],
    ['Tasting notes', wine.flavors?.length && wine.flavors.join(', ')],
    ['Paired with', wine.pairedWith],
    [wine.pairedWith ? 'Would also go with' : 'Try it with', ideas(classic)],
    ['Unconventional snack pairings', ideas(snacks)],
    // As in the app: with pairing ideas, the plain list is extra; without them, it's the main suggestion.
    [wine.pairingIdeas?.length ? (classic.length ? 'More ideas' : 'Would also go with') : wine.pairedWith ? 'Would also go with' : 'Try it with', more],
  ].filter(([, value]) => value)
  return [
    '        <section>',
    '          <h2>Tasting card</h2>',
    wine.verdict ? `          <p>“${escape(wine.verdict)}”</p>` : '',
    '          <dl>',
    ...facts.map(([label, value]) => `            <dt>${escape(label)}</dt><dd>${escape(value)}</dd>`),
    '          </dl>',
    '        </section>',
  ]
    .filter(Boolean)
    .join('\n')
}

const shownDate = (post) =>
  post.period ?? new Date(`${post.date}T12:00:00Z`).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' })

// ---------- Structured data (schema.org) ----------

const PERSON = { '@id': `${ORIGIN}/#aryn` }
const WINE_SITE = {
  '@type': 'WebSite',
  '@id': `${wineDomain.url}/#site`,
  name: wineDomain.name,
  url: `${wineDomain.url}/`,
  description: winePreview.subtitle,
  inLanguage: 'en-US',
  author: PERSON,
  publisher: PERSON,
}

/** What this page is, for search engines: a blog post, a wine review, a project, or a list of them. */
function pageNode(page, tags) {
  const url = tags.url
  const wineHome = page.path === sections.wine.path
  const base = {
    '@id': `${url}#page`,
    url,
    name: wineHome ? wineDomain.name : page.heading,
    description: page.description,
    inLanguage: 'en-US',
    isPartOf: { '@id': isWinePath(page.path) ? WINE_SITE['@id'] : `${ORIGIN}/#site` },
  }
  const post = page.post
  if (!post) return { '@type': wineHome ? 'Blog' : page.article ? 'WebPage' : 'CollectionPage', ...base, ...(wineHome && { author: PERSON }) }
  const keywords = post.tags.filter((tag) => tag !== 'guide').join(', ')
  const written = {
    ...base,
    headline: page.heading,
    datePublished: post.date,
    dateModified: page.lastmod ?? post.date,
    author: PERSON,
    publisher: PERSON,
    mainEntityOfPage: url,
    image: `${ORIGIN}${tags.image.src}`,
    ...(keywords && { keywords }),
  }
  if (post.kind === 'tasting' && post.wine) {
    const wine = post.wine
    return {
      '@type': 'Review',
      ...written,
      itemReviewed: {
        '@type': 'Product',
        name: `${wine.name} ${wine.vintage}`,
        category: 'Wine',
        ...(wine.producer && { brand: { '@type': 'Brand', name: wine.producer } }),
        description: `${wine.grape}${wine.region ? ` from ${wine.region}` : ''}${wine.flavors?.length ? `. Tasting notes: ${wine.flavors.join(', ')}` : ''}.`,
      },
      ...(wine.rating !== undefined && { reviewRating: { '@type': 'Rating', ratingValue: wine.rating, bestRating: 5, worstRating: 1 } }),
      ...(wine.verdict && { reviewBody: wine.verdict }),
    }
  }
  return { '@type': post.kind === 'project' ? 'CreativeWork' : 'BlogPosting', ...written }
}

/** index.html's structured data (who the site is about), plus this page's own entry. */
function structuredData(html, page, tags) {
  const data = JSON.parse(html.match(STRUCTURED_DATA)?.[1] ?? 'null')
  if (!data?.['@graph']) throw new Error('index.html should have structured data with an @graph')
  let graph = data['@graph']
  // On genzwithaglass.com, the site is Gen Z With A Glass rather than arynlynn.com.
  if (isWinePath(page.path)) graph = [...graph.filter((node) => node['@type'] !== 'WebSite'), WINE_SITE]
  graph = [...graph, pageNode(page, tags)]
  const json = JSON.stringify({ ...data, '@graph': graph }, null, 2)
    .replace(/</g, '\\u003c')
    .split('\n')
    .map((line) => `      ${line}`)
    .join('\n')
  return html.replace(STRUCTURED_DATA, () => `<script type="application/ld+json">\n${json}\n    </script>`)
}

/** Writes a page's title, description, address and link-preview tags (src/previewTags.ts, which the app uses too). */
function writeTags(template, tags) {
  let html = template
  html = replaceOnce(html, /<title>[^<]*<\/title>/, `<title>${escape(tags.title)}</title>`, '<title>')
  html = replaceOnce(html, /(<meta\s+name="description"\s+content=")[^"]*(")/, between(escape(tags.description)), 'description')
  html = replaceOnce(html, /(<link rel="canonical" href=")[^"]*(")/, between(escape(tags.url)), 'canonical link')
  html = replaceOnce(html, /(<meta property="og:url" content=")[^"]*(")/, between(escape(tags.url)), 'og:url')
  html = replaceOnce(html, /(<meta property="og:site_name" content=")[^"]*(")/, between(escape(tags.siteName)), 'og:site_name')
  html = replaceOnce(html, /(<meta property="og:title" content=")[^"]*(")/, between(escape(tags.previewTitle)), 'og:title')
  html = replaceOnce(html, /(<meta property="og:description" content=")[^"]*(")/, between(escape(tags.previewDescription)), 'og:description')
  html = replaceOnce(html, /(<meta property="og:type" content=")[^"]*(")/, between(tags.article ? 'article' : 'website'), 'og:type')
  html = replaceOnce(html, /(<meta property="og:image" content=")[^"]*(")/, between(`${ORIGIN}${escape(tags.image.src)}`), 'og:image')
  return replaceOnce(html, /(<meta property="og:image:alt" content=")[^"]*(")/, between(escape(tags.image.alt)), 'og:image:alt')
}

/** The HTML for one page. The home page keeps index.html's own summary (and, as tests check, its tags). */
export function renderPage(template, page) {
  const tags = previewTags(page)
  let html = writeTags(template, tags)
  if (page.path === '/') return html
  html = structuredData(html, page, tags)
  // Wine pages point feed readers at the RSS feed, so pasting genzwithaglass.com into one finds it.
  if (isWinePath(page.path)) {
    const feed = `<link rel="alternate" type="application/rss+xml" title="${escape(wineDomain.name)}" href="${wineDomain.url}/feed.xml" />`
    html = replaceOnce(html, /(<link rel="canonical" href="[^"]*" \/>)/, (link) => `${link}\n    ${feed}`, 'canonical link')
  }
  // Full addresses, since a wine page and the pages it links to can live on different domains.
  const links = page.links.map((link) => `          <li><a href="${escape(publicUrl(link.href))}">${escape(link.text)}</a></li>`).join('\n')
  const post = page.post
  const byline = post && `${post.period ? escape(post.period) : `<time datetime="${escape(post.date)}">${escape(shownDate(post))}</time>`} · by <a href="${ORIGIN}/">${escape(site.name)}</a>`
  const content = post
    ? [
        '<article>',
        `        <h1>${escape(page.heading)}</h1>`,
        post.subtitle && `        <p>${escape(post.subtitle)}</p>`,
        `        <p>${byline}</p>`,
        post.facts?.length && `        <dl>${post.facts.map((fact) => `<dt>${escape(fact.label)}</dt><dd>${escape(fact.value)}</dd>`).join('')}</dl>`,
        post.projectLinks?.length &&
          `        <p>${post.projectLinks.map((link) => `<a href="${escape(link.href.startsWith('/') ? `${ORIGIN}${link.href}` : safeHref(link.href))}">${escape(link.label)}</a>`).join(' · ')}</p>`,
        // A tasting note opens with the story, then the card, as in the app.
        bodyHtml(post.body),
        tastingCardHtml(post.wine),
        '        </article>',
      ]
        .filter(Boolean)
        .join('\n')
    : `<h1>${escape(page.heading)}</h1>
        <p>${escape(page.description)}</p>`
  const summary = prerendered(`${content}
        <ul>
${links}
          <li><a href="${escape(publicUrl('/'))}">Aryn Davis, home</a></li>
        </ul>`)
  return replaceOnce(html, PRERENDER, summary, 'prerender summary')
}

/**
 * Asks the browser for a page's own files (its section's code and content) right away, alongside the main
 * script, instead of after the main script has run and asked for them.
 */
export function withPreloads(html, files) {
  if (!files.length) return html
  const links = files.map((file) => `<link rel="modulepreload" crossorigin href="/${escape(file)}" />`).join('\n    ')
  return replaceOnce(html, /\n\s*<\/head>/, (end) => `\n    ${links}${end}`, 'end of head')
}

/**
 * The built files a page module needs that the main script doesn't already load: the module's own file and the
 * files it imports, from Vite's manifest.
 */
export function filesFor(manifest, source) {
  const shell = new Set()
  const collect = (key, into) => {
    const chunk = manifest[key]
    if (!chunk || into.has(chunk.file)) return
    into.add(chunk.file)
    for (const imported of chunk.imports ?? []) collect(imported, into)
  }
  collect('index.html', shell)
  const files = new Set()
  collect(source, files)
  return [...files].filter((file) => !shell.has(file))
}

/** Served by Netlify for addresses that don't exist (with a 404 status); the app shows its "not found" page. */
export function notFoundPage(template) {
  let html = writeTags(template, previewTags(undefined))
  html = replaceOnce(html, /\s*<link rel="canonical" href="[^"]*" \/>/, '\n    <meta name="robots" content="noindex" />', 'canonical link')
  return replaceOnce(
    html,
    PRERENDER,
    prerendered(`<h1>Page not found</h1>
        <p><a href="${escape(publicUrl('/'))}">Go to Aryn Davis's home page</a></p>`),
    'prerender summary',
  )
}

/** Netlify's _redirects file: one rule per line, a permanent redirect unless a rule says otherwise. */
export const redirectsFile = (redirects) => redirects.map(({ from, to, status = '301' }) => `${from} ${to} ${status}\n`).join('')

/** Netlify rules that serve each wine page at its genzwithaglass.com address (a rewrite, so the address stays). */
export const wineRewrites = (pages) =>
  pages.filter((page) => isWinePath(page.path)).map((page) => ({ from: publicUrl(page.path), to: page.path, status: '200!' }))

/**
 * Every Netlify rule for Gen Z With A Glass's own domain (wineDomain in src/site.ts), written into
 * dist/_redirects by the build. The ! applies a rule even where a file exists.
 */
export function wineDomainRules(pages) {
  const wine = wineDomain.url
  const winePath = sections.wine.path
  const moved = (from, to) => ({ from, to, status: '301!' })
  // The rest of the site's pages belong on arynlynn.com, not on the wine domain.
  const elsewhere = [...new Set([...pages.map((page) => page.path), ...STATIC_PAGES].filter((path) => path !== '/' && !isWinePath(path)).map((path) => path.split('/')[1]))]
  return [
    // www, and the wine section's old /wine addresses on either domain, move to the bare domain.
    moved(`https://www.${wineDomain.host}/*`, `${wine}/:splat`),
    moved(`http://www.${wineDomain.host}/*`, `${wine}/:splat`),
    moved(`${site.url}${winePath}`, `${wine}/`),
    moved(`${site.url}${winePath}/*`, `${wine}/:splat`),
    moved(`${wine}${winePath}`, `${wine}/`),
    moved(`${wine}${winePath}/*`, `${wine}/:splat`),
    ...elsewhere.flatMap((section) => [moved(`${wine}/${section}`, `${site.url}/${section}`), moved(`${wine}/${section}/*`, `${site.url}/${section}/:splat`)]),
    // Its own robots.txt, sitemap and RSS feed.
    { from: `${wine}/robots.txt`, to: '/robots-wine.txt', status: '200!' },
    { from: `${wine}/sitemap.xml`, to: '/sitemap-wine.xml', status: '200!' },
    { from: `${wine}/feed.xml`, to: '/feed-wine.xml', status: '200!' },
    // The feed's file is only meant to be read as genzwithaglass.com/feed.xml.
    moved(`${site.url}/feed-wine.xml`, `${wine}/feed.xml`),
    // Posts whose address changed (see movedWinePosts).
    ...movedWinePosts.map(({ from, to }) => moved(`${wine}/${from}`, `${wine}/${to}`)),
    ...wineRewrites(pages),
  ]
}

/** genzwithaglass.com's robots.txt (served there as /robots.txt by wineDomainRules). */
export const wineRobots = () => `User-agent: *\nAllow: /\n\nSitemap: ${wineDomain.url}/sitemap.xml\n`

/** urls: addresses, or { loc, lastmod } for pages with a date (posts, and the sections that list them). */
const urlset = (urls) => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map((url) => (typeof url === 'string' ? { loc: url } : url))
  .map(({ loc, lastmod }) => `  <url><loc>${escape(loc)}</loc>${lastmod ? `<lastmod>${escape(lastmod)}</lastmod>` : ''}</url>`)
  .join('\n')}
</urlset>
`

const pageUrl = (page) => ({ loc: publicUrl(page.path), lastmod: page.lastmod })

/** arynlynn.com's sitemap: every page except the wine section, plus the static pages. */
export const sitemap = (pages) =>
  urlset([...pages.filter((page) => !isWinePath(page.path)).map(pageUrl), ...STATIC_PAGES.map((path) => `${ORIGIN}${path}`)])

/** genzwithaglass.com's sitemap (served there as /sitemap.xml; see public/_redirects): the wine section. */
export const wineSitemap = (pages) => urlset(pages.filter((page) => isWinePath(page.path)).map(pageUrl))

/**
 * Where a page's HTML goes in dist/: /wine/x → wine/x.html. Netlify serves that at /wine/x as is; a folder
 * with an index.html (wine/x/index.html) would get a redirect to /wine/x/ first.
 */
export const fileFor = (path) => (path === '/' ? 'index.html' : `${path.slice(1)}.html`)

const FEED_SIZE = 30

/**
 * genzwithaglass.com's RSS feed (served there as /feed.xml by wineDomainRules): the newest wine posts, for feed
 * readers and for newsletter tools that can turn a feed into an email.
 */
export function wineFeed(posts) {
  const newest = [...posts].sort((a, b) => b.date.localeCompare(a.date)).slice(0, FEED_SIZE)
  const items = newest.map((post) => {
    const link = winePostUrl(post.slug)
    return `    <item>
      <title>${escape(post.title)}</title>
      <link>${escape(link)}</link>
      <guid isPermaLink="true">${escape(link)}</guid>
      <pubDate>${new Date(`${post.date}T12:00:00Z`).toUTCString()}</pubDate>
      <description>${escape(post.summary)}</description>
    </item>`
  })
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escape(wineDomain.name)}</title>
    <link>${wineDomain.url}/</link>
    <atom:link href="${wineDomain.url}/feed.xml" rel="self" type="application/rss+xml" />
    <description>${escape(winePreview.subtitle)}</description>
    <language>en-us</language>
${items.join('\n')}
  </channel>
</rss>
`
}
