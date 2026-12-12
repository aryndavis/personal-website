import { educationPosts } from '../content/education'
import { site } from '../site'
import Collection from './Collection'

/** /education: posts about teaching and learning, also sent out on Substack. */
export default function EducationPage({ slug }: { slug?: string }) {
  return (
    <Collection
      sectionKey="education"
      entries={educationPosts}
      slug={slug}
      layout="notes"
      fileExtension="txt"
      icon="notebook"
      headline={
        <>
          Edu notes
          <span className="mega-ext">.txt</span>
        </>
      }
      intro={
        <>
          <p>Writing about teaching, learning, and designing for real classrooms. These posts also go out on my Substack, so subscribe there to get them by email.</p>
          <a className="pixel-button secondary" href={site.substack} target="_blank" rel="noopener noreferrer">
            ✉ Visit my Substack ↗
          </a>
        </>
      }
      cardExtra={(post) =>
        post.substackUrl && (
          <span className="substack-badge" aria-hidden="true">
            ✉ also on Substack
          </span>
        )
      }
    />
  )
}
