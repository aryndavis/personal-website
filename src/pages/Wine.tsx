import { useRef, useState, type ReactNode } from 'react'
import { flavorIcon } from '../components/flavorIcons'
import PixelIcon, { type IconName } from '../components/PixelIcon'
import PixelWindow from '../components/PixelWindow'
import { useFocusReturn } from '../components/Popup'
import PostDialog from '../components/PostDialog'
import Rating from '../components/Rating'
import { BODY, LEVEL, SWEETNESS, meterFill, formatDate, newestFirst, type BuyAgain, type PairingIdea, type WinePost, type WinePrice, type WineStyle } from '../content/types'
import { everyday } from '../content/everyday'
import { winePosts } from '../content/wine'
import {
  BODIES, BODY_LABEL, FAMILIES, FAMILY_LABEL, NO_FILTERS, PRICES, WORLDS, WORLD_LABEL,
  bodyGroup, familiesOf, matches, worldOf, type Filters,
} from '../content/wineFilters'
import { href } from '../router'
import { newsletterSubscribeUrl, sections, wineNewsletter } from '../site'

const section = sections.wine
const postLink = (post: WinePost) => href(`${section.path}/${post.slug}`)

const STYLES: WineStyle[] = ['red', 'white', 'rosé', 'orange', 'sparkling', 'dessert']
// CSS class names can't rely on accents.
const styleClass = (style?: WineStyle) => `bottle-${style === 'rosé' ? 'rose' : (style ?? 'unknown')}`

const priceLabel: Record<WinePrice, string> = { $: 'under $20', $$: '$20–30', $$$: '$30–50', $$$$: '$50+' }
const buyAgainLabel: Record<BuyAgain, string> = { yes: 'Yes, I’d buy it again', maybe: 'Maybe', no: 'No, once was enough' }

/**
 * A five-step pixel meter: squares, or an icon (sweetness is piles of sugar) with the empty steps faded.
 * "Bone dry" and "none" fill nothing. The text label next to it carries the meaning; the meter is decoration.
 */
function Meter({ scale, value, icon }: { scale: readonly string[]; value: string; icon?: MeterIcon }) {
  const filled = meterFill(scale, value)
  return (
    <span className={icon ? 'meter meter-icons' : 'meter'} aria-hidden="true">
      {scale.map((step, i) =>
        icon ? (
          <PixelIcon key={step} name={icon.name} size={icon.size} className={i < filled ? '' : 'dim'} />
        ) : (
          <span key={step} className={i < filled ? 'on' : ''} />
        ),
      )}
    </span>
  )
}

/** Widths that make each meter icon about 16px tall (the tea cup is wide and short). */
type MeterIcon = { name: IconName; size: number }
const SUGAR: MeterIcon = { name: 'sugar', size: 20 }
const KETTLEBELL: MeterIcon = { name: 'kettlebell', size: 15 }
const BOLT: MeterIcon = { name: 'bolt', size: 13 }
const TEA: MeterIcon = { name: 'tea', size: 22 }

/** A label with a small icon in front of it. */
const withIcon = (icon: IconName, text: ReactNode) => (
  <span className="with-icon">
    <PixelIcon name={icon} size={14} />
    {text}
  </span>
)

/** What I ate, classic matches and unconventional snacks, each with why it works, plus any plain suggestions. */
function PairingIdeas({ pairedWith, ideas, more }: { pairedWith?: string; ideas: PairingIdea[]; more?: string[] }) {
  const list = (items: PairingIdea[]) => (
    <ul className="pairing-ideas">
      {items.map((idea, i) => (
        <li key={`${i}-${idea.food}`}>
          <span className="pairing-food">{idea.food}</span>
          <span className="pairing-why">{idea.why}</span>
        </li>
      ))}
    </ul>
  )
  const classic = ideas.filter((idea) => !idea.snack)
  const snacks = ideas.filter((idea) => idea.snack)
  return (
    <section className="card-section">
      {pairedWith && (
        <>
          <h3>{withIcon('cutlery', 'I paired it with')}</h3>
          <p className="pairing">{pairedWith}</p>
        </>
      )}
      {classic.length > 0 && (
        <>
          <h3>{pairedWith ? 'Would also go with' : withIcon('cutlery', 'Try it with')}</h3>
          {list(classic)}
        </>
      )}
      {snacks.length > 0 && (
        <>
          <h3>Unconventional snack pairings</h3>
          {list(snacks)}
        </>
      )}
      {more && more.length > 0 && (
        <>
          <h3>{classic.length ? 'More ideas' : 'Would also go with'}</h3>
          <p className="pairing">{more.join(' · ')}</p>
        </>
      )}
    </section>
  )
}

/** The tasting card after a tasting note's writing: verdict, ratings, facts, profile, tasting notes and pairings. */
function TastingCard({ post }: { post: WinePost }) {
  if (!post.wine) return null
  const wine = post.wine
  const facts: [string, ReactNode][] = [
    ['Wine', `${wine.name} ${wine.vintage}`],
    ['Producer', wine.producer],
    ['Grape', wine.grape],
    ['Region', wine.region && withIcon('pin', wine.region)],
    ['Bought at', wine.boughtAt && withIcon('bag', wine.boughtAt)],
    ['Style', wine.style && withIcon('bottle', <span className="style-name">{wine.style}</span>)],
    ['Price', wine.price && `${wine.price} · ${priceLabel[wine.price]}`],
  ]
  // Label, scale, value, meter icon, and the value in everyday terms.
  const profile: [string, readonly string[], string | undefined, MeterIcon, string | undefined][] = [
    ['Sweetness', SWEETNESS, wine.sweetness, SUGAR, wine.sweetness && everyday.Sweetness[wine.sweetness]],
    ['Body', BODY, wine.body, KETTLEBELL, wine.body && everyday.Body[wine.body]],
    ['Acidity', LEVEL, wine.acidity, BOLT, wine.acidity && everyday.Acidity[wine.acidity]],
    ['Tannin', LEVEL, wine.tannin, TEA, wine.tannin && everyday.Tannin[wine.tannin]],
  ]
  const shownProfile = profile.filter(([, , value]) => value)
  const flavors = wine.flavors ?? []

  return (
    <div className={`tasting-card ${styleClass(wine.style)}`}>
      <p className="tasting-card-title">
        <PixelIcon name="glass" size={18} /> Tasting card
      </p>

      {wine.verdict && <p className="verdict">“{wine.verdict}”</p>}

      {(wine.rating !== undefined || wine.buyAgain) && (
        <div className="card-scores">
          {wine.rating !== undefined && <Rating value={wine.rating} />}
          {wine.buyAgain && <span className={`buy-again buy-${wine.buyAgain}`}>{buyAgainLabel[wine.buyAgain]}</span>}
        </div>
      )}

      <dl className="card-facts">
        {facts
          .filter(([, value]) => value)
          .map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
      </dl>

      {shownProfile.length > 0 && (
        <section className="card-section">
          <h3>Profile</h3>
          <dl className="card-profile">
            {shownProfile.map(([label, scale, value, icon, plainly]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>
                  <span className="meter-row">
                    <Meter scale={scale} value={value!} icon={icon} />
                    <span className="meter-label">{value}</span>
                  </span>
                  {plainly && (
                    <span className="profile-plainly">
                      <span className="sr-only">: </span>
                      {plainly}
                    </span>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {flavors.length > 0 && (
        <section className="card-section">
          <h3>Tasting notes</h3>
          <ul className="flavor-chips">
            {flavors.map((flavor) => {
              const icon = flavorIcon(flavor)
              return <li key={flavor}>{icon ? withIcon(icon, flavor) : flavor}</li>
            })}
          </ul>
        </section>
      )}

      {wine.pairingIdeas && wine.pairingIdeas.length > 0 ? (
        <PairingIdeas pairedWith={wine.pairedWith} ideas={wine.pairingIdeas} more={wine.suggestedPairings} />
      ) : wine.pairedWith ? (
        <section className="card-section">
          <h3>{withIcon('cutlery', 'I paired it with')}</h3>
          <p className="pairing">{wine.pairedWith}</p>
          {wine.suggestedPairings && wine.suggestedPairings.length > 0 && (
            <>
              <h3>Would also go with</h3>
              <p className="pairing">{wine.suggestedPairings.join(' · ')}</p>
            </>
          )}
        </section>
      ) : (
        wine.suggestedPairings &&
        wine.suggestedPairings.length > 0 && (
          <section className="card-section">
            <h3>{withIcon('cutlery', 'Try it with')}</h3>
            <p className="pairing">
              {wine.suggestedPairings.join(' · ')} <span className="pairing-hint">(suggested)</span>
            </p>
          </section>
        )
      )}

      {wine.earlier && wine.earlier.length > 0 && (
        <section className="card-section">
          <h3>{wine.earlier.length === 1 ? 'My earlier review' : 'My earlier reviews'}</h3>
          <ul className="earlier-reviews">
            {wine.earlier.map((review) => (
              <li key={review.slug}>
                <a href={href(`${section.path}/${review.slug}`)}>{review.title}</a> · <time dateTime={review.date}>{formatDate(review.date)}</time>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

/** One row of filter buttons. Only choices that some bottle on the rack has are shown. */
function FilterGroup<T extends string>({ label, options, labels, chosen, onToggle }: {
  label: string
  options: readonly T[]
  labels?: Record<T, string>
  chosen: T[]
  onToggle: (option: T) => void
}) {
  if (!options.length) return null
  return (
    <div className="filter-group" role="group" aria-label={label}>
      <span className="filter-label">{label}</span>
      <div className="filter-chips">
        {options.map((option) => (
          <button key={option} type="button" className="filter-chip" aria-pressed={chosen.includes(option)} onClick={() => onToggle(option)}>
            {labels?.[option] ?? option}
          </button>
        ))}
      </div>
    </div>
  )
}

/**
 * Filters for the rack: tasting-note families, body, Old vs. New World and price. Bottles that don't match fade
 * out in place, so the rack keeps its shape.
 */
function RackFilters({ bottles, filters, active, setFilters }: { bottles: WinePost[]; filters: Filters; active: boolean; setFilters: (filters: Filters) => void }) {
  const box = useRef<HTMLDivElement>(null)
  const wines = bottles.map((post) => post.wine!)
  const present = {
    families: FAMILIES.filter((family) => wines.some((wine) => familiesOf(wine).has(family))),
    bodies: BODIES.filter((body) => wines.some((wine) => bodyGroup(wine.body) === body)),
    worlds: WORLDS.filter((world) => wines.some((wine) => worldOf(wine.region) === world)),
    prices: PRICES.filter((price) => wines.some((wine) => wine.price === price)),
  }
  const toggle =
    <K extends keyof Filters>(kind: K) =>
    (option: Filters[K][number]) => {
      const list = filters[kind] as string[]
      setFilters({ ...filters, [kind]: list.includes(option) ? list.filter((item) => item !== option) : [...list, option] })
    }
  // Clearing removes the Clear button itself, so focus moves to the first filter instead of dropping to the page.
  const clear = () => {
    setFilters(NO_FILTERS)
    box.current?.querySelector<HTMLButtonElement>('.filter-chip')?.focus()
  }
  return (
    <div className="rack-filters" ref={box}>
      <FilterGroup label="Flavors" options={present.families} labels={FAMILY_LABEL} chosen={filters.families} onToggle={toggle('families')} />
      <FilterGroup label="Body" options={present.bodies} labels={BODY_LABEL} chosen={filters.bodies} onToggle={toggle('bodies')} />
      <FilterGroup label="Region" options={present.worlds} labels={WORLD_LABEL} chosen={filters.worlds} onToggle={toggle('worlds')} />
      <FilterGroup label="Price" options={present.prices} chosen={filters.prices} onToggle={toggle('prices')} />
      {active && (
        <button type="button" className="filter-clear" onClick={clear}>
          Clear filters
        </button>
      )}
    </div>
  )
}

function Bottle({ post, dimmed }: { post: WinePost; dimmed?: boolean }) {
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

/**
 * The monthly email sign-up: a link to the Substack subscribe page, in a new tab so the visitor keeps their place on
 * the rack. Hidden until the publication's address is set in src/site.ts.
 */
function NewsletterSignup() {
  const subscribe = newsletterSubscribeUrl(wineNewsletter.substackUrl)
  if (!subscribe) return null
  return (
    <PixelWindow title="mailing_list.txt" tone="pink" className="newsletter-window">
      <h2 className="newsletter-title">
        <PixelIcon name="glass" size={22} /> Monthly wine mail
      </h2>
      <p>Once a month, I’ll send a roundup of everything new on the rack: the bottles I tried, what I thought, and any new guides. You can unsubscribe anytime.</p>
      <a className="pixel-button" href={subscribe} target="_blank" rel="noopener noreferrer">
        Subscribe on Substack →
      </a>
    </PixelWindow>
  )
}

export default function WinePage({ slug }: { slug?: string }) {
  useFocusReturn(slug)
  const sorted = newestFirst(winePosts)
  const bottles = sorted.filter((post) => post.kind === 'tasting' && post.wine)
  const guides = sorted.filter((post) => post.kind === 'guide')
  const index = slug ? sorted.findIndex((post) => post.slug === slug) : -1
  const open = index >= 0 ? sorted[index] : undefined
  const stylesShown = STYLES.filter((style) => bottles.some((post) => post.wine?.style === style))
  const [filters, setFilters] = useState<Filters>(NO_FILTERS)
  const filtering = Object.values(filters).some((list) => list.length)
  const [touched, setTouched] = useState(false)
  const shown = new Set(bottles.filter((post) => matches(post.wine!, filters)).map((post) => post.slug))
  const chosen = [
    ...filters.families.map((family) => FAMILY_LABEL[family]),
    ...filters.bodies.map((body) => BODY_LABEL[body]),
    ...filters.worlds.map((world) => WORLD_LABEL[world]),
    ...filters.prices,
  ].join(', ')
  // Names the filters, so the announcement changes even when the count doesn't.
  const status = !filtering
    ? touched
      ? `Showing all ${bottles.length} bottles.`
      : ''
    : shown.size
      ? `Showing ${shown.size} of ${bottles.length} bottles: ${chosen}.`
      : `No bottles match ${chosen}. Try fewer filters.`

  return (
    <div className="collection collection-wine">
      <section className="page-hero" aria-labelledby="page-title">
        <p className="page-path">
          <a href={href('/')}>C:\HOME</a> \ {section.file.toUpperCase()}
        </p>
        <h1 id="page-title" className="mega">
          {section.label}
        </h1>
        <PixelWindow title="readme_wine.txt" tone="lilac" className="page-intro">
          <div className="intro-row">
            <PixelIcon name="glass" size={56} />
            <p>
              My little wine diary. I’m still learning, and I love every sip of it. Pick a bottle off the rack to see what I thought!
            </p>
          </div>
        </PixelWindow>
      </section>

      {slug !== undefined && !open && (
        <PixelWindow title="error.exe" tone="pink" className="error-window">
          <p className="error-line">
            <span className="error-badge" aria-hidden="true">×</span> ERROR! That bottle isn’t in the cellar.
          </p>
          <a className="pixel-button" href={href(section.path)}>
            OK
          </a>
        </PixelWindow>
      )}

      <PixelWindow title="wine_rack.dat" tone="cream" className="rack-window">
        <section aria-labelledby="rack-title">
          <h2 id="rack-title" className="shelf-label">
            Tasting notes ({bottles.length})
          </h2>
          {bottles.length > 1 && (
            <RackFilters
              bottles={bottles}
              filters={filters}
              active={filtering}
              setFilters={(next) => {
                setTouched(true)
                setFilters(next)
              }}
            />
          )}
          <p className="filter-status" aria-live="polite">
            {status}
          </p>
          {bottles.length ? (
            <ul className="wine-rack">
              {bottles.map((post) => (
                <Bottle key={post.slug} post={post} dimmed={filtering && !shown.has(post.slug)} />
              ))}
            </ul>
          ) : (
            <p className="rack-empty">The rack is empty… for now.</p>
          )}
          {stylesShown.length > 0 && (
            <ul className="rack-legend" aria-label="Bottle colors">
              {stylesShown.map((style) => (
                <li key={style} className={styleClass(style)}>
                  <span className="legend-swatch" aria-hidden="true" /> {style}
                </li>
              ))}
            </ul>
          )}
          <p className="rack-disclaimer">
            <strong>A note:</strong> every bottle here is one I bought or one someone gave me just because, never so I’d write about it. Not every tasting means
            drinking a whole bottle, either: some are just a glass. And my ratings are only my opinion, so drink what you love!
          </p>
        </section>
      </PixelWindow>

      <NewsletterSignup />

      {guides.length > 0 && (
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
      )}

      <PixelWindow title="index.txt" tone="cream" className="archive">
        <h2 className="archive-title">Everything in the cellar</h2>
        <ol className="archive-list">
          {sorted.map((post) => (
            <li key={post.slug}>
              <time dateTime={post.date}>{post.date}</time>
              <a href={postLink(post)}>{post.title}</a>
              <span className="archive-meta">{post.kind === 'guide' ? 'guide' : post.wine?.style ?? 'tasting note'}</span>
            </li>
          ))}
        </ol>
      </PixelWindow>

      {open && (
        <PostDialog
          entry={open}
          fileName={`${section.path.slice(1)}/${open.slug}.dat`}
          closePath={section.path}
          prev={sorted[index + 1]}
          next={sorted[index - 1]}
          meta={<TastingCard post={open} />}
          metaAfterBody={open.kind === 'tasting'}
        />
      )}
    </div>
  )
}
