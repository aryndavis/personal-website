// Makes WebP copies of the site's screenshots and photos, so pages load a smaller file in a size that fits the screen:
// "x.jpg" gets "x.webp" (same width) and "x-640.webp" (640px wide, for phones and project cards). The original stays as
// the fallback. Run after adding or changing an image: `npm run webp-images` (writes src/content/webpImages.json).
// Teach4Real's images are left alone: that project is being graded and stays exactly as it is.
// Needs Playwright's Chromium once: `npx playwright install chromium`.
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const pub = join(root, 'public')
export const SMALL_WIDTH = 640
export const QUALITY = 0.85
const FOLDERS = ['images/portfolio', 'images/engineering-notes', 'images/education']
export const skip = (src) => /teach4real/i.test(src)

const files = (dir) => readdirSync(dir).flatMap((name) => (statSync(join(dir, name)).isDirectory() ? files(join(dir, name)) : [join(dir, name)]))
const sources = FOLDERS.flatMap((folder) => files(join(pub, folder)))
  .map((file) => relative(pub, file).split('\\').join('/'))
  .filter((src) => /\.(jpe?g|png)$/i.test(src) && !skip(src))
  .sort()

const browser = await chromium.launch()
const page = await browser.newPage()
const manifest = {}
for (const src of sources) {
  const dataUrl = `data:image/${src.endsWith('.png') ? 'png' : 'jpeg'};base64,${readFileSync(join(pub, src)).toString('base64')}`
  const out = await page.evaluate(
    async ({ dataUrl, small, quality }) => {
      const img = new Image()
      img.src = dataUrl
      await img.decode()
      const encode = (width) => {
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = Math.round((img.naturalHeight * width) / img.naturalWidth)
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
        return canvas.toDataURL('image/webp', quality)
      }
      const widths = img.naturalWidth > small ? [small, img.naturalWidth] : [img.naturalWidth]
      return { widths, height: img.naturalHeight, width: img.naturalWidth, data: widths.map(encode) }
    },
    { dataUrl, small: SMALL_WIDTH, quality: QUALITY },
  )
  const base = src.replace(/\.[a-z]+$/i, '')
  out.widths.forEach((width, i) => {
    const name = width === out.width ? `${base}.webp` : `${base}-${width}.webp`
    writeFileSync(join(pub, name), Buffer.from(out.data[i].split(',')[1], 'base64'))
  })
  manifest[src] = out.widths
  console.log(`${src}: ${out.widths.join(', ')}`)
}
await browser.close()
writeFileSync(join(root, 'src/content/webpImages.json'), `${JSON.stringify(manifest, null, 2)}\n`)
console.log(`${sources.length} images`)
