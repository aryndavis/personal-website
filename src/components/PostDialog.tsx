import { useId, type ReactNode } from 'react'
import { formatDate, type Block, type Entry, type Inline } from '../content/types'
import { href } from '../router'
import Popup from './Popup'

const isWebLink = (url: string) => /^https?:\/\//i.test(url)

function InlineText({ text }: { text: string | Inline[] }) {
  if (typeof text === 'string') return text
  return text.map((part, index) => {
    if (typeof part === 'string') return part
    if ('href' in part) {
      // Only plain web links become anchors; anything else stays text.
      return isWebLink(part.href) ? (
        <a key={index} href={part.href} target="_blank" rel="noopener noreferrer">
          {part.text}
        </a>
      ) : (
        part.text
      )
    }
    if ('code' in part) return <code key={index}>{part.text}</code>
    if ('strong' in part) return <strong key={index}>{part.text}</strong>
    return <em key={index}>{part.text}</em>
  })
}

export function PostBody({ blocks }: { blocks: Block[] }) {
  return (
    <div className="post-body">
      {blocks.map((block, index) => {
        switch (block.type) {
          case 'h':
            return <h3 key={index}>{block.text}</h3>
          case 'image':
            return (
              <figure key={index} className="post-figure">
                <img src={`${import.meta.env.BASE_URL}${block.src}`} alt={block.alt} loading="lazy" />
                {block.caption && <figcaption>{block.caption}</figcaption>}
              </figure>
            )
          case 'compare':
            return (
              <figure key={index} className="post-figure post-compare">
                <div className="post-compare-pair">
                  {(['before', 'after'] as const).map((side) => (
                    <div key={side}>
                      <span className="post-compare-label">{side === 'before' ? 'Before' : 'After'}</span>
                      <img src={`${import.meta.env.BASE_URL}${block[side].src}`} alt={`${side === 'before' ? 'Before' : 'After'}: ${block[side].alt}`} loading="lazy" />
                    </div>
                  ))}
                </div>
                {block.caption && <figcaption>{block.caption}</figcaption>}
              </figure>
            )
          case 'list':
            return (
              <ul key={index}>
                {block.items.map((item, i) => (
                  <li key={i}>
                    <InlineText text={item} />
                  </li>
                ))}
              </ul>
            )
          case 'quote':
            return <blockquote key={index}>{block.text}</blockquote>
          case 'code':
            return (
              <figure key={index} className="post-code">
                {block.label && <figcaption>{block.label}</figcaption>}
                {/* Focusable so keyboard users can scroll long lines sideways. */}
                <pre tabIndex={0} role="group" aria-label={block.label ? `Code: ${block.label}` : 'Code'}>
                  <code>{block.text.replace(/\n$/, '')}</code>
                </pre>
              </figure>
            )
          default:
            return (
              <p key={index}>
                <InlineText text={block.text} />
              </p>
            )
        }
      })}
    </div>
  )
}

function Tags({ tags }: { tags: string[] }) {
  return (
    <ul className="tag-list" aria-label="Tags">
      {tags.map((tag) => (
        <li key={tag}>#{tag}</li>
      ))}
    </ul>
  )
}

interface PostDialogProps {
  entry: Entry
  fileName: string
  /** Section path to return to when the pop-up closes. */
  closePath: string
  prev?: Entry
  next?: Entry
  meta?: ReactNode
  /** Show `meta` after the post's writing instead of above it, so the post opens with the story. */
  metaAfterBody?: boolean
}

// Each post has its own URL (/section/slug) and opens as a modal pop-up window.
export default function PostDialog({ entry, fileName, closePath, prev, next, meta, metaAfterBody }: PostDialogProps) {
  const titleId = useId()

  return (
    <Popup fileName={fileName} closePath={closePath} titleId={titleId} contentKey={entry.slug}>
      <p className="post-date">
        {entry.period ?? <time dateTime={entry.date}>{formatDate(entry.date)}</time>}
      </p>
      <h2 id={titleId} tabIndex={-1} className="post-title">
        {entry.title}
      </h2>
      {entry.subtitle && <p className="post-subtitle">{entry.subtitle}</p>}
      {!metaAfterBody && meta}
      {!metaAfterBody && <Tags tags={entry.tags} />}
      <PostBody blocks={entry.body} />
      {metaAfterBody && meta}
      {metaAfterBody && <Tags tags={entry.tags} />}
      {entry.substackUrl && (
        <p className="substack-note">
          Also published on Substack.{' '}
          <a className="pixel-button secondary" href={entry.substackUrl} target="_blank" rel="noopener noreferrer">
            Read &amp; subscribe on Substack ↗
          </a>
        </p>
      )}
      <nav className="post-nav" aria-label="More posts">
        {prev ? <a href={href(`${closePath}/${prev.slug}`)}>◀ {prev.title}</a> : <span />}
        {next ? <a href={href(`${closePath}/${next.slug}`)}>{next.title} ▶</a> : <span />}
      </nav>
    </Popup>
  )
}
