import { site } from '../../site'
import PixelIcon from '../PixelIcon'
import PixelWindow from '../PixelWindow'

/** Who I am: the intro, quick facts and social links. */
export default function AboutWindow({ onClose }: { onClose: () => void }) {
  return (
    <PixelWindow title="about_me.txt" tone="cream" className="about-window" movable onClose={onClose} labelledBy="about-title">
      <div className="about-head">
        <PixelIcon name="smile" size={64} />
        <h2 id="about-title">Hi, I’m {site.name.split(' ')[0]}.</h2>
      </div>
      <p>
        I’m a software engineer and an instructional designer, and I love the places where the two meet. That mix is what pulls me toward
        creative technology: using code to build things people want to play with and learn from. I spent five years as a software engineer at Microsoft, building the
        checkout experiences behind Microsoft 365 and Copilot and serving as my team’s security point of contact. Now I’m in New York, studying Technology, Media, and
        Learning for a Master of Education at Teachers College, Columbia University.
      </p>
      <p>
        Along the way I’ve designed and taught Python and Django for adult learners, web development courses for CodePath, coding clubs for Black Girls Code, and
        hand-sewing classes at Made Space Seattle.
      </p>
      <p>
        My creative hobbies are often integrated with technology. I still build things for fun, like a library catalog for my books and a scrapbook closet that cuts my
        clothes out of photos, and as a creative technologist, I explore how to use web design and development to communicate my creative ideas and projects. This site has
        rooms for all of it. Pick a folder below or use the menu up top.
      </p>
      <ul className="quick-facts">
        <li>
          <PixelIcon name="star" size={16} /> Based in: New York City
        </li>
        <li>
          <PixelIcon name="smile" size={16} /> Sign: Gemini {'\u264A\uFE0E'}, which explains the engineer-and-educator double life
        </li>
        <li>
          <PixelIcon name="heart" size={16} /> Loves: crochet, sewing, golf, and Riesling above all
        </li>
        <li>
          <PixelIcon name="floppy" size={16} /> Studying: M.Ed. in Technology, Media, and Learning, Teachers College, Columbia University (expected May 2028)
        </li>
        <li>
          <PixelIcon name="books" size={16} /> Background: B.S. in Computer Science (Intelligent Systems), minor in Sociology, Columbia University; software engineer at
          Microsoft, 2021–2026
        </li>
      </ul>
      <p className="social-links">
        <a className="pixel-button secondary" href={site.linkedin} target="_blank" rel="noopener noreferrer">
          LinkedIn ↗
        </a>
        <a className="pixel-button secondary" href={site.instagram} target="_blank" rel="noopener noreferrer">
          Instagram: @aryn.creates ↗
        </a>
      </p>
    </PixelWindow>
  )
}
