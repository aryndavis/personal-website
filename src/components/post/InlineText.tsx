import type { Inline } from '../../content/types'

const isWebLink = (url: string) => /^https?:\/\//i.test(url)
// A page on this site: one leading slash. Browsers read /\host and //host (and a slash after a tab or space) as
// another site, so those don't count.
const isSitePath = (url: string) => /^\/(?![/\\\s])/.test(url)

/** A run of text with links, code, bold and italics. */
export default function InlineText({ text }: { text: string | Inline[] }) {
  if (typeof text === 'string') return text
  return text.map((part, index) => {
    if (typeof part === 'string') return part
    if ('href' in part) {
      // Web links open in a new tab and pages on this site (/portfolio/...) in the same one; anything else stays text.
      if (isWebLink(part.href))
        return (
          <a key={index} href={part.href} target="_blank" rel="noopener noreferrer">
            {part.text}
          </a>
        )
      return isSitePath(part.href) ? (
        <a key={index} href={part.href}>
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
