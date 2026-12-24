import type { Project, Track } from './types'

// Two tracks, each its own page under /portfolio (curriculum first; see portfolioTracks in site.ts):
//   'software'   — things I've built that are on github.com/aryndavis (job work stays off the site)
//   'curriculum' — curriculum design and teaching (from my CV; most of these have no public demo)
// Each track's page lists its projects in the order they appear here. `date` picks the home page's latest
// projects; `period` is shown instead of the date for work that spans time.
export const projects: Project[] = [
  {
    slug: 'aryns-closet',
    track: 'software',
    title: 'Aryn’s Closet',
    date: '2026-10-20',
    role: 'Design & engineering',
    audience: 'My own closet, public to browse',
    format: 'React + Supabase web app with on-device ML',
    summary: 'A Y2K scrapbook lookbook that cuts each piece of clothing out of an outfit photo, on the device, and catalogs it.',
    tags: ['React', 'TypeScript', 'Computer vision', 'Supabase'],
    cover: { src: 'images/portfolio/closet-lookbook.jpg', alt: 'Aryn’s Closet lookbook for October 2026: two outfit polaroids, “Brooklyn museum!” and “teal day”, taped into a pink scrapbook with sticker cut-outs of the pieces worn.' },
    links: [
      { label: 'Open the closet ↗', href: 'https://closet.arynlynn.com' },
      { label: 'Code on GitHub ↗', href: 'https://github.com/aryndavis/aryns-closet' },
    ],
    body: [
      { type: 'h', text: 'What it is' },
      {
        type: 'p',
        text: 'Upload an outfit photo and it becomes a page in a Bratz-meets-scrapbook lookbook. Every fully visible piece of clothing is cut out into a sticker and added to my closet, and an outfit roulette shuffles those pieces into new looks.',
      },
      { type: 'image', src: 'images/portfolio/closet-board.jpg', alt: 'The closet page: four pieces cut out as stickers (teal and pink Dunks, a Negro Baseball League letterman jacket, dark red tabis and a dark red bandana bag), filterable by category.' },
      { type: 'h', text: 'Features' },
      {
        type: 'list',
        items: [
          'Clothing scanner: finds tops, bottoms, dresses, shoes and accessories, cuts each out, and names its color',
          'Pieces cut off at the edge of the photo get a friendly error instead of a bad sticker',
          'Review before saving, including “this is already in my closet” to tag an existing piece',
          'Closet board with wear counts, and an outfit roulette with lockable pieces',
        ],
      },
      { type: 'h', text: 'How it’s built' },
      {
        type: 'list',
        items: [
          'Segmentation runs entirely in the browser: a SegFormer model through Transformers.js and ONNX Runtime (WebAssembly) in a Web Worker, so photos never go to an AI service',
          'The model is pinned to an exact revision and checked against SHA-256 hashes, and served from the site itself',
          'Supabase for data and a private photo bucket, with Row Level Security and short-lived signed photo links',
          'React 19, TypeScript and Vite on Netlify, with a strict Content Security Policy',
        ],
      },
    ],
  },
  {
    slug: 'aryns-library',
    track: 'software',
    title: 'Aryn’s Library',
    date: '2026-10-19',
    role: 'Design & engineering',
    audience: 'My own bookshelf, public to browse',
    format: 'React + Supabase web app',
    summary: 'A pixel-art book catalog for my physical books, with lending, rubber-stamp check-outs, and a public read-only view.',
    tags: ['React', 'TypeScript', 'Supabase', 'Postgres'],
    cover: { src: 'images/portfolio/library-catalog.jpg', alt: 'Aryn’s Library book catalog: pixel book covers on a shelf with search and filters.' },
    links: [
      { label: 'Open the library ↗', href: 'https://library.arynlynn.com' },
      { label: 'Code on GitHub ↗', href: 'https://github.com/aryndavis/bookshelf' },
    ],
    body: [
      { type: 'h', text: 'What it is' },
      {
        type: 'p',
        text: 'A cozy catalog of every book I own, which ones I’ve lent out, who has them, and for how long. Anyone can browse the shelves; only I can add books or lend them.',
      },
      { type: 'image', src: 'images/portfolio/library-checked-out.jpg', alt: 'A checked-out book with a CHECKED OUT rubber stamp and an old-school date-due card.' },
      { type: 'h', text: 'Features' },
      {
        type: 'list',
        items: [
          'Book catalog with search, filters (on the shelf, checked out, overdue) and sorting',
          'Add a book by ISBN: title, author and year fill in from Open Library',
          'Lending with due dates: a rubber stamp animates onto the cover, and a pocket library card keeps the history',
          '“Who has what” page grouping open loans by borrower, overdue first',
          'CSV and JSON backups',
        ],
      },
      { type: 'h', text: 'How it’s built' },
      {
        type: 'list',
        items: [
          'React 19, TypeScript and Vite, hosted on Netlify',
          'Supabase (Postgres + auth) with Row Level Security on every table',
          'Public view: visitors can read books and see that a book is out, but borrower names and contact details never leave the database',
          'Strict Content Security Policy, no third-party scripts, and a demo mode that runs entirely in the browser',
        ],
      },
    ],
  },
  {
    slug: 'arynlynn-com',
    track: 'software',
    title: 'arynlynn.com (this site)',
    date: '2026-10-18',
    role: 'Design & engineering',
    audience: 'Anyone curious',
    format: 'React + TypeScript site with serverless functions',
    summary: 'This Y2K desktop: a WebGL holographic background, pixel windows, a wine blog you can post to by text, and a Substack sync.',
    tags: ['React', 'TypeScript', 'WebGL', 'Netlify Functions'],
    links: [{ label: 'Code on GitHub ↗', href: 'https://github.com/aryndavis/personal-website' }],
    body: [
      { type: 'h', text: 'What’s inside' },
      {
        type: 'list',
        items: [
          'A WebGL liquid-chrome background that pauses when the tab is hidden and respects reduced motion',
          'Draggable pixel windows, keyboard accessible, with a link for every post',
          'Education posts sync from Substack: the HTML is converted into typed content and never rendered directly',
          'Wine tasting notes can be posted by text message through a Netlify Function that checks Twilio signatures, accepts only my number, and waits for a YES with a one-time code before publishing',
          'A strict Content Security Policy with no third-party scripts, fonts or images',
        ],
      },
    ],
  },
  {
    slug: 'plantparent',
    track: 'software',
    title: 'plantParent',
    date: '2020-09-30',
    period: 'Fall 2020',
    role: 'Creator',
    audience: 'Plant parents tired of ad-filled care guides',
    format: 'Python package (Hugging Face Transformers)',
    summary: 'Answers plant-care questions (sunlight, watering, soil, common issues) by extracting answers from long care guides with BERT question answering.',
    tags: ['Python', 'NLP', 'Hugging Face'],
    links: [
      { label: 'Code on GitHub ↗', href: 'https://github.com/aryndavis/plantParent' },
      { label: 'Docs ↗', href: 'https://plantparent.readthedocs.io/en/stable/' },
    ],
    body: [
      {
        type: 'p',
        text: 'Inspired by learning to care for lots of plant species and not finding a quick, ad-free answer to basic questions. plantParent takes in long-form care text and uses Hugging Face’s Transformers question-answering pipeline to pull out only what matters for four areas of care: sunlight, watering, soil, and common issues.',
      },
      { type: 'p', text: 'Packaged for Python with documentation on Read the Docs and a test release on TestPyPI.' },
    ],
  },
  {
    slug: 'motion-emotion-detect',
    track: 'software',
    title: 'Emotional body language in golf',
    date: '2020-07-31',
    period: '2020',
    role: 'Computer vision course project (Columbia COMS 4735)',
    audience: 'Golf fans and computer vision nerds',
    format: 'Python, Jupyter',
    summary: 'Classifying whether Tiger Woods’ shot was good or bad from how long he holds his follow-through.',
    tags: ['Computer vision', 'Python', 'Jupyter'],
    links: [{ label: 'Code on GitHub ↗', href: 'https://github.com/aryndavis/MotionEmotionDetect' }],
    body: [
      {
        type: 'p',
        text: 'After 11 years of golf, I know every instructor tells you to manage your reactions on the course, and pros are famously composed. For my computer vision final project, I built a system that classifies the result of Tiger Woods’ shots (good, like the fairway or green, versus bad, like the rough) from his body language: how long he stays in his follow-through.',
      },
    ],
  },
  // Curriculum case studies share one outline: who it was for, goals, design decisions
  // (framed by ADDIE: analysis, design, development, implementation), my role, and how it went (evaluation).
  // An analysis of someone else's design (like the Duolingo paper) has "The analysis" and "Redesign" instead.
  {
    slug: 'teach4real',
    track: 'curriculum',
    title: 'Teach4Real: developing students’ judgment when using AI',
    date: '2026-12-18',
    period: 'Dec 2026',
    role: 'Co-designer, prototype developer, and presentation designer',
    audience: 'Ninth-grade English students and their teachers',
    format: 'Lesson design, a working prototype, a final paper, and a presentation',
    summary: 'A ninth-grade English lesson and an AI tool, School Mode, where students write their own idea first, check an AI answer against the text, and finish an exit ticket with no help. I built the working prototype.',
    tags: ['AI literacy', 'lesson design', 'prototype'],
    cover: {
      src: 'images/portfolio/teach4real-school-mode.jpg',
      alt: 'School Mode on a classroom computer: a student writes “Romeo falls in love too fast,” School Mode asks “What do you mean by that?”, and buttons below offer help like “I’m stuck” and “What does a word mean?”, beside the numbered lines of Romeo and Juliet.',
    },
    links: [
      { label: 'Try the prototype ↗', href: 'https://aryndavis.github.io/teach4real/' },
      { label: 'Read the paper (PDF) ↗', href: '/files/teach4real.pdf' },
      { label: 'See the presentation (PDF) ↗', href: '/files/teach4real-slides.pdf' },
    ],
    body: [
      {
        type: 'p',
        text: 'Ask a chatbot what Juliet says when she meets Romeo, and it might tell you, with total confidence: “Love is a smoke raised with the fume of sighs.” Romeo says that line, not Juliet. Teach4Real’s Check an AI answer screen is built for moments like that. It splits an AI answer into claims, checks every quote against the reading, and asks the student to rule on each claim with evidence from the text.',
      },
      {
        type: 'image',
        src: 'images/portfolio/teach4real-check-ai.jpg',
        alt: 'The Check an AI answer screen: five claims about Romeo and Juliet, each marked Supported, Not supported, or Can’t tell with a line number as evidence. One quote is flagged green as found in the reading but said by the wrong character, and another is flagged red as not found word for word.',
        caption: 'One quote is real but credited to the wrong character. Another isn’t in the play at all.',
      },
      {
        type: 'p',
        text: 'A classmate and I designed it for Ethics, Equity, and Social Justice in Educational Technologies at Teachers College, Columbia University. Our student is Michael, a ninth grader who’s afraid of giving a wrong answer and asks AI what to write whenever he gets stuck. One study of nearly 1,000 high school math students shaped the whole design: students who practiced with a standard AI chat tool scored about 17% lower on an exam without it than students who practiced without AI, while students using a tutor built on teacher-written hints did about as well. So teachers write the guidance, and students finish on their own.',
      },
      { type: 'h', text: 'How the lesson works' },
      {
        type: 'list',
        items: [
          [{ text: 'Write first:', strong: true }, ' before any AI response, students jot down an idea, a detail they noticed, or a question.'],
          [{ text: 'Talk it through:', strong: true }, ' they discuss it with a partner and can open School Mode if they need a hint. Using it is optional.'],
          [{ text: 'Check an AI answer:', strong: true }, ' every student rules on each claim in an AI interpretation, as supported, not supported, or can’t tell, citing the text.'],
          [{ text: 'Exit ticket:', strong: true }, ' a new question about the reading, answered with no help. It’s ungraded, and it’s the only part with names attached.'],
        ],
      },
      { type: 'h', text: 'School Mode' },
      {
        type: 'p',
        text: 'School Mode only answers with questions and hints, and only knows the readings the teacher adds. When Michael writes “Romeo falls in love too fast,” it asks what he means. Buttons like “I’m stuck,” “What does a word mean?” and “I see it differently” give hints that get more specific each time he asks, then step back once he starts explaining. The full design would use a language model held to those rules. The prototype has no model at all: like ELIZA, the 1960s chatbot, it matches keywords and picks replies from a question bank, so the design can be tested without the cost or unpredictability of a model.',
      },
      { type: 'h', text: 'Who sees what' },
      {
        type: 'p',
        text: 'Teachers can read School Mode conversations, grouped by theme and without names. That was the hardest call in the project. Some students would welcome a place to admit what they don’t understand, and others would hold back if they thought it would change how their teacher sees them. So the chat tells students exactly what the teacher will see, and the dashboard reminds teachers that students who rarely use School Mode won’t show up there and that question counts don’t measure effort.',
      },
      {
        type: 'image',
        src: 'images/portfolio/teach4real-dashboard.jpg',
        alt: 'The teacher’s class dashboard: notes explaining that names are never shown and that question counts aren’t a measure of effort, above themes like “What words mean,” “Getting started,” and “The feud,” each with a number of conversations.',
        caption: 'The teacher’s view: conversations grouped by theme, with no names.',
      },
      { type: 'h', text: 'My role' },
      {
        type: 'p',
        text: 'I built the working prototype and the Teach4Real site, wrote the learning objectives, the lesson flow, and the ethics and equity discussion, and made the presentation. My classmate and I split the research, the framing, and the learner analysis.',
      },
      { type: 'h', text: 'What we’d test next' },
      {
        type: 'p',
        text: 'Teach4Real hasn’t been tested with students yet. A pilot would look at what students can do once the support is gone: whether their exit tickets use enough text evidence compared with a class that isn’t using it, and whether they can sort supported claims from unsupported ones. We’d also ask whether knowing what the teacher could see changed what students were willing to ask. After that, we’d co-design with students who hold back in class discussions, students who speak more than one language, and students with disabilities.',
      },
    ],
  },
  {
    slug: 'duolingo-chess-redesign',
    track: 'curriculum',
    title: 'Redesigning Duolingo Chess for strategic understanding',
    date: '2026-12-16',
    period: 'Dec 2026',
    role: 'Co-author and presentation designer',
    audience: 'Adults learning chess informally',
    format: 'Final paper with redesign mockups, and a presentation',
    summary: 'Adult novices on Duolingo Chess can play the right move without knowing why it works or when to use it. We traced that to five design gaps and built four redesigns to close them. The paper earned an A.',
    tags: ['instructional design', 'social constructivism', 'redesign'],
    cover: {
      src: 'images/portfolio/duolingo-redesign-movetalk.jpg',
      alt: 'A MoveTalk slide: a phone mockup of a live game where the learner proposes Nd5–c7+, explains that it checks the king and attacks the rook, and the mentor replies with a question, beside five numbered notes on the theory behind each part of the screen.',
    },
    links: [
      { label: 'Read the paper (PDF) ↗', href: '/files/duolingo-chess-redesign.pdf' },
      { label: 'See the presentation (PDF) ↗', href: '/files/duolingo-chess-redesign-slides.pdf' },
    ],
    body: [
      {
        type: 'p',
        text: [
          'Playing through Duolingo Chess for our ',
          { text: 'October analysis', href: '/portfolio/curriculum/duolingo-chess-analysis' },
          ', my classmate and I could finish every exercise and still couldn’t say why a move worked or when we’d use it in a real game. This final paper turns that into a design problem: adult novices learn how to execute a move, but not why it’s good or when to play it.',
        ],
      },
      { type: 'h', text: 'At a glance' },
      {
        type: 'list',
        items: [
          [{ text: 'The problem:', strong: true }, ' Duolingo teaches how to make a move. Learners also need to know why it works and when to use it, and nothing in the app asks for either.'],
          [{ text: 'Five gaps behind it:', strong: true }, ' new terms like “control the center” arrive with no introduction, exercises ask for moves but never for reasons, Oscar’s one-line hints can’t answer a follow-up question, every hint disappears in the Games tab, and there’s nobody to talk a game through with.'],
          [{ text: 'Four redesigns:', strong: true }, ' an opening lesson and a reflective lesson in each unit, an Ask button for Oscar, MoveTalk games with a human mentor, and a Daily Puzzle that asks for a reason and a confidence rating along with the move.'],
          [{ text: 'My part:', strong: true }, ' the learner analysis, part of the problem analysis, the social constructivism analysis, MoveTalk, Daily Puzzle, and the presentation.'],
          [{ text: 'Grade:', strong: true }, ' an A.'],
        ],
      },
      {
        type: 'image',
        src: 'images/portfolio/duolingo-redesign-movetalk.jpg',
        alt: 'A MoveTalk slide: a phone mockup of a live game where the learner proposes Nd5–c7+, explains that it checks the king and attacks the rook, and the mentor replies with a question, beside five numbered notes on the theory behind each part of the screen.',
        caption: 'MoveTalk, the learner’s side: explain the move first, then hear back from a mentor.',
      },
      {
        type: 'p',
        text: 'It was the final project for MSTU 4083, Instructional Design of Educational Technology, at Teachers College, Columbia University. We designed for Jordan, a graduate student who studies on their phone in 10 to 15 minute sessions and wants enough strategy to play friends in person.',
      },
      { type: 'h', text: 'The redesigns, and the gaps they close' },
      {
        type: 'list',
        items: [
          'Curriculum redesign (for the missing introductions and the move-only practice): a pre-training lesson at the start of each unit (what an opening is, before the Italian Game) and a reflective lesson at the end that asks learners to explain a move in their own words.',
          'Talk to Oscar (for hints that can’t explain themselves): an Ask button in lessons, so a learner stuck on “Bring your bishop into play” can ask why and get an answer with the pieces highlighted on the board.',
          'MoveTalk (for the Games tab’s missing support and the missing conversation): live games with a human mentor, who sees the learner’s lesson progress and answers a proposed move with a guiding question.',
          'Daily Puzzle (a bridge from lessons to unsupported games): one position a day, drawn from finished units and recent mistakes, where the learner commits to a move, explains it, and rates their confidence before any feedback.',
        ],
      },
      { type: 'h', text: 'MoveTalk' },
      {
        type: 'p',
        text: 'Duolingo’s Games tab drops all support. Once a learner leaves a lesson, there are no hints, whether they’re playing Oscar, a friend, or a stranger. MoveTalk sits in between. Before playing a move, the learner writes why they want it and can ask their mentor. In the mockup, Jordan proposes Nd5–c7+, and Dana, the mentor, answers: “Nice, you spotted a double attack. Before you play it: is c7 defended?” A support meter fades as the learner improves, and practice games don’t touch their rating.',
      },
      {
        type: 'image',
        src: 'images/portfolio/duolingo-redesign-mentor.jpg',
        alt: 'The mentor’s side of MoveTalk: a phone mockup showing the learner’s unit and lesson progress, the move they’re considering with 70% confidence, their reasoning, and suggested coaching questions like “Is c7 defended?” and “What can Black do next?”, beside five numbered notes on the theory behind it.',
        caption: 'The mentor sees the learner’s progress and confidence, and the app suggests questions so mentors coach instead of handing over answers.',
      },
      { type: 'h', text: 'Daily Puzzle' },
      {
        type: 'p',
        text: 'Chess.com’s daily puzzle asks for the right move. Ours asks for the move, a one-line reason, and a confidence rating, then a plan for the next game. It follows Zimmerman’s phases of self-regulated learning: the learner picks what to practice, explains each move, rates it, and writes what they’ll watch for next time. Hints highlight the key squares and give less each time. After a second miss, the answer appears with an explanation, and the tactic comes back in a later puzzle.',
      },
      {
        type: 'image',
        src: 'images/portfolio/duolingo-redesign-daily-puzzle.jpg',
        alt: 'A Daily Puzzle slide: a phone mockup titled “Find the fork” where the learner plays Ne4–f6+ with 70% confidence, explains “Check on the king and the knight hits the queen too,” and is asked what they’ll look for in their next game, beside five numbered notes on the theory behind it.',
      },
      { type: 'h', text: 'My role' },
      {
        type: 'p',
        text: 'I did the learner analysis that became Jordan, wrote part of the problem analysis and the social constructivism analysis, designed MoveTalk and Daily Puzzle, and made the presentation: an arcade-themed deck with a score counter and pixel hearts that opens on “Let’s play chess, together!” and ends on “Thank you for playing!”',
      },
      { type: 'h', text: 'What we’d test next' },
      {
        type: 'p',
        text: 'We named the design’s weak spots ourselves: mentors won’t always be online when someone studies at midnight, a mentor’s skill decides how much a learner gets out of MoveTalk, and learners might click through hints and confidence ratings without thinking. Only testing with real learners would show how much of the design holds up.',
      },
    ],
  },
  {
    slug: 'class-size-matters-interview',
    track: 'curriculum',
    title: 'Fixing public education: an interview with Class Size Matters',
    date: '2026-12-04',
    period: 'Dec 2026',
    role: 'Interviewer, producer, and editor',
    audience: 'Parents, teachers, and anyone new to the issue',
    format: 'Four-minute video interview',
    summary: 'A short documentary for Culture, Media, and Education. I interviewed Leonie Haimson, executive director of Class Size Matters, about why smaller classes matter and what fighting for them in New York City looks like. It earned an A+.',
    tags: ['video', 'education policy', 'advocacy'],
    cover: {
      src: 'images/portfolio/class-size-matters-title.jpg',
      alt: 'The video’s title card: “Fixing Public Education? Let’s Try Smaller!” by Aryn Davis, in white on black.',
    },
    links: [{ label: 'Watch the interview ↗', href: 'https://drive.google.com/file/d/1gGHFP-k4w7913sJ9oZy-UeBa1zcU7b23/view' }],
    body: [
      {
        type: 'p',
        text: 'The New York Times asked experts to rank 30 ideas for fixing American public schools. Small-group tutoring came first. Smaller class sizes came 21st. When I asked Leonie Haimson about it, she didn’t hesitate: “That makes no sense at all.”',
      },
      {
        type: 'p',
        text: 'I made this video for MSTU 5002, Culture, Media, and Education, at Teachers College, Columbia University. The assignment was to interview someone at a New York City nonprofit working on a social issue I care about, and show viewers what taking action on it looks like. Reading the Times ranking and reaching out to education nonprofits, I kept coming back to class size: what happens when a teacher can’t manage behavior or reach students at different levels, and when students feel overwhelmed in the room. So I talked to Leonie, the executive director of Class Size Matters.',
      },
      {
        type: 'image',
        src: 'images/portfolio/class-size-matters-interview.jpg',
        alt: 'A video call split screen: Leonie Haimson speaking on the left, and Aryn listening on the right.',
      },
      { type: 'h', text: 'What she told me' },
      {
        type: 'list',
        items: [
          [{ text: 'How she started:', strong: true }, ' over 20 years ago, when her daughter was one of 29 kids in a first grade class. She quickly learned two things: New York City had by far the largest classes in the state, and the research linked smaller classes to better results in every way it could be measured.'],
          [{ text: 'Why it matters:', strong: true }, ' smaller classes make room for real interaction between students and teachers, and for the debate, discussion, and group work she sees as the heart of a good education.'],
          [{ text: 'What advocacy looks like:', strong: true }, ' mostly data. Class Size Matters analyzes class sizes, overcrowding, and how the Department of Education spends its money, then briefs parent groups, teacher groups, and elected officials. It helped pass the state’s class size law, which requires detailed reporting on how many classes comply.'],
          [{ text: 'The hard part:', strong: true }, ' it can take ten years to pass a law, and ten more to get the city to follow it.'],
          [{ text: 'On tutoring:', strong: true }, ' millions of dollars went to small-group tutoring during the pandemic, and the research showed weak gains.'],
          [{ text: 'What parents can do:', strong: true }, ' ask their principal what the plan is for smaller classes at their school. The group’s newsletter goes out every week or two, and each one has a way to act: an email to send legislators, a Panel for Educational Policy meeting to attend, or a message for the mayor.'],
        ],
      },
      { type: 'h', text: 'Making it' },
      {
        type: 'p',
        text: 'I open on camera with the issue and what my research turned up, then hand off to Leonie. During the interview I cut in what she’s describing: the city’s class size averages, a chart of teachers funded for class size reduction in each district, a map of overcrowded schools, and the Times ranking with class size at number 21. The assignment ruled out generative AI for every part of the project, so all of it is my own research, filming, and editing. The video earned an A+.',
      },
      {
        type: 'image',
        src: 'images/portfolio/class-size-matters-map.jpg',
        alt: 'A map of New York City schools color-coded by how full their buildings are, from green (under half full) to red (more than 125 percent), with many orange and red dots across Brooklyn, Queens, and Staten Island.',
        caption: 'B-roll from the interview: school building use across the city, from under half full (green) to over 125 percent (red).',
      },
    ],
  },
  {
    slug: 'ai-brainstorming-lesson',
    track: 'curriculum',
    title: 'Using AI to brainstorm: a 30-minute lesson',
    date: '2026-10-04',
    period: 'Oct 2026',
    role: 'Instructional design interview take-home',
    audience: 'Adults in an AI-native course',
    format: '30-minute live online lesson: slide deck and facilitator plan',
    summary: 'An instructional design take-home: a 30-minute lesson for an AI-native adult course on using AI as a brainstorming partner that points out your blind spots.',
    tags: ['AI literacy', 'lesson design', 'adult learners'],
    cover: {
      src: 'images/portfolio/ai-brainstorming-slide-01.jpg',
      alt: 'Title slide, “Using AI to Brainstorm!”, with a hand-drawn mind map, people brainstorming around a table, and a rubber ducking comic.',
    },
    links: [
      { label: 'Slide deck (PDF) ↗', href: '/files/ai-brainstorming-deck.pdf' },
      { label: 'Facilitator plan (PDF) ↗', href: '/files/ai-brainstorming-facilitator-plan.pdf' },
      { label: 'Revised slide deck (PDF) ↗', href: '/files/ai-brainstorming-deck-revised.pdf' },
    ],
    body: [
      { type: 'h', text: 'Who it was for' },
      {
        type: 'p',
        text: 'This was a take-home task for an instructional design interview: designing a lesson for an AI-native course for adults. I was given a sample brief (a project to redesign a client’s web page) and a survey of the cohort’s experience and comfort with AI, and asked to design a 30-minute lesson on one AI skill that would help them solve it. The lesson would come early in the program and be taught live online, so the cohort would still be getting to know each other.',
      },
      {
        type: 'p',
        text: 'From the survey, it didn’t look like many people had used AI to push their own thinking, rather than as a fancy search engine. Since the lesson came early, I wanted a skill that shows how to take critical thinking we already do in our lives, like brainstorming with other people, and bring it to AI. The market research part of the brief also seemed like it would be the hardest part of the project, and that’s exactly where this skill helps.',
      },
      { type: 'h', text: 'Goals' },
      { type: 'p', text: 'I wanted learners to be able to:' },
      {
        type: 'list',
        items: [
          'Name what makes a brainstorming session productive, and what you miss when you brainstorm alone',
          'Use the Six Thinking Hats to notice the perspectives they’re leaving out',
          'Prompt AI to be a curious observer that only asks questions, a critic, or another “hat”',
          'Give AI enough background to get useful ideas back, and keep iterating: prompt, review, tweak, repeat',
          'Steer clear of leading questions, unverified output, and outsourcing their own thinking',
        ],
      },
      { type: 'h', text: 'The framework: Merrill’s First Principles' },
      { type: 'p', text: 'I built the lesson and the lesson plan around Merrill’s First Principles of Instruction:' },
      {
        type: 'list',
        items: [
          'Problem-centered: everything centers on solving a real problem, first a remote company deciding whether to go hybrid, then a new problem of each learner’s choice.',
          'Activation: learners start with what they already know, like what makes a good brainstorming session and what they’d ask about the problem, before anyone opens an AI tool.',
          'Demonstration: every tip comes with a live prompt example, so learners see a technique in action before they try it.',
          'Application: learners apply the brainstorming techniques to the shared problem in breakout rooms, then use the AI techniques themselves on a new problem in the independent activity.',
          'Integration: the wrap-up has learners reflect on how they’ll use AI in their own planning and brainstorming going forward.',
        ],
      },
      { type: 'h', text: 'Design decisions' },
      {
        type: 'list',
        items: [
          'Analysis: I started from the survey and the brief, and asked where learners would struggle most. I also considered fact-checking AI and summarizing sources, but brainstorming felt more foundational. It makes those other skills stronger, so it made sense to teach it early.',
          'Design: the lesson moves from people to AI. Learners tackle a shared problem (a remote company deciding whether to go hybrid) on their own, then in breakout rooms of 3 to 5 with no AI, so they feel what other perspectives add. Then we bring the same moves to AI: AI as another hat, a curious observer, or a critic. It wraps up with independent practice and a quick reflection.',
          'Development: I made a 14-slide deck and a minute-by-minute facilitator plan. I went with a deck instead of an interactive app because, in my experience, getting everyone onto a new link can eat 2 to 8 minutes, and that’s a lot of a 30-minute lesson. I tried every example prompt in the deck with AI myself, and used AI to check that the skill wasn’t too narrow or too broad.',
          'Implementation: breakout rooms get set up before class so groups can start right away, and a TA collects answers in a shared doc so everyone can see each other’s ideas. The plan also covers what to cut if class runs behind: take answers in chat, and keep the live prompt examples.',
        ],
      },
      { type: 'h', text: 'Lesson flow' },
      {
        type: 'p',
        text: 'The lesson runs 30 minutes and moves from people to AI. It opens with what makes a good brainstorm and the idea of rubber ducking (3 minutes). Learners then think on their own about a shared problem: a remote-only company deciding whether to stay remote, go hybrid or require office time (4 minutes). After a quick look at brainstorming techniques like the Six Thinking Hats (2 minutes), they take the same problem into breakout rooms with no AI (7 minutes).',
      },
      {
        type: 'p',
        text: 'The longest part brings those same moves to AI, with live prompt examples of AI as another hat, a curious observer and a critic, plus how to iterate and what to avoid (8 minutes). Learners then practice on a new problem of their choice (4 minutes), and the lesson wraps up with one technique they’ll keep and one they won’t (2 minutes).',
      },
      { type: 'h', text: 'Revising the lesson' },
      { type: 'p', text: 'I got feedback on the deck, and revised it. The feedback was to:' },
      {
        type: 'list',
        items: [
          'Add more images to each slide, including screenshots of the prompt examples, to show how responses change with better-worded prompts. They’re meant to be a live demo, but in the deck they also help break up the page.',
          'Add learning objectives and an agenda before the content starts, with objectives written so it’s easy to assess whether learners really learned from the lesson',
          'Make the final question an exit ticket instead of an open question',
        ],
      },
      { type: 'p', text: 'Here’s what I changed:' },
      {
        type: 'list',
        items: [
          'A new slide before the content with three objectives, each something a learner does and can show, and the agenda with the time for each part.',
          'Prompt and response examples from Claude on the AI slides, including the same request with and without background, so learners can see the difference before they try it.',
          'An exit ticket with one question for each objective, plus the reflection question I already had.',
          'Less text, and an icon or image on every slide, with each one cut down to its main point.',
        ],
      },
      {
        type: 'image',
        src: 'images/portfolio/ai-brainstorming-revised-02.jpg',
        alt: 'Revised slide “Today’s plan”: three objectives (identify a missing perspective, write a prompt that gives AI a role and background, revise a prompt based on the response) and a 30-minute agenda.',
        caption: 'New: the objectives and agenda come before the content.',
      },
      {
        type: 'compare',
        before: {
          src: 'images/portfolio/ai-brainstorming-slide-03.jpg',
          alt: 'Slide “Think and Share”: a remote-only company must choose between staying remote, going hybrid, or requiring office time, then announce it and handle exceptions. Learners list their questions, first steps, and the data they’d want.',
        },
        after: {
          src: 'images/portfolio/ai-brainstorming-revised-04.jpg',
          alt: 'Revised slide “Think and Share”: the same problem in a shorter quote, the three questions for learners on their own, and icons of a home, an arrow and an office building.',
        },
        caption: 'The shared problem learners brainstorm alone, then in groups, then with AI.',
      },
      {
        type: 'compare',
        before: {
          src: 'images/portfolio/ai-brainstorming-slide-04.jpg',
          alt: 'Slide “Six Thinking Hats”: process, creativity, facts, benefits, feelings and cautions, asking which hat learners usually wear and which others would have helped.',
        },
        after: {
          src: 'images/portfolio/ai-brainstorming-revised-05.jpg',
          alt: 'Revised slide “Six Thinking Hats”: the same hats chart, with the question beside it.',
        },
        caption: 'The Six Thinking Hats, which learners use to spot the perspectives they’re leaving out.',
      },
      {
        type: 'compare',
        before: {
          src: 'images/portfolio/ai-brainstorming-slide-08.jpg',
          alt: 'Slide “AI as a curious observer”: don’t outsource your thinking. Example prompt: “Don’t give me any answers. Ask me questions that help me navigate the problem myself.”',
        },
        after: {
          src: 'images/portfolio/ai-brainstorming-revised-09.jpg',
          alt: 'Revised slide “AI as a curious observer”: two short lines, and a card with the prompt about the remote company and Claude answering with four questions.',
        },
        caption: 'The curious observer slide now shows Claude asking questions instead of giving answers.',
      },
      {
        type: 'compare',
        before: {
          src: 'images/portfolio/ai-brainstorming-slide-09.jpg',
          alt: 'Original slide “Go into the brainstorm with your own ideas”: a paragraph about background research and two example prompts as text.',
        },
        after: {
          src: 'images/portfolio/ai-brainstorming-revised-10.jpg',
          alt: 'Revised slide: one line of text, and two cards showing Claude’s responses to a vague school project prompt and to a detailed one about light color and plant growth.',
        },
        caption: 'The background slide now shows the difference instead of describing it.',
      },
      {
        type: 'compare',
        before: {
          src: 'images/portfolio/ai-brainstorming-slide-10.jpg',
          alt: 'Slide “Iterate!”: prompt, review, tweak, repeat. Example prompts: “Those project ideas are pretty similar. Give me 5 that are completely different from each other” and “Combine ideas 3 and 7 into something new.”',
        },
        after: {
          src: 'images/portfolio/ai-brainstorming-revised-11.jpg',
          alt: 'Revised slide “Iterate!”: one line of text, a Prompt, Review, Tweak, Repeat cycle icon, and a card with Claude giving five very different project ideas.',
        },
        caption: 'Iterating, with a real follow-up prompt and the more varied ideas it got back.',
      },
      {
        type: 'compare',
        before: {
          src: 'images/portfolio/ai-brainstorming-slide-11.jpg',
          alt: 'Slide “AI as a critic”. Example prompt: “Here’s my idea: [idea]. Give me the three strongest reasons it might fail, then tell me what I’d need to be true for it to work.”',
        },
        after: {
          src: 'images/portfolio/ai-brainstorming-revised-12.jpg',
          alt: 'Revised slide “AI as a critic”: one line of text, and a card with a hybrid-work idea and Claude giving three reasons it might fail and what would need to be true.',
        },
        caption: 'The critic slide, with Claude’s critique of a hybrid plan.',
      },
      {
        type: 'compare',
        before: {
          src: 'images/portfolio/ai-brainstorming-slide-12.jpg',
          alt: 'Original slide “What to avoid”: three points, each with a long explanation.',
        },
        after: {
          src: 'images/portfolio/ai-brainstorming-revised-13.jpg',
          alt: 'Revised slide “What to avoid”: the same three points with an icon and one short line each.',
        },
        caption: 'What to avoid, cut down to one line per point.',
      },
      {
        type: 'compare',
        before: {
          src: 'images/portfolio/ai-brainstorming-slide-14.jpg',
          alt: 'Original closing slide: two open questions about how learners will use AI going forward.',
        },
        after: {
          src: 'images/portfolio/ai-brainstorming-revised-15.jpg',
          alt: 'Revised closing slide, “Exit ticket”: four questions, one for each objective plus a reflection question.',
        },
        caption: 'The closing questions became an exit ticket, with one question per objective.',
      },
      { type: 'h', text: 'My role' },
      { type: 'p', text: 'I designed the whole lesson myself: the skill, the activities, the deck, the example prompts, and a facilitator plan written so someone else could teach it.' },
      { type: 'h', text: 'How it went' },
      {
        type: 'list',
        items: [
          'Checks are built into the lesson: each breakout group turns in its plan, and the wrap-up collects one technique every learner will use and one they won’t, shared as a group list after class.',
          'With more time, I’d add a Mentimeter activity where learners answer in writing and see the answers grouped into themes live. That would help quieter learners early in a cohort and bring in more perspectives.',
          'I kept the original slides wordy so a facilitator could teach from them without separate notes, but a wall of text can lose people, so I cut them down in the revision.',
        ],
      },
    ],
  },
  {
    slug: 'duolingo-chess-analysis',
    track: 'curriculum',
    title: 'A critical analysis of Duolingo Chess',
    date: '2026-10-21',
    period: 'Oct 2026',
    role: 'Co-author',
    audience: 'Adults learning chess informally',
    format: 'Theory-based design analysis, with redesign mockups',
    summary: 'A design critique of Duolingo Chess through the Cognitive Theory of Multimedia Learning and social constructivism, with redesign recommendations and mockups.',
    tags: ['learning theory', 'social constructivism', 'redesign'],
    cover: {
      src: 'images/portfolio/duolingo-move-talk.jpg',
      alt: 'Two phone mockups of “Move Talk”, a redesign of Duolingo Chess matches where players share ideas about a position.',
    },
    links: [{ label: 'Read the paper (PDF) ↗', href: '/files/duolingo-chess-analysis.pdf' }],
    body: [
      { type: 'h', text: 'Who it was for' },
      {
        type: 'p',
        text: 'A midterm paper for MSTU 4083, in the Technology, Media, and Learning program at Teachers College, Columbia University, co-written with a classmate. We were interested in informal learning among adult learners, and we had contrasting chess experience: one of us had played before, and the other had never taken a lesson. That gave us an intermediate and a novice view of Duolingo’s newest course.',
      },
      { type: 'h', text: 'Goals' },
      { type: 'p', text: 'We set out to:' },
      {
        type: 'list',
        items: [
          'Evaluate whether an established, informal learning platform’s design helps learners reach meaningful learning',
          'Analyze it through two lenses that pull in different directions: the Cognitive Theory of Multimedia Learning (CTML), for individual cognition, and social constructivism, for the social and cultural side of learning',
          'Identify what works, and recommend redesigns where it falls short',
        ],
      },
      { type: 'h', text: 'The analysis' },
      {
        type: 'p',
        text: 'Through CTML, Duolingo Chess does a lot right: text sits right above the board, arrows signal each move, the interface is minimal, lessons come in small segments, and Oscar, the guide, talks to learners conversationally. But lessons skip pre-training (the Italian Game is taught with no explanation of what an opening is), nothing asks learners to explain why a move works, and a stack of reward screens interrupts learners between lessons.',
      },
      {
        type: 'p',
        text: 'I wrote the social constructivism analysis, drawing on Vygotsky’s zone of proximal development and situated learning. Lessons are well scaffolded, with placement by level and automated characters acting as the more knowledgeable other. But that support disappears in the games tab: in games against Oscar, friends or anyone else, there are no hints and no gradually fading support, so a beginner has to figure out real games alone. On the cultural side, Duolingo uses Elo ratings, which place learners in chess’s wider community, but it leaves out etiquette like when to resign or how the clock works in person. That keeps it from working as a community of practice, though adding too much would clash with CTML’s coherence principle and overload novices.',
      },
      { type: 'h', text: 'Redesign' },
      {
        type: 'list',
        items: [
          'CTML: merge the reward screens into one, add a short line of pre-training at the start of each lesson, and add reflective quizzes that ask why, not just what.',
          'Social constructivism: bring in chess’s history and etiquette where it adds meaning (like a prompt that tells a learner when it’s time to resign), add hints that fade as a game goes on, and add “Move Talk”, a space where players discuss a position and have their reasoning reviewed by friends or mentors, so the knowledgeable other isn’t only automated.',
        ],
      },
      {
        type: 'image',
        src: 'images/portfolio/duolingo-move-talk.jpg',
        alt: 'Two phone mockups. “Move Talk” shows a chess position after move 4 of a Two Knights Defense, asks “What is White threatening, and how would you answer it?”, and lists players’ ideas, including one from the opponent. “Add your idea” walks a player through what the opponent is trying to do, picking a move, and explaining why, with a hint button and an option to ask a mentor to review it.',
        caption: 'My Move Talk mockups: players reason about a position together, with fading hints and an option to ask a mentor.',
      },
      { type: 'h', text: 'My role' },
      {
        type: 'p',
        text: 'I wrote the social constructivism analysis and everything built on it: its redesign recommendations and the Move Talk mockups. My classmate wrote the CTML side.',
      },
      { type: 'h', text: 'How it went' },
      {
        type: 'p',
        text: 'The paper got good feedback. The main notes were that it needed more definitions, and that some of the analysis could be taken further.',
      },
      {
        type: 'p',
        text: 'On my side, the feedback was that I talked too much about the platform itself and not enough about the lessons, which is valid. Looking back, the lessons are so individualistic that I should have called that out as a shortcoming from a social constructivist view, too. Next time, I’d keep the analysis anchored in the lessons and define each term up front.',
      },
    ],
  },
  {
    slug: 'codepath-web101-web102',
    track: 'curriculum',
    title: 'WEB101 & WEB102 at CodePath',
    date: '2023-01-01',
    period: 'Aug 2022 – Jan 2023',
    role: 'Curriculum Development Contractor, CodePath.org',
    audience: 'Beginner and intermediate web development students',
    format: 'Two courses: slides, instructor notes, demos and projects',
    summary: 'Beginner and intermediate web development courses in HTML/CSS, JavaScript and React, built as instructor kits so faculty could teach them without the original designer.',
    tags: ['curriculum development', 'web development', 'React'],
    body: [
      { type: 'h', text: 'Who it was for' },
      {
        type: 'p',
        text: 'CodePath partners with universities, and students take its courses alongside school, either to build on what they’re learning in class or to get ready for internships and full-time jobs. WEB101 is the beginner course, and WEB102 is the intermediate one.',
      },
      { type: 'h', text: 'Goals' },
      { type: 'p', text: 'The goal was for students to be able to:' },
      {
        type: 'list',
        items: ['Build web pages with HTML and CSS', 'Add interactivity with JavaScript', 'Build React apps that use APIs and databases'],
      },
      { type: 'h', text: 'Design decisions' },
      {
        type: 'list',
        items: [
          'Analysis: CodePath set the objectives and the broad lesson structure with a subject matter expert. As we contractors designed each course, we could add concepts we felt were missing.',
          'Design: lessons are sequenced so each one builds on the last, from web basics in WEB101 to full web apps in WEB102. Every unit is an instructor kit with the same pieces (teaching slides, instructor notes, a demo project for every lesson, and a project for students to build) so faculty could teach it without the original designer.',
          'Development: I worked with subject matter experts on full code examples and clear student instructions, and built the demo projects below.',
          'Implementation: before launch, every lesson, in-class lab and take-home project was tested by us contractors and by supervisors on the team. I also set up a daily GitHub Actions job that keeps course databases and APIs from shutting down for inactivity.',
        ],
      },
      { type: 'h', text: 'My role' },
      {
        type: 'p',
        text: 'As a curriculum development contractor, I wrote the slides, instructor notes and project instructions, built the demos, and tested the labs. CodePath owned the overall course design, and I wasn’t involved in teaching it.',
      },
      { type: 'h', text: 'How it went' },
      {
        type: 'p',
        text: 'We launched with zero broken labs or demo projects. These materials were built for the courses’ first pilot, so our check was quality: every lesson, lab and project was tested by the contractors and by supervisors on the team. I wasn’t part of teaching the pilot, so I don’t have learner results to share.',
      },
      { type: 'h', text: 'Demo projects I built' },
      { type: 'p', text: [{ text: 'Crewmate Creator', href: 'https://shimmering-stardust-c75334.netlify.app/' }, ': create a crew of crewmates and browse them in a gallery.'] },
      { type: 'p', text: [{ text: 'Trippin’ on Cats', href: 'https://voluble-belekoy-49b2e6.netlify.app/' }, ': discover random cats, with a ban list for attributes you don’t want to see.'] },
      { type: 'p', text: [{ text: 'My Crypto List', href: 'https://steady-cannoli-5d4e1b.netlify.app/' }, ': a list of coins and their prices.'] },
      { type: 'p', text: [{ text: 'On My Grind', href: 'https://quiet-macaron-ca013a.netlify.app/' }, ': a barista quiz where you build a drink order and check your answer.'] },
      { type: 'p', text: [{ text: 'The Ultimate Plant Parent', href: 'https://zesty-cendol-68ca30.netlify.app/' }, ': a plant-care flashcard quiz.'] },
    ],
  },
  {
    slug: 'justice-through-code-python',
    track: 'curriculum',
    title: 'Python to Django at Justice Through Code',
    date: '2023-04-01',
    period: 'Jan 2020 – Apr 2023',
    role: 'Technical Instructor (and earlier, Teaching Assistant)',
    audience: 'A 30-student adult cohort',
    format: 'Weekly cohort course',
    summary: 'Weekly Python, algorithms, Django and interview prep for a 30-student cohort, with a 92% job and school placement rate.',
    tags: ['Python', 'Django', 'adult learners', 'Canvas'],
    links: [{ label: 'Merge conflict lesson on GitHub ↗', href: 'https://github.com/aryndavis/merge-conflict-demo' }],
    body: [
      { type: 'h', text: 'Who it was for' },
      {
        type: 'p',
        text: 'Justice Through Code serves people impacted by the criminal legal system. I worked with a 30-student cohort of adults from all kinds of backgrounds, preparing for entry-level software engineering jobs or more school.',
      },
      { type: 'h', text: 'Goals' },
      { type: 'p', text: 'I wanted learners to be able to:' },
      {
        type: 'list',
        items: [
          'Write Python, starting from basic syntax',
          'Solve algorithm problems',
          'Build web apps with Django',
          'Work with Git on a team, merge conflicts included',
          'Interview for entry-level engineering roles',
        ],
      },
      { type: 'h', text: 'Design decisions' },
      {
        type: 'list',
        items: [
          'Analysis: the content was first developed with Columbia Business School and lined up with what partner companies expect from entry-level engineers. Every cohort, student surveys and performance showed us which lessons and assignments needed work.',
          'Design: the course goes from basic syntax and algorithms to Django and web development, and ends with interview prep. Learners had weekly quizzes and homework, and finished with a group final project built with a mentor who was a working software engineer.',
          'Development: instructors and TAs revised lessons and assignments every cohort to keep them relevant and engaging for a diverse group of learners. I also built small teaching tools, like a quick, colorful page of notable 2020s artists that students used to practice resolving their first merge conflicts.',
          'Implementation: weekly classes over Zoom for the whole cohort, with time in every class for breakout rooms. Small groups worked through an in-class project to practice the lesson, with TAs there to help solidify the material and answer questions. Instructors and TAs managed the breakout rooms and made sure students in every room were participating. As a TA, I also ran small-group sessions of 5–6 students with extra coding challenges, and held office hours.',
        ],
      },
      { type: 'h', text: 'My role' },
      {
        type: 'list',
        items: [
          'Technical Instructor (2022–2023): I taught the weekly classes, used Canvas to publish materials, build assignments and grade, and worked with the other instructors and TAs to revise lessons and assignments based on survey and performance data.',
          'Teaching Assistant (2020–2021): I led breakout rooms and small groups, held office hours, and helped redesign parts of the course for remote learning.',
        ],
      },
      { type: 'h', text: 'How it went' },
      {
        type: 'list',
        items: [
          '92% of the cohort went on to a job or school.',
          'Every learner completed every assignment.',
          'Several groups turned their final projects into real tools and resources for their topics, and kept building them after the course ended.',
          'Weekly quizzes and homework showed us where learners were each week.',
          'Student surveys shaped each new cohort’s version of the course, including the move to remote.',
        ],
      },
    ],
  },
  {
    slug: 'merge-conflict-lesson',
    track: 'curriculum',
    title: 'Your first merge conflict: a Git lesson',
    date: '2022-10-01',
    period: 'Fall 2022',
    role: 'Technical Instructor, Justice Through Code',
    audience: 'Adult learners about to start group projects',
    format: 'Live demo and group practice, now a self-guided lesson on GitHub',
    summary: 'A colorful page of the best musicians of the 2020s that I used to teach merge conflicts right before students started group projects, now a self-guided lesson anyone can work through.',
    tags: ['Git', 'adult learners', 'live demo'],
    cover: {
      src: 'images/portfolio/merge-conflict-page.jpg',
      alt: 'The lesson page, “Best Musicians of the 2020s!”: five pastel cards listing rap, pop, electronic, alternative and country artists.',
    },
    links: [{ label: 'Lesson on GitHub ↗', href: 'https://github.com/aryndavis/merge-conflict-demo' }],
    body: [
      { type: 'h', text: 'Who it was for' },
      {
        type: 'p',
        text: 'The Fall 2022 cohort at Justice Through Code, adults impacted by the criminal legal system who were learning software engineering. We used this lesson right as students began working on their group projects, so they could understand some of the challenges of working with Git before they ran into them on their own.',
      },
      { type: 'h', text: 'Goals' },
      {
        type: 'p',
        text: 'The goal was for students to feel comfortable using Git before group projects started, so a merge conflict wouldn’t stop their work. I wanted them to be able to:',
      },
      {
        type: 'list',
        items: ['Explain why merge conflicts happen when people work on the same code', 'Resolve a merge conflict in their own group’s repo'],
      },
      {
        type: 'p',
        text: 'I didn’t write formal objectives for the live lesson. When I turned it into a self-guided lesson, I wrote measurable ones and tied each to a check.',
      },
      { type: 'h', text: 'Design decisions' },
      {
        type: 'list',
        items: [
          'Analysis: group projects were the first time students shared a repo with each other, and in earlier semesters, Git questions brought a lot of students to office hours.',
          'Design: I kept the content low stakes and fun, a page of the best musicians of the 2020s, so every change felt like a friendly debate about an artist. The lesson starts with a live demo, then moves into students’ own project repos, so they practice where they’ll actually run into conflicts.',
          'Development: I built the page in about an hour, with branches that change the same artist so the merge conflicts every time.',
          'Implementation: I ran it as a live demo in class. Then students went into their groups, where they already had project repos, and made and resolved a merge conflict of their own.',
        ],
      },
      {
        type: 'image',
        src: 'images/portfolio/merge-conflict-markers.jpg',
        alt: 'The page after committing without resolving the conflict: “<<<<<<< HEAD”, “=======” and “>>>>>>> origin/conflict” show up as text in the rap list, between Tyler, the Creator and Doechii.',
        caption: 'One of the common mistakes in the lesson: commit without resolving the conflict, and the markers show up on the page.',
      },
      { type: 'h', text: 'My role' },
      { type: 'p', text: 'I designed and built the page and the lesson, and taught it to the cohort.' },
      { type: 'h', text: 'How it went' },
      {
        type: 'list',
        items: [
          'After this, students felt more comfortable using Git and resolving conflicts. We didn’t formally assess the lesson, since the goal was comfort with Git, but fewer students came to office hours with Git questions, and mentors said most project groups came to them with conceptual design questions rather than procedural Git questions.',
          'What I’d change: I would have automated the demo instead of relying on live demo work. Live demos raise the potential for mistakes and errors that aren’t related to the demo itself, and that makes the demo more stressful.',
          'Since then, I’ve turned the demo into a self-guided lesson anyone can work through, with the practice branches prepared ahead of time, so every merge behaves the same way each time. Learners predict what Git will do before each merge, work through a clean merge and a conflict, learn the most common mistakes, and check themselves with a quick check and a challenge, each tied to a lesson objective.',
        ],
      },
    ],
  },
  {
    slug: 'codespeak-labs',
    track: 'curriculum',
    title: 'Coding for young learners at CodeSpeak Labs',
    date: '2020-03-01',
    period: 'Feb 2019 – Mar 2020',
    role: 'Coach, CodeSpeak Labs',
    audience: 'Elementary and middle school students',
    format: 'Lesson plans in HTML, JavaScript and Scratch',
    summary: 'Tailored lessons for young coders, and inclusive resources for students with nontraditional learning profiles.',
    tags: ['K-8', 'Scratch', 'inclusive design'],
    body: [
      { type: 'h', text: 'Who it was for' },
      {
        type: 'p',
        text: 'Elementary and middle school students at CodeSpeak Labs, most of them meeting code for the first time. Classes came in different sizes, and students had different learning styles, paces and backgrounds, including students with nontraditional learning profiles.',
      },
      { type: 'h', text: 'Goals' },
      { type: 'p', text: 'I wanted students to be able to:' },
      {
        type: 'list',
        items: [
          'Think computationally in a way that fits their age: Scratch for elementary students, HTML and JavaScript for middle schoolers',
          'Finish a coding project and make it their own',
        ],
      },
      { type: 'h', text: 'Design decisions' },
      {
        type: 'list',
        items: [
          'Analysis: I matched each lesson to where students were developmentally, and adapted it to each class’s learning styles and size.',
          'Design: understanding came from coding assignments, not quizzes. Every student had to finish the project, but they had the freedom to customize it.',
          'Development: I created lesson plans in HTML, JavaScript and Scratch, and helped design inclusive, adaptive resources for students with nontraditional learning profiles.',
          'Implementation: I taught in person, with Google Slides and an online editor for whichever language the class was using, and gave individual, hands-on support so every student understood the key ideas, whatever their pace or background.',
        ],
      },
      { type: 'h', text: 'My role' },
      { type: 'p', text: 'As a coach, I created and taught the lesson plans and helped design the inclusive resources.' },
      { type: 'h', text: 'How it went' },
      {
        type: 'p',
        text: 'Every student completed every assignment. Students had to finish each one in the class it was due or the next one, which showed they understood it before we moved on.',
      },
    ],
  },
  {
    slug: 'hack-the-hood-summer-program',
    track: 'curriculum',
    title: 'Hack the Hood summer program',
    date: '2021-08-01',
    period: 'Jun – Aug 2021',
    role: 'Technical Instructor, Hack the Hood',
    audience: '25 students, ages 16–25',
    format: 'Remote summer program',
    summary: 'Python, Django and sociotechnical concepts, with 95% of students rating the course “Excellent.”',
    tags: ['Python', 'Django', 'youth'],
    body: [
      { type: 'h', text: 'Who it was for' },
      {
        type: 'p',
        text: 'Hack the Hood’s remote summer program, with 25 students ages 16 to 25 from backgrounds underrepresented in tech. Their coding experience varied.',
      },
      { type: 'h', text: 'Goals' },
      { type: 'p', text: 'I wanted students to be able to:' },
      {
        type: 'list',
        items: [
          'Write Python, starting with the fundamentals',
          'Build web apps with Django',
          'Think critically about tech’s impact, from bias in tech and discriminatory AI systems to surveillance and accessibility',
        ],
      },
      { type: 'h', text: 'Design decisions' },
      {
        type: 'list',
        items: [
          'Analysis: the curriculum was already planned out, but instructors could adjust each unit based on how engaged students were in the ones before it.',
          'Design: coding fundamentals in Python and Django, with sociotechnical topics woven in, so students learned how to build things and to ask what those things do in the world.',
          'Development: course outlines, training videos and visual aids, made with a team of technical instructors and curriculum consultants.',
          'Implementation: we taught over Zoom all summer, using Google Slides for lessons and an online code editor for practice, with class discussions on tech’s impact. I also mentored 10 high-potential students one-on-one toward post-program opportunities.',
        ],
      },
      { type: 'h', text: 'My role' },
      {
        type: 'p',
        text: 'As a Technical Instructor, I taught the course and mentored 10 students. I had control over the course outlines and the extra material we showed in class; the rest of the curriculum was already set.',
      },
      { type: 'h', text: 'How it went' },
      {
        type: 'list',
        items: [
          '95% of students rated the course “Excellent” afterward.',
          'Every student completed every assignment.',
          'In discussions, students could explain how technology can reinforce harmful systems, and think critically about how those systems could be improved.',
          'What I’d change: add a short critique project at the start and end of the program, so we could measure growth in critical thinking, not just see it in discussion.',
        ],
      },
    ],
  },
  {
    slug: 'black-girls-code-imagicharm',
    track: 'curriculum',
    title: 'CODE Club: imagiCharm',
    date: '2023-06-01',
    period: 'Apr – Jun 2023',
    role: 'Lead Tech Instructor, Black Girls Code',
    audience: 'Middle school students',
    format: 'Multi-week coding club',
    summary: 'A culturally responsive, project-based coding club built around the imagiCharm hardware and software kit.',
    tags: ['project-based learning', 'culturally responsive', 'hardware'],
    body: [
      { type: 'h', text: 'Who it was for' },
      {
        type: 'p',
        text: 'Middle school students in a Black Girls Code CODE Club, run with the William Grose Center for Cultural Innovation in Seattle’s Africatown. The club was built around the imagiCharm, a hardware and software kit. Most students had little or no coding experience, and none of them had worked with hardware before.',
      },
      { type: 'h', text: 'Goals' },
      { type: 'p', text: 'I wanted students to be able to:' },
      {
        type: 'list',
        items: [
          'Use variables, loops and conditionals to program their imagiCharm',
          'Debug their own code',
          'Walk away more creative and confident with technology',
        ],
      },
      { type: 'h', text: 'Design decisions' },
      {
        type: 'list',
        items: [
          'Analysis: these were first-time coders and first-time hardware builders, so the basics needed a clear payoff.',
          'Design: lessons were project-based over several weeks. Each project taught a basic concept, and what students ended up with was something cute they could carry around and be proud of, not just something on their computer.',
          'Development: the curriculum came from Black Girls Code. I learned it first, then edited and refined the project-based lessons.',
          'Implementation: I taught in person, with Google Slides and an online code editor, and mentored students through hands-on projects, helping them debug and giving individual feedback.',
        ],
      },
      { type: 'h', text: 'My role' },
      {
        type: 'p',
        text: 'I was the Lead Tech Instructor: I learned, taught and edited the imagiCharm curriculum, mentored students, and managed a teaching assistant.',
      },
      { type: 'p', text: 'Before this, I volunteered as a Black Girls Code teaching assistant from 2017 to 2020, teaching Python, Scratch and LEGO Robotics.' },
      { type: 'h', text: 'How it went' },
      {
        type: 'list',
        items: [
          'Every student completed every assignment.',
          'Attendance was lower than we hoped, mostly because of how the club was marketed. Next time, I’d change how we reach students and make signing up a real commitment, instead of advertising it as a club students can drop in and out of.',
        ],
      },
    ],
  },
]

/** One track's projects, in the order they're listed above. */
export const projectsIn = (track: Track) => projects.filter((project) => project.track === track)

/** Whether a track has a project with this slug (if not, the address may be an old one that moved). */
export const inTrack = (track: Track, slug: string) => projectsIn(track).some((project) => project.slug === slug)
