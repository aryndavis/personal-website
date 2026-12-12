import type { ReactNode } from 'react'
import { everyday } from '../../content/everyday'
import { BODY, formatDate, LEVEL, SWEETNESS, type WinePost } from '../../content/types'
import { href } from '../../router'
import { flavorIcon } from '../flavorIcons'
import PixelIcon from '../PixelIcon'
import Rating from '../Rating'
import { buyAgainLabel, priceLabel, section, styleClass } from './display'
import IconLabel from './IconLabel'
import Meter, { BOLT, KETTLEBELL, SUGAR, TEA, type MeterIcon } from './Meter'
import PairingIdeas from './PairingIdeas'

/** The tasting card after a tasting note's writing: verdict, ratings, facts, profile, tasting notes and pairings. */
export default function TastingCard({ post }: { post: WinePost }) {
  if (!post.wine) return null
  const wine = post.wine
  const facts: [string, ReactNode][] = [
    ['Wine', `${wine.name} ${wine.vintage}`],
    ['Producer', wine.producer],
    ['Grape', wine.grape],
    ['Region', wine.region && <IconLabel icon="pin">{wine.region}</IconLabel>],
    ['Bought at', wine.boughtAt && <IconLabel icon="bag">{wine.boughtAt}</IconLabel>],
    ['Style', wine.style && <IconLabel icon="bottle"><span className="style-name">{wine.style}</span></IconLabel>],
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
              return <li key={flavor}>{icon ? <IconLabel icon={icon}>{flavor}</IconLabel> : flavor}</li>
            })}
          </ul>
        </section>
      )}

      {wine.pairingIdeas && wine.pairingIdeas.length > 0 ? (
        <PairingIdeas pairedWith={wine.pairedWith} ideas={wine.pairingIdeas} more={wine.suggestedPairings} />
      ) : wine.pairedWith ? (
        <section className="card-section">
          <h3><IconLabel icon="cutlery">I paired it with</IconLabel></h3>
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
            <h3><IconLabel icon="cutlery">Try it with</IconLabel></h3>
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
