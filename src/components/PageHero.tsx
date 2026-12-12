import type { ReactNode } from 'react'
import { href } from '../router'
import type { SectionKey } from '../site'
import PixelIcon, { type IconName } from './PixelIcon'
import PixelWindow from './PixelWindow'

export type Section = { path: string; label: string; file: string }

/** A section page's title, breadcrumb and readme window. */
export default function PageHero({ sectionKey, trail, headline, longTitle, intro, icon }: { sectionKey: SectionKey; trail: Section[]; headline: ReactNode; longTitle?: boolean; intro: ReactNode; icon: IconName }) {
  return (
    <section className="page-hero" aria-labelledby="page-title">
      <p className="page-path">
        <a href={href('/')}>C:\HOME</a>
        {trail.map((step, i) => (
          <span key={step.path}>
            {' \\ '}
            {i < trail.length - 1 ? <a href={href(step.path)}>{step.file.toUpperCase()}</a> : step.file.toUpperCase()}
          </span>
        ))}
      </p>
      <h1 id="page-title" className={longTitle ? 'mega long-title' : 'mega'}>
        {headline}
      </h1>
      <PixelWindow title={`readme_${sectionKey}.txt`} tone="lilac" className="page-intro">
        <div className="intro-row">
          <PixelIcon name={icon} size={56} />
          <div>{intro}</div>
        </div>
      </PixelWindow>
    </section>
  )
}
