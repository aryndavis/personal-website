import { useId, type ReactNode } from 'react'
import { formatDate, type Entry } from '../content/types'
import { isWebLink } from '../links'
import { href } from '../router'
import Popup from './Popup'

import PostBody from './post/PostBody'
import Tags from './post/Tags'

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
      {entry.substackUrl && isWebLink(entry.substackUrl) && (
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
