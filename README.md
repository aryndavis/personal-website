# Personal website

Live at **[arynlynn.com](https://arynlynn.com)**. The apps live on subdomains: [library.arynlynn.com](https://library.arynlynn.com) (bookshelf) and [closet.arynlynn.com](https://closet.arynlynn.com) (Aryn’s Closet).

Aryn Davis's personal site: an about-me home page, a portfolio (curriculum design and software engineering), an education blog, and a wine blog. It has a Y2K desktop look: a liquid-chrome holographic background with pixel pop-up windows and post-it notes. Built with React, TypeScript, and Vite.

## Screenshots

Taken from the production build at 1280×800. Update them whenever a page's look changes (they live in `docs/screenshots/`).

| Home (about me) | Portfolio |
| --- | --- |
| ![Home page](docs/screenshots/home.jpg) | ![Portfolio: a folder for curriculum design and one for software engineering](docs/screenshots/portfolio.jpg) |
| **Portfolio: curriculum design** | **Portfolio: software engineering** |
| ![Curriculum design case studies](docs/screenshots/portfolio-curriculum.jpg) | ![Software engineering projects](docs/screenshots/portfolio-software.jpg) |
| **Education blog** | **Gen Z With A Glass (wine blog)** |
| ![Education blog](docs/screenshots/education.jpg) | ![Gen Z With A Glass wine rack](docs/screenshots/wine.jpg) |
| **Bookshelf** | **Engineering notes** |
| ![Bookshelf](docs/screenshots/bookshelf.jpg) | ![Engineering notes](docs/screenshots/engineering-notes.jpg) |

## Run locally

Requires Node.js LTS and npm (with nvm: `nvm install --lts && nvm use --lts`).

```sh
npm install
npm run dev       # live preview at http://localhost:5173
npm run build     # type-check and build to dist/
npm run preview   # serve the production build at http://localhost:4173
npm test          # content, Substack-sync and text-posting tests
npm run e2e       # end-to-end tests in real browsers (first time: npx playwright install chromium webkit)
npm run e2e:live  # the same, read-only, against the real arynlynn.com and genzwithaglass.com
npm run lint      # ESLint (TypeScript + React hooks rules)
npm run social-cards  # redraw the link-preview cards in public/images/ (first time: npx playwright install chromium)
```

**Link previews:** the site's card shows the name and roles from `src/site.ts`. Gen Z With A Glass pages use their own card, the site name "Gen Z With A Glass", their genzwithaglass.com address, and wording from `winePreview` in `src/site.ts` (tagline, subtitle, and the sign-off added to each post's description). To change the wine tagline, say after graduating, edit it there, run `npm run social-cards`, and commit the new images.

Every pull request runs lint, type-check, tests, a build, and the end-to-end tests in GitHub Actions (`.github/workflows/ci.yml`). After each push to main, once Netlify has published it, and every morning, the live site check (`.github/workflows/e2e-live.yml`) runs the end-to-end tests against the real sites.

**End-to-end tests** (`e2e/`, `npm run e2e`): the production build, served by Netlify's own local server so redirects, security headers, and 404s behave as they do on Netlify, in desktop Chrome and an iPhone-sized WebKit (Safari's engine). Any browser error, security-policy violation, or failed request fails a test.
- **Every page** (`e2e/pages.spec.ts`): each address in both sitemaps answers 200, draws its section or opens its post in a pop-up, and shows the same tab title search engines read.
- **arynlynn.com** (`e2e/site.spec.ts`): the menu (no reloads, the current section marked), Back and Forward, the home page's windows and Reopen, folders, portfolio tracks and projects, a post's ◀ ▶ links, the bookshelf, shared links, 404s, old project and `#/` addresses, security headers, and links to other sites opening in a new tab.
- **Gen Z With A Glass** (`e2e/wine.spec.ts`): the rack in date order, filters (counts, the message, faded bottles that can't be clicked, the address, reload, Clear filters, and More filters opening the extra rows and counting the ones on), a bottle's pop-up keeping the filters, guides, the cellar list, a missing bottle, the newsletter link, the RSS feed, and that no wine page loads anything from arynlynn.com. Expected counts come from the wine content.
- **The real domains** (`e2e/live/`, only with `npm run e2e:live`): genzwithaglass.com serving the wine pages, old arynlynn.com/wine addresses, www and http forwarding, links between the two sites, robots.txt, the sitemap, and the feed. Only Netlify's servers apply these rules.

**What the tests cover** (`npm test`):
- **Text posting** (`scripts/text-posting.test.mjs`):
  - parsing, every validation error, Twilio signatures, the sender allowlist, preview → YES with its code / NO, wrong and missing codes, expiry, daily limits
  - storage and GitHub failures: a clear reply instead of silence, the preview kept for retry, and never posting a note twice
- **Publishing to GitHub** (`scripts/github-publish.test.mjs`): retrying a conflict, never appending a note that is already there (two quick YES replies), giving up, other errors, a malformed file, and accents and emoji surviving encoding.
- **Substack sync** (`scripts/sync-substack.test.mjs`, `scripts/substack-html.test.mjs`): HTML conversion, the image host allowlist, type and size limits, archive paging, and network failures.
- **Tasting notes** (`scripts/tasting-notes.test.mjs`): the defaults, style and sweetness guesses, pairings, stable links, and how full each profile meter is (bone dry and none fill nothing).
- **Search and link previews** (`scripts/seo.test.mjs`): the home title and description, preview tags and the 1200×630 image, the structured data matching the site's profile links, robots.txt and the sitemap.
- **Tasting card icons** (`scripts/flavor-icons.test.mjs`): every drawing is a clean rectangle of palette colors; every pleasant aroma-wheel term gets an icon and every fault gets none; the most specific wording wins (strawberry jam, bell pepper).

## Pages

| URL | Page | Content file |
| --- | --- | --- |
| `/` | About me (home) | `src/pages/Home.tsx` |
| `/portfolio` | Portfolio: a folder for each track below | `src/pages/PortfolioHome.tsx` |
| `/portfolio/curriculum` | Curriculum design case studies | `src/content/portfolio.ts` |
| `/portfolio/software` | Software engineering projects | `src/content/portfolio.ts` |
| `/education` | Education blog | `src/content/education.ts` |
| `/engineering-notes` | Engineering notes: how things on the site are made, step by step with code | `src/content/engineeringNotes.ts` |
| `genzwithaglass.com` (`/wine` in the app) | Gen Z With A Glass (wine blog) | `src/content/wine.ts` |
| `/bookshelf` | Bookshelf (reading list) | `src/content/books.ts` |

Every project and post has its own address (for example `/portfolio/software/aryns-closet`, or `genzwithaglass.com/smell-vs-taste` for a wine post). Opening it shows the entry in a pop-up window, and each section also has a plain `index.txt` list of links. Moving around never reloads the page: the app handles its own links (`src/router.ts`). For first visits, search engines and link previews, `npm run build` also writes a page for every address with its own title, description and preview tags, plus `sitemap.xml`, the wine blog's `sitemap-wine.xml` and a `404.html` (`scripts/prerender.mjs`, from the list in `src/routes.ts`). Old `#/` links still work: they're swapped for the new address on load. Projects used to live at `/portfolio/<slug>`; those addresses redirect to the project's track (a 301 from `dist/_redirects` on Netlify, and in the app for old `#/` links).

## Editing content

- **Name, email, tagline:** `src/site.ts`
- **About me text:** `src/components/home/AboutWindow.tsx`
- **Portfolio projects** (`src/content/portfolio.ts`) have a `track`: `'curriculum'` or `'software'`, which decides their page (`/portfolio/curriculum` or `/portfolio/software`). Track names and blurbs are in `portfolioTracks` in `src/site.ts`. Each track lists its projects in the order they appear in `portfolio.ts`, so move an entry up or down to reorder it. Curriculum case studies follow one outline: who it was for, goals, design decisions (ADDIE), my role, and how it went. An analysis of someone else's design (like the Duolingo Chess paper) has "The analysis" and "Redesign" in place of design decisions. Projects can add a `cover` image for the card and `links` (live site, code, or a file like a slide deck) as buttons in the pop-up. Put images in `public/images/portfolio/` and downloadable files (PDFs) in `public/files/`, linked as `/files/name.pdf`.
- **Projects and posts:** add an object to the array in the matching `src/content/*.ts` file. Bodies are lists of blocks (`p`, `h`, `list`, `quote`, `image`, `code`, and `compare` for two images side by side, labeled Before and After); see `src/content/types.ts`. Content is rendered as text, never as raw HTML.
- **Engineering notes posts** (`src/content/engineeringNotes.ts`) can show code: put each sample in its own file under `src/content/engineering-notes/<post>/` and import it with `?raw`, so it's shown exactly as written. Inline code in a paragraph is `{ text: 'wine help', code: true }`. Never put a real phone number, token or account ID in a post.
- **Books:** add or move books in `src/content/books.ts`. Set `status` to `'reading'` (shown face-out and on the home page's currently.txt), `'read'` or `'want'`, and pick a spine `color`. `rating` and `note` are optional.
- **Wine posts (Gen Z With A Glass)** come in two kinds, both in `src/content/wine.ts`:
  - **Tasting notes** show as pixel bottles on a wine rack, colored by style. Only four fields are required:

    ```ts
    { wine: 'Domaine Example Poulsard', grape: 'Poulsard', vintage: 2022, date: '2026-10-20' },
    ```

    The title, link (`/wine/domaine-example-poulsard-2022`), tags and layout are made for you, and the style (red, white, rosé, orange, sparkling, dessert) is guessed from the grape and name. Optional extras fill in the tasting card and the post:
    - **Card basics:** `producer`, `region`, `boughtAt` (the shop), `price` (`'$'` under $20, `'$$'` $20–30, `'$$$'` $30–50, `'$$$$'` $50+), `rating` (1–5 hearts, halves allowed: `4.5`), `buyAgain` (`'yes' | 'maybe' | 'no'`), `style`.
    - **Review:** `verdict` (a one-line review at the top of the card), `flavors` (tasting notes, e.g. `'red currant, rose petal'`; most aroma-wheel words get a pixel icon, see `src/components/flavorIcons.ts`).
    - **Profile meters:** `sweetness` (bone dry → sweet), `body` (light → full), `acidity` and `tannin` (`none`, then low → high). Bone dry and none show an empty meter; rows you leave out don't show. Sweetness is guessed for reds, orange and dessert wines if left out.
    - **Pairings:** `pairedWith` (what you ate, shown as "I paired it with"), plus your own `suggestedPairings` ("Would also go with"). With neither, the card shows "Try it with" suggestions from the grape or style.
    - **Reviewing a bottle again:** add another note for the same wine and vintage. It gets its own link (…`-2`), a "revisited" title, and a link back to the earlier review; nothing is overwritten.
    - **The post:** `moment`, `look`, `nose`, `palate`, `finish`, `thoughts`. See `src/content/tastingNotes.ts`.
  - **Guides** show as pinned recipe cards and are written like any other post, with `kind: 'guide'`.
- **Links and italics** go inside a paragraph as a list of parts: `text: ['Read ', { text: 'this', href: 'https://…' }, ' and ', { text: 'that', em: true }]`. Only `http(s)` links become clickable.
- **Images** are `{ type: 'image', src: 'images/…/file.jpg', alt: '…' }`, with the file saved in `public/images/`. Images must live in this repo; the security policy blocks images from other sites.

### Education blog ↔ Substack

The education blog mirrors [arynlynn.substack.com](https://arynlynn.substack.com), and one command copies new posts over:

- `npm run sync:substack` downloads every free, public post into `src/content/education.substack.ts` and its images into `public/images/education/substack/`. Substack's HTML is converted into the typed blocks above (paragraphs with links and italics, headings, lists, quotes, images); subscribe boxes, buttons and embeds are dropped, and nothing is rendered as HTML.
- After publishing on Substack, run it, then commit and push the changes so the host redeploys:

  ```sh
  npm run sync:substack
  git add src/content/education.substack.ts public/images/education/substack
  git commit -m "Sync education posts from Substack" && git push
  ```

  It runs from your computer rather than on a schedule in GitHub Actions, because Substack refuses requests from GitHub's servers.
- Each synced post gets a "Read & subscribe on Substack" button and an "also on Substack" tag.
- Substack usually leaves image alt text empty, so synced images fall back to the caption or "Image from “Post title”". To polish a post, copy it from `education.substack.ts` into `src/content/education.ts` and edit it there: a hand-written post wins over a synced post with the same slug.
- Paid-only posts, podcasts and threads aren't synced.
- `npm run test:substack` checks the HTML conversion.


### Post tasting notes by text

Text a tasting note to the site's Twilio number and it shows up on Gen Z With A Glass. Only texts from your own number work.

```
wine: Domaine Example Poulsard, Poulsard, 2022
rating: 4
buy again: yes
flavors: red currant, rose petal
paired with: roast chicken
notes:
Anything after "notes:" becomes the post's extra notes.
```

- **Format:** only the first line (wine, grape, year or `NV`) is required. Text `wine help` for every label. Bad values are explained, never guessed.
- **Preview first:** you get a preview back, and nothing posts until you reply `YES` with the 4-digit code in the preview, like `YES 4821`. `NO` discards it. Previews and their codes expire after an hour.
- **Edit the preview:** to change something before posting, text just that line, like `price: $$` or `rating: 4.5`, and you get an updated preview. Leaving a label blank (`verdict:`) removes that field, and `name:`, `grape:` and `year:` fix the first line. Each edit restarts the hour.
- **Long notes:** notes can be up to 10,000 characters, but Twilio cuts each plain text off at 1,600. Send the first part, wait for the preview, then text the rest starting with `more:`, as many times as needed. Each part starts a new paragraph, unless the last one stopped mid-sentence (a part ending in a face like `:D` counts as finished). Each preview after a `more:` starts with how many characters were added, and shows the notes' length, first words, and last words, so a lost or cut-off part is easy to spot. A `more:` part that's already in the notes isn't added twice. `notes:` replaces the notes instead of adding to them, and when it replaces (or removes) notes that were there, the preview says so and how long the old ones were. Text `UNDO` to take back the last change to a waiting preview (up to five steps back, each with a new code), and `show notes` to have the notes texted back in full, in parts of about 1,400 characters (`show notes 2` for the next). A long text that arrives as a picture message with the writing attached is read from the attachment (up to 12,000 characters).
- **Price not known:** `price: not sure` (or `idk`, `n/a`) works, and the post leaves the price off.
- **What happens on YES:** the note is added to `src/content/wine.texts.json` with a commit to `main`, Netlify redeploys, and the reply has the post's link. To edit or delete a texted post, edit that file.
- **Code:** `netlify/functions/sms.ts`, served at `/api/sms`. The flow lives in `netlify/lib/sms.ts`, and the parser in `src/content/textNote.ts`.

**Security**
- Every request must carry a valid Twilio signature.
- Texts from any other number get no reply.
- Replies only ever go to the owner's number, so nobody else sees a preview.
- Each preview has a random 4-digit code, and only a `YES` with that code posts. Someone who fakes the owner's number never sees the preview, so they can't confirm it. Three wrong codes discard the preview, so the code can't be guessed by trying them all.
- Limits: 60 texts and 10 posts a day.
- `SMS_PUBLISHING` is a kill switch.
- Texted content is stored as data and shown as plain text.

**Setup (one time)**
1. **Twilio:** create an account at twilio.com and buy a phone number with SMS (about $1.15/month plus about 1¢ per text). US numbers must be registered before they can reply: start **toll-free verification** (for a toll-free number) or **A2P 10DLC sole proprietor** (for a local number) in the Twilio console. It takes a few days. Until then, a trial account can still text your own verified number.
2. **Webhook:** in Twilio, open **Phone Numbers → your number → Messaging configuration**. Under "A message comes in", choose Webhook, enter `https://arynlynn.com/api/sms`, and pick **HTTP POST**.
3. **GitHub token:** on GitHub, go to **Settings → Developer settings → Fine-grained tokens → Generate new token**.
   - **Repository access:** only `aryndavis/personal-website`.
   - **Permissions:** Contents **Read and write**, and nothing else.
   - **Expiration:** set one, and put a reminder on your calendar to renew it.
4. **Netlify environment variables** (personal-website site → Site configuration → Environment variables). Mark the two secret ones **Contains secret values**, then redeploy.

   | Key | Value |
   | --- | --- |
   | `TWILIO_AUTH_TOKEN` | Twilio console → Account info → Auth token (**secret**) |
   | `SMS_ALLOWED_FROM` | your cell number, like `+15551234567` |
   | `SMS_WEBHOOK_URL` | `https://arynlynn.com/api/sms` (exactly what's in Twilio) |
   | `GITHUB_TOKEN` | the fine-grained token (**secret**) |
   | `SMS_PUBLISHING` | `on` (set to `off` to pause posting) |
   | `SMS_TIMEZONE` | optional, for post dates, e.g. `America/Chicago` (default `America/New_York`) |

5. **Test:** text `wine help` to the number.

## Design pieces

- `src/components/HoloBackground.tsx`: animated WebGL liquid-chrome background. It pauses when the tab is hidden, shows a still frame for reduced-motion users, and falls back to CSS gradients without WebGL.
- `src/components/PixelWindow.tsx`: the pixel window frame. On the home page, windows can be dragged by their title bars (desktop with a mouse), minimized, and closed.
- `src/components/PixelIcon.tsx`: pixel-art icons drawn from small character grids.
- Fonts (Pixelify Sans, VT323) are bundled from npm via Fontsource, so nothing loads from a third party.

## How the code is laid out

Each component has its own file. Pages put components together; data and display helpers live outside them.

- `src/pages/`: one file per page (`Home`, `PortfolioHome`, `PortfolioTrack`, `Education`, `EngineeringNotes`, `Wine`, `Bookshelf`). `Collection.tsx` is the shared list-plus-pop-up layout the section pages use, and `Sections.ts` gathers the section pages for the lazy loader in `src/pageModules.ts`.
- `src/components/`: shared pieces (`PixelWindow`, `PixelIcon`, `PageHero`, `PostDialog`, `Popup`), plus a folder per page or feature:
  - `home/`: one component per home-page window (`AboutWindow`, `FolderWindow`, `CurrentlyWindow`, `SchoolWindow`, `MailWindow`, and so on). `Home.tsx` only tracks which windows are closed.
  - `project/`: a project's cover, facts and links.
  - `post/`: a post's body, inline text and tags.
  - `wine/`: the wine rack, its filters, bottles, tasting card and guide board; `display.ts` holds the labels and formatting.
  - `bookshelf/`: the shelf, spines, covers and book pop-up.
- `src/hooks/`: hooks shared by pages (`useWineAddress` keeps the wine filters in the address bar).
- `src/content/`: the posts, projects and books, as typed data.

## Deploy on Netlify

1. In Netlify, **Add new site → Import an existing project → GitHub** and pick this repo. `netlify.toml` already sets the build (`npm run build`, publish `dist`, Node 22), so leave the defaults.
2. **Domain:** `arynlynn.com` (registered at Porkbun) uses **Netlify DNS**: Porkbun's nameservers point to Netlify, and the records for `arynlynn.com`, `www`, `library` and `closet` live in Netlify. HTTPS is set up automatically.
   - `genzwithaglass.com` (also at Porkbun, also on Netlify DNS) is a domain alias of this site, and the wine blog's real home.
     - **In the app,** every wine page keeps its `/wine/...` path. On genzwithaglass.com, `src/router.ts` reads `/<post>` as `/wine/<post>`, and links to the rest of the site become full arynlynn.com addresses (and the other way around). On localhost and deploy previews, everything stays at `/wine`.
     - **On Netlify,** the build writes every rule for the domain into `dist/_redirects` (`wineDomainRules` in `scripts/page-html.mjs`, from `wineDomain` in `src/site.ts`):
       - a rewrite for each wine page, so `genzwithaglass.com/<post>` serves `/wine/<post>`
       - redirects for `www.` and the old `arynlynn.com/wine/...` links, which move to genzwithaglass.com
       - redirects that send the rest of the site's pages back to arynlynn.com
       - the wine blog's own `robots.txt` and sitemap
     - **Previews and texted posts:** wine pages' link previews, canonical addresses and sitemap use genzwithaglass.com, and the text-posting replies link there too.
     - Deploy previews can't show the domain rules, so check genzwithaglass.com right after a merge that touches them.
3. Every push to `main` redeploys. Security headers come from `public/_headers`.

## Security

- The Content Security Policy only allows scripts, styles, fonts, and images from the site itself. No third-party scripts, no inline scripts, no framing, and forms are disabled. Assets are never inlined as `data:` URIs.
- `vite.config.ts` sends these headers from the dev and preview servers. `public/_headers` carries the same headers for hosts that support that file (Netlify, Cloudflare Pages). For other hosts, set equivalent headers in the host's settings. Keep the two files in sync.
- Serve production over HTTPS. Only add `includeSubDomains` or `preload` to HSTS if every subdomain is HTTPS-ready.
- Run `npm audit` periodically and keep `package-lock.json` committed.
