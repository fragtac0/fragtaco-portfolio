# FragTaco portfolio: how the site is built and run

The personal site of Aditya Bhoir (FragTaco), a video editor in Mumbai. It is live at https://fragtaco-portfolio.vercel.app. It is a Remix and React app, deployed on Vercel, and every word and list on it comes from files in this repository.

The site has three pages:

- **Home (`/`).** A public-domain painting that changes every 10 seconds under the FragTaco logo, with an About card and a Credits card that slide in from the edges. Under the hero is "Inside my head": a pre-made video loop of a brain drawn in particles, with six branches. Two are boxes, "What I'm reading" and "What I'm watching". Each box shows a flat picture made from his real books or videos and opens the 3D bookshelf or the wall of videos by sliding it up over the page. The other four are facts, one in each corner: his Valorant rank (Ascendant 1, with Riot's badge, top right), his chess rating ("1000+ Elo" with the Chess.com pawn, top left), "Cat dad" (bottom left) and his McLaren team ("Team Papaya" with the McLaren mark, bottom right). Each fact sits in a tinted glass box.
- **Work (`/work`).** One scrolling page in a framed column. At the top, the FragTaco logo drawn in cream characters, which shimmer a little while a soft band of light crosses them now and then (on a screen under 1056 px wide a faint copy of the logo with a thin outline sits under them, so the letters stay readable). Under it the line "I am a ..." whose last words decode through six designations, in the orange accent. Then the featured work: a grid of long form videos (the recent work cell first: a silent loop of the owner's work that opens his YouTube video) with each video's channel, title and YouTube view count (no year), and a grid of short form tiles. Each grid has "Show all". A "Worked with" list of fourteen names with links, and under it a "Reach out" block with two buttons, "Book a call" (filled) and "Email me" (outlined), close the page. In the top row, "My experience" is the one solid orange pill, a step larger than the other pills, with a small ">" after its label. Behind everything is an abelian sandpile on a canvas: grains fall where the pointer moves, the piles topple and scroll with the page. The orange accent appears in six small places only: the plus marks where the hairlines cross, the comment markers, the changing designation in the top line, the "My experience" pill, and a long form cell's channel tag on hover and on focus.
- **My experience (`/experience`).** A map of Olympus Mons on Mars with a trail of nine milestones climbing it, in two states: Overview and My climb. It is reached from a link at the top of the work page, and the dock's work tab stays lit on it.

Every move between pages is a plain crossfade of 500 ms (120 ms under reduced motion), made with the browser's View Transitions API (where a browser lacks it, the page changes at once). A dock at the bottom has two tabs, home and work, and the social links.

How it was designed and built, round by round, is in [the case study](case-study.md).

## Routes

Every route is in `app/routes/`.

| Route | What it is |
| --- | --- |
| `/` | The home page: loader (the intro plays once per tab session, when it is the first page of the visit; see "The first-visit loader"), hero, cards and the brain section. `/#reading` and `/#watching` open the shelf and the wall directly. The route also has a `clientLoader` that keeps the page's content in the browser, so a move to home from another page needs no request (`app/lib/home-cache.ts`, `home-data.ts`, `warm-up.ts`). |
| `/work` | The work page (`work.tsx`). Its content may be kept for 15 minutes (`Cache-Control: private, max-age=900`). It has its own short loader when it is the first page of the visit (see "The first-visit loader"). |
| `/work/long-form`, `/work/short-form` | Permanent redirects (301) to `/work`. The rings and the two walls are gone. |
| `/work?view=long`, `short`, `clients` | Permanent redirects (301) to `/work` (round 5 links). |
| `/experience` | My experience, the Mars map. |
| `/timeline` | A permanent redirect (301) to `/experience`. |
| `/robots.txt`, `/sitemap.xml` | Plain files made from the one address setting (see "Search and link previews"). Cached in public for an hour. |
| `POST /api/page-view` | Counts a page view in Upstash Redis. Refuses a request that another site's browser makes (403). Other methods answer 405. |
| `POST /api/csp-report` | Takes content policy reports from the browser. Keeps nothing: one line per report goes to the server log with the query and fragment of every address cut off, and the answer is 204. |
| any other path | A 404 page. |

## The first-visit loader

A loader plays when the first page of a visit, in a browser tab, is `/` or `/work` (with or without a trailing slash). Once it has finished it does not play again on a refresh, and one loader covers the visit: seeing it on either page means neither page plays it again in that tab session. The flag is `sessionStorage["ft:intro-seen"]` (`app/lib/intro-session.ts`). It is set when a loader finishes, and also in two cases where none plays to its end: a move to `/` or `/work` from another page of the site, and leaving `/work` while its loader is still up. So a visit that starts on `/experience` and goes to either page by the dock has used up the loader for that tab.

- **How it starts.** The server writes a small inline script into the `<head>` of `/` and of `/work` (`root.tsx`). Before the first paint it checks the flag, reduced motion and the deep links (`#about`, `#reading`, `#watching`), and if the loader will play it adds the class `intro` to `<html>`, which locks scrolling, and records its start time as `window.__introT0`. The big name and the logo then run from CSS alone, so nothing waits for the JavaScript bundle. The browser never makes this script again: it is kept only while the visitor stays on the page the document was loaded on. A move from another page by the dock (a client-side navigation) plays nothing.
- **Home.** The name grows into focus and rolls away, the logo rises group by group, the painting is revealed, then the small name, the roles line and the caption come in. It ends at 4.8 s on the nominal timeline, and can be held up to 3 s longer (1.5 s for the painting and 1.5 s for the page behind it to be ready). The timeline is in `app/components/home/hero/loader-timeline.ts`, and `use-loader.ts` runs it.
- **Work.** A black cover over the whole page (above the dock) with the same opening: the name, then the logo, on the same timings and in the same place as home's. There is one cue, at 3.3 s on the cover's clock, when the logo's last group has risen. At the cue the solid logo glides up to where the page's logo in characters sits, slowly, over 1 s on a gentle in-out curve, over the cover, which is still black (a transform only, measured from the page's logo: `work-loader-flip.ts`, `work-logo-travel.ts`). 100 ms before it arrives (0.9 s after the cue) the script marks the cover with the class `wiped` and adds the class `intro-landed` on `<html>`, and that starts one CSS animation of 0.9 s, linear, on the cover itself: a soft line travels down the whole screen from top to bottom, with the page above it (its logo in characters is exactly under where the solid logo landed) and the black below it. The solid logo is a child of the cover, so the same line wipes it away as it passes, glow and all (`work-loader.css`: a mask gradient three times the cover's height that slides by `mask-position`, from 78% to 22%, the two positions between which the soft line is on the screen, so it moves for the whole 0.9 s; where masks are not supported the cover fades out by opacity over the same time). Nothing on the page is hidden while the cover is up, because the cover is opaque over it. The glass opening that the work page used to have is gone. The loader ends `wipeMs` plus a 50 ms spare after the landing (so that the wipe's last frame is drawn), timed from the landing itself and not from the cue, so a landing whose timer runs late moves the end with it and the wipe is never cut off. That is 1.85 s after the cue, 5.15 s in all with the fonts in and the cover's animations on time: `intro` and `intro-landed` come off together, and because the cover was marked `wiped` it goes straight to hidden (it has no fade of its own then, or the black would show again for an instant). If the page's logo cannot be measured or is not on screen (the page is not at the top), the logo stays in the centre, the wipe starts at the cue and takes it away there, and the loader ends 0.95 s after the cue (the wipe and its spare). A bundle that arrives too late for the whole sequence to finish before the failsafe below (`workOpenFits`), or finds the cue too late, takes the plain fade instead, as does a cue that comes while the tab is hidden (nobody is there to see a glide, and a hidden tab's timers are held back): the classes come off at once and the cover fades out over 450 ms with the solid logo on it. The head script's failsafe can also take `intro` off before the loader's own end (timers held back in a hidden tab); the loader then ends at its next step. The cue follows the cover's own animations, not the inline script's clock: on a cold visit they start later than the script, by the time the stylesheets take to arrive, and starting early would send the logo off while the last letters are still rising. It also waits for the fonts, and neither wait goes past 1.5 s after the cue on the script's clock (`workCueDue`). The Tab key is held while the cover is up, because the page behind it is in the tab order and cannot be seen. The cover is `app/components/work/work-loader.tsx` and `work-loader.css`, the script is `use-work-loader.ts` (the logic is in `work-loader-run.ts`, tested against fakes, and every time is in `work-loader-timeline.ts`), and the name's keyframes are shared with home (`app/components/home/hero/name-keyframes.css`). On a screen under 1056 px wide the grid of characters has fewer than its designed 176 columns (a cell is never narrower than 3 px) and the letterforms are hard to read, so once the characters are drawn a faint cream copy of the logo with a thin cream outline sits under them (`logo-art.tsx`, an svg filter; the box gets `data-drawn` and `work.css` shows the layer by it). Under 760 px the logo also takes the column's whole width.
- **Failsafe.** Each page's inline script also sets a timer that takes `intro` off if the bundle has not, so a slow or failed bundle can only delay the visuals, never leave the page locked. Home's timer is `INTRO_LOCK_MS` (7.9 s), the work page's is `WORK_LOCK_MS` (6.85 s: the cue, the longest it waits, the whole sequence of 1.85 s, a poll and 100 ms to spare). The work page's script never starts a sequence that would still be running then. The two scripts are the same code with a different length (`introHeadScript` in `intro-session.ts`).
- **Without the loader.** With no JavaScript, the inline script never runs and the cover stays hidden. Under reduced motion the script never adds `intro`. An error page gets no inline script, since it has no loader to take the class off again.

## Run, test and check

Needs Node 22 (`engines.node` is `22.x`) and Yarn 1 (`corepack enable` picks the right Yarn from `package.json`).

```bash
yarn install
yarn dev            # http://localhost:5173
yarn test           # vitest, about 2,100 tests
yarn typecheck      # tsc --noEmit
yarn lint           # eslint, including jsx-a11y
yarn build          # production build
npx remix-serve build/server/nodejs-*/index.js   # serve the build (run yarn build first; set PORT in front to change the port)
yarn run check      # typecheck, lint and build in one go (plain `yarn check` is a Yarn built-in, not this script)
```

Scripts that make files (each is described under Content or Fonts and pictures below): `yarn sync:videos`, `yarn sync:work`, `yarn make:brain`, `yarn paintings`, `yarn mars`, `yarn fonts`. `yarn sync:work` needs `yt-dlp` and `yarn make:brain` needs `ffmpeg` (with the libx264 and libvpx-vp9 encoders) on the path. `yarn test:watch` runs the tests as files change.

`yarn install` prints warnings about versions that are pinned on purpose. `resolutions` in `package.json` pin `@remix-run/router` 1.23.4 and `react-router` and `react-router-dom` 6.30.6 (the security fixes that Remix's own exact pins hold back, see [docs/redesign/security-audit-2026-11.md](redesign/security-audit-2026-11.md), "After the upgrade"), plus `qs` and the Vite copies used by the tests. Yarn warns that these are incompatible with what Remix asks for; the build and the tests pass with them. Remove a pin only when Remix itself asks for the fixed version.

The `start` script in `package.json` points at `build/server/index.js`, a path this build does not produce (the Vercel preset writes `build/server/nodejs-*/index.js`), so use the command above instead of `yarn start`.

Timing and animation should be judged on the production build (`yarn build`, then `npx remix-serve build/server/nodejs-*/index.js`), not the dev server. The security headers are sent in production only (Vite's dev client writes inline scripts that a content policy would block).

Environment: copy `.env.example` to `.env.local`. `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` are only for the page-view counter; without them the counter shows its baseline and nothing else changes (`app/lib/page-views.server.ts`). The Vercel project has no environment variables set as of the release, so the live counter runs at its baseline until the owner sets them.

## Security headers

Every HTML response, including the 404 and error pages, carries a set of security headers. They are set in three places:

| Where | What gets the headers |
| --- | --- |
| `app/lib/security-headers.server.ts`, applied in `app/entry.server.tsx` (production only) | Every document: a content policy with a new nonce for each response, `Strict-Transport-Security`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Cross-Origin-Opener-Policy`, `Cross-Origin-Resource-Policy`, `Permissions-Policy`, `Reporting-Endpoints`. |
| The same file's `INTERNAL_RESPONSE_HEADERS`, used by the two API routes and data responses | `X-Content-Type-Options`, `Cross-Origin-Resource-Policy`, `Referrer-Policy`. |
| `vercel.json` | The static files in `public/`: `X-Content-Type-Options: nosniff` on every path, `Cross-Origin-Resource-Policy: same-origin` on `/assets/` and on the folders `paintings`, `mars`, `brain`, `portraits` and `stack`, and a day of cache on those five folders (below). |

The content policy lets only scripts that carry the response's nonce run (and what they load, with `'strict-dynamic'`), no inline or eval scripts, fonts and fetches from the site only, and pictures from the site and from three hosts: YouTube's thumbnails, Open Library's covers and the Internet Archive that the covers redirect to. The brain's video comes from the site itself. Trusted Types (`require-trusted-types-for 'script'`) is sent in `Content-Security-Policy-Report-Only`, not enforced; `TRUSTED_TYPES_ENFORCED` in the same file switches it. The reasons, every finding, the full header table and what only the owner can do are in [the security audit](redesign/security-audit-2026-11.md). The proof is `scripts/audit/security.mjs`, which was written before round 8. The log records no run of it in round 8, and parts of it are stale (see the audit tools below).

`Permissions-Policy` switches off 31 browser features, `autoplay` among them. The list comes from the audit's inventory, which was made before the home page's brain video existed. That video is muted and is started by script. It was checked against this policy: on a local production build with the site's real headers, including `Permissions-Policy: autoplay=()`, the muted brain loop started and played in Chromium. In Safari in the iOS simulator it played on the development server. Not checked: Safari with the production headers, a real iPhone, and Low Power Mode.

After a release, watch the server log for lines that start `csp-report`. A few from browser extensions are normal.

## Fonts and pictures

The eleven font families are served from the site's own origin: no request goes to Google's font servers. They come from the Fontsource packages (SIL Open Font License, see `public/font-licences.txt`). `yarn fonts` writes `app/styles/fonts-interface.css` and `app/styles/fonts-spine.css` from those packages; re-run it after changing one, and `app/styles/fonts-generated.test.ts` checks that the committed files match.

The only other origins a visitor's browser talks to are for pictures: YouTube thumbnails (`i.ytimg.com`, on the work page, where the long videos and the YouTube Shorts show theirs, and on the home page's watching box and wall) and Open Library book covers (`covers.openlibrary.org`, which redirects to the Internet Archive). They are listed in the content policy's `img-src` and are requested with no referrer.

The pictures in `public/paintings/`, `mars/`, `portraits/` and `stack/`, and the brain's files in `public/brain/`, are served with `Cache-Control: public, max-age=86400, stale-while-revalidate=604800` (`vercel.json`). A file changed in one of these folders can show to a returning visitor up to a day late, and up to a week later where the browser serves it stale.

### The brain loop (`public/brain/`)

The brain on the home page is a video made once, so the browser computes nothing. `yarn make:brain` (`scripts/brain/make-brain-loop.ts`) draws every frame in Node from a seeded set of particles and writes an 8 second seamless loop at 24 frames a second:

- `brain-loop-v1.mp4` (H.264, 1.4 MB) and `brain-loop-v1.webm` (VP9, 1.0 MB). The page lists the MP4 first, because Safari in the iOS simulator did not play the WebM when it came first.
- `brain-poster-v1.webp`, the loop's first frame. It is an ordinary lazy picture under the video, and it is what shows with no JavaScript, under reduced motion, on a data-saver connection and wherever the video will not play.
- `ascendant-1.webp`, Riot's Ascendant rank badge, used by the rank fact. It is Riot's artwork, not made by this script.

The version is in the file names, because these files are cached for a day and may be served stale for a week. After regenerating the loop, raise `BRAIN_VERSION` in `app/components/home/brain/brain-files.ts` and delete the old files; a test checks that the three files exist. The page loads the video only when the brain begins to show on screen, and plays it only while it is on screen, the tab is visible, no layer covers the page and no page change runs (`video-rule.ts`).

Riot Games' trademark notice for the badge is a row ("Trademarks") of the credits card on the home page, written in `content/site/home.json`, and is repeated in [docs/redesign/credits.md](redesign/credits.md).

## Search and link previews

Every page carries its own metadata: a title, a description, a canonical link, Open Graph and Twitter tags, and the share picture (`public/share.jpg`, 1200 by 630). Every page also carries structured data (a `Person` and the `WebSite`, as JSON-LD, tied by their ids). An error page is marked `noindex`, has no canonical link and no structured data. `/sitemap.xml` lists the three real pages (`/`, `/work`, `/experience`), with the redirects left out, and `/robots.txt` allows everything but `/api/` and names the sitemap.

- **The one setting.** `app/lib/site.ts` holds the site's address (`origin`), its names and the words of each page. Nothing else under `app/` or `content/` writes the address, and a test (`app/lib/site.test.ts`) fails if it appears in a second file. It is a TypeScript module and not a JSON file because a route's `meta` also runs in the browser, which cannot read a file from disk.
- **The helper.** `app/lib/page-meta.ts` builds the full set of tags from `{ title, description, path }`. A Remix v2 route's `meta` replaces its parent's, so each route (`_index.tsx`, `work.tsx`, `experience.tsx`) returns the whole set; `root.tsx` keeps a small fallback for a page with none and the `noindex` for errors. A new page needs a line in `PAGES` in `site.ts`, a `meta` that calls the helper, and (if it is a real page) a line in `SITEMAP_PATHS` in `app/lib/seo-files.ts`.
- **The structured data** (`app/lib/structured-data.ts`) is rendered by the Layout in `root.tsx`, once, with the response's nonce, and not through a route's `meta`: React makes a `meta` script again in the browser on every return to its page, through `innerHTML` and with no nonce, which the content policy's Trusted Types rule reports and the release proof's nonce check refuses. Its profile links are read from `content/site/social-links.json`.
- **Moving to a new domain.** In the code, change `origin` in `app/lib/site.ts` and nothing else. The docs that write the address (`README.md`, this file, `scripts/audit/README.md`) are changed by hand. Then deploy, add the new address to Google Search Console and submit `/sitemap.xml` there again. The canonical links, the Open Graph addresses, the structured data, the robots file and the sitemap all follow.
- **The share picture** is a capture of the home page as it opens (the painting, the logo, the name and the roles line, with the dock, the side tabs and the caption hidden), made with `scripts/audit/cdp.mjs`. Make it again if the home page's opening look changes. `vercel.json` keeps it for a day like the other pictures and sets no `Cross-Origin-Resource-Policy` on it (the folders for the site's own pictures have one), so a preview that loads the picture straight into another site's page in the browser is not refused. A crawler fetches it from its own server and does not read that header.

## Release and deploy

As observed on 18 November 2026, nothing deploys automatically from GitHub. A release is:

1. Merge the work to `main` through a pull request.
2. Deploy `main` to production with the Vercel CLI, only on the owner's go-ahead.
3. Check the live site: `/`, `/work` and `/experience` answer 200, `/work/long-form` answers 301 to `/work`, an unknown path answers 404 and the security headers are present.

The release of 18 November 2026 (the redesign, merged as one commit on `main`, then deployed this way) is recorded in [the feedback log](redesign/feedback-log.md). Round 8 (the one-page work page, the brain and the plain fade, 29 November to 2 December) was built on the branch `r8/work-page`, and the log records when it reached `main` and the live site.

## Content

Everything the pages show comes from files, so most edits need no code.

| What | Where |
| --- | --- |
| Name, roles line, the about card, the credits card (the people it thanks, with its Trademarks and Other marks rows) and the brain's four facts | `content/site/home.json` |
| Books on the shelf (title, author, ISBN, size, colour, optional picture of the spine, note); a new book also needs a spine design in `app/components/home/reading/spine-series.ts`, or it gets a plain one | `content/site/books.json` |
| Videos on the home wall and channel subscriber counts | `content/site/videos.json`, written by `yarn sync:videos` (do not edit by hand) |
| Hero paintings (title, artist, year, blurred placeholder) | `content/site/hero-paintings.json`; the pictures are in `public/paintings/` |
| The work page (the five designations, the recent work cell, long and short form videos, the "Worked with" list) | `content/site/work.json`; the long form list and its view counts are written by `yarn sync:work` |
| My experience (the words, the moments, the Mars map's route and facts) | `content/site/experience.json` |
| Reach out, navigation, social links | the other files in `content/site/`; fields and rules are in [content/README.md](../content/README.md) |

Invalid content fails when it is loaded and in the tests (`app/content/schemas.ts`).

### `work.json`

- `longForm`: 21 YouTube videos, each `{ id, title, for, year, url, source, views?, featured? }`. `year` is required but no longer shown on the page. `views` is the YouTube view count, written by `yarn sync:work`. The page orders the list itself (`orderLong` in `work-select.ts`; the file is left as `yarn sync:work` writes it): the newest year first, and inside one year a channel's videos are kept apart, never next to each other when that can be avoided. The first view is the first six of that order and "Show all" adds the rest in the same order. `featured: true` puts a video in the first view in place of those six; none is marked now. A video with no `views` shows no views line.
- `shortForm`: 21 real shorts (18 Instagram reels, 3 YouTube Shorts), each a 9 to 16 tile that is a link to the reel in a new tab. The 18 reels have a `cover` under `public/work/shorts/`; a YouTube Short with none shows YouTube's portrait thumbnail, loaded from `i.ytimg.com` when the tile is viewed. The first 18 show before "Show all".
- `designations`: the words the top line decodes through, in order (five now). The sentence a screen reader hears lists all of them.
- `showreel`: the first cell of the long form grid (the page calls it "recent work"). It covers 3 columns by 2 rows from 1100px (the first two videos stack in the fourth column beside it) and the whole row below that (`reelSpan` in `work-grid.ts`, and the same spans in `work.css`, kept in step by a test); the frame is 16 to 9, the video is shown whole at every width, and at 4 columns the little the two rows are taller (19px at 1440px wide) is left under the text. `length` is required ("35 sec" now); `label`, `line`, `url`, `poster` and `video` are optional. With a `url` the whole cell is one link to it in a new tab (the YouTube video, where it has sound). `video` (`/work/recent-work.mp4`: 960 by 540, H.264, no audio, 35 seconds, about 3 MB) plays silently inside the cell on a loop while a third of it is on screen (`reel-playback.ts`; paused off screen and in a hidden tab, still under reduced motion, and a play the browser refuses leaves the picture), and `poster` (`/work/recent-work.jpg`, its first frame) shows until then. The video is not fetched until it first plays. With no `video` the `poster` is a picture, and with neither the cell is a plain frame that reads "Coming soon" when it has no `url`.
- `clients`: the "Worked with" list, nineteen entries now, each `{ id, name, url? }`. With a `url` the name is a link in a new tab; with none it is plain text and takes no focus. The schema still allows `handle`, `avatar` and `socials`, and the file still holds them, but the page reads only `name` and `url`.
- `intro` and `stack` (the tools and their icons in `public/stack/`) are still in the file and the schema, and no page reads them.
- `reachOut`: the closing block, `{ title, line, callUrl? }` (optional; "Reach out" and "Have something to make? Pick one." now, with no `callUrl`). `callUrl` is the booking link, https only. With it, "Book a call" opens it in a new tab. Without it, "Book a call" opens the Mail link of `social-links.json` with the subject "Book a call" (a Gmail compose address gets its `su` set, a `mailto:` address its `subject`; any other kind of address is opened as it is). "Email me" always goes to the Mail link. With no Mail link, only a `callUrl` button is drawn; with neither, the whole block is left out. Adding the booking link later is one field.

### Home facts (`home.json`, `brain`)

`brain` holds four facts, `rank`, `chess`, `cat` and `team`, each `{ title, note, image? }`. `image` is a path under `public/` (for example `/brain/ascendant-1.webp`, which the rank uses; chess uses `/brain/chess-pawn.webp` and team uses `/brain/mclaren-mark.webp`). With no `image`, or one that fails to load, the rank, chess and team facts show a two-letter chip and the cat shows an outline of its face. The cat's cut-out has not been delivered.

### Videos: `yarn sync:videos`

Reads the YouTube playlist and each channel's page (no API key) and rewrites `content/site/videos.json`: titles, channels, thumbnails and subscriber counts. It never stops for one bad entry (it warns and skips it), keeps the previous value when a check fails, and writes the file atomically. Run it, look at the diff, commit `videos.json`.

### Work videos: `yarn sync:work`

Reads `scripts/work-sources.txt` (video ids, and channel handles for every long form upload of a channel) with yt-dlp and rewrites the long form list in `content/site/work.json`: title, channel, year, link and view count. It keeps a video's `featured` mark, and keeps the old view count when YouTube gives none this time. It writes nothing if any listed video or channel cannot be read. Do not edit those entries by hand. Re-run it to refresh the view counts, look at the diff and commit `work.json`.

### Paintings: `yarn paintings`

Re-encodes the originals in `public/paintings/` into the 1600 px and 2560 px WebP and JPEG copies the site loads, and writes each painting's blurred placeholder into `hero-paintings.json`. To add a painting: put the original in `public/paintings/`, add its entry to `hero-paintings.json`, run `yarn paintings`. It exits non-zero if a file is over its size cap.

### The Mars pictures: `yarn mars`

Rebuilds `public/mars/` (the toned Viking relief in two sizes and the MOLA height picture) from NASA Mars Trek tiles. Only needed if the map's frame changes.

## Audit and performance tools

Round 8 removed what many of these were written for (the rings and the two walls of the old work page, the dock's second row, the liquid glass page change, and the live scenes inside the home boxes), and did not re-run any of them. The groups below come from reading each script's steps against the code as it is now. They were not run, and no server was started to check them.

- `scripts/audit/`: headless Chrome driven over the DevTools protocol, for screenshots, frame timing, load numbers and the security proof. A run is a JSON steps file, for example, after `yarn build`, serve the production build with `PORT=5180 npx remix-serve build/server/nodejs-*/index.js` and run `BASE=http://localhost:5180 node scripts/audit/cdp.mjs scripts/audit/measure.json /tmp/out` (`BASE` names that server). Use the production build: `yarn dev` does not hydrate in headless Chrome. How it works, and the quirks of headless timers, are in [scripts/audit/README.md](../scripts/audit/README.md), which starts with the same status list and then describes the tools as they were before round 8.
- **Stale, the page change's glass:** `make-page-change.mjs`, `make-glass-cost.mjs`, `make-glass-frames.mjs`, `make-tile-swaps.mjs`, `sum-tile-swaps.mjs`, `make-edge-look.mjs`, `make-change-sheet.mjs`, `make-arrival.mjs`, `make-arrival-steps.mjs`, `arrival-browser.mjs`, `arrival-page.mjs`, `arrival-pixels.mjs`, `glass-constants.mjs`, `make-hero-return.mjs`, `make-experience-entrance.mjs`, `entrance-page.mjs`, and the steps files `arrival.json`, `glass-*.json`, `page-change*.json`, `transition.json`, `tile-swaps.json`, `edge-look-*.json`, `change-beside-*.json`, `hero-return.json`, `experience-entrance.json`. They time or look for the radial reveal and its bend. Every change is now a 500 ms crossfade.
- **Stale, the old work page and the dock's second row:** `make-rings.mjs`, `make-gallery.mjs`, `gallery-init.mjs`, `make-nav.mjs`, `make-dock-pill.mjs`, `make-dock-before-after.mjs`, `make-dock-over-tiles.mjs`, `dock-over-tiles-*.mjs`, `dock-foot-page.mjs`, and the steps files `rings*.json`, `gallery.json`, `nav.json`, `dock-row.json`, `dock-before-after.json`, `dock-over-tiles.json`, `ground.json`.
- **Stale, the live home boxes:** `make-box-open.mjs`, `box-open-*.mjs`, `box-open.json`, `make-frame-compare.mjs`, `frame-compare.json`, `live-thumbs.json`, `make-wall-edges.mjs`, `wall-edges.json`. The boxes now hold flat pictures and no scene runs in them.
- **Partly stale:** `security.mjs` and its helpers (`security-walk.mjs`, `security-checks.mjs`, `security-resilience.mjs`, `security-events.mjs`) list `/work/long-form`, `/work/short-form`, the old route ids and the `grounds` folder, and wait for a glass warm-up that no longer exists. `web-vitals.mjs`, `web-vitals-table.mjs`, `text-boxes.mjs` and `repeat-visit.mjs` list the two removed work addresses (which now redirect) and, in `repeat-visit.mjs`, the `grounds` folder. `experience.json`, `make-experience.mjs` and `make-experience-chart.mjs` use the glass change's hooks in some steps. `home-scroll.json` and `make-home-scroll.mjs` measure the section under the hero, which is now the brain. `mood.json` takes pictures of `/work`, which is a different page now. `logo-compare.mjs`, `long-frames.mjs` and `make-web-pass-pictures.mjs` name removed addresses, the glass or the old grounds in some steps.
- **Read as still applying:** the driver `cdp.mjs`, `capture-desktop.json`, `capture-phone.json`, `smoke.json`, `measure.json`, `fonts.json`, `load-metrics.json`, `loader-throttled.json`, `history.json`, `home-edge.json`, `home-tabs.json`, `experience-fallback.json`, the shelf and wall steps (`shelf*.json`, `wall.json`, `wall-fallback.json`, which open the layers by their deep links), and the proxies and helpers (`chrome-lite.mjs`, `https-proxy.mjs`, `vercel-headers-proxy.mjs`). These use the home page, the hero, the layers, the loader and My experience, which round 8 did not change in what they drive. Treat even these as unproven until one is run.
- `scripts/perf/sample-frames.js`: a snippet to paste into the DevTools console. `await sampleFrames(5000)` resolves `{ n, avg, p95, max, over20 }` for the frames drawn in those 5 seconds. Use it on a phone or a slow laptop through remote debugging.

## How this was built

The site was redesigned in seven rounds of feedback between 1 and 17 November 2026, then given a modern web pass (fonts, security, performance, modernize) and released on 18 November. Each part was one pull request, built from a written spec and plan and reviewed before it was merged. Round 8, from 29 November to 2 December, redid the work page as one page, replaced the home page's two shelf blocks with the brain, and replaced the liquid glass page change with a plain fade. It began with a long series of layout previews (A to L, then N), of which N was chosen, and it was built on one branch (`r8/work-page`) by Sonnet and reviewed by Opus, as the owner asked. [The case study](case-study.md) tells the story: what was asked for, what was built, what was tried and taken out, and what is left for the owner. The record behind it is in [docs/redesign/](redesign/README.md): the feedback log, the audits, the specs and plans, the mockups and the before and after pictures.

## Note on `@vercel/remix`

`yarn install` prints peer-version warnings for `@vercel/remix` 2.16.7-patch.1, whose peers are Remix 2.16.7, against Remix 2.17.5. They are harmless: the build, the tests and the deployments all work. It is left as it is (audit item K-10) and should be revisited when a `@vercel/remix` preset for Remix 2.17 exists.
