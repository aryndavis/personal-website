import type { WinePost } from '../../content/types'
import { postLink, styleClass } from './display'

/** One tasting note as a bottle on the rack, labeled with its name and vintage. */
export default function Bottle({ post, dimmed }: { post: WinePost; dimmed?: boolean }) {
  const wine = post.wine!
  return (
    <li className={`bottle ${styleClass(wine.style)}${dimmed ? ' bottle-dimmed' : ''}`} inert={dimmed || undefined}>
      <a className="bottle-link" href={postLink(post)} data-slug={post.slug}>
        <span className="bottle-glass" aria-hidden="true" />
        <span className="bottle-label">
          <span className="bottle-name">{wine.name}</span>
          <span className="bottle-vintage">{wine.vintage}</span>
        </span>
        <span className="sr-only">
          {`: ${post.title}. ${wine.style ? `${wine.style}, ` : ''}${wine.grape}${wine.rating ? `, ${wine.rating} out of 5 hearts` : ''}.`}
        </span>
      </a>
      {wine.buyAgain === 'yes' && (
        <span className="bottle-tag" aria-hidden="true">
          ♥ again
        </span>
      )}
    </li>
  )
}
