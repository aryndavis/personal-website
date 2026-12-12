import { engineeringNotes } from '../content/engineeringNotes'
import Collection from './Collection'

/** /engineering-notes: how the things on this site are built, step by step. */
export default function EngineeringNotesPage({ slug }: { slug?: string }) {
  return (
    <Collection
      sectionKey="engineering"
      entries={engineeringNotes}
      slug={slug}
      layout="notes"
      fileExtension="md"
      icon="floppy"
      longTitle
      headline={
        <>
          Engineering notes
          <span className="mega-ext">.md</span>
        </>
      }
      intro={<p>How I build the things on this site, step by step and with the code, so you can make something similar for your own.</p>}
    />
  )
}
