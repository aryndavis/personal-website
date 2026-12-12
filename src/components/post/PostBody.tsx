import type { Block } from '../../content/types'
import InlineText from './InlineText'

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
