import type { Inline } from '../../content/types'

const isWebLink = (url: string) => /^https?:\/\//i.test(url)

/** A run of text with links, code, bold and italics. */
export default function InlineText({ text }: { text: string | Inline[] }) {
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
