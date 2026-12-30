/**
 * The WebP copies of an image (see scripts/webp-images.mjs) as a srcset, or null when it has none (Teach4Real's images,
 * or one added without running the script). `widths` is src/content/webpImages.json: `x.jpg` → [640, 1280] means
 * `x-640.webp` and `x.webp` (full width).
 */
export function webpSrcSet(src: string, widths: Record<string, number[]>, base: string): string | null {
  const sizes = widths[src]
  if (!sizes?.length) return null
  const stem = src.replace(/\.[a-z]+$/i, '')
  const full = Math.max(...sizes)
  return sizes.map((width) => `${base}${stem}${width === full ? '' : `-${width}`}.webp ${width}w`).join(', ')
}
