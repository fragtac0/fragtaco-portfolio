# Changes, December 2026 (round 8)

What round 8 added, changed and removed, by area, in the format of [changes-2026-11.md](changes-2026-11.md). Round 8 ran from 29 November to 2 December 2026, after the release of 18 November. It is the commits R60 to R74 on the branch `r8/work-page` (`git log bb7198a..HEAD`, where `bb7198a` is the release merge). The record of what he asked for, with his words, is the last part of [the feedback log](feedback-log.md), from the heading "Round 8: the work page, redone as one simple page". The story is in [the case study](../case-study.md#round-8-one-simple-work-page-the-brain-and-a-plain-fade-29-november-to-2-december).

Each row starts with what kind of change it is: Added, Changed or Removed. The Commit column is the label in the commit's subject. The counts of tests are the log's, taken after the part named.

## Not changed

The hero (the paintings, the logo, the About and Credits cards), My experience (its map, its words and its content; only its entrance timing was adapted to the fade, in R64), the books and the 3D shelf, the YouTube wall, the security headers and content policy, the fonts (eleven families from the site's own origin) and the page-view counter.

## Previews and mockups (no change to the site)

| Id | What changed | Where | Commit |
| --- | --- | --- | --- |
| Previews, first set | Added: four layout previews of a simpler work page (A Index, B Channels, C Programme, D Gallery), built from the same data (views read from YouTube on 29 November 2026). | `docs/redesign/round8-preview/` | R60 |
| Previews, second set | Added: his verdict on the first four and a second set (E Corridor, F Titles, G Split). | `docs/redesign/round8-preview/`, `docs/redesign/feedback-log.md` | R60.1 |
| Previews, third set | Added: his verdict on the second set and a third (H Stamps, I Collage, J Map, K Cut), in the home page's own fonts and colours. | same | R60.2 |
| Previews, stages | Added: his choice of I and J, both opening into three stages (long form, short form, clients), and the thread version L. | same | R60.3 |
| Previews, grid | Added: N, the grid page on a game of life background, with the board and the map reworked. | same | R60.4 |
| Previews, backgrounds | Added: four backgrounds on N with the logo's move both ways (R60.5), six more, C5 to C10 (R60.6). Changed: N keeps two, a finer game of life (C1) and a dripping sandpile (C10) (R60.7). | same | R60.5, R60.6, R60.7 |
| Brain mockup | Added: a mockup of the home page's new section, a particle brain with four branches (R61); denser and brighter, with bubble waves and a slide up opening (R61.1); thicker lines and soft waves only under the pointer (R61.2). | `docs/redesign/round8-preview/home.html` | R61, R61.1, R61.2 |

## The work page

| Id | What changed | Where | Commit |
| --- | --- | --- | --- |
| Work page | Added: `/work` as one page in a framed column. The top has a breadcrumb, a link to My experience, the FragTaco logo in characters, the line "Hey I am Aditya, a ..." whose last words decode through six designations, and a comment line. Under it, the featured work in ruled cells: long form (4, 3 or 2 columns, the showreel first as a placeholder frame, the eight most viewed videos or those marked `featured`, each with its YouTube view count) and short form (9, 6 or 4 columns, the first 18 placeholders), each with "Show all". Then a "Worked with" row and "Reach out". Behind it, the abelian sandpile on one canvas as tall as the page. Added: three tested modules (the sandpile, the character logo's sampling, the decoder). | `app/components/work/` (`work-page.tsx`, `hey-line.tsx`, `featured-grid.tsx`, `work-cells.tsx`, `sandpile-canvas.tsx`, `logo-art.tsx`, `engines/`), `app/routes/work.tsx` | R62 |
| Work page routes | Changed: `/work/long-form` and `/work/short-form` answer 301 to `/work` (the older `?view=` links already did). My experience is reached from the work page's link and the dock's work tab stays lit on it. | `app/routes/work.long-form.tsx`, `work.short-form.tsx`, `app/utils/nav.ts`, `app/routes/experience.tsx` | R62 |
| Work data | Added: `views` on every long form video, written by `yarn sync:work`; `featured`; `designations`; `showreel` (`length`, optional `url` and `poster`); client `url`. Changed: the sync keeps `featured` and a view count YouTube did not give. | `content/site/work.json`, `app/content/schemas.ts`, `scripts/sync-work.ts`, `scripts/work-sources.ts` | R62, R62.1 |
| Work page removals | Removed: the four rings, the two walls and their engine (the TypeScript port of the ObsidianUI gallery), the work page's moving Eclipse ground, the dock's second row (long form, short form, my experience), and the locally drawn placeholder art. | `app/components/work/gallery/`, `app/components/ground/`, `app/components/use-dock-row.ts`, `dock-row.css`, `app/content/placeholder-art.ts` | R62 |
| Work page review | Changed: the review's six important points and five smaller ones. The sand no longer stretches when "Show all" changes the page's height; the page tall canvas repaints only what is on screen, at a lower resolution, skips what the column hides and counts crowding over the visible rows; the logo no longer redraws every character twelve times a second at rest; an empty character picture no longer hides the solid logo; a later sync keeps featured marks and view counts. | `app/components/work/`, `scripts/` | R62.1 |
| Work page log | Added: the feedback log records the build, its review and its checks. | `docs/redesign/feedback-log.md` | R62.2 |
| Logo from the first frame | Changed: the logo is drawn in characters when the page mounts, from the logo's own shapes, so the arriving page's picture already holds it. There is no solid logo for a visitor with JavaScript and no sweep. The solid logo stays inside a `noscript`. | `app/components/work/logo-art.tsx`, `logo-raster.ts`, `app/lib/character-font.ts` | R63 |
| Spacing and clients | Changed: neighbouring pictures are 20 px apart everywhere (the two edge tracks are 10 px wider, so every picture is the same size). Changed: the "Worked with" list is the fourteen names he gave, each with its link. Removed from it: Samder Khangarot, Scalpe and Uplearn by Upstox. | `app/components/work/work-grid.ts`, `work.css`, `content/site/work.json` | R66 |
| Years and accent | Removed: the year on every video (long form shows channel, title and views; shorts show the title). Added: the orange accent in four small places, the plus marks where the hairlines cross, the comment markers, and a long form cell's channel tag on hover and focus (R73 added a fifth, the changing designation). | `app/components/work/work-cells.tsx`, `marks.tsx`, `featured-grid.tsx`, `work-page.tsx`, `work.css` | R71 |

## The logo's field, built and removed the same day

The patches of R69 to R70 and the orange logo of R72 were each built, shown to him and removed on 2 December. R73 restored the original logo. Nothing of the patches is in the code now. The rows say what each commit did, as history.

| Id | What changed | Where | Commit |
| --- | --- | --- | --- |
| Flowing field | Added: a flow of loose characters over the work page's logo, from large soft patches that drifted over the logo and round it, thinning the logo into light characters; the light sweep kept; the first frame the whole logo; reduced motion shows the whole still logo. | `app/components/work/` (the logo's engine files: `engines/`, `logo-*.ts`) | R69 |
| Small patches | Changed: the patches are small and the characters stay inside the logo. Removed: the spill round the logo and between its letters, the wider canvas and the 12 second cycle. | same | R69.1 |
| Orange patches | Changed: the patches are smaller and more numerous. They merge where they meet, and inside one the logo's own characters keep their place and turn orange. Nothing dissolves and nothing is drawn outside the logo. The light sweep stays. | same | R70 |
| Patches removed | Removed: the patches and all their code, at his word ("remove the patches thing completly / keep the original one here but change the color to #fc4c00"). Changed: the logo is the settled characters with their shimmer and light sweep, drawn in the accent. A richer, slower version that followed was built and not kept. | `app/components/work/` | R72 |
| Original logo | Changed: the logo is the original again, cream characters with their shimmer and the light sweep, as before any patches ("this looks worse / let's go back to the original"). Changed: the designation that keeps changing in "Hey I am Aditya, a ..." is in the accent at full strength. The accent is now in five small places: the plus marks, the comment markers, the changing designation, and a long form cell's channel tag on hover and on focus. | `app/components/work/` (`logo-scene.ts`, `work.css`) | R73 |
| The top line | Changed: "Hey I am Aditya, a ..." became "I am a ..." with the designation still changing ("remove \"Hey\" \"aditya,\" / just keep the designations and I am prefix"). | `app/components/work/hey-line.tsx`, `work-grid.ts` | R74 |

## The home page

| Id | What changed | Where | Commit |
| --- | --- | --- | --- |
| Inside my head | Added: the section under the hero with a particle brain and four branches, the reading box, the watching box, the Valorant rank "Ascendant 1" with Riot's badge, and "Cat dad" with an outline of a cat's face until a cut-out arrives. Thin lines tie the branches to the brain on a wide screen, and under 900 px the section is a column. Added: `brain` (`rank`, `cat`) in `home.json`, the badge file, and the "Trademarks" line of the Credits card with Riot Games' notice. Changed: the two boxes show flat pictures made from his real books and videos. Removed: the two live blocks and the section's moving ground. | `app/components/home/brain/`, `app/components/home/home-page.tsx`, `content/site/home.json`, `app/content/schemas.ts`, `public/brain/ascendant-1.webp` | R65 |
| Slide up | Changed: the shelf and the wall open by sliding up over the page (450 ms up, 350 ms down, a fade of 120 ms under reduced motion), where they grew out of their box. Their 3D scenes no longer run inside the boxes, so nothing below the hero runs WebGL until a box is opened. | `app/components/home/layer/` (`slide-math.ts`, `slide-driver.ts`) | R65 |
| Brain review | Changed: the review's three important points (a change ended by another page's commit; an unhandled rejection from a skipped transition; the brain frozen in a wave frame after a layer opened) and the smaller ones (a lost press is given back only to the dock's own page links; the logo's font is asked for at startup; the solid logo shows after 1.5 seconds if the character font never arrives; an idle step is cancelled on unmount; a broken fact picture falls back to its stand-in; the canvas is named for assistive technology only once painted; a minimum stage height keeps items off the brain on short wide screens). Removed: the plus marks on the phone column's stems, `public/grounds/`, the box scenes' engine paths and stale comments. | `app/components/home/`, `app/lib/`, `public/grounds/` | R65.1 |
| Brain log | Added: the feedback log records the page change's diagnosis, the fade, the brain's build, its review and its checks. | `docs/redesign/feedback-log.md` | R65.2 |
| The brain as a video | Changed: the brain is a pre-made loop. The cursor waves and all live drawing are removed. Added: `yarn make:brain` (needs ffmpeg), which draws an 8 second seamless loop into `public/brain/` (an MP4 of 1.4 MB, a WebM of 1.0 MB and a poster). The page plays it only while it is on screen and shows the poster under reduced motion or where it will not play. Added: `/brain/` in `vercel.json` with the same day of cache as the other picture folders. | `scripts/brain/`, `app/components/home/brain/`, `public/brain/`, `vercel.json`, `package.json` | R68 |
| The two boxes | Changed: each box holds its text at the left, centred, with the books lying in a pile on a line (reading) and a tall wall of thumbnails that fades at the top and bottom and glides only while the box is hovered or focused (watching). Every thumbnail cell is filled. | `app/components/home/brain/` (`interest-box.tsx`, `box-pictures.ts`, `wall-reel.tsx`, `brain.css`) | R68 |
| Brain log, second | Added: the log records the second verdict, the home delay's cause and the round's build and checks. | `docs/redesign/feedback-log.md` | R68.1 |
| Loop review | Changed: the poster is a lazy picture under the video and not the video's attribute, which every visit downloaded; the loop is not loaded on a data-saver connection; the loop's files carry a version (`BRAIN_VERSION`), because they are cached for a week; a warm-up check that could never be true is a real one; a first painting whose file is gone drops the kept copy; the loop begins to load only when the brain begins to show. The log was updated in the same commit. | `app/components/home/brain/`, `app/lib/`, `scripts/brain/`, `public/brain/` | R68.2 |

## Page changes and arriving on the home page

| Id | What changed | Where | Commit |
| --- | --- | --- | --- |
| The fade | Removed: the liquid glass page change (all of `app/components/page-change/`), its hold, the swallowed presses, the arrival registry. Changed: every change between pages is the browser's own crossfade over 500 ms (120 ms under reduced motion; where View Transitions are missing, the page changes at once). Changed: a press on the dock during the fade ends it and is delivered to the tab under it. Changed: My experience's entrance timing follows the fade. | `app/lib/change-plan.ts`, `change-press.ts`, `page-change.ts`, `change-state.ts`, `app/components/page-transition.css`, `app/components/experience/` | R64 |
| The dock on arriving home | Changed: on an arrival at home from another page the dock stays up, where it went down and rose again with the hero's cards (the first load with the intro is unchanged). | `app/lib/dock-start.ts`, `app/components/site-nav.tsx` | R63 |
| Home from memory | Added: a `clientLoader` on the home route that keeps the page's content in the browser, picks the first painting there (never one shown lately while others remain), and fetches the content in the background once another page has settled, with the picture of the painting it will show. The dock's tab lights the moment it is pressed. Measured on the production build in Chromium: 65 ms from the press to the home page, with no data request at the press. | `app/routes/_index.tsx`, `app/lib/home-cache.ts`, `home-data.ts`, `warm-up.ts` | R67 |

## Checks recorded in the log

These are the log's numbers, from the part named. Browser checks were in Chromium and in Safari in the iPhone simulator. The log lists what was not checked (Safari on his own Mac, a real iPhone, Firefox, reduced motion on a real device).

| After | Tests | Notes |
| --- | --- | --- |
| R62.1 | 2,131 | typecheck, lint and the build pass |
| R65 | 2,027 | the removed parts' tests left with them |
| R68 | 2,092 | typecheck, lint and the build pass |
| R68.2 | 2,105 | |
| R69 | 2,135 | |
| R69.1 | 2,132 | |
| R71 | 2,140 | |
| R73 | 2,113 | the last count in the log; the patches' tests left with them |
