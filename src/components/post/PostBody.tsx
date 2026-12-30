import type { Block } from '../../content/types'
import Picture from '../Picture'
import InlineText from './InlineText'

// The post column is at most 720px wide; a before/after pair splits it in two.
const POST_SIZES = '(min-width: 760px) 720px, 100vw'
const PAIR_SIZES = '(min-width: 760px) 360px, 50vw'

/** A post's writing: paragraphs, headings, lists, quotes, code, images and before/after pairs. */
export default function PostBody({ blocks }: { blocks: Block[] }) {
  return (
    <div className="post-body">
      {blocks.map((block, index) => {
        switch (block.type) {
          case 'h':
            return <h3 key={index}>{block.text}</h3>
          case 'image':
            return (
              <figure key={index} className="post-figure">
                <Picture src={block.src} alt={block.alt} sizes={POST_SIZES} />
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
                      <Picture src={block[side].src} alt={`${side === 'before' ? 'Before' : 'After'}: ${block[side].alt}`} sizes={PAIR_SIZES} />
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
