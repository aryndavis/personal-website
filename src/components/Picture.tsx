import webpImages from '../content/webpImages.json'
import { webpSrcSet } from '../content/webpSrcSet'

/**
 * A content image: the WebP copy that fits the screen where there is one, the original otherwise. `sizes` says how
 * wide it shows, so a phone or a project card downloads the 640px copy.
 */
export default function Picture({ src, alt, sizes, className }: { src: string; alt: string; sizes: string; className?: string }) {
  const img = <img className={className} src={`${import.meta.env.BASE_URL}${src}`} alt={alt} loading="lazy" />
  const srcSet = webpSrcSet(src, webpImages, import.meta.env.BASE_URL)
  if (!srcSet) return img
  return (
    <picture>
      <source type="image/webp" srcSet={srcSet} sizes={sizes} />
      {img}
    </picture>
  )
}
