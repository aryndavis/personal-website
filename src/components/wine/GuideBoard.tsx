import { formatDate, type WinePost } from '../../content/types'
import { postLink } from './display'

/** The guides, pinned up like recipe cards. */
export default function GuideBoard({ guides }: { guides: WinePost[] }) {
  if (!guides.length) return null
  return (
    <section className="guides" aria-labelledby="guides-title">
      <h2 id="guides-title" className="section-heading">
        Guides
      </h2>
      <ul className="recipe-board">
        {guides.map((post) => (
          <li key={post.slug} className="recipe-card">
            <span className="recipe-pin" aria-hidden="true" />
            <p className="recipe-kicker">
              Guide · <time dateTime={post.date}>{formatDate(post.date)}</time>
            </p>
            <h3 className="recipe-title">
              <a className="stretched" href={postLink(post)} data-slug={post.slug}>
                {post.title}
              </a>
            </h3>
            <p className="recipe-summary">{post.summary}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}
