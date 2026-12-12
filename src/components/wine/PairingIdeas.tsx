import type { PairingIdea } from '../../content/types'
import IconLabel from './IconLabel'

/** What I ate, classic matches and unconventional snacks, each with why it works, plus any plain suggestions. */
export default function PairingIdeas({ pairedWith, ideas, more }: { pairedWith?: string; ideas: PairingIdea[]; more?: string[] }) {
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
          <h3><IconLabel icon="cutlery">I paired it with</IconLabel></h3>
          <p className="pairing">{pairedWith}</p>
        </>
      )}
      {classic.length > 0 && (
        <>
          <h3>{pairedWith ? 'Would also go with' : <IconLabel icon="cutlery">Try it with</IconLabel>}</h3>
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
