# Round 8: the work page, rebuilt as one page (design)

Date: 2 December 2026. Source of every decision: `docs/redesign/feedback-log.md`, round 8 (29 November to 2 December). The approved look and behaviour is the mockup `docs/redesign/round8-preview/n.html` (open it with `?bg=c10`); where this document and the mockup disagree, this document wins.

## Why

The owner's words: "We have to redo the whole work page. We need to make it into a linear one page with all the necessary links in a nice designed fashion so that it's easier for anyone to click and view the video", "The current website lags heavily with glitches on webkit so need to avoid that", "work page needs to become nice and simple with a heavier focus on good layout, typography and design". After eleven previews he chose the page after his reference (a framed column with hairlines), with the FragTaco logo in characters at the top and the abelian sandpile as the background.

## Goals

- `/work` is one scrolling page. A visitor sees the best work first and reaches any video in one click.
- Every long video shows its YouTube view count.
- The page is light: no WebGL, no blur behind, no blend modes, nothing that moves unless the reader caused it or it is the one small top animation.
- The home page's fonts and colours only (Doto, IBM Plex Mono, Space Mono; `app/styles/tokens.css`).

## Not in this build

- The home page (its brain section is a separate mockup, not approved yet).
- The board and the map previews.
- The showreel itself (not delivered): its cell is a placeholder.
- Real shorts (not delivered): the 35 placeholders stay.
- Any change to the page change (the liquid glass reveal) or to the dock's main row.
- A push to `main` or a production deploy. This build ends at a private preview.

## The page (top to bottom)

One centred column: `min(1000px, 100vw - 2 * clamp(20px, 14vw, 240px))`. Hairlines (`--line`): a vertical line at each edge of the column for the full height of the page; horizontal lines between sections across the full viewport; a small plus mark (14px, cream at 45%) where they cross. Grid cells are ruled and have `--ground` behind them, 20px padding.

1. **Top row** (inside the column, 20px from the top): the breadcrumb `Aditya Bhoir / Work` at the left ("Aditya Bhoir" links to `/`; "Work" is the `<h1>`, same small size, Space Mono 13px) and a pill link "My experience" (`/experience`) at the right.
2. **Top section**, `height: clamp(400px, 62svh, 560px)`, content centred:
   - The FragTaco logo drawn in characters on a canvas, the same width as the solid logo on the home page (`clamp(280px, 50vw, 820px)`, never wider than the column), ratio 1228:296. Cells about 5 by 9 CSS px, one character each from the ramp ` .:-=+*#%@` by how much of the cell the logo covers. On arrival it is revealed once by a sweep from left to right (about 1 second); after that it holds, with a light shimmer and a soft band of brightness passing through about every 9 seconds. The server renders the solid SVG logo in the same box (`role="img"`, `aria-label="FragTaco"`); the canvas replaces it once it has drawn. Under reduced motion: one still frame of the characters, no sweep, no band.
   - The line "Hey I am Aditya, a video editor." in Doto 800 capitals, `clamp(20px, 2.1vw, 32px)`; the words after "a" change through the designations about every 2.8 seconds by decoding (about 700ms of scrambled glyphs settling left to right). The animated text is hidden from assistive technology and a visually hidden sentence lists all the designations. Under reduced motion the word changes every 4 seconds with no scramble.
   - A comment line in Space Mono 13px, quiet: `/* Concept to publish, one person */`.
3. **Featured work**: a header row "Featured work" (Doto 800 24px), then:
   - A comment row `// Long form, 8 of 21` (numbers from the data).
   - The long form grid: 4 columns from 1100px, 3 from 760px, 2 below. The first cell is the showreel and spans 2 by 2 (full row under 760px). Then the featured long videos. A video cell is one link (new tab, `rel="noopener"`): the YouTube thumbnail at 16:9 (grey and slightly dim at rest, full colour on hover and focus, switched without a transition on the filter), tags in brackets `[CHANNEL] [YEAR]`, the title (2 lines), the views ("798.6K views").
   - A pill button "Show all 21": adds the rest in place (opacity fade, small stagger), updates the comment row, becomes "Show fewer", moves focus to the first added cell.
   - A comment row `// Short form, 18 of 35` and the short form grid: 9, 6, 4 columns. Each cell a 9:16 tile with the title and year. Not links until real shorts exist. "Show all 35" works the same way.
4. **Closing row**: "Worked with" and the clients as bracket-tag links to their channels; at the right a pill link "Reach out" (`/#reach-out`, or the site's existing reach out target).
5. The dock as on every page, with its second row removed (see below). Bottom padding so the dock covers nothing.

## The background: the abelian sandpile, riding with the page

- A grid of 13px cells over the whole page (not the viewport): the canvas is positioned in the page and scrolls with it, so piles stay where they were made.
- While the pointer moves, grains fall at its cell (6 every 90ms). When it stops or leaves, a drip continues there: one grain every 120ms for 12 seconds, then one every 400ms for 20 seconds. A cell with 4 or more grains topples: it loses 4 and each of its four neighbours gains 1; grains leaving the grid are lost. At most 300 topples per drawn frame, so an avalanche is seen spreading.
- Drawn as 1px hairlines: 1 grain a small plus (alpha 0.07), 2 a circle (0.10), 3 a square (0.14), cream; a cell that toppled in the last 300ms is orange.
- Fading: every 2.5 seconds one grain leaves a random 2% of the cells that hold any, never within 10 cells of an active drip; if more than 6% of cells hold grains the exemption is ignored.
- With no fine pointer, or after 4 idle seconds, a slow wanderer inside the visible part of the page drips in the pointer's place (one grain every 250ms).
- Nothing is drawn inside the logo's box or under the grid's cells (they are opaque).
- At most 30 drawn frames a second and none when nothing changed; stopped while the tab is hidden; under reduced motion one still sparse frame.
- The canvas's pixel count is capped (about 8 million pixels): lower its resolution, never its size.

## Data

- `content/site/work.json` gains: `designations` (the six, in order: Video Editor, Social Media Manager, Graphics Designer, Videographer, Motion Graphic Designer, Creator), `showreel` (`{ "length": "1 min" }` now; later a `url` and a `poster`), and on each long video `views` (a whole number) written by `yarn sync:work` from yt-dlp's `view_count`. `clients` becomes the five real channels with their channel addresses (Roshan Kotla, SCALER, Bharat in Germany!, All Risk is Creative, Samder Khangarot).
- Featured long videos: those marked `"featured": true`, in file order; when none is marked, the 8 with the most views. "Show all" lists every long video by views, most first. Featured shorts: the first 18.
- A long video without `views` shows no views line.

## Routes and the dock

- `/work/long-form` and `/work/short-form` are removed and redirect (301) to `/work`; the old `?view=` links redirect to `/work`.
- The dock's second row (Long form, Short form, My experience) is removed everywhere, including on `/experience`. The experience page is reached from the pill at the top of the work page.
- The moving Eclipse ground is no longer drawn on `/work` (the sandpile is its background). `/experience` and the home page are unchanged.
- The page change between pages is untouched and must still run into and out of the new page.

## Removed

The rings, the two walls, the switcher and everything only they used, with their tests.

## Rules that bind the build

- On the work page: no `backdrop-filter`, no `mix-blend-mode`, no CSS `mask`, no WebGL, no scroll-driven animation; transitions on `transform`, `opacity` and colours only. (The dock is the site's own and keeps its look.)
- Every link and button has a visible focus ring and a real name; the tab order follows the page.
- No horizontal scroll at 390, 768, 1280, 1440 and 1920 wide.
- No em dashes or en dashes in visible copy. No serif.
- No code or test reads from `docs/`.
- `yarn typecheck`, `yarn lint`, `yarn test` and `yarn build` pass (run yarn with `COREPACK_HOME="$HOME/.cache/corepack-alt"`).

## Approaches considered

1. **Port the mockup's engines to typed modules with tests, and build the page as React components on the existing route** (chosen): the sandpile, the character logo and the decoder are pure functions that can be tested without a browser; the canvases are thin client-only components.
2. Embed the mockup's script as it is: fastest, but untested, untyped, and it would fight React's rendering and the site's content security policy.
3. Keep the old page and add a list view: does not meet "redo the whole work page" and keeps the heavy rings.

## Left to the builder

File names inside `app/components/work/`, how the grid's "show all" state is held, the exact timings of small fades, and how the page-tall canvas is sized and resized, within the rules above.
