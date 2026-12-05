# Home redesign: feedback log

Every round of feedback on the home page redesign, what changed in response, and what is still open. Each round lists the requests as given, then what the next mockup did about them. Newest round is at the bottom.

**Status (2026-11-18):** released. The home page redesign (R24 to R30), the round 5 polish pass and work page (R31 to R39), round 6 (R40 to R46), round 7 (R47 to R58: assets, bugs, the shared page change and grounds, the portfolio and walls, the shelves, the new My experience map, the wide-edged page change, the live home boxes, the cheaper finished arrival, the second look, the whole-branch fixes and the page change's edge look) and the modern web pass (R59, Tasks 33 to 36) are built, and on 18 November the whole stack of 34 pull requests (#1 to #34) was merged into `main` and the site was deployed to production at https://fragtaco-portfolio.vercel.app; see [Release (18 November 2026)](#release-18-november-2026) at the end. The final-status sections below are snapshots written on their own dates, before the merge: where they say nothing is merged, that the public link still shows the old version, or that a step is still to come, the Release section supersedes them. The story of all the rounds is in [the case study](../case-study.md). Earlier, round 6's [final status](#round-6-final-status-13-november-2026) and round 5's [audit](audit-2026-11-11.md), [design outline](../superpowers/specs/2026-11-11-polish-and-work-page-design.md) and [build plan](../superpowers/plans/2026-11-11-polish-and-work-page.md) record the work before it.

## Contents

1. [Round 0: the brief](#round-0-the-brief-2026-11-01)
2. [Round 1: feedback on v1](#round-1-feedback-on-v1-2026-11-01)
3. [Round 2: feedback on v2](#round-2-feedback-on-v2-2026-11-02)
4. [Round 3: feedback on v3](#round-3-feedback-on-v3-2026-11-02)
5. [Round 4: feedback on the built shelf and walls](#round-4-feedback-on-the-built-shelf-and-walls-2026-11-05)
6. [Round 5: audit, polish and the work page](#round-5-audit-polish-and-the-work-page-2026-11-11)
   - [Round 6: feedback on the built preview](#round-6-feedback-on-the-built-preview-2026-11-11) (at the end)
   - [Round 6: final status](#round-6-final-status-13-november-2026) (at the end)
   - [Round 7: feedback on the round 6 build](#round-7-feedback-on-the-round-6-build-2026-11-12) (at the end)
   - [Round 7: final status](#round-7-final-status-17-november-2026) (near the end)
   - [The modern web pass: final status](#the-modern-web-pass-final-status-18-november-2026) (near the end)
   - [Release (18 November 2026)](#release-18-november-2026) (at the very end)
   - [Round 8: the work page, redone as one simple page](#round-8-the-work-page-redone-as-one-simple-page-2026-11-29)
   - [The hero's paintings (2 December 2026)](#the-heros-paintings-2-december-2026) (at the very end)
7. [Decisions so far](#decisions-so-far)
8. [Open questions](#open-questions)
9. [Later, not now](#later-not-now)

---

## Round 0: the brief (2026-11-01)

**Asked for**

- A loader: the name, then the logo, then a liquid-glass refraction that reveals the painting.
- A hero with the name, logo and roles centred: "Creative Editor - Side Quests Maxxer" (no "remote").
- Three directions out of the hero: right for an intro with a photo, left for Ohshin's credits, down for books and YouTube recommendations. Arrow keys, trackpad swipe, and touch swipe on phones.
- Replace the YouTube fact box with a video section built from playlist `PLV4vaojDpwnw` (51 videos).
- A 3D books section.
- Process: design first, then a detailed build plan. Track the work in a new public GitHub repo under `fragtac0`, one PR per part with screenshots, commits numbered on from R23.

**Answers given along the way**

- Sideways navigation works only from the hero. Phones swipe the same way as desktop.
- The loader plays once per session.
- Show all 51 videos. Aditya writes the blurbs; ship placeholders.
- Keep the videos current with a sync command that re-reads the playlist, no API key.
- Placeholder books are real books with real covers.
- The red-wall photo is the intro portrait. Ohshin's photo is the current `/profile.png`. Aditya writes the Ohshin paragraph; ship a placeholder.
- Approaches picked: the panels are an animated stage, the refraction is a small hand-written WebGL shader, the books are a three.js scene.

## Round 1: feedback on v1 (2026-11-01)

v1 ([mockup](mockups/home-v1.html)) showed the loader, the hero with full-page side panels, and two options each for the books (A, B) and the videos (A, B).

**Feedback**

- Logo: cut off, with a box behind it. Use `frag.svg` and `taco.svg` side by side without cutting anything, in `#fdfce6`. फ्रैग is outline only, TACO is filled.
- Side panels: should be blocks sliding over the hero with the hero blurred behind, not two separate pages, and neither too small nor too large. The edge peek should be wider and shorter, with a stronger glow or shadow so it is obvious. Same on phones. Credits were too thin on detail and too big overall. Both panels should take less space.
- Books: go with B (the shelf). Much more designed, a nicer load-in, real texture, gradients with contrast instead of flat colour.
- Videos: go with B (fisheye), drop the duration stamp. A large wall of videos that moves very slowly and never looks empty, a little refraction and a very faint blur on hover. Same page, but it should feel expansive.
- Loader: start in the centre and grow while loading, a little slower. Name first, then the logo, then the reveal. Keep the painting shuffle, 15 to 20 seconds per painting, and change paintings with a liquid-glass refraction, not a fade.
- Below the hero: two blocks, "What I am reading" and "What I am watching", each with a faded peek, expanding into the real thing on click. Asked whether that is a good idea from a UX point of view.

**What v2 did** ([mockup](mockups/home-v2.html))

- Logo rebuilt from the two SVGs, side by side in `#fdfce6`, nothing clipped and no backing box.
- Cards slide over the hero and blur it. The resting peek became wider and shorter with a breathing orange glow at each edge. Credits gained a colophon (framework, styling, type, paintings) and three links. Phones use the same cards, centred.
- Shelf: cloth-grain spines in three styles (plain, foil bands, printed block), printed titles, page edges, a hinge crease and sheen on the covers, real heights from trim size, books dropping in one after another, real Open Library covers when opened.
- Wall: all 51 thumbnails on one slowly drifting surface with a fisheye lens on hover, chromatic fringing at the rim and a faint blur elsewhere. Durations removed everywhere.
- Loader: the name starts small in the centre and grows as its letters come into focus, rolls away, the logo rises, then the painting opens from the centre through liquid glass (about 4.8 s, up from about 3 s). Paintings change every 15 to 20 seconds with a liquid-glass sweep in a random direction.
- The two blocks were built with live peeks (spines on a plank, drifting thumbnails) that grow into a full-screen layer.

**UX answer on the two blocks:** yes, with conditions. The peeks have to show real content rather than a vague fade, the expansion has to stay on the page (it grows out of the block and shrinks back into it), Esc, Close and the browser Back button all return, and each view gets its own link (`#reading`, `#watching`). The heavy scenes then only load when someone asks for them, which also keeps the home page fast. The cost is one extra click before the content.

## Round 2: feedback on v2 (2026-11-02)

"I am liking this new version much better than previous."

**Feedback, and what v3 did** ([mockup](mockups/home-v3.html))

| Asked for | v3 |
| --- | --- |
| "Aditya Bhoir" in Space Mono, as in the earlier mockups | Loader name and the small name above the logo are both Space Mono. |
| Too much space between the logo and the name | The name now sits just above the TACO cap line, next to the rise of the matra on फ्रैग, instead of above the logo's whole box. |
| फ्रैग stroke should be outer, no lines between the letters | The outline rings overlap where the letters join. v3 cuts those overlaps out using फ्रैग's own fill shapes as a mask, so only the outer contour is left ([screenshot](screenshots/v3-logo-frag-outline.jpg)). |
| Painting caption in Space Mono; the serif "is not really that well" | Caption is Space Mono. The serif is gone from the interface everywhere (card blurb, book note, video titles). It survives only as printed type on the book spines. |
| Cards: remove the arrow | Chevrons removed from both rails. |
| Cards larger on desktop and tablet, smaller on phones | Open cards scale with the screen (intro 33vw up to 640 px, credits 27vw up to 520 px, height up to 760 px). The desktop peek is wider (rail up to 100 px). Phones get a slimmer card (84vw up to 360 px) and a thinner peek. |
| "Scroll for books and videos" becomes "My Interests" | Done. It is also a button now that scrolls to the blocks. |
| Block buttons overlap the previews | The preview has its own row under the text, so it can never sit behind the button. |
| Animations sluggish and laggy | See [Performance](#performance-v3) below. Interaction timings are also shorter (cards 0.72 s, block expansion 0.66 s, video detail 0.52 s). The loader keeps its slower pace, as asked in round 1. |
| Room for the site's navigation dock | The existing bottom dock (the cut, reel, YouTube, Instagram, X, mail) is in the mockup, hides while scrolling and returns when scrolling stops. The cue, caption and cards all keep clear of it. "the cut" now opens the intro card. |
| Substack articles later, as a horizontal stack beside the vertical shelf | Not built (see [Later](#later-not-now)). All 14 books now stand upright, so the horizontal stack is free for articles. |
| Wall: fisheye too narrow and bulgy, the video should not bend | No more lens. The focused video stays flat and sharp; it grows about 13% and its neighbours move out of the way in a wide, gentle falloff. |
| Wall: in-focus look, more spacing around the focused video, no circular border, subtle orange glow | The focused tile gets a soft lift shadow and a faint orange glow, nothing else. The rest of the wall dims slightly and softens with a very low blur (switchable in the review bar, see open questions). The wall settles while you look at something and drifts again when you move on. |
| Video title and description below the video, not at the bottom | Hover label sits right under the focused video. In the detail view, the title is directly under the thumbnail. |
| Detail view: channel name top left, subscriber count top right, no description, "Watch" below the title without "on YouTube" | Done. Subscriber counts are read from each channel page (see decisions). |
| Clicking away from an open video should scale it back into the grid | The thumbnail flies back to its tile, which then eases back into the grid. |
| Shelf: blur behind the open book not apparent | Opening a book now copies the shelf once, blurs and darkens the copy, and fades the live shelf into it ([screenshot](screenshots/v3-book-open.jpg)). |
| Shelf: the title bubble sits too far to the side; it should be beside the book, both centred | The book and its note are laid out as one pair, centred on screen. On phones the note sits below. |
| Shelf: the shadow steps frame by frame as a book moves; remove it and animate a shadow separately | The shadow map is gone. Each book has its own soft contact shadow on the plank and a soft shadow on the wall, animated with the book every frame. The wall behind the shelf is lit warmer so those shadows read. |
| Hero: bring back the dotted texture with some grain; use it on the shelf wall and the video wall too | The old hero's dot screen (0.6 px dots on a 4 px grid) plus a fixed grain, drawn in the painting shader for the hero and as a static layer behind the shelf, the wall and the blocks section. |
| Ask questions properly | Open questions are listed below and asked in one go. |
| Document and track every change in the repo | This folder, committed on branch `redesign/home`. |

### Performance (v3)

What changed:

- **No full-screen blur layer.** In v2 the cards sat on a full-screen `backdrop-filter: blur()` over a canvas that redrew every frame, so the browser re-blurred the whole screen every frame while a card was open or moving. In v3 the painting shader blurs itself (a biased mipmap lookup) and the scrim is a plain tint.
- **The hero redraws only when something moves.** Every frame during a reveal, a painting change or the blur; 30 fps for the slow zoom alone (it moves less than a fifth of a pixel a frame); nothing at all while the hero is off screen, covered by an expanded block, or blurred behind an open card.
- **Dots and grain are drawn in the same shader pass** instead of being blended over the canvas as a separate layer.
- **Heavy scenes load lazily.** three.js (1.3 MB before compression) used to download on page load; it now loads only when the reading block comes near, and its textures are painted in idle time a few books at a time. Wall thumbnails also load only when the watching block is near.
- **Nothing heavy starts during the grow animation.** The shelf or wall starts after the block has finished expanding.
- **The shelf renders only when something changes**, has no shadow map, and while a book is open only that book is drawn.
- **The wall draws whole tiles as quads**, so the focus effect is a handful of draw calls rather than a full-screen distortion pass.
- **The mini wall in the watching block pauses** when it is off screen.

Measured in Chrome on the development Mac (120 Hz), frame interval averaged over 1.2 to 3 s:

| Scenario | v3 average | v3 worst frame |
| --- | --- | --- |
| Hero idle | 8.4 ms | 25 ms (once, during a painting load) |
| Card opening | 8.3 ms | 9.3 ms |
| Painting change (liquid-glass sweep) | 8.3 ms | 16.7 ms |
| Book opening and closing | 8.3 ms | 14.4 ms |
| Video wall drifting | 8.3 ms | 9.4 ms |
| Video wall, hover sweeping across tiles | 8.3 ms | 9.4 ms |

v2 also held 120 fps on this machine, so these numbers show v3 is smooth here; they do not prove the fix on slower hardware. Most of the work v3 removes is GPU work (the full-screen re-blur, constant full-resolution redraws), which is what slows down laptops with integrated graphics and phones. Checking on a mid-range phone and an integrated-graphics laptop is part of the build plan.

---

## Round 3: feedback on v3 (2026-11-02)

**Asked for**, then what [v4](mockups/home-v4.html) did. After these changes the design is signed off and goes to the design doc and the build.

| Asked for | v4 |
| --- | --- |
| Intro card only: slightly wider, photo on the left and the intro on the right, same height | The intro card is now two columns: the portrait fills a full-height column on the left (cropped to the figure) and the words scroll on the right. Width is 54vw, from 660 px up to 1000 px; height is unchanged ([screenshot](screenshots/v4-intro-card-desktop.jpg)). The credits card is unchanged. On phones the card is too narrow for two columns, so the photo sits on top and the text scrolls under it ([screenshot](screenshots/v4-intro-card-phone.jpg)). |
| During the loader you can scroll and see the books and videos; they should only appear after the final reveal | The page is locked while the loader runs and the section below the hero is hidden. Both are released at the same moment the cards and the dock arrive (4.8 s), and the section fades in. |
| Shelf: book tops are clipped, make the shelf slightly smaller so every book shows | The camera now frames 3.05 units of height instead of 2.5 and aims a little higher, so the tallest book (11 in) clears the header with room for its hover lift ([screenshot](screenshots/v4-shelf-fits.jpg)). |
| Shelf: books come out too fast and the animation looks janky; smoother and a bit slower | Drop-in: each book falls a shorter distance (1.2 instead of 2.6 units) over 1.5 s instead of 0.95 s, fades in as it falls, and the stagger is wider (0.09 s); the whole entrance takes about 2.9 s. Hover pull and opening now use a critically damped spring, so they ease in as well as out (the old lerp started at full speed). Book covers that arrive late are uploaded one per frame after the entrance, never during it. Measured: 120 fps with no frame over 9.4 ms through opening the shelf and the whole drop-in. |
| A very subtle glow on the main logo | A second, warm drop shadow on the logo: 22 px wide at 20% opacity. |

---

## Round 4: feedback on the built shelf and walls (2026-11-05)

| Asked for | Done (R30) |
| --- | --- |
| An opening book overlaps the others; it should come out as it is, then turn; a little slower | The book slides straight out in front of its neighbours, then turns. The open spring is slower. |
| The heading in both walls is too far into the top-left corner | Both layer headers are inset from the top and sides. |
| "14 books this year" and the video count go below the heading | Done, on phones too. |
| A public link for review | https://fragtaco-portfolio.vercel.app (a new Vercel project; not the live site). |
| The site icon is still Ohshin's photo | The TACO wordmark, cream on ink. |

---

## Round 5: audit, polish and the work page (2026-11-11)

**Asked for:** analyse the whole site and fix every bug without changing how it looks; cleaner, organised code; every change documented. Named problems: the book case animations, the shelf clipped on a phone with no way to slide it, the phone view, layout and symmetry, the wall's animations (more depth and life), the loader, the hero, font and card sizes, glitch frames between pages. Paintings should change every 10 seconds. The dock's first tab should be "home" and open the hero; "reel" becomes "work". A quick blur transition between pages. A completely new work page built on rotating rings, and a timeline of his roles as a grid of squares. Variations to try afterwards.

**Answers to the questions asked:**

| Question | Answer |
| --- | --- |
| Name of the home tab | "home" |
| What one timeline square stands for | One day. The timeline is its own page, starts zoomed out, zooms with mouse or keyboard. |
| How to reach the timeline | From the work page's switcher only |
| The glass panes image | Mood only |
| Where the videos live | YouTube long form, Shorts, Instagram Reels and other places |
| How many videos | Not known yet; the rings must adapt |
| Contact section | Skip for now |

**What was produced:** the [audit](audit-2026-11-11.md) (65 findings with evidence), the [design outline](../superpowers/specs/2026-11-11-polish-and-work-page-design.md), the [build plan](../superpowers/plans/2026-11-11-polish-and-work-page.md) (27 tasks, R31 to R39), the [list of 116 deferred review notes](deferred-review-notes.md), the audit tools in `scripts/audit/`, and "before" screenshots in `compare/before/`.

**How it is built:** Sonnet at high effort implements one task at a time; Opus 5.5 reviews every task. At the end: a Vercel preview and a before and after page at `compare/index.html`.

### What was done (R31 to R37, the home page)

| Asked for | Done |
| --- | --- |
| Fix every bug, cleaner and organised code | 65 audit findings and 116 review notes worked through. Every change has a row in [changes-2026-11.md](changes-2026-11.md); every review note is fixed or closed with a reason in [deferred-review-notes.md](deferred-review-notes.md). One stylesheet per area, a tokens file, the shelf and wall engines and the hero split by job, dead code deleted (R31). |
| The dock's first tab is "home" and opens the hero; "reel" becomes "work"; a quick blur between pages | Done (R32). With reduced motion the page change is a plain fade. |
| The loader, the hero, paintings every 10 seconds | Lighter WebP paintings with blurred placeholders, the first painting chosen on the server, the name animating from first paint, a new painting every 10 seconds, the page never locked past 6.3 seconds (R33). |
| Font and card sizes | One type scale and three text strengths; readable card rails; balanced blocks; focus rings for the keyboard only (R34). |
| The book case animations and the shelf clipped on a phone with no way to slide it | The shelf never opens empty, books drop straight in, and it pans with mouse drag, trackpad, shift+wheel and touch, with a flick and a position marker (R35). |
| The wall: more depth and life | Far and near planes, a gentle lean against the pointer, a channel echo, tiles that fade in from the centre, no empty panel while it loads (R36). |
| Phone view, layout and symmetry | Landscape phones, the 320 px dock and the blocks' spacing fixed and measured (R34, R37). |
| Video sync | Hardened: a bad playlist entry no longer stops it, the file is written atomically, thumbnails are checked properly (R37). |
| Accessibility | Keyboard walk of every control and a reduced-motion walk: every control reachable with a visible ring, focus goes back where it came from, `Esc` closes video or book, then the layer, then the card; no motion at all with reduced motion (R37). |
| A completely new work page, the timeline, variations | Not yet (R38 and R39). |

Decisions taken while building, for Aditya to overrule:

- Lighthouse is not installed and no dependency may be added, so the load numbers below come from `scripts/audit/load-metrics.json` (same idea: a phone, slow 4G, CPU 4x, cache off), not from Lighthouse.
- The largest contentful paint on a slow phone is the roles line, which the loader reveals on purpose at about 4.3 s. Moving it earlier would change the loader's look, so it is left as designed.
- The intro card's portrait (196 KB) is requested after the loader, in an idle moment, or sooner when the card is open or the pointer is over it. It used to compete with the first painting at about 490 ms.

### Measured (R37)

Production build, headless Chrome on the build machine at 60 Hz, frame gaps from `requestAnimationFrame` (the same method as `scripts/perf/sample-frames.js`, which also reports the 95th percentile). Every scenario was sampled at three sizes: 1440x900 (dpr 1), 390x844 (dpr 2, touch) and 390x844 with the CPU throttled 4x. The result was the same in all three, and in every scenario, so the table lists each scenario once.

| Scenario | Sizes | Frames | Average | Worst frame | Frames over 20 ms |
| --- | --- | --- | --- | --- | --- |
| Hero idle for 12 s, with a painting change | all three | 720 | 16.67 ms | 16.8 ms | 0 |
| Card open and close | all three | 150 | 16.67 ms | 16.8 ms | 0 |
| Scroll to the blocks | all three | 120 | 16.67 ms | 16.8 ms | 0 |
| Open the reading layer and the shelf entrance | all three | 210 | 16.67 ms | 16.8 ms | 0 |
| Hover along the shelf | all three | 150 | 16.67 ms | 16.8 ms | 0 |
| Open a book | all three | 90 | 16.67 ms | 16.8 ms | 0 |
| Close the book | all three | 90 | 16.67 ms | 16.8 ms | 0 |
| Close reading and open the watching layer | all three | 210 | 16.67 ms | 16.8 ms | 0 |
| Wall drift | all three | 180 | 16.67 ms | 16.8 ms | 0 |
| Hover sweep across the wall | all three | 150 | 16.67 ms | 16.8 ms | 0 |
| Open a video | all three | 90 | 16.67 ms | 16.8 ms | 0 |
| Close the video | all three | 90 | 16.67 ms | 16.8 ms | 0 |

Cold shelf (CPU 4x, deep link `/#reading`): the placeholder is on screen in the frame the layer is ready; the 3D shelf replaces it 67 ms later; the worst frame while it prepares is 33 ms and none is over 50 ms.

Caveat: this is a fast laptop in headless Chrome, so it shows the code does no avoidable work, not that a mid-range Android phone, an iPhone or an integrated-graphics laptop is smooth. Those three checks are Aditya's. `scripts/perf/sample-frames.js` is the snippet to paste into DevTools for them.

Load for `/` on a phone profile (390x844, dpr 2, slow 4G at 1638 kbit/s and 150 ms latency, CPU 4x, cache off). Lighthouse is not installed and may not be added, so these come from `scripts/audit/load-metrics.json` (run through `scripts/audit/cdp.mjs`), not from Lighthouse; treat them as close, not identical, to a Lighthouse mobile run.

| Measure | Before the portrait change (3eaaa28) | After (7780d64) | Note |
| --- | --- | --- | --- |
| First contentful paint | 744 ms | 720 ms | |
| DOMContentLoaded | 728 ms | not recorded | |
| Largest contentful paint | 5.8 s | 5.0 s (4976 ms) | Above the 2.5 s target. The element is the roles line, which the loader reveals as part of its sequence. |
| Cumulative layout shift | 0.006 | 0.004 | |
| Total transfer | 1049 KB in 47 requests | 1027 KB in 47 requests | Varies with the painting chosen for the first visit (one run read 1397 KB, because that painting is 480 KB). |
| Largest files | `aditya.jpg` 196 KB, `three.module.js` 172 KB (requested at 3.35 s, idle time), `destruction-of-pompeii.webp` 128 KB, `isle-of-the-dead.webp` 89 KB | same files | Before, the portrait was requested at 493 ms, before the first painting finished. After, on a 1440x900 desktop load it is first requested at 4858 ms (after the loader) and shows on the intro card when it opens. |

### Device check (audit M-05, for Aditya)

Everything above was measured in headless Chrome on a fast laptop. These three checks need real hardware; write down what feels wrong (stutter, a blank panel, a gesture that does nothing, text too small), with the device and page.

| Device | What to try |
| --- | --- |
| A mid-range Android phone (Chrome) | Home: the loader and hero (paintings change every 10 s, no jank); open and close both cards; reading layer: the shelf drag, flick and tap on a book; watching layer: wall drag and tap on a video; `/work`: the rings turn, tap an item, switch All, Long form, Short form, Clients and scroll a view; `/timeline`: pinch to zoom, drag to pan, tap a square. |
| An iPhone in Safari, portrait and landscape | The same list. Landscape with a card open: the card fills the screen and the dock and cue are hidden. Check the dock clears the home indicator, the frosted dock shows the page through it, the page blur between pages plays (or the page just changes if Safari lacks it), and `/work` and `/timeline` do not scroll the page itself. |
| A laptop with integrated graphics (Chrome or Safari) | Hero and cards; shelf drag, flick and tap; wall drag and tap (watch the frame rate); `/work` rings and the four views; `/timeline` zoom with the mouse wheel and with a two-finger trackpad pinch and scroll. |

---

## Decisions so far

| Decision | Round | Why |
| --- | --- | --- |
| Side panels are floating cards over a blurred hero, reachable only from the hero | 0, 1 | They should feel like one page, not three. |
| Loader plays once per session | 0 | Returning visitors should not wait twice. |
| Painting changes every 15 to 20 s with a liquid-glass sweep | 1 | Asked for directly. |
| Books: option B, the 3D shelf; videos: option B, the wall | 1 | Asked for directly. |
| Two expandable blocks below the hero | 1 | Good UX with live peeks, in-page expansion, Esc, Back and its own link; heavy scenes load only on demand. |
| Logo built from `frag.svg` and `taco.svg`, `#fdfce6`, फ्रैग as outer outline only | 1, 2 | Asked for directly; the mask keeps the designer's original outline exactly. |
| Space Mono for the name and painting caption; no serif in the interface | 2 | Asked for directly. |
| Wall focus moves whole tiles instead of bending pixels | 2 | The lens bent the videos too much; a flat, sharp tile reads as "in focus". |
| Video durations removed everywhere | 1 | Asked for directly. |
| Subscriber counts come from each channel's page header, refreshed by the same sync command as the playlist | 2 | No API key. Reading the first "subscribers" string on the page picks up counts from featured channels, so the parser must read the channel header. |
| Book shadows are per-book soft shadows, not a shadow map | 2 | Smooth with the book's motion and cheaper. |
| Interface copy uses no em dashes; the Ohshin and book notes stay placeholders | 0 | Aditya writes those. |
| Wall keeps a very faint blur around the focused video | 2 | Answered after v3. |
| "Watch" opens YouTube in a new tab | 2 | Answered after v3; nothing from YouTube loads until someone clicks. |
| Public repo is `fragtac0/fragtaco-portfolio` | 2 | Answered after v3. |
| Roles line stays "Creative Editor - Side Quests Maxxer" | 2 | Answered after v3. |
| Intro card is two columns (photo left, words right); stacked on phones | 3 | Asked for directly; phones are too narrow for two columns. |
| Nothing below the hero exists, and the page cannot scroll, until the loader finishes | 3 | Asked for directly. |
| Shelf motion uses springs, and late textures upload outside the entrance | 3 | Smoother start to every move, and no upload stalls mid-animation. |
| The build is executed by Sonnet subagents at high effort, one task at a time, with a review after each | 3 | Asked for directly. |
| Commits use the GitHub no-reply address; the history was rewritten to it before the first push | 3 | Answered after the builder check: the repo is public. |
| Hero paintings use 1600 and 2560 px copies; the name and logo do not wait for the first painting; a tap opens a video on touch | 3 | Builder check: smooth on phones and slow connections; matches v4. |
| Load numbers come from `scripts/audit/load-metrics.json`, not Lighthouse | 5 | Lighthouse is not installed and no dependency may be added. |
| The roles line stays the largest contentful paint on a slow phone | 5 | The loader reveals it by design; earlier would change the loader's look. |
| The intro card's portrait loads after the loader | 5 | It was competing with the first painting on slow networks; it still loads sooner when the card is about to open. |

## Open questions

None open. Asked after v3 and answered on 2026-11-02:

1. **Wall blur:** keep the very faint blur on the videos around the focused one.
2. **Watch button:** opens the video on YouTube in a new tab.
3. **Repo:** the new public repo is `fragtaco-portfolio` under `fragtac0`.
4. **Spelling:** "Creative Editor - Side Quests Maxxer", as written.

## Later, not now

- **Substack articles** on the reading side: a horizontal stack of articles beside the vertical book shelf. Design to come in a later round.

## Build

- R31 structure: tokens and one stylesheet per area, shelf and wall engines split, hooks extracted, orphans removed; no visible change (computed styles identical in 12 states).
- R32 dock and page changes: dock reads home and work, home goes to the hero, a quick blur transition between pages (a plain fade with reduced motion), the dock preloads the other page.
- R33 loader and hero: lighter paintings with WebP and blurred placeholders, the first painting chosen on the server and preloaded, the last painting kept between pages, a new painting every 10 seconds, the name animates from first paint, and the page never stays locked past 6.3 seconds even on a slow connection.
- R34 type and layout (part 1): the home page's text now uses one type scale (12, 13, 15, 18 px and the display sizes) and three text strengths (92, 72, 62%) from `tokens.css`; card paragraphs are 15 px at line height 1.7.
- R34 type and layout (part 2): the card rails read 13 px at rest and the cue and caption disappear while a card is open; the two blocks have equal space above and below (the dock's band counts below) and the mini shelf is centred and spans the block; counts are pluralised; focus rings show for the keyboard only; the credits portrait is a 17 KB JPEG; the "See the reel" pill reads "See the work".
- R35 shelf: the shelf never opens empty (a flat placeholder of the plank and spines shows until the 3D shelf is ready, which now prepares urgently once the layer is open); books drop straight in; the shelf pans with mouse drag, trackpad, shift+wheel and touch, with a flick and a position marker on narrow screens, and opens at its left end on phones; closing fades the scene before the layer shrinks; the header has a dark fade and the Esc chip is hidden on touch devices.
- R36 wall: alternate columns sit further back (smaller, dimmer, slower), the wall leans gently against the pointer or a drag, other videos from the focused video's channel stay bright with a hairline edge and the chip counts them, tiles fade in from the centre as they load, a dark placeholder shows until the wall is ready, the header hides while a video is open, right-clicks no longer open videos, the hint mentions the keyboard, and a lost graphics context falls back to the plain grid.
- R37 close-out: the video sync is hardened (a bad playlist entry or a corrupt file no longer stops it, the write is atomic, only a 404 stores the lower thumbnail); the keyboard and reduced-motion pass (cue and dock rings, the blocks inert behind an open card, focus back where it came from); the dock fits at 320 px; every deferred review note is fixed or closed with a reason; frame timing measured in 12 scenarios at three setups (none over 20 ms) and load measured on a phone profile; the intro card's portrait loads after the loader; the README is rewritten and this folder is indexed.
- R38 work page: the old projects page is gone; /work shows four rings turning slowly around a short intro (tools, long form, short form, clients) on a dark moving glow, and a second dock row switches to long form, short form or clients, where the same items travel out of their ring into a flat, browsable grid (links open in a new tab; clients show their socials). Placeholders stand in for real videos and clients. Screenshots: docs/redesign/screenshots/r38-*.jpg.
- R39 timeline: /timeline, reached from the work page's switcher, shows one square per day since 1 December 2020 (2,172 days today), coloured by role, with a legend of the roles and their day counts; it zooms around the pointer (wheel, pinch, + and -, buttons), pans (drag, arrows, trackpad), shows month names and then day numbers as it zooms, and today's square breathes. Screenshots: docs/redesign/screenshots/r39-*.jpg.
- R38 work page (part 1): `content/site/work.json` with placeholder content and its schema; the old work page and everything only it used are removed; `/work` shows the dark ground and the intro with the dock for now.
- R38 work page (part 3): `/work` has the four rings turning round the intro (tools, long form, short form, clients; alternating directions, items upright, hover or focus pauses only that ring), the two drifting glows under the dot screen and grain, and the 500 ms staggered arrival; reduced motion stands everything still.
- R38 work page (part 4): the dock on `/work` has a second row (all, long form, short form, clients, timeline). Choosing a kind pulls its items out of the rings and lays them flat in a scrolling view (long form in a brick pattern, short form taller covers, clients in a loose honeycomb) with a 600 ms staggered travel; the other rings scale out, the tools become a still row at the top right, and the view is in the address (`?view=long`), so Back works and a link opens it directly. Videos show a caption and dim their neighbours on hover; clients show their socials on hover or focus (first tap on touch).
- R39 timeline (part 2): `/timeline` shows one square for each day since 1 December 2020 on one canvas, coloured by role (the last square is today and reads freelance, with a slow pulse; the first day of each role has a notched corner). It opens zoomed out with every day visible; the wheel or a pinch zooms towards the pointer, drag or two fingers pan, `+`, `-`, `0` and the arrow keys work, and two buttons zoom and fit. Month names and year rules appear at 10 px a square, day numbers at 28 px. Hover, tap or Shift with the arrow keys shows the date and role. The label block (gilt) names the page, the dates, the day count and the way back to work, with each role and its days under it. Reached from the work page's switcher; the dock shows work.
- R39.4 final review fixes: the dock's glass blurs again (the view-transition name moved from the header to the pill), dead code and two dependencies removed, the work tab is `aria-current="true"` on `/timeline`, 700 px is desktop in CSS and JS alike, `/work` has a skip link, tabpanel wiring and a `headers` export; the device checklist above is for Aditya's M-05 check.
- R40.1 assets and installs (round 6): `shaders` 4.0.7 is installed and imported nowhere yet; the ObsidianUI gallery source sits unchanged in `vendor/obsidianui/` (excluded from lint and typecheck); the eight stack icons are in `public/stack/` and listed in `work.json`; `work.json` holds 35 long form and 35 short form placeholders; `docs/redesign/credits.md` and `docs/redesign/shaders-notes.md` are new.
- R40 assets and Mars (round 6, part 1): the `shaders` library is installed, the gallery source is kept as a reference copy, all eight app icons on the work page are the real ones from Wikimedia Commons, 35 long form and 35 short form placeholder videos are in place, and the Olympus Mons tile pyramid (13.7 MB, graded orange, summit crater in the middle) is ready for the map page. Check picture: docs/redesign/screenshots/r40-mars-grade.jpg.
- R41.1 page changes and the lag (round 6): every move between pages, Back and Forward included, goes through one module (`app/lib/page-change.ts`); the router loads the next page's data while the old page stays live and only then starts the transition, so the screen no longer freezes for the network round trip; the full-screen blur is gone (for now a plain 200 ms crossfade; the glass reveal is a later part); the rings, the painting engine and the painting upload start after the change is over, with the last painting already on screen. Measured at 1440 by 900, dpr 2: with the CPU slowed 4 times the worst frame is about 50 to 130 ms (it was 150 to 280 ms), and with no slowdown it is 33 to 67 ms; what is left is the new page being built while the browser holds its picture (see the report).
- R41.2 the work dock's second row (round 6): it no longer arrives oddly during a page change; it is closed in both pictures of the change (so the dock keeps one size and stays still), and opens 140 ms after the change is over, growing in height, width and opacity together over 260 ms (no animation under reduced motion; open at once on a direct visit). Frames: docs/redesign/screenshots/r41-dock-row-*.jpg.
- R42.1 site mood (round 6): warmer, cleaner darks. The grounds are neutral charcoal tokens (`--ground` #0e0e0d, `--surface-1`, `--surface-2`, `--line`, `--accent-soft`, `--glow`) in `tokens.css`; every hard-coded brown-black, brown panel and shadow is replaced; the orange glows (the cards, the blocks, the video detail, the wall's focused tile, the work page's two big drifting glows, the hero's edge glows) are gone or cut to the one 28 px, 18% glow. The paint shader's fallback and the wall's placeholder use the new tokens. Paintings, text strengths and type sizes unchanged. Before and after pairs: `docs/redesign/screenshots/r42-mood-*.jpg`.
- R42.2 liquid-glass page change (round 6): every page change now uses the painting change's look. A radial reveal grows from the control that was clicked (560 ms; Back and Forward from the centre of the screen) and a linear sweep (480 ms, right or left) is ready for the long form and short form tabs; the new page is revealed by a soft mask with a slightly wandering edge, the old picture bends a little at the front as through thick glass (up to 22 px), and a thin glinting cream line with a faint warm edge rides the front. The dock stays still and keeps its blur. The banded bend (level a of the plan) passed the speed check, so it ships: at 1440 by 900, dpr 2, CPU 4 times slower, no frame over 34 ms while the reveal animates, in any kind or direction. Browsers other than Chromium get the reveal and the line without the bend; if the reveal cannot run in some browser, the page changes with the plain crossfade instead. Reduced motion keeps the 120 ms fade.
- R43.1 work addresses (round 6): the work page now has four addresses, `/work` (the rings), `/work/long-form`, `/work/short-form` and `/experience` (still the round 5 timeline for now; `/timeline` and the old `?view=` links redirect), and one dock row of three links, Long form, Short form and My experience, on all of them (pressing the current one goes back to the rings; so do the return mark, Esc and the work tab). Moving between the two walls sweeps sideways, every other move grows from the control. Clients are hidden everywhere (kept in the content file, read by nothing).
- R43.2 the rings, rebuilt wide (round 6): the work page's rings are bigger than the screen on purpose, like the Vitra chairs page: one ring of the real app icons (60 px, a little further from the centre: radius `min(max(190, 0.24 vh), 0.42 vw)`), then up to four rings of videos, long and short form alternating (long, short, long, short; the other order, long, long, short, short, is `RING_ORDER_MODE = "paired"` and is photographed beside it in `docs/redesign/screenshots/r43-rings-*.jpg`), spaced evenly out to a ring at 0.92 of the half-diagonal so the outer rings run through the corners and off the edges. Video tiles are larger (long side about 112 px at 1440 by 900, about 155 at 1920 by 1080) and keep 16 by 9 or 9 by 16. No two items can ever touch, at any size or ring phase: every pair of neighbours on a ring, and every pair of rings, is at least 12 px clear by one rule (`clear()` in `ring-math.ts`). Phones and tablets get fewer rings (2 on a phone, 3 on a tablet, 1 or none on the very smallest screens) rather than overlaps; what does not fit is left out of the rings (it is all on the walls), always the last ones in the file. The eight app icons sit in one common rounded tile.
- R43.3 the work ground (round 6): the work pages' flat background is replaced by a deep, layered one drawn with the `shaders` package (WebGPU): a near-black ground, one large soft pool of cool cream-grey light off centre, one low ember of orange in the lower right corner, the whole picture breathing very slowly (an 80 s cycle, a CSS transform: the shader draws one frame and the GPU then idles) under fine grain, and the site's dots and grain on top. It is dark on purpose (97% of the screen is darker than `#2a2826`, orange about 4%) so thumbnails stay the brightest thing. It lives in the layout, so it runs unbroken across Work, Long form and Short form; My experience keeps the map as its ground. Browsers without WebGPU, reduced motion and save-data get the same picture as a still gradient, and the package is then never downloaded. Pictures: `docs/redesign/screenshots/r43-ground-*.jpg`.
- R43 the work page (round 6, part 4): the work page now has four addresses and one dock row (Long form, Short form, My experience), the rings are rebuilt wide with the real app icons and up to four rings of videos that never touch, the ground is a deep layered shader (a still gradient where WebGPU is missing), and the two walls show every video once, on one canvas, in a fitted grid with small 10 px gaps and the margins kept as small as the heading and the dock allow (each side is the larger of a 4% margin and the heading or dock band plus 12 px, on purpose, not the sum of the two): all 35 on screen at once at 1440 by 900 and on a phone (long form 7 by 5, short form 12 by 3; phone 4 by 9 and 6 by 6), the whole grid drifting a few pixels over 50 seconds, a drag moving it a little and letting it settle back, a light barrel curve, the tile under the pointer growing 4% with its title and year at the lower left. A click, a tap or Enter opens the video in a new tab; arrow keys move a ring. Without WebGL the same links show as a plain grid. Pictures: `docs/redesign/screenshots/r43-wall-*.jpg` (generated placeholder pictures, no real thumbnails).
- R44 the home page (round 6, part 5, Tasks 12 to 16): **The YouTube wall** is flat with a calm drift: the near and far planes and the lean against the pointer are gone, so every tile is one size and one brightness and alternate columns drift in opposite directions at the speed they had before R36 (7 px a second, the odd ones at 0.72 of it backward). It is drawn flat to a texture and shown through a barrel warp that starts at 55% of the half-diagonal and pulls in 2.2% of it at the corners (the pointer is un-warped before it picks a tile). Hover no longer lifts a tile or dims the others: tiles within 220 px of the pointer grow by up to 4% and ease away by up to 4 px, and the focused tile has a faint orange glow (28 px, 16%). Reduced motion keeps the growth, with no easing and no push. A click on a video no longer opens a dark cover: the wall stays drawn, the chosen video travels to the middle, a little above it, at about twice its size (no wider than 52% of the screen, 86% on phones), the other tiles move away (up to 140 px for the nearest, none beyond 60% of the half-diagonal), shrink to 92% and dim to 55%, and the drift stops. Its title, channel, subscribers and a "Watch on YouTube" link stand under it, with the count of other videos from the same channel; tiles that would stand in that text fade out. Open 420 ms, close 320 ms; Esc, the close button or a click outside closes; the arrow keys move the choice to the nearest tile that way. Reduced motion: nothing travels, the video and its text fade. The wall's render target is in whole device pixels, so it stays sharp at 1.25, 1.5 and 2.625 times, and a GPU that cannot render to it sends the wall to its plain grid. **The book shelf** is flat, face on, large and evenly bright: the camera is orthographic, so no side of any book shows, and the 14 books stand in one straight row on one hairline (the cream at the strength of `--line`; the walnut plank, the dark band and the contact shadows are gone, and so is the camera's pull-in). The tallest spine is 78% of the layer's height and the row at most 88% of its width; on a narrow screen the height keeps at least 70% and the row pans sideways, the first and last book stopping 6% in from the edge. The books' feet are at 90% of the height (never closer than 84 px to the bottom, so a small phone keeps its hint clear; the narrow hint is shorter). The row is drawn unlit with no tone mapping, so a spine is exactly the colour it was painted, and the reading layer's ground is plain `--ground`. The row stands under the layer's header: the tallest spine's top is at least 8 px below it (the height rule reads the room between the header and the line; 78% and 70% stay the caps), so a short wide screen such as 844 by 390 no longer runs into the header. Each spine is drawn by code from the book's title and author in one of five styles chosen from the book's id (heavy condensed capitals, classic serif capitals between rules, italic serif title, typewriter, light wide-spaced capitals), reading top to bottom, as large as the spine allows (a long title steps down to 60%, then wraps to two lines). The colours come from the cover (its two main colours, read when the cover arrives; the ink is always at least 4.5:1 on the ground); before the cover arrives the spine uses the book's own colour and then fades over to the cover's (at most three at once; reduced motion changes at once). System fonts only. Each spine is painted at its size on screen times the device pixel ratio (at most 2), and again when the window changes size. A book can have a picture of its real spine: set `spine` in `content/site/books.json` to a path under `public/` (no book does yet). **Opening a book** lifts it straight up by 38% of its height and then turns it to its cover (620 ms, close is the same backwards): the books beside it do not move and dim to 70%, the book is lit softly from the upper left and casts a soft neutral shadow on the ground, and its note stands beside it in a fully solid card (a sheet along the bottom on a phone held upright, with the book shrunk to stay above it and under the header; beside the book, compact, on a landscape phone). The lift never takes the book's top above the header's bottom plus 8 px (the same line the fit keeps the tallest spine under), so the tallest books rise less than 38% (at 1440 by 900 the tallest does not rise, the first rises 152 px), and the book moves sideways only as far as it must to stay inside the screen and clear of its note. The lit look matches the row at rest, so there is no jump at the start of the rise. The open cover is painted about as large as it shows (its size times the pixel ratio, 256 to 1024 px) and drawn without mipmaps, so it is sharp on phones. With reduced motion nothing travels: the cover and the note fade in. The blurred backdrop is gone, the row stays sharp and dims.
- R45 My experience (round 6, part 6, Tasks 17 to 19): `/experience` is the Mars map in place of the timeline (deleted, `/timeline` still redirects). `content/site/experience.json` holds the spec 9.4 words verbatim (and the few words of the controls), the route, the Gazetteer's cliff ring and summit extent, eight places and five facts with their source addresses, all checked by a zod schema; pure, tested modules in `app/components/experience/` do the projection, the route curve and moment positions by date, the view and tile selection, the journey (marker sides, no label on another) and the places. One 2D canvas draws the 512 px WebP tile pyramid in `public/mars/` (overview with the cliff ring at 78% of the smaller side, explore from 2 times, drag, wheel, pinch, double click, `+` `-` `0` Esc, arrows, `[` `]`, three buttons; 700 ms between the two; instant with reduced motion); the picture fades into the ground at its own edges and a screen-fixed edge focus frames it; no canvas or less data gives the level 2 picture as one image with the moments listed beside it. On top: the route (one SVG, 2 px at every zoom, drawn in 1.6 s, the part ahead of the chosen moment dashed, stopping short of the summit and not bending round the craters, which lie inside the stop radius), nine moment markers (a dot with the year, a card (date, title, line) in explore, `<s>` on IIT, a click or `[` `]` flies to it, a sheet above the dock on phones), the ping at "now" (a ring every 2.4 s, still under reduced motion), the Journey and Places switch (eight places with leader lines, Olympus Rupes labelled on the cliff trace), the heading block (two lines and More on phones, R46) and the caption. The heading and caption are a column on one scrim of ground from the left edge on wide screens and 4:3, stacked on phones. Fix rounds R45.1b (moment positions at the end of the route), R45.2b (calm ground, edge darkening, ImageBitmap tiles) and R45.3b (no Places label on a dot, every card shows its date, title and line in explore, clickable cards, the switch under the title on narrow phones). Audits: `scripts/audit/experience.json` (markers clear and in the screen, end is the ping, 2 px line, timings, flights, Places, phone, reduced motion, frame gaps), `experience-fallback.json`, `nav.json`, `dock-row.json`.
- R46 whole-branch review fixes (round 6, Task 20 fix wave, R46.1): the arriving /experience page no longer shows the no-map fallback list during a dock change; no square box round the dock in a change; focus stays in the dock after a keyboard-started change; /experience at 320 by 568 is usable (zoom buttons in a row, the caption reduced to its title until More, the dock row scrolls the current tab into view); the map's drag-from-a-marker click guard is live; a dead YouTube thumbnail no longer keeps the wall redrawing; shelf covers repaint after a big resize or rotation; `page-change.ts`, `paint-engine.ts` and `work.css` are split under about 350 lines; two type sizes became tokens; three wall tidy-ups. Audits: `experience.json` (held changes into the map, 320 by 568), `nav.json` (keyboard cases), `experience-fallback.json`, `dock-row.json`.
- R46.2 comparison page and status (round 6, Task 21): `docs/redesign/compare/index.html` has a Round 6 row (round 5 pictures beside round 6 pictures for the work rings, both walls, the page change frames, the YouTube wall at rest and with a video chosen, the shelf at rest and with a book lifted, and the timeline beside the experience page); pictures with thumbnails or covers are under `compare/local/` and not stored in the repo. The Round 6 final status section below records what shipped, what is not done and what is waiting for Aditya.
- R48 assets and content (round 7, part 1, Tasks 1 and 2): the long form list is the 21 real videos (the 12 listed, then 7 from All Risk is Creative and 2 from The Samder Show), resolved by `yarn sync:work` with yt-dlp; short form keeps 35 placeholders, now drawn locally (`placeholderArt`, no picsum anywhere); the YouTube wall's playlist holds 109 videos again (read with yt-dlp, the old page reader stopped at 100). Mars: `public/mars/relief.webp` (Viking colour mosaic, 2800 by 1820, toned orange, 654 KiB) and `heights.png` (MOLA heights, 1000 by 650) for the new map, rebuilt by `yarn mars` from NASA Trek tiles; the six spine faces load from a second, non-blocking font link.
- R49 bugs (round 7, part 2, Tasks 3 to 5): returning home no longer shows a black frame on the painting (the remembered painting or its blurred placeholder is part of the page the change reveals, and the painting engine stays hidden until it holds a picture, so this holds for any length of change); the painting's words fade out, the painting changes, and the new words fade in only once the new painting is up, the first painting included; a visit that starts elsewhere and goes home by the dock skips the intro rather than playing it from black (ruling R53). Opening or closing either shelf never shows an empty box: a copy of the block grows into the layer and dissolves into the scene's first frame, the scene's last frame shrinks back on close, and a scene that has not drawn 1.5 s after opening gives way to its plain list; the book drop-in is gone (R55) and so is the hint line at the foot of both shelves. The dock's highlight slides between tabs on one ease with no bounce (the old shared-layout spring moved in screen coordinates while the home dock rose), and the tab of the page that is open does nothing.
- R50 what every page shares (round 7, part 3, Tasks 6 to 8): every page change is one slow radial reveal from the centre of the screen, 3.5 s on the painting's ease, with the wandering edge, the bright line and the bend kept; a press or key during a change finishes it at once without activating what is under it, and Back or Forward during a change lands on the right page with no second reveal (rulings R58 to R63; the glass gate still passes at 3.5 s). The work pages and the section under the home painting sit on the Eclipse ground (WebGL, about 30 frames a second, a still picture first and for reduced motion or no WebGL, stopped when hidden, covered or changing; placements 0, 1, 3 and 2; the `shaders` package and the old ground are gone). The About and Credits tabs are orange gradients with white text (4.63 to 1), a glow and a drop shadow; their panels slide in and out over 700 ms; the painting fades into the section below with no line.
- R51 portfolio and walls (round 7, part 4, Tasks 9 and 10): the work page reads "My portfolio" (the dock tab stays "work"); the eight app icons sit in opaque glass tiles; the rings show the real long form thumbnails and local placeholder art for short form (a missing YouTube picture falls back to the art), and they are already in the arriving page during the reveal (R60, R72). The two walls have no warp: one flat grid with the largest tile that keeps every video on screen, 8 px gaps, a short last row centred (R73); the tiles come in from the centre outward after the reveal settles (R75), always over their own art so no tile is ever an empty box; a slow or missing engine leaves the plain links on screen (R74, R77). The rings mark is replaced by a Back pill shared with the shelves' Close button.
- R52 the shelves (round 7, part 5, Tasks 11 to 15): the YouTube wall is a finite block of small tiles (about half round 6's width, never under 96 px) in one fixed shuffled order, floating a few pixels at rest, panned as before and stopping softly before its edge reaches the middle third (R78 to R83); a click moves the camera so the chosen video comes to the middle and grows to round 6's tile size while the others push away, closing returns the camera, the arrow keys move it along, and reduced motion fades the choice in over the wall (R84 to R86). The wall's edges darken on all sides and blur, fringe and bend toward the corners, zero in the middle; both shelves have a calm heading strip with the title largest and the count quiet, and one small glass pill serves Close, Back and the video's close (R87, R88). The fourteen designed spines from the preview are painted on the 3D books and the home block's small shelf, after their faces load (at most about 1 s on opening) and again when a face arrives late; every face of a book takes its series cloth (R89 to R93). The books stand on a rock ledge of ten lines with a faint dot field behind them, held still under reduced motion (R94, R95).
- R53 my experience (round 7, part 6, Tasks 16 to 19): /experience is the new Mars map ported from the ninth preview. The overview shows the toned Viking picture of Olympus Mons under a chart (a grid, 150 and 300 km rings, the summit mark) and its frame (corner marks, readout, north, degrees, scale bar), with the title in capitals, a one-line description and the caption; My climb tilts the camera over a contour map drawn from the MOLA heights, the grid runs over the mountain, and the trail climbs it with nine milestones as Phosphor beads, a radar on the current one and a glass card that never covers the beads and never changes its words while shown. One eased move carries the change (3.6 s in, 3.2 s out; a crossfade under reduced motion); the camera follows a spring and a dead zone; on phones the overview fits the whole trail clear of the words and the dock, and a tap on a bead's centre always opens that bead. The round 6 tile pyramid, its engine and the Places view are deleted; the phone's first load is 658 KB (round 6: 771) and the desktop's 966 KB (round 6: 2440) (rulings R96 to R108).
- R54 the page change and the portfolio (round 7 follow-ups, part 1, Tasks 22 and 23): every page change is now 2.5 s with the tenth preview's wide, refracted edge: a 15% soft band the same width all the way, a wander of 12% of the front's radius in five or six turning lobes, a three-colour bend of 5.7% of the height (at most 64 px) on each picture, an additive cream glow and a slight shade, starting from the first frames with no hidden lead-in and damped at the screen's edges (rulings R109 to R114). The portfolio page's thumbnails are larger (200 px long side at 1440 by 900, icons 76 px), the rings are re-solved by the share of the screen that shows tiles (0.279 at 1440 by 900, up from 0.151), they stop short of the dock behind a soft keep-out, phones keep one ring of large tiles, and no screen size shows less than before (R117 to R122).
- R55 the home page's live boxes (round 7 follow-ups, part 2, Tasks 24 to 26 and 30): the two home boxes (the book shelf and the YouTube wall) now hold their live 3D scene, drawn small in the box, and opening is one move: the scene grows from its box to the window over 1 s with its corners going square, the home page sinks and dims behind it, the chrome arrives late, and closing returns into the box, with no swap, no fade over the scene and no empty box (reduced motion dips through dark). The scenes are made ahead and off screen so scrolling to a box has no frame over 34 ms outside the hero's own painting change, a live visitor loads none of the flat previews' thumbnails (0 requests, 16 without WebGL), and the home page's load is lighter than before (48 requests against 60 on the phone). The reading box shows every book and the ledge whole, as large as fits and never larger than the open page draws them, with the tallest book 7% below the top (rulings RB1 to RB12; owner device checks: a slower phone's first box arrival, the landscape phone's row and the dock pill over the box at 844 by 390).
- R56 the change's cost and the finished arrival (round 7, Tasks 27 to 29 and 31): the page change's bend uses one map picture per filter, half strength on the arriving page, a warm-up after load and a guard that drops the bend when frames run slow, so the change costs about a third of R54's on the compositor threads with the same look (ruling R114 aside); the reveal is held, at most 500 ms, until the arriving page reports it is finished, late parts fade in over 200 ms, resting motion eases in, the wall's drift starts where its links were, and the dock's second row keeps its state through a change. The change is now 2.25 s. The portfolio's thumbnails pass under the dock's glass (no cut-out; the dock a little denser, 0.61, and without its drop shadow so every label keeps 4.5 to 1, R123, R124), and a focused tile is turned clear of the dock. On My experience the title sits left of the mountain and the Olympus Mons block right, on the summit's row, the words arrive as the change completes and the trail traces itself after it.
- R57 whole-branch review and write-up (round 7, Tasks 20 and 21): the review of the whole round 7 branch found one Important issue (the plain grid in an opened home box started under the heading) and nine minors, all fixed in R57.1 and re-reviewed; the comparison page has a Round 7 row (round 6 beside round 7 for the page change with its cost numbers, the grounds, the tabs and edge, the rings and the dock, both walls, the YouTube wall, the shelf, the box opening, the reading box and My experience), and the Round 7: final status section at the end of this file records what shipped, what was skipped or failed and why, every ruling and the list for Aditya to check.
- R58 the page change's edge look (round 7, Task 32): the bend is the hero painting's liquid at 150% on both pages, in place of R54's and R56's radial lens: the push is the gradient of the hero's noise (a new `glass-noise.ts`), strongest at the front with a wake behind it, red pushed 1.4 times and blue 1/1.4 times as far as green, a peak of 8.55% of the viewport's height up to 96 px, and the arriving page pushed whole, not by half. The noise is not baked in the bend's tiles: the picture that damps the push at the screen's edges now carries the noise's direction, fixed on the screen, and each tile holds only the push's strength, so nothing slides when the tile changes (the review's finding, ruling R129); the early tiles are 0.025 apart; the cost gate, the page change gates and the glass audits are re-run beside the lens build. Commits R58.1 to R58.4; details in the changes list and `docs/redesign/compare/round7/r58-*`.
- R59 the modern web pass (Tasks 33 to 36, branch `r7/r59-web-pass`): R59.1 measures every page first (`web-vitals.mjs`, `baseline.json`) and serves the eleven font families from the site itself (Fontsource, no request to Google's font servers); R59.2 sends the full security header set on every response, an enforced content policy with a nonce made per response, Trusted Types in report-only form, a logging endpoint for violations (`/api/csp-report`), a counter that refuses other sites' requests, tightened links and picture requests and dependency patches (274 advisory paths down to 60), proved clean by `security.mjs` over every page and change; R59.3 gives the pictures of `public/` a day's cache (second-visit requests to the server 3 to 12 down to 1 to 4 per page) and records what was tried and taken out; R59.4 changes no code the site ships (the one deferred promise was turned into `Promise.withResolvers()`, reviewed and put back, R151), moves the TypeScript library level to ES2024 (type checking only), keeps `engines.node` at 22 and writes the sweep of four guides with every decision (R59.4b, R59.4d). Reports: `security-audit-2026-11.md`, `performance-2026-11.md`, `modernize-2026-11.md`; records in `compare/web-pass/`. Closing summary: [The modern web pass: final status](#the-modern-web-pass-final-status-18-november-2026).

## Round 5: final status (11 November 2026)

- Built: R31 to R39 (polish pass of the home page, the new work page, the timeline page), Tasks 0 to 25 of the plan, each reviewed by Opus, then one whole-branch review and one fix wave (the dock's glass blur, lost since R32, is back).
- Pull requests, stacked, to merge in order: #7 R30, #8 R31, #9 R32, #10 R33, #11 R34, #12 R35, #13 R36, #14 R37, #15 R38, #16 R39.
- Preview (Vercel, behind Vercel sign-in): the newest preview deployment of the `fragtaco-portfolio` project in the Vercel dashboard (its address is kept out of this file because it contains the account name). The public link https://fragtaco-portfolio.vercel.app still shows the old version; nothing was deployed to production.
- Comparison page: `docs/redesign/compare/index.html` (open from disk; rows marked "not stored in the repo" need the local images in `compare/local/`).
- Measured: see the measured table above (every scenario 0 frames over 20 ms in headless Chrome; LCP 5.0 s on the slow 4G phone profile because the loader reveals the roles line by design).
- Waiting for Aditya: the device checks in the table above; real videos, covers, clients and the intro line in `content/site/work.json`; the role dates in `content/site/timeline.json`; whether a Mac mouse wheel should zoom the timeline; the variations in spec section 8.

## Round 6: feedback on the built preview (2026-11-11)

Given after looking at the local preview of the round 5 build. Design outline: [2026-11-11-round6-design.md](../superpowers/specs/2026-11-11-round6-design.md). Build plan: [2026-11-11-round6.md](../superpowers/plans/2026-11-11-round6.md).

**Asked for**

Order of work: get every asset and install first, then fix the bugs, then build the features. Fable analyses, asks and plans; Sonnet builds; Opus oversees.

Work page
- The stack marks become the real app icons, and sit a little further from the centre. Every radius grows.
- Everything should overflow the screen like the Vitra chairs page, so the amount of work feels massive. More videos, wider, two layers each of long form and short form, larger thumbnails. Try alternating layers against two and two.
- Remove the clients panel and hide clients on the whole site for now. The focus is long form and short form.
- The background looks bad: either flat or with real depth. Install the `shaders` library and find something better with the design skills.
- The bottom row reads Long form, Short form, My experience. No All tab, no Clients tab.
- On the long form and short form views the stack icons at the top right go. Something useful takes that corner.
- Each video wall becomes the ObsidianUI art gallery component: far smaller margins, a very slow movement, a scale small enough that every video is on screen. Not endless like the YouTube wall. Long form the same with its own scale.
- Moving between long form and short form does not go back through the rings. A glass change, or the old videos leave and the new ones scale in.
- The switcher row appears oddly; it should arrive on a slight delay.
- On a phone and on a tablet the ring items overlap with no pattern.

Page changes
- Home to work is buggy and laggy.
- Every page change (home, work, experience and between them) uses the same liquid-glass refraction as the paintings. Find the right use of a radial and a linear reveal.

My experience (replaces the timeline)
- Remove the day grid. Show Olympus Mons on Mars from straight above, peak in the centre, in high resolution, 2D throughout.
- Trace a line toward the mountain that marks the main moments: part-time short form editor (Feb 2021), graduated and full time (Jun 2021), social media manager (Jan 2022), started making YouTube videos and Reels (Sep 2022), content head and producer (Jan 2023, find a better title), interviewed the German embassy's spokesperson at the embassy (Jun 2024), quit and went freelance full time (Dec 2025). Better words for all of it.
- "Now" is a repeating radar ping.
- Two zoom states: zoomed out with the whole mountain and small markers; zoomed in, moving around like Google Earth.
- A separate layer can point out places on and around the mountain.
- Zoomed out: "My experience" at the top left with a short description of the path from engineer to editor to content producer to full-time freelancer, and the mountain's name with the tallest-peak fact, like the painting captions.
- Sent while the plan was being written: use a good orange picture of the mountain, not a brown one, so it belongs on the site; add an elliptical blur on all the edges so the eye stays on the middle.
- The point of the page: a lot of interests, a jack of all trades.

YouTube wall
- The glow is too much. Tone it down; balance.
- A subtle fish-eye warp at the borders.
- No more lifting on hover. A large wall, a very small proximity effect on hover, and only on click does the chosen video take the centre with its title, subscribers and the rest below while the others move apart (reference: a museum collection wall).

Book shelf
- Keep the 3D books but lay the spines out flat, face on, large (reference: a row of scanned spines). On click the book lifts up, not out, and shows its cover as a 3D object.
- Real spine pictures would be best. Brighter, less contrasty lighting; it should feel like a nice space.

Whole site
- Dark and orange is right, but it must not feel sad, depressing or over-saturated. Keep the contrast; fix the overall feel.

**Answers to questions (2026-11-11)**

| Question | Answer |
| --- | --- |
| Which apps get real icons | The 8 already shown: Premiere Pro, After Effects, Final Cut Pro, Blender, Photoshop, Illustrator, Figma, Lightroom |
| Real videos or placeholders | Placeholders, 30 to 40 of each kind (60 was too many) |
| Top-right corner on the video walls | A return mark that goes back to the rings |
| Background | Deep and layered |
| Where "now" sits | Part-way up, still climbing |
| Route shape | Follows the terrain; it must not reach the peak ("I am still early in my career") |
| Names in the copy | First company was Bharat in Germany; left in Dec 2025 to freelance |
| Where the story starts | 2017: IIT (crossed out), started engineering at VESIT, Mumbai |
| Wall depth | One flat plane; the two depth planes and the lean from round 5 go |
| Book spines | Designed spines for now; photos can replace them later, one image per book |
| Site mood | Warmer, cleaner darks: neutral warm charcoal grounds, cream carries the light, orange only for accents, glows cut back |
| Review step | Plan, then build straight away |
| Company name | "Bharat in Germany" is confirmed, as written in the experience words |
| Wording of the moments | Will be revised later; build with the words in the design outline, all kept in `content/site/experience.json` so a later edit touches only that file |
| App icons | Real icons for as many of the 8 as possible: the vendor's product page, press or brand kit, its App Store or Mac App Store listing artwork, or Wikimedia Commons all count; never redrawn by hand; the two-letter mark only when none of those gives a usable file |

**My calls (say if any is wrong)**

- Long form and short form become their own addresses (`/work/long-form`, `/work/short-form`) and the timeline becomes `/experience`, so one glass page change covers every move. `/timeline` redirects.
- Radial reveal (from the control that was clicked) for moves between sections; linear sweep for the move between long form and short form.
- The ring overlap on phones and tablets is fixed by the ring rebuild, not by a patch to the old layout: items keep a fixed clearance at every width and the outer rings run off the screen.
- At laptop sizes the ring thumbnails grow only a little (about 100 to 115 px wide at 1440 by 900), because 70 upright videos that never overlap need the room. They grow with the screen. The walls show every video.
- Alternating layers (long, short, long, short) ship; the two-and-two order is one constant away and both are photographed for comparison.
- Spines may use serif and script type: they are book art, not interface.
- Real app icons come from the vendor or Wikimedia Commons with the source recorded. Any icon that cannot be sourced that way keeps its two-letter mark and is listed.
- "Bharat in Germany" is read as the company's name for all roles from Feb 2021 to Dec 2025.
- The `shaders` background needs WebGPU; other browsers get a still gradient.

## Round 6: final status (13 November 2026)

Round 6 is built and reviewed. This section is the summary for someone who has not followed the build. It was written before the round 7 feedback below is acted on, so nothing here answers that feedback.

**Where it is**

- Preview (Vercel, behind Vercel sign-in): the newest preview deployment of the `fragtaco-portfolio` project in the Vercel dashboard (its address is kept out of this file because it contains the account name). It is a preview deployment, not production. The public link https://fragtaco-portfolio.vercel.app still shows the old version (checked: `/experience` does not exist there); nothing was deployed to production and nothing was merged.
- Pull requests, stacked, to merge in order on top of #16 (round 5): #17 R40 (assets and Mars), #18 R41 (bugs), #19 R42 (mood and glass), #20 R43 (work page), #21 R44 (home: wall and shelf), #22 R45 (My experience). The R46 fixes sit on the top branch, `r6/r45-experience` (pushed); this write-up and the comparison page (R46.2) are committed there but not pushed yet.
- Comparison page: `docs/redesign/compare/index.html`, the Round 6 row at the bottom (round 5 beside round 6). Rows marked "not stored in the repo" need the local pictures in `compare/local/`.
- Every task was reviewed by Opus, then one whole-branch review and one fix wave (R46.1). The re-review found no Critical or Important issue left. All audits in `scripts/audit/` pass on the production build.

**What shipped, by part**

- R40 assets and Mars: the `shaders` package, the ObsidianUI gallery source kept as a reference copy in `vendor/obsidianui/`, the eight real app icons (Wikimedia Commons, sources in `credits.md`), 35 long form and 35 short form placeholder videos, and the Olympus Mons tile pyramid (13.7 MB, graded orange) for the map.
- R41 bugs: every page change goes through one module and the router loads the next page's data before the change starts, which removes the freeze while the network answered (the lag you saw). The work dock's second row arrives quietly after the change.
- R42 mood and glass: warmer, cleaner darks as tokens, glows cut back to one small one. Every page change is now the liquid glass reveal from the clicked control (a sideways sweep between long form and short form), reduced motion keeps a short fade.
- R43 work page: four addresses (`/work`, `/work/long-form`, `/work/short-form`, `/experience`) and one dock row, the rings rebuilt wide so they run off the screen with the real app icons and up to four rings of videos that never touch, the layered shader ground (a still gradient where WebGPU is missing), and both walls showing every video once with small gaps and margins. Clients are hidden everywhere (kept in the content file).
- R44 home: the YouTube wall is flat with a calm drift and a light curve, and a chosen video travels to the middle while the others step back. The book shelf is flat, face on and large, with spines drawn by code in five styles from each book's colours, and a book lifts and turns to its cover beside a solid note card.
- R45 My experience: `/experience` is a map of Olympus Mons with the route climbing it, nine moment markers, cards in explore, a Journey and Places switch, a ping at "now", the heading and caption. The timeline page is gone; `/timeline` redirects. Every word is in `content/site/experience.json`.
- R46 whole-branch review fixes: no no-map list flashing during a change into the map, no square box round the dock in a change, focus stays in the dock after a keyboard change, the map works at 320 by 568, a dead YouTube thumbnail no longer keeps the wall redrawing, shelf covers repaint after a big resize, three files split under about 350 lines, two type sizes became tokens.

**The glass level that passed the gate**

Level (a), the banded bend, ships (ruling R33). Measured on the production build at 1440 by 900, dpr 2, CPU 4 times slower: 21 changes, every animating frame 16.7 to 16.8 ms except two single 33.3 ms frames (the base shows the same). The first frame after a change starts (the commit frame) is not counted (ruling R31: the browser holds the old picture while the new page is built; measured about 67 ms to work and 120 ms to home at 4 times slower, 33 to 50 ms with no slowdown). The bend itself only runs in Chromium. Other browsers get level (c): the reveal, the wandering edge and the glinting line without the bend, or the plain crossfade if the reveal cannot start.

**Not sourced or not done**

- Real content is still placeholder: the 70 videos, the clients, the book spine photos (the `spine` field is ready, no book uses it), and the video publish dates (the `published` field exists, unfilled).
- All eight app icons were sourced, none missing. Two are weaker: the Illustrator icon is an older design than the other Adobe icons, and the Final Cut Pro icon is a 240 px PNG with square corners that may be the pre 2026 look.
- Safari, Firefox and an iPhone have never been seen running the glass reveal, the WebGPU ground, the wall or the shelf. Only headless Chrome was used.
- The route on the map stops short of the summit and bends round lower features, so it does not pass the two named craters (ruling R42); Pangboche and Karzok are Places.
- Parked at the end of the review (ruling R50, no second fix wave): the dock's drop shadow is cut during a change, the dock's preload fires on focus after a mouse change, `/experience` at 360 by 640 is still crowded (three year pills under the caption; the fix is a short-screen condition in `map-tiny.css`), and Back and Forward still drop focus to the page body.
- Other small leftovers: hover on a compact map card spreads over its neighbours, and card heights are estimated from character counts.
- Round 7 feedback (below) is not built.

**For Aditya to confirm or supply**

From the design outline (section 12):

- "Bharat in Germany" as the company name, and the wording of every moment (all in `content/site/experience.json`).
- Real videos (links), real spine photos, real clients when they return.
- Any app icon that could not be sourced (none this round; see the two weaker ones above).
- The ring order, alternating or paired, from the two photographs `r43-rings-alternating.jpg` and `r43-rings-paired.jpg`.
- Real device checks: Safari, an iPhone, a tablet. Look especially at the glass change, the work ground, the walls and the shelf, and at how heavy the rings feel on a real phone (about 78 shadowed layers, not measured on a phone).

Taste calls made along the way, which are yours to overrule (the ruling in brackets):

- The commit frame of a page change is not held to the 34 ms limit (R31) and the bend is Chromium only (R33).
- Small landscape phones show few or no video tiles in the rings (R34); the walls hold every video.
- Wall margins are as small as the heading and dock allow, a little closer to them than the outline's sum (R36); a chosen video pushes its neighbours about 61 px, not up to 140 (R37).
- The shelf's floor on narrow screens is 70% of the layer, not 56% (R38); long spine titles step down to 60% then wrap (R39); four spines the same colour as the ground get a thin light edge (R40); the tallest book at a short screen only turns and does not rise (R41); a lifted book is small at 844 by 390; the cover colour picker favours black.
- The map caption keeps the outline's words, but "tallest mountain" and the 27 km versus 40 km or more height need your word (R44). Olympus Rupes is labelled on the cliff trace (R43). In explore every card shows its line, so it is busier (R47). The route draws with a one-off dash animation, an exception to the animate-only list (R48). Places shows a name and one line, which may be dense (R49). On phones the heading is two lines with a More button (R46).
- The warm darks are at the neutral edge of "warm" and the rails and hero cue are quiet; say if you want either stronger.

## Round 7: feedback on the round 6 build (2026-11-12)

Given after looking at the local build of round 6 (parts R40 to R45). Seven pictures came with it: the dark About tab, Omar's scanned book spines, an orange contour map of Mars, two tilted map screens with glass cards, the hard lower edge of the painting, and the shelf heading over thumbnails. They are third-party pictures, so they stay out of the repo (`docs/redesign/compare/local/`). Two screen recordings (the wall glitch and a reference grid) could not be read and were asked for again.

**Asked for**

Process: ask questions properly, improve the taste and the references, report back before starting. Show a quick HTML preview with several variations of the map before committing to one. Document everything in git.

Video walls (long form and short form)
- Something appears wrongly every time the page opens. If the warp causes it, the warp goes; the frames get bigger so the wall reads as a wall. The ObsidianUI reference was not followed closely enough.
- The walls should arrive like the reference grid in the recording.
- Clicking the tab that is already open must not go back to the portfolio page.
- The "rings" button goes. A go-back button like the shelves have takes its place.

Page changes
- The change on the work pages is too fast and in step with nothing. It should be slow and easy, a little slower than the painting change, and the same everywhere: home, portfolio, long form, short form, my experience, and every combination.
- Going back to home from work shows a black frame on the painting.
- The dock bounces when Home is clicked and does not on Work. No bounce at all; the highlight box slides.

Home
- The painting's text appears before the next painting. It should fade out, then fade in once the new painting is up.
- About and Credits lost their glow and shadow. They become an orange gradient with white text, with glow and shadow back, and their panels come in slower with an ease in and out.
- The painting ends abruptly at its lower edge. A fading gradient or something better.
- The ground behind the two shelves is flat. A slowly moving gradient.
- The small shelf preview still shows the old books.

Shelves
- Opening or closing either shelf blanks the whole box first. It reads as a glitch.
- The line of text at the bottom of both shelves goes.
- The headings on both shelves are hard to read. Better layout and type sizes, with a ground that keeps them legible.
- Spines: Omar's scanned spines look real and far better. Aditya offered to source real spines.
- YouTube wall: the playlist now has 109 videos. Shuffle them, make the thumbnails smaller, and make the wall finite. A click moves the camera to the video (the video does not travel to the centre), the video grows to about today's size and the rest push away.
- YouTube wall edges: blur, fish-eye and a colour fringe at the corners, with a dark fade on all four sides, enough for the text and the Esc button to read well.

Portfolio page
- The title "Work" becomes "My portfolio".
- The app icons get a solid glass look, not see-through.
- The background is very bad. Each page (portfolio, long form, short form) gets its own ground; not the same gradient everywhere.

My experience
- The map looks ugly and the overview has far too much text: only the mountain's name and the tallest-mountain line. The map fills the whole page in the overview.
- The Mars picture should be calm and toned down like the contour reference, not bright or saturated.
- The lines and the way things appear are disliked. The interface should take from the glass references: quiet, drawing more attention than the map.
- Better labels for Journey and Places. Places appear one at a time, traced, boxed and captioned, teaching each one. Choosing Journey or Places removes the "My experience" text.
- A different idea or location is allowed if Mars does not carry it.

Content
- Long form: 12 video links and every long form video on two channels (AllRiskIsCreative9 has 7, TheSamderShow has 2), 21 in all.

**Answers to my questions**

| Question | Answer |
|---|---|
| Which rings go | Only the "rings" button on the two walls. The rotating rings on the portfolio page stay |
| Size of the YouTube wall | Still moved with the mouse, with smaller thumbnails; finite |
| Short form wall for now | Placeholders until links arrive |
| Real spines | Find real spine pictures online |
| Where "My portfolio" appears | The page title only; the dock tab stays "work" |
| Map view | Explore both flat and tilted |
| Location | Mars done better, plus one idea that is not Mars |
| What the preview covers | Map variations, backgrounds, the page change, a spine sample |

**My calls (say if any is wrong)**

- The preview page is a throwaway for choosing a direction. Nothing in it ships as it is.
- Reference pictures, YouTube thumbnails, book covers and any spine picture found online stay in the git-ignored local folder until the rights question for spines is settled.
- Round 6 finishes its last review step first; round 7 is built on top of it.

**Preview page for choosing directions (2026-11-13)**

`docs/redesign/round7-preview/index.html` is a throwaway page, served locally from `docs/redesign` (for example `python3 -m http.server 5190`, then `/round7-preview/`). It holds:

1. The Olympus Mons map in four looks (ember contour, night contour, toned relief, relief with contour lines), each flat or tilted, with a glass interface, a three-way switch (Overview, My climb, The mountain), moments as stops on a road that is solid behind and dashed ahead, and places taught one at a time with a traced outline and a card. The contour lines are drawn in the browser from NASA's MOLA elevation picture; the relief is the Viking colour mosaic. Both are public domain and sit in `round7-preview/assets/`.
2. An idea that is not Mars: a line map where every craft is a line and the moments are stations.
3. Moving grounds, two options each for the portfolio page, the long form wall, the short form wall and the home shelves.
4. The painting's reveal between two page pictures at five speeds (the painting takes 2.8 s; page changes take 0.56 s today).
5. A row for real spine pictures, filled from the git-ignored local folder.

**Feedback on the first preview (2026-11-13)**

- Map, overview: the look of A (ember) but as a real picture, orange and toned down, with no contour lines. The road stays but thinner. The milestone marks are too flat.
- Map, My climb: a real transition from the flat top-down picture to a tilted night contour. Lines crisp. The contour lines are raised by height, as in the reference of a mountain built from stacked lines, to give the mountain's scale. Depth blur and a closer zoom. No "1 / 9" stepper: the milestones themselves are clickable.
- Map, The mountain: the orange toned picture, flat, no tilt. A Next button, not "1 / 6". Better information on each place, with the expeditions that have studied the mountain.
- The line map idea is rejected.
- Backgrounds: none liked. A second set in the manner of the reference: near-black with a soft orange glow and heavy film grain.
- Page change: 3.5 seconds, radial from the centre of the screen, not from the dock tab.
- Spines: finding real ones online failed (1 of 14). Draw them, designed in the manner of Stripe Press, and show them.
- One more preview before anything is built.

Second preview: `docs/redesign/round7-preview-2/index.html` (same local server, `/round7-preview-2/`).

**Feedback on the second preview (2026-11-13)**

- The map is far better. Keep this direction.
- Overview to My climb: the camera lifts and then drops; the move is not smooth.
- The far edge of the tilted view looks wrong. The ground should run on past the edges and blur out very slowly.
- The contour rise is very good, but "now" sits too high up the mountain. A gentler climb: the road takes a loop round the mountain and the camera moves round it in 3D, in My climb only.
- The glass cards are too big: about 75% of their size.
- The pin feet do not sit on the road line.
- "21, 22, 23" on the milestones is a poor label: icons or pictures instead.
- The mountain: the highlight circles are generic and odd; something else. Show a much larger piece of the satellite picture and make it about Mars: start close with two or three things, then pull out to a bird's-eye view.
- Backgrounds: Eclipse is the one. It should move, with a very subtle noise gradient.
- Page change: 3.5 seconds, radial from the centre. Settled.
- Spines: much better. Improve the shelf and the placement, with something that suits the theme or relates to Mars.
- Another preview.

Third preview: `docs/redesign/round7-preview-3/index.html` (same local server, `/round7-preview-3/`). The flat picture now follows the camera in 3D, so the change into My climb is a single move; the road is a loop of one and a third turns; the height picture covers 64 by 41.6 degrees so the ground runs past the edges; the tour ends on a 154 by 100 degree picture of Mars (Viking mosaic, public domain).

**Feedback on the third preview (2026-11-13)**

- Map: go back to the first trail, with its top and the other milestones a little lower. The loop round the mountain is rejected. The camera glitches.
- Hide The mountain for now. Two states only: Overview and My climb.
- Background: slow movement is right, but it needs grain for texture.
- Shelf: the original single row, on the new shelves.

Fourth preview: `docs/redesign/round7-preview-4/index.html`. The trail is the first one with each point pushed away from the summit (the last by 40%). The very large Mars picture and the mask on the terrain canvas are gone, as the likeliest causes of the glitch. Measured in the Browser pane at 848 px wide, device pixel ratio 2: the move into My climb ran 505 frames in 4.2 s with the longest frame 9 ms, and the camera's height and position never reversed.

**Feedback on the fourth preview (2026-11-13)**

- The card covers other things on the map.
- No line of help text under the map.
- The camera snaps where it should ease, and it does not need to move for every milestone: only when milestones are far apart.
- The grain on the background cannot be seen the way it can in the reference.
- The ledge of rock layers is the shelf. No gradient ground behind either shelf.

Fifth preview: `docs/redesign/round7-preview-5/index.html`. The camera stays put while the chosen milestone is inside a comfortable part of the view and otherwise glides on a critically damped spring; the card takes whichever of five places round its milestone covers the fewest others, and fades any it still covers; the grain is coarse (1.5 to 3 px specks), strong and still. Decided for the build: the rock ledge under the books, and no Eclipse ground behind the book shelf or the YouTube shelf.

**Feedback on the fifth preview (2026-11-13)**

- Something is wrong with how the text appears in the cards (shown in a recording that could not be read).
- The picture is cut off at one edge and a black bar shows. A slight zoom in.
- Maps in the references feel finished because of a grid and a few small marks in the corners and at chosen places. Try that: a grid that does not distract, good dotted lines, plain lines and small shapes, without overdoing it. Not the photo tiles of the reference.
- The soft blur toward the corners and edges of the Mars map should be there, very subtle.
- Background: far too much grain. Very, very subtle.
- Shelves: no gradient, but not empty either. Something that is there.

Sixth preview: `docs/redesign/round7-preview-6/index.html`. The overview is zoomed to 1.1 so the picture always covers the frame (the bar came from the view sitting 30 map units left of centre at a zoom of exactly 1). The chart layer: a 5 degree grid with dotted 2.5 degree steps, crosses where the 5 degree lines meet, dotted rings 150 and 300 km from the summit, a triangle on the summit, north, degree labels, a 200 km scale bar, four corner marks, two edge squares and a position readout that follows the chosen milestone. Cards now fade out completely before their words and place change. Grain is a fifth of the last preview. Three still grounds for the shelves: the mountain in contour lines, the chart grid, a field of dots.

**Feedback on the sixth preview (2026-11-13)**

- The grid is too big and too visible. Keep it, but smaller and fainter, and it should fade out with the map through the tilt.
- Grain: "Barely" is the one.
- Shelf ground: the field of dots, much smaller, moving, barely visible.

Seventh preview: `docs/redesign/round7-preview-7/index.html`. Grid lines every 2.5 degrees at 4% and 7% (crosses every 5 degrees at 26%), fading on the same curve as the picture. Grain at 0.1. Dots every 7 px, 0.8 to 1.7 px across, 2% to 10% strong, with a slow swell.

**Feedback on the seventh preview (2026-11-13)**

- "My experience" and "Olympus Mons" in capitals.
- The grid is needed in My climb too: faded, and following the same map.

Eighth preview: `docs/redesign/round7-preview-8/index.html`. Both titles are set in capitals. The grid is now a set of point rows that take the height of the ground under them, so in the overview it is the same flat grid and in My climb it runs up and over the mountain. Over the dark ground its ink is raised (lines to about 10% and 18%, crosses to 42%) so it reads as the same faint grid. Measured in the pane: 541 frames in 4.5 s through the change, longest frame 11 ms.

**Feedback on the eighth preview (2026-11-13)**

- The colours of the words should show their order of importance. The Olympus Mons block is too big.
- "My experience" is the biggest, with a small description under it. "Olympus Mons" and the rest are smaller.

Ninth preview: `docs/redesign/round7-preview-9/index.html`. Title 34 to 64 px in full cream; description 12.5 px at 70%; the name of the mountain 13 px, letter-spaced, in warm light orange (#ffc9a3); its line 11 px at 56%.

### Feedback during the round 7 build (2026-11-14)

Given while the build was at task 10 of 21, after Aditya looked at the build running on his machine. To be done after the tasks already planned, as extra tasks of round 7.

**What he asked**

1. The shelf and wall opening on the home page is still bad: "we see a preview of the wall but that fades away into something else. It still looks jarring." From the click to the open page it has to be seamless. His idea: load the page inside the box on the home page itself and expand that to full screen. He wants a preview first.
2. The page change: 2.5 s (it was 3.5 s). The travelling edge should be wider and refracted. "The one in preview and the one on the screen right now is very different so fix that." At the moment "it just feels like a weird thing".
3. The thumbnails on the portfolio page should be larger so the empty space is used. Remove the warp from the long form and short form walls, which he still saw.
4. Keep git properly updated as documentation. Once the site is final there will be a Markdown case study of what every round did and how the site evolved.

**What I found**

- The opening: task 4 (R49.2) grows a copy of the home block and then dissolves it into the 3D scene. The copy is a different picture from the scene (flat CSS spines and drifting columns against 3D books and a WebGL wall), so the dissolve is the jarring part. It cannot be tuned away; the box and the scene have to be the same picture.
- The page change: the build (R50.1) has a soft edge of about the same width as the preview (7% against 9%), but its edge wanders 3% where the preview wanders about 17%, its bend is 22 px with no colour split and only in Chromium browsers, and it draws a thin bright ring (a 0.6% core at up to 70%) where the preview has a soft glint. That thin ring is what reads as "a weird thing". Both the preview and the build also sit still for the first part of the time before anything shows; at 2.5 s that dead time would be about a third of the change.
- The portfolio thumbnails are 108 by 60 px (long form) and 60 by 108 px (short form) on a 1440 by 900 screen.
- The warp: it was removed in task 10 (R51.2, committed 13 Nov 18:42). I checked the running build: the long form wall is a flat grid. He most likely saw a build from before that commit. The same check showed the wall staying blank for 8 to 11 s on a hard load, which is the open finding of task 10's review.

**Tenth preview:** `docs/redesign/round7-preview-10/index.html`

- Opening: the box on the home page holds the live scene from the start, and opening only changes the frame around it. Three choices of what the box shows (the whole open page in miniature, which is his idea; half way; real size seen through the box), three lengths (0.7, 1.0, 1.4 s), and the home page behind either sinking back and dimming or staying as it is. Closing is the same move backwards.
- Page change: 2.5 s, radial from the centre, with three edge widths (9%, 15%, 22% of the travel) and three strengths of refraction with a colour split. The front now starts just out of sight and ends as the last corner clears, so there is no dead time at either end.

**My calls**

- The larger portfolio thumbnails and the page change's new numbers become build tasks once he has picked from the preview; the opening is redesigned only after he approves a direction.
- The case study is written when the site is final, from this log, `changes-2026-11.md`, the specs and plans, the build ledgers and the PRs. Nothing extra is needed now beyond keeping those complete.

**His choices on the tenth preview (2026-11-14)**

| Question | Answer |
|---|---|
| What the home box shows | The whole open page, small |
| Length of opening and closing | 1.0 s |
| The page change's edge | "Wider + Stronger", with: "again the preview on localhost was not like the one you are showing - it looked very bad. Look into that as well" |
| Browser he checks in | A Chromium browser |

I looked into it: `docs/redesign/compare/round7/change-experience-to-home.jpg` and `compare/local/r51-reveal-50.jpg` show the built change as a thin bright ring, almost a perfect circle, with hardly any bend. The cause is the numbers and the line picture, not the browser. The fix and the other two changes are written up in `docs/superpowers/specs/2026-11-14-round7-followups-design.md` and planned as tasks 22 to 26 in `docs/superpowers/plans/2026-11-14-round7-followups.md`, to run after task 19.

My call: the home page behind an opening box sinks back and dims (the preview's default).

### Feedback on the page change as built (2026-11-15, during the build)

He looked at the R54 build (the 2.5 s page change with the wide, refracted edge) on his own machine while the two build lanes were still running, and wrote: "The animation between pages is now lagging a lot and the page shifts in position once it loads. It should not happen if the animation is too heavy. Figure out and come to me with solutions. We can then decide ahead".

**What I measured** (headless Chrome on his Mac, an M4 Pro, one warmed change from home to the portfolio page, thread time inside the 2.57 s of the change):

| Version | Renderer's compositor thread | Display compositor thread |
|---|---|---|
| As built (bend on both pages, three colours) | about 1,000 ms | about 600 ms |
| As built, but 3 map pictures in each filter instead of 24 (a cost probe, not a usable build) | about 350 ms | about 220 ms |
| One-colour bend | about 430 ms | about 220 ms |
| Bend on the page being left only | about 580 ms | about 320 ms |
| One-colour bend on the page being left only | about 310 ms | about 150 ms |
| No bend | 80 to 110 ms | 70 to 85 ms |

- The cost is the same at 1512 by 982 at 2x and at 1920 by 1080 at 1x: it is bookkeeping per frame, not pixels. About two thirds of the bend's cost is the 24 map pictures each filter carries, of which one is in use at a time.
- Warm, on a quiet machine, every frame was presented at 60 Hz. The first change after a page load had frames of 67 to 167 ms with no script running. He was watching while both lanes were building and auditing on the same machine, and his built-in display runs at 120 Hz, where the headroom is gone.
- The frame gate missed it because it measures the gaps between animation frames in a headless browser at 60 Hz on a quiet machine.

**The shifts** (five changes frozen 17 ms before their end at 1512 by 982 at 2x, photographed, ended, photographed at once and 0.7 s later):

- The dock: after every change to a page with the second row, the dock is pictured with one row and grows about 50 px, 185 to 320 ms after the change ends. Between two pages that both have the row it shrinks during the change and opens again after it. This was task 5's design (the row is in neither picture).
- The arriving page is not finished when it is uncovered. Portfolio to Long form: the reveal uncovers the heading and the ground only, and the 21 thumbnails arrive after it ends (ruling R75, recorded as his taste call). Portfolio to Home: the reveal uncovers the blurred placeholder, and the sharp painting and its caption come after. Home to Portfolio: the rings stand still through the reveal and start turning as it ends.
- The bend pushes the arriving page inward by up to 5.7% of the viewport's height (about 56 px), and it slides back as the edge passes.
- No jump at the hand-over from the picture to the live page: the frozen last frame and the live page line up in all five.

**His choices (2026-11-15)**

| Question | Answer |
|---|---|
| How to make the change lighter | Same look, leaner: one map picture in the filter, a warm-up after load, and the bend dropped if frames slip |
| Which shifts he saw | All four offered: the dock, the page content sliding, thumbnails or tiles moving, the whole page jumping |
| How the arriving page should behave | Finished before the reveal: the page being left stays on screen for a short moment while the new page gets ready, then the reveal uncovers a complete, still page |
| The bend on the arriving page | Half strength (the page being left keeps the full bend and the fringe) |

These become tasks 27 and 28: `docs/superpowers/specs/2026-11-15-round7-change-arrival-design.md`, `docs/superpowers/plans/2026-11-15-round7-change-arrival.md`. They reverse two earlier rulings: R75 (the wall arrives after the reveal) and task 5's rule that the dock's second row is in neither picture.

### Feedback on two half-built previews (2026-11-16, during the build)

The build had stopped for most of a day and he looked at the two local builds as they stood: port 5180 (lane A at R56.1: the new page change and the larger thumbnails, without the finished arrival and without the live home boxes) and port 5181 (lane B at R55.3b: the live home boxes, on the old page change). He wrote:

"shadow behind the nav bar is very weird. Long form and short form videos load up with a delay and bring back the slight chromatic aberration in the page animations. when I click on my experience - the nav bar for those three abruptly goes down and then comes back up, that is wrong. the book shelves and YT shelves still open weird and the books need to be properly visible with the stems, those details are missing." He attached a crop of the dock on the portfolio page with a dark box behind it. Asked where the fringe was missing, he added: "on 5181 - it's the bad transition - it should be proper with chromatic aberration and 2.25 secs".

**What I found**

| His point | Cause | What happens |
|---|---|---|
| The shadow behind the dock | My cut-out of R54.2b (R117): the video rings are masked in a box round the dock's glass, clear down to the foot of the screen, with an 8 px feather. It reads as a dark box. | The cut-out goes; thumbnails pass under the dock's glass (his choice). Task 29. |
| The walls load with a delay | R75: the wall arrived after the reveal. | Already task 28 (the arriving page is finished before the reveal). |
| The fringe is gone, "the bad transition" | Port 5181 is lane B's branch, cut from R53: it still has the old page change. On port 5180 the fringe is there (photographed, pushes of 145, 112 and 80 px for red, green and blue). | Nothing lost: the join brings the new change to the one build. The length goes from 2.5 s to 2.25 s (his number). Task 29. |
| The dock drops and comes back on My experience | Task 5's rule: the second row closed for every change and opened after it. | Already task 28 (the dock keeps its row). |
| The boxes "still open weird" | He gave no preference when asked what looks wrong. Port 5180 still has the old opening with the poster; the one-move opening is only on port 5181. | No change to the move. He checks it on the joined build. |
| The books "with the stems" | On port 5181 the box shows the shelf scaled to cover the box: the books are cut off at the foot and the ledge is outside the box. The spec's 6.1 asked for the whole row on the ledge. | The box shows every book whole, standing on the ledge. My reading of "stems" (he gave no preference when asked). Task 30. |

**His choices (2026-11-16)**

| Question | Answer |
|---|---|
| Thumbnails near the dock | Pass under the glass |
| What looks wrong in the opening | No preference |
| What "stems" means | No preference |
| Where the fringe was missing | On port 5181; and the change should run 2.25 s |

These become tasks 29 and 30: `docs/superpowers/specs/2026-11-16-round7-second-look-design.md`, `docs/superpowers/plans/2026-11-16-round7-second-look.md`. Task 29 reverses R117 and R118 (the keep-out round the dock) and the 2.5 s of the follow-ups spec.

### Feedback after the second look (2026-11-16, later the same night)

He wrote: "shelves are so far good to go. fix the transitions in pages, fix the nav bar issues, the issues on the long form and short form pages. also on the my experience page the text for My Experience can be in the middle to the left of the mountain with the sub line below and the text for Olympus Mons can be on the right in the middle of the screen. it should also appear as the transition completes and not just be there silent - also add a good tracing animation for when the page opens for the path traveled."

| His point | What happens |
|---|---|
| The shelves are good to go | Nothing new. Task 30 (whole books on the ledge in the reading box) stays as told to him. |
| The page transitions, the dock, the long form and short form pages | Tasks 27 to 29, already running: the new change with its fringe at 2.25 s on the one joined build, the dock keeping its row and losing its cut-out, the walls in place before the reveal. |
| My experience: the title to the left of the mountain at mid height with its line under it; Olympus Mons on the right at mid height | Task 31. On a wide screen the two blocks sit either side of the mountain on the summit's row. A narrow or upright screen has no room beside the mountain and keeps today's places (my call). |
| The words should appear as the transition completes, not be there silently | Task 31. The words come in letter by letter as the reveal finishes. This is a made entrance and an exception to the rule of task 28 that nothing appears after the reveal. |
| A tracing animation for the path travelled when the page opens | Task 31. The trail draws itself from the first milestone to "now", each milestone arriving as the line reaches it, then the dotted way ahead. |

The timings and the look of the entrance and the trace are mine; he asked for "a good tracing animation" and left the rest open. Spec and plan: sections 9 to 11 and task 31 of `docs/superpowers/specs/2026-11-16-round7-second-look-design.md` and `docs/superpowers/plans/2026-11-16-round7-second-look.md`.

### Asked for after round 7: a modern web pass (2026-11-16, afternoon)

While tasks 28 and 30 were building he wrote: "Modern Web Guidance. I have installed this skill - once you are done, make sure you: Modernize legacy code. Perform a security audit of my site and suggest improvements. Improve performance. Using that skill".

| His point | What happens |
|---|---|
| Use the Modern Web Guidance skill | It is a plugin by Google Chrome in the plugin catalogue (skills `modern-web-guidance` and `chrome-extensions`). On 16 Nov it was listed but not switched on for the build session, so it could not be loaded. He was shown the card to switch it on. Nothing below starts until the skill can be read. |
| "once you are done" | The pass starts after round 7 is handed back (after task 21), as its own round on a branch stacked on round 7's top branch. Round 7's tasks and order do not change. |
| Modernize legacy code | Old patterns replaced by what the skill recommends, with the standing rule that polish must not change the look. What counts as legacy is read from the skill and the code, then listed for him before anything is changed. |
| A security audit, with suggested improvements | A written report on the final build and its deployment settings, each finding with its evidence and a suggested fix. He asked for suggestions: no security change is made before he has picked from the report. |
| Improve performance | Measured first on the final build (load, first picture, the weight of the scripts and pictures, the cost of the animations), then the changes, then measured again. |

Process as before: Fable reads, asks and plans; Sonnet builds; Opus reviews once per task.

Later the same evening he pasted the two install commands (`claude plugin marketplace add GoogleChrome/modern-web-guidance`, `claude plugin install modern-web-guidance@googlechrome`). The plugin is installed for his user at version 1.0.0 (commit 4dd9683). It holds two skills and their guides as text, with no hooks and no servers. The skill works through a command line tool fetched with `npx` (`search`, `retrieve`, and `legacy-scan` for a whole codebase); `legacy-scan` covers about a fifth of the guides, so the modernizing step also searches the guides by topic. The running build session does not list the skill until it is restarted, and it is not restarted while the build runs: the skill's text is read from its install folder.

### Feedback on the joined build: the edge's look, and how the release goes (2026-11-17, during the build)

While the two lanes were being joined he wrote: "Push this on the main branch after documenttation and make sure we have a working vercel link ready to go / Also in the page transitions, the effect of chromatic abberation is missing. We had decieded on the same effect which is going on the hero paintings so that's something that I would like there without hurting performance. / Get me a preview ready to choose so that I can leave you alone for the final work".

Of the build on port 5180, where the bend and its colour split were running, he then wrote: "even on 5180 it just looks like a weird ripple".

| His point | What happens |
|---|---|
| The colour fringe is missing in the page change; it should be the hero paintings' effect, at no cost in performance | The fringe was there, but the bend was a radial lens: one ring travelling outward, with colour only where it crossed a hard edge. The hero painting's change is a different thing (a push along the gradient of a smooth noise, strongest at the front with a wake behind it, red and blue pushed 1.4 and 1/1.4 times as far as green). The page change gets that. This is Task 32. |
| "a weird ripple" | The lens is what reads as a ripple. It is replaced, not tuned. |
| A preview to choose from | He did not want to wait for an in-app preview ("give me a html preview now and then i leave it to you"), so the eleventh preview (`docs/redesign/round7-preview-11/`) is a standalone page: the site's own front, path and timings on three stand-in pages, four looks and a strength slider. |
| Push to main, a working public link | Answered below. |

The four looks in the preview: A, as built (the lens); B, hero liquid (the hero's noise push and colour split at the edge and in a wake, on both pages); C, liquid with a calm arrival (B on the page being left, half the push and no wake on the arriving page); D, colour fringe only (no bending).

**He picked B, "Hero liquid", at "Stronger, about 150%"** (structured questions). A throwaway build of that pick in the real pages (local only, never pushed) showed the look holds on real thumbnails at 1440 by 900 and 390 by 844 and costs the same as the lens within noise (compositor busy time 236 to 258 ms and 165 to 185 ms, against limits of 450 and 300). Ruling R125 (the edge look) records the rule. Design and plan: `docs/superpowers/specs/2026-11-17-round7-edge-look-design.md`, `docs/superpowers/plans/2026-11-17-round7-edge-look.md` (part R58, branch `r7/r58-edge-look`).

His answers on the release (structured questions, the same night):

| Question | His answer | What it means |
|---|---|---|
| Should the public link show the new site? | "Yes, make it live" | After the push to main the new site is deployed to production. This lifts the rule "never push to main, never deploy to production" for this one release. |
| The modern web pass: before or after the release? | "All together" | The pass is done before the push to main, so there is one push. Because he will not be picking from a report first, the security fixes are applied on the coordinator's judgment and reported to him. This replaces "no security change is made before he has picked from the report" in the section above. |
| When is the case study written? | "After the web pass" | It covers the web pass too. |
| The old preview address in the git history | "Leave it" | No rewrite of history and no forced push. |

Then the order of everything, in his words: "also here's how you have to do everything. / Complete all tasks / Then the additional ones / Once the website is ready do the moden web pass. / Then push to git on main and get the public link rady / then cleanup git so that it doesn't look unprofessional and build a proper documentation of all the changes".

So: the join, the whole-branch review (Task 20), the comparison page and status (Task 21), Task 32, the modern web pass, one push to main and the public link made live, the git tidy-up, the documentation of all the changes. He left the rest to the coordinator: rule, record, continue.

How "cleanup git" is read (the coordinator's reading, told to him and not contradicted): the stacked pull requests are marked merged or closed, the merged branches are deleted, the README and docs are tidied; the commit history on main is not rewritten. Content he has not confirmed (the role dates on My experience, the short form links, the wording of the moments) goes live as it is and is listed in the handover.

### The modern web pass: the design, and the calls made for him (2026-11-17)

He asked for three things on 16 November (modernize, a security audit with improvements, performance) and on 17 November answered "All together": the pass is done before the release and the security fixes are applied on the coordinator's judgment and reported. He gave no further feedback on the pass; what follows is the coordinator's design, made from the code and the skill's guides while Task 32 was building. Design and plan: `docs/superpowers/specs/2026-11-17-modern-web-pass-design.md`, `docs/superpowers/plans/2026-11-17-modern-web-pass.md` (part R59, branch `r7/r59-web-pass`, Tasks 33 to 36).

What the site was found to be on 17 November: no security headers set anywhere; no secret in the public repository's history; two places where a fixed string is written as HTML; three third parties a visitor's browser talks to (Google Fonts, YouTube thumbnails, Open Library covers); a view counter that accepts a request from any site; a legacy scan of `app/` with two findings, one of them a false alarm.

| Task | What it does |
|---|---|
| 33 | Measures every page first (the record all later changes are judged against), then serves the eleven font families from the site itself instead of Google. |
| 34 | Security: the full set of headers, a strict rule on which scripts may run (a fresh nonce on every response), a small endpoint that logs violations, the counter closed to other sites, dependency patches, and a written audit. |
| 35 | Performance: only what the measurements show, each change measured before and after and taken out again if it gains nothing. |
| 36 | Modernize: the scan's findings and a sweep of the code against the skill's guides, every hit listed as changed or left with the reason. |

The calls made for him, each with its cost if wrong:

| Call | Cost if wrong |
|---|---|
| Rules are enforced, not only reported, wherever an automated run over every page and page change is clean | A blocked picture or script on a browser the run did not cover; the report endpoint shows it and one header line turns the rule back to report-only |
| The fonts move to the site's own origin | A few hundred KB more in the build; one commit to go back |
| Trusted Types may ship in report-only form if the run is not clean | The strongest injection defence watches and does not block, on a site with no visitor-written content |
| No accessibility audit, no service worker, no speculation rules, no move to React Router 7 in this pass | Listed for him as possible later rounds |

The standing rule holds through the pass: polish must not change the look. Every task that touches what a visitor sees takes pictures before and after.

## Round 7: final status (17 November 2026)

*Written on 17 November, before the release. Its statements that nothing is merged and that the main branch and the public link are still to come were true then; see [Release (18 November 2026)](#release-18-november-2026).*

Round 7 is built, reviewed and joined into one branch. This section is the summary for someone who has not followed the build. It was written after the whole-branch review and its fix wave (R57.1) and before Task 32 (the page change's edge look that Aditya picked from the eleventh preview) and the modern web pass, so neither is in it; both are built since (Task 32 as R58 and PR #33, see the Build section; the pass in [The modern web pass: final status](#the-modern-web-pass-final-status-18-november-2026) below).

**Where it is**

- Preview: Vercel builds a preview of the `fragtaco-portfolio` project for the pushed branches; it sits behind Vercel sign-in and its address is kept out of this file because it contains the account name. It is a preview deployment, not production. Nothing was merged, and this build has not been deployed to production.
- Pull requests, stacked, to merge in this order on top of #22 (round 6): #23 R47 (previews, outline, plan; branch `r7/r47-prep`), #24 R48 (assets), #25 R49 (bugs), #26 R50 (what every page shares), #27 R51 (portfolio and walls), #28 R52 (shelves), #29 R53 (My experience), #30 R54 (page change and portfolio), #31 R56 (the change's cost and the finished arrival; `r7/r56-arrival`, against R54) and #32 R55 (the live home boxes; `r7/r55-live-boxes`, against R56, the top branch). The two lanes were built side by side from R53's tip and joined by merging `r7/r56-arrival` into `r7/r55-live-boxes` (57514a9). The R57.1 fix wave is pushed to #32. R57.2 (this section, the comparison page and the changes rows) was pushed to the same branch (`r7/r55-live-boxes`, PR #32).
- Comparison page: `docs/redesign/compare/index.html`, the Round 7 row at the bottom (round 6 beside round 7, with the page change's cost numbers). Rows marked "not stored in the repo" need the local pictures in `compare/local/`.
- Every task was reviewed by Opus; from 16 November one review and one fix round per task, checked by the controller (ruling RB7). The whole-branch review (Task 20) found no Critical and one Important issue (the plain grid in an opened home box started under the heading); it and nine minors are fixed (R57.1), and a scoped re-review found them all addressed. On the production build of the top branch: `yarn typecheck`, `yarn lint` and `yarn build` are clean and `yarn test` passes 2,476 tests in 174 files.

**What shipped, by part**

- R48 assets and content (Tasks 1 and 2): the 21 real long form videos (12 listed, 7 from All Risk is Creative, 2 from The Samder Show), the YouTube playlist back at 109 videos, local art for short form instead of picsum, the toned Viking relief and the MOLA heights for the new map, and a non-blocking second font link for the spines.
- R49 bugs (Tasks 3 to 5): no black frame when returning home, the painting's words fade out and come back only once the new painting is up, opening a shelf never shows an empty box (later replaced by R55's live scene), and the dock's highlight slides on one ease with no bounce.
- R50 what every page shares (Tasks 6 to 8): one radial page change from the centre of the screen on the painting's ease, finished early by a press and ended by Back or Forward; the Eclipse ground on the work pages and under the home painting; the orange About and Credits tabs, panels sliding over 700 ms and the painting's edge fading into the section below.
- R51 portfolio and walls (Tasks 9 and 10): "My portfolio", glass icon tiles, real long form thumbnails in the rings with local art as a fallback, rings already in the arriving page; both walls without the warp, one flat grid with the largest tile that fits, tiles arriving from the centre, a Back pill in place of the rings button.
- R52 shelves (Tasks 11 to 15): the YouTube wall as a finite shuffled block with a moving camera and dark, blurred, fringed edges; one small glass pill for Close and Back; fourteen designed spines on the 3D books and the home block; the rock ledge and the dot field.
- R53 My experience (Tasks 16 to 19): the Olympus Mons map from the ninth preview: the toned overview with its chart and frame, My climb as a tilted contour map with nine beads, a radar and glass cards, fitted for phones, with the round 6 tile map and Places removed.
- R54 page change and portfolio (Tasks 22 and 23): the tenth preview's wide, refracted edge at 2.5 s, and larger portfolio thumbnails solved by the share of the screen they cover.
- R55 live home boxes (Tasks 24 to 26 and 30): both home boxes hold the live scene and opening is one move over 1.0 s; the scenes are prepared off screen so scrolling to a box is smooth; a live visitor loads no flat preview; the reading box shows every book whole on the ledge, as large as fits.
- R56 the change's cost and the finished arrival (Tasks 27 to 29 and 31): the bend rebuilt at about a third of R54's cost, the arriving page finished before the reveal (held up to 500 ms), the dock's second row kept through a change, the change at 2.25 s, thumbnails passing under the dock's glass (no cut-out), and My experience with its words beside the mountain, their entrance and the tracing trail.
- R57 whole-branch review (Task 20) and this write-up (Task 21): R57.1 (the plain grid clears the heading in every opening, nine minors including the doubled dock on phones, focus after Back or Forward, and five files split under about 350 lines), then the comparison page and this status.
- The join (57514a9 and the R55.4 part docs): no app file needed a hand edit; the audits were re-run on the joined build.

**What failed, was cut short or was skipped, and why**

- Not built when this section was written (built since: Task 32, R58, see the Build section). Aditya picked option B, the hero painting's liquid at 150%, from the eleventh preview (`docs/redesign/round7-preview-11/`) because the lens edge of R54 and R56 reads to him as "a weird ripple" and lacks the hero's colour fringe (ruling R125). It follows this write-up on its own branch with its own review. Until then the page change on the branch is R56's lens, and the comparison page shows that.
- Frame gates were not met everywhere and were ruled, not hidden: single 50 to 83 ms frames on cold first changes (R67, R72, R114), one dropped frame at the first (snapshot) frame of a change from home because the home page's live boxes are in the picture (R125, second use of the number), one dropped frame in 8 of 18 runs of the cost gate on a loaded machine, cold box arrivals at 33.3 ms (two vsyncs, 0.7 ms under the gate), and the hero painting's own change costing 50 to 66 ms frames in some earlier runs on the base too (RB8; a later probe did not repeat them). Every record is in `docs/redesign/compare/round7/`.
- Numbers below the brief: the portfolio's covered share is 0.279 at 1440 by 900 with the old cut-out, not 0.30 (R121), and phones reach 1.13 to 1.19 times the old coverage, not 1.3 (R118, R121). Not every video is in the rings on a desktop (R120).
- Work that was built and then reversed: the home boxes' poster and its crossfade (Task 4, replaced by the live scene in R55), the wall arriving after the reveal (R75, R77, now first load only) and the dock row closing for every change (Task 5), the keep-out round the dock (R117, R118), and R54's lens bend as a design (R125 replaces it). The book drop-in on opening was dropped (R55 ruling).
- Cut-offs: network outages (13 November about 18:45 and 16 November about 03:26), session restarts (14 November about 12:15, 15 November about 07:10 to 16 November 02:50, and 16 November 18:08 to 19:17) and the account's weekly limit (15 November about 03:33) ended the implementers of Tasks 3, 10 (twice), 24, 25's fix round, 26 (twice), 28 (twice), 29 and 30 without a report. Task 24's first implementer instead ended its turn to wait on a monitor. None was resumed; a fresh implementer read the uncommitted work first. A stale gate lock was cleared three times and Task 28 ran some checks without the lock for ten minutes (13:34 to 13:44 on 16 November).
- Minor review notes that were waived with a reason in the ledger: a Task 1 year fallback, a Task 3 loop that spins with nothing to draw, a Task 5 test that checks nothing, and Task 18's card not re-slotting while visible on resize (the same as the preview). The first-load intro frames of 82 to 133 ms at 1440 by 900 (cold load while the name types) were left for the modern web pass.
- Not done and not in round 7: real short form videos, clients and real spine photographs (the `series` designs stand in); the Mountain view (hidden at your request) and the line-map idea (rejected); Safari, Firefox and an iPhone have never been seen running any of it, only headless Chrome.

**Rulings** (every one is yours to overrule; each line says what it costs if it was wrong)

Lane A, in the order they were made (R51 to R125):

- **R51** (R48, assets): coverUrl keeps a second `tall` argument (portrait cut for short form and the wall) beyond the plan's `coverUrl(item)`; the one-argument call still means the wide cut. Cost if wrong: none (call sites only).
- **R52** (R48, assets): The six spine faces go in a second Google Fonts link in root.tsx that does not block rendering (media="print" swapped to "all" on load, with a <noscript> plain link), so the interface font link stays as small as before. Cost if wrong: a spine might paint once in a fallback face, which Task 14's repaint already handles.
- **R53** (R49, bugs): A visitor whose first page is not home and who then goes home by the dock gets the skipped (late) loader, not the intro played from black; the intro plays only on a direct landing on /. Cost if wrong: those visitors never see the intro animation (owner list).
- **R54** (R49, bugs): The first painting's words wait for the sharp painting too and fade in on the crossfade's done (a return fades them in rather than popping), spec 6 "words fade in when the new painting is up" read strictly. Cost if wrong: the words arrive about 0.4 s later on a first visit.
- **R55** (R49, bugs): The shelf's book drop-in on open is dropped (books stand in place when the scene appears) so the box is never empty. Cost if wrong: one round 5 flourish lost (owner list).
- **R56** (R49, bugs): The flat placeholders are gone for good; the open layer's stand-in is the poster (a copy of the home block) and the fallback is the scene's plain grid. Briefs for Tasks 11, 14, 15 are amended (controller note appended to each brief): Task 11 targets the home watching block + layer-poster.ts instead of wall-placeholder-layout.ts; Task 14 the home shelf block (+ reading-fallback.tsx if spines) instead of shelf-placeholder.tsx; Task 15 blocks/interest-blocks.tsx + blocks.css (the mini shelf's plank) instead of shelf-placeholder.tsx. Cost if wrong: none (the deleted files no longer exist). Later: Task 25 (R55) removed the poster itself; the box now holds the live scene.
- **R57** (R49, bugs): The dock's Work tab on /work/long-form, /work/short-form and /experience still goes to the rings: the open page there is not /work, so it is not "the tab of the page that is open" (spec 7). Cost if wrong: one-line change to make it a no-op.
- **R58** (R50, shared): The ease is the painting's in-out cubic (spec 4 "the painting's ease"), not round 6's front-loaded curve. Cost if wrong: one constant.
- **R59** (R50, shared): Back or Forward during a change finishes the running change and lands on the history target with no second reveal (instant), per Review Focus 2 "the change ends at once on the right page". Cost if wrong: a 3.5 s reveal lost on hurried Back presses.
- **R60** (R50, shared): The rings arriving only after the change settles is Task 9's to fix (the arriving /work should show its rings during the reveal); note appended to task-9-brief.md. Cost if wrong: none now.
- **R61** (R50, shared): planChange's pixel origin/radius shape (with env) is accepted over the brief's originX/originY 0.5, nothing consumes the brief's shape. Cost if wrong: none.
- **R62** (R50, shared): The reveal's travel is scaled so the screen is fully uncovered only at about 0.95 of the 3.5 s (not ~0.7), so the page does not look live while it is still frozen. Cost if wrong: the last part of the edge's travel looks slower.
- **R63** (R50, shared): R62 is met numerically; the reveal looking finished at about 0.8 is the in-out ease's tail (R58), left as is and put on the owner list with the knobs (UNCOVERED_AT, CLEAR_AT in glass-math.ts). Cost if wrong: a click in the last ~0.7 s is eaten as the finishing press. Later: the change is 2.25 s since R56.4, so the tail of the ease is shorter.
- **R64** (R50, shared): Eight stills (a tall one per placement for phones) accepted. Cost if wrong: four extra small files.
- **R65** (R50, shared): No test may read from docs/ (the previews are throwaway; Global Constraints): the port's exactness test must embed the expected shader text or constants instead. Cost if wrong: none.
- **R66** (R50, shared): On context loss the canvas is removed at once (a lost canvas paints pale, so a fade would flash). Cost if wrong: a rare cut from the live frame to the still.
- **R67** (R50, shared): The rings-under-ground gate (no frame over 20 ms) is accepted on 5 of 6 runs clean; the first cold run's 2 frames (max 33.4 ms) are a cold-start hitch, recorded openly in r50-2b-ground-rings-gate.json. Cost if wrong: an occasional dropped frame on first arrival at /work (owner device check).
- **R68** (R50, shared): The tab gradient starts at a new --accent-tab (#d44000, the accent's hue, darker) rather than --accent itself, because white on --accent is 3.40:1 and spec 6 / the brief require 4.5:1. Cost if wrong: the tabs read a shade deeper than the accent.
- **R69** (R50, shared): The tabs' own glows (--tab-glow, --tab-glow-hot) are allowed beside --glow (spec 6 asks for "the glow" back on the tabs); the --glow comment is updated. Cost if wrong: two tokens to fold into --glow.
- **R70** (R50, shared): The open card's rail stays orange (it is the same element as the tab). Cost if wrong: owner taste (owner list).
- **R71** (R50, shared): Reduced motion gets a short fade on close as well as on open (spec "in and out"); the hover nudge and the post-drag settle keep the old --ease, only the panel's in/out uses the 700 ms in-out. Cost if wrong: none.
- **R72** (R51, portfolio and walls): The R33 gate counts as passed when the cold-run outlier (about 1 run in 4, seen at the base commit too) does not repeat in the following runs; recorded per run in the tracked gate files. Cost if wrong: an occasional dropped frame in a change on slow machines (owner device check).
- **R73** (R51, portfolio and walls): Largest tile taken literally, a short last row centred. Cost if wrong: an even grid a few percent smaller.
- **R74** (R51, portfolio and walls): The wall waits at most 5 s for its engine after three.js is requested, then the plain links are the wall for that visit. Cost if wrong: a very slow connection never gets the WebGL wall on that visit.
- **R75** (R51, portfolio and walls): The wall's arrival runs after the 3.5 s reveal settles (during the reveal the arriving page shows its heading and ground only), so the arrival is seen and WebGL start-up stays out of the reveal. Cost if wrong: the wall area is empty during the reveal (owner taste). Later: reversed by R56 for a page change; it now holds for a first load only.
- **R76** (R51, portfolio and walls): --cream is defined on :root so the shelves' focus ring stays exactly as before and the walls use the same token. Cost if wrong: none.
- **R77** (R51, portfolio and walls): If the wall's engine has not drawn 1.5 s after the page arrived and the wall was measured, the links show and the engine later draws whole with no arrival for that visit (SHOW_LINKS_AFTER_MS). Cost if wrong: the arrival is skipped on visits where pictures or three.js are slow. Later: R56 applies this to a first load only.
- **R78** (R52, shelves): The shuffle is applied once in HomePage so the plain grid, the block preview and the detail share one order. Cost if wrong: none.
- **R79** (R52, shelves): A click in the gap between tiles opens the hovered tile. Cost if wrong: a gap click does nothing.
- **R80** (R52, shelves): Tiles may grow to 120% of the half size so the block covers a screen it only just misses. Cost if wrong: one constant (MAX_GROW).
- **R81** (R52, shelves): The layer poster keeps copying the home block's drifting columns until Task 25 removes the poster. Cost if wrong: a stand-in that does not match the opened wall for under a second. Later: the poster is gone since R55 (Task 25).
- **R82** (R52, shelves): "half the round 6 size" is read as half the width (tiles about 138 px at 1440, block only just larger than desktop screens). Cost if wrong: owner may want bigger tiles (owner list; one constant).
- **R83** (R52, shelves): The soft stop springs back to 80 px inside the limit when not dragged (wheel notches step out and slide back; reduced motion snaps). Cost if wrong: the last 80 px reachable only while pulling.
- **R84** (R52, shelves): The chosen video is round 6's tile size (about 2x the tile, 1.55-1.9x on phones). Cost if wrong: one line in chosenRect.
- **R85** (R52, shelves): When the block's edge stops the camera short, the corner tile covers the rest of the way itself so picture and text open at the one place (a bounded departure from "the tile does not travel"). Cost if wrong: a corner tile would open off-centre.
- **R86** (R52, shelves): The text block is at least 360 px wide and centred; "more from this channel" on its own line. Cost if wrong: tEXT_MIN_W and two CSS rules.
- **R87** (R52, shelves): On the wall the heading strip is lighter (the shader's top fade already gives 4.5:1), per spec "enough .. not more"; the shelf keeps its strip. Cost if wrong: owner taste.
- **R88** (R52, shelves): The pills keep a 44 px touch target on touch screens. Cost if wrong: none.
- **R89** (R52, shelves): The open shelf's first frame is never held by the font wait past the layer's give-up: on the open path the wait is capped (about 1 s), then spines paint in what has loaded and repaint when a face arrives (Review Focus 5 holds through the repaint). Cost if wrong: on a very slow font load a spine shows a fallback face for a moment.
- **R90** (R52, shelves): A book's other faces (generated cover, back, top, fore-edge) and the no-WebGL grid take the series cloth (and foil for type) so every face of a book agrees. Cost if wrong: none.
- **R91** (R52, shelves): In the home block's small shelf the author is omitted when it would be under 7 CSS px (no 5 px floor). Cost if wrong: owner may want surnames back small.
- **R92** (R52, shelves): TITLE_PAD follows the preview (14) unless a title then fails to fit, in which case record it in the report. Cost if wrong: none.
- **R93** (R52, shelves): R89 is about the font wait; at CPU 6x the scene build itself (0.7-1.2 s) eats the give-up margin with or without fonts; no further change in Task 14 (Task 26's cost gates cover build time). Cost if wrong: very slow phones may sometimes get the plain grid (owner device check).
- **R94** (R52, shelves): The home block's small row is not widened (its height sets the scale; the ledge spans the block). Cost if wrong: owner taste (owner list).
- **R95** (R52, shelves): Under reduced motion the dot field is painted once and held still, as the preview does (spec 5.2 "Still under reduced motion. From shelf.js": the preview is the numeric source). Cost if wrong: one matchMedia check.
- **R96** (R53, experience): The overview camera keeps the preview's look-at ax 470 (summit about 47 px right of centre at 1440), because the part's header makes map.js's numbers the specification; the brief's "summit at the stage's centre" test is read as "with ax 500" plus a test pinning the 470 offset. Cost if wrong: one constant (OVERVIEW.ax).
- **R97** (R53, experience): Settle takes the camera as a first argument (needed for the trail), beside viewOf. Cost if wrong: none.
- **R98** (R53, experience): The camera spring may overshoot slightly when a goal is set just ahead of a moving camera, exactly as the preview the owner chose does (0.10-0.11 of the trail); spec 9.4's "no overshoot" holds from rest. Cost if wrong: a small overshoot when stepping milestones quickly.
- **R99** (R53, experience): No grain overlay on the map (spec and brief do not list it; the anti-goal says no grain that draws the eye). Cost if wrong: one overlay.
- **R100** (R53, experience): Reduced motion fades k directly as the night over 700 ms; an interrupted change takes only the share of time left. Cost if wrong: none.
- **R101** (R53, experience): The radar, trail and pins are drawn above the depth-blur layers (not under them as in the preview's #fx), and the focus layers are display:none while --night is 0, so the blurs never re-run per frame. Cost if wrong: the pins are not softened by the depth blur.
- **R102** (R53, experience): The radar redraws at about 30 frames a second (its ring moves under half a pixel a frame). Cost if wrong: none visible.
- **R103** (R53, experience): Arrow keys move focus with the selection (roving focus), so a screen reader announces the step. Cost if wrong: none.
- **R104** (R53, experience): On narrow or short stages the overview frames the whole trail with its beads inside the stage less gutters, the words and the dock (a fit, not the preview's fixed zoom); the audit counts each bead's reachable on-screen area outside the dock. Cost if wrong: the mountain shows a little smaller on phones.
- **R105** (R53, experience): Phones get a smaller relief picture (a second size made by yarn mars, chosen by srcset/media) and heights.png loads at idle after arrival rather than as a first-load preload. Cost if wrong: one more file.
- **R106** (R53, experience): The fact and the credit stay visually hidden on small screens (kept for screen readers). Cost if wrong: the fact and credit lines stay hidden on small screens until Aditya says otherwise.
- **R107** (R53, experience): The map's line, fact and credit use --ink-3 (62%) instead of spec 9.6's 56% so they reach 4.5:1 on average over the picture. Cost if wrong: these words a shade brighter.
- **R108** (R53, experience): A tap on a bead's visible centre must open that bead (overlapping 44 px targets resolve to the nearest bead centre), not owner taste, a defect; fixed before closing R53. Cost if wrong: none.
- **R109** (R54, page change and portfolio): Spec 4 wins over the brief's literal -(band + WARP): the front starts at -band (the wander is nil at the origin), so something shows from the first frames; the 0.2 test measures the drawn share. Cost if wrong: the change starts sooner than the preview's. Later: the lens edge is replaced by the owner's pick, R125 (Task 32), when that task is built.
- **R110** (R54, page change and portfolio): The bend samples old at uv+off and new at uv-off as the preview's shader does (content of the old page moves inward on screen). Cost if wrong: one sign. Later: replaced by R125 when Task 32 is built.
- **R111** (R54, page change and portfolio): The wander is 12% of the front's radius (spec 4), tapered near the origin, not 12% of the corner distance. Cost if wrong: a less wavy edge than the build's first cut. Later: replaced by R125 when Task 32 is built.
- **R112** (R54, page change and portfolio): Mask, glow and bend come from sheets of 28 tiles so the band keeps a constant width in pixels. Cost if wrong: about 0.9 MB of generated pictures after load. Later: replaced by R125 when Task 32 is built.
- **R113** (R54, page change and portfolio): Early bend tiles every 0.05 (0.025 failed the gate). Cost if wrong: slightly coarser bend early in the change. Later: replaced by R125 when Task 32 is built.
- **R114** (R54, page change and portfolio): The page-change gate passes on 31 of 35 changes; the 4 single 50-83 ms frames carry no script attribution (compositor or GPU time on a machine shared with lane B's builds) and stay on the owner's device check. Cost if wrong: an occasional dropped frame in a change. Later: the bend was rebuilt in R56 (cost about a third of R54's) and is to be replaced by R125.
- **R115** (R54, page change and portfolio): "nothing under the dock's tabs" is met by a soft elliptical mask on the video rings round the dock (geometry alone left coverage under 0.30). Cost if wrong: tiles near the dock show a soft cut (owner taste; deleting one CSS rule restores tiles behind the dock glass). Later: replaced by R117, then removed with the whole cut-out in R56.4.
- **R116** (R54, page change and portfolio): Phones get one ring of large tiles (coverage x1.40, tile x1.3 cannot both hold with two rings); short form is not on the phone's rings (it stays on its own wall). Cost if wrong: owner may prefer two smaller rings (owner list). Later: refined by R118; the phone's single ring stays.
- **R117** (R54, page change and portfolio) (replaces R115): The dock keep-out is a tight feathered rounded rectangle round the dock's measured glass (not the large ellipse), its alpha is folded into coverage() so the solver and the tests use what is shown, pointer events are blocked inside it, and a ring with a focused tile drops its mask. Cost if wrong: tiles still fade near the dock (owner taste). Later: reversed by Aditya's choice in R56.4 (no cut-out).
- **R118** (R54, page change and portfolio) (refines R116): No phone or small screen may show less tile area or smaller tiles than today, and every audit size keeps at least one video ring (568x320 included); the 1.3x phone goal is met where it can be and recorded where it cannot. Cost if wrong: phones less full than the brief hoped. Later: the no-smaller-tile rule holds; its dock keep-out part was reversed in R56.4.
- **R119** (R54, page change and portfolio): "nothing within 40 px of the title block" applies to video tiles; the stack icons are the title's own ring but must keep at least the round 6 gap (about 23 px at 1440 and 1024). Cost if wrong: a slightly smaller title. Later: still holds.
- **R120** (R54, page change and portfolio): The rings no longer hold every video at desktop (10 of 21 long form at 1440x900); the walls hold them all. Cost if wrong: the rings show 10 of 21 long form videos at desktop; raising the count means smaller tiles.
- **R121** (R54, page change and portfolio): The visible coverage at 1440x900 is 0.279 (below the brief's 0.30) because 0.30 needs tiles above the brief's 180-200 px; phones reach 1.13-1.19x not 1.3x without shrinking elsewhere, accepted, owner list. Cost if wrong: one constant (targetL) to raise. Later: the 0.279 counted tiles hidden by the cut-out; without it the share is 0.309 at 1440 by 900 (R56.4).
- **R122** (R54, page change and portfolio): 320x568 shows 0.1017 visible coverage against 0.1043 at 19ca81b (the 8 px feather alone); accepted under R118 as within 0.003. Cost if wrong: kEEP_FEATHER 0 under 640 px. Later: moot, the keep-out and its feather were deleted in R56.4.
- **R123** (R56, dock): The dock's tint and the removed drop shadow apply on every page (one dock persists across changes); a before/after of the dock on home, a wall and experience goes to the owner's list. Cost if wrong: one token and one shadow.
- **R124** (R56, dock): The dock tint is 0.61 (the lowest 0.01 step where every label keeps 4.5:1 over the worst tile; 390x844 at 4.51). Cost if wrong: one token (owner list with R123).
- **R125 (the edge look)** (Task 32, the edge look): The page change's bend is the hero painting's liquid at 150% on both pages (noise push, split 1.4 / 1 / 0.714, peak 8.55% of the viewport's height capped at 96 px, full share on the arriving page); it replaces the second look's half push on the arriving page, which was written for the lens. Spec docs/superpowers/specs/2026-11-17-round7-edge-look-design.md, plan docs/superpowers/plans/2026-11-17-round7-edge-look.md (Task 32, part R58, branch r7/r58-edge-look from the top branch after Task 21, own Opus review). Cost if wrong: one task to change the rule to look C (calm arrival) or the strength.
- **R125 (the dropped-frame rule)** (the join): the glass cost gate's no-dropped-frame rule leaves out the change's first frame, where a change from home takes its pictures with the live boxes. A quiet-machine baseline (17 November, load about 1.4) confirmed it: the lens before Task 32 dropped exactly one frame a run, the first. Cost if wrong: one dropped frame at a click away from home.
- **R126** (Task 32): withdrawn (it kept the early bend step at 0.05 on mislabelled audit data).
- **R127** (Task 32): "the first frame" under the dropped-frame rule is the earliest dropped frame within 50 ms of the change's start mark; the cost tool applies it and lists every dropped frame's time. Cost if wrong: a late first frame could hide a real drop.
- **R128** (Task 32): a tile swap that visibly reshuffles the fringe is not accepted. Cost if wrong: more tiles or a little more preparation.
- **R129** (Task 32): the noise lives in the screen-fixed vignette picture and the bend tiles carry only the strength, so the noise stays put across swaps at no per-frame cost; the early step is 0.0125. Cost if wrong: more early tiles to make and warm.
- **R130** (Task 32): the composite is centred on the map's real neutral byte. It is harmless but did not remove the half-pixel step it aimed at (the filter's 8-bit intermediates cannot hold 0.5). Cost if wrong: none.
- **R131** (Task 32): the late swap at front 1.05 (1.5 to 1.7 times its neighbours, 0.2 grey levels at the corners) is accepted as invisible. Cost if wrong: a faint corner flicker late in the change.
- **R132** (Task 32): one whole-page half-pixel step of one colour, 0.7 to 1.5 grey levels, as the bend ramps in (about 0.8 s into the change at 1440 by 900), is accepted: it cannot be removed without a per-frame cost or a weaker look. Cost if wrong: a faint one-frame colour flick early in the change (owner's eye).
- **R125 (the same number used again: the dropped-frame rule)** (the join): The glass cost gate's no-dropped-frame rule excludes the change's first (commit/snapshot) frame, as the 34 ms gate already does (R31): on the joined branch the home page's live WebGL boxes cost one dropped frame when the change takes its pictures; Task 20's reviewer and the owner's device check get it. Cost if wrong: one dropped frame at the click on a change from home.

Lane B (the live boxes), RB1 to RB12 (the coordinator's text numbered the process rule RB6; it is RB7 here):

- **RB1** (R55, Tasks 24 and 25): Task 24's 2% frame-compare bar is applied at dpr 2 (the desktop profile); dpr 1 is measured and reported, and accepted above 2% only where the difference picture shows edge/text resampling alone (looked at by eye). Cost if wrong: at dpr 1 a small box's picture may differ in fine detail from the full draw's region (not visible at box size).
- **RB2** (R55, Tasks 24 and 25): While docked in its home box the canvas sits inside the box (scrolls with the page on the compositor, no per-scroll work); the frame box gets a mode where the caller owns the canvas's place and the engine takes only the frame's size; the fixed window placement is used only while the opening/closing move runs (Task 25). Cost if wrong: a reparent of the canvas at the click (same place, no redraw; the context survives a DOM move).
- **RB3** (R55, Tasks 24 and 25): Task 25 may land as R55.2 plus R55.2a, R55.2b.. if the implementer needs to commit a green midpoint (it guards against a cut-off); the review covers the whole range. Cost if wrong: one more line in the changes table.
- **RB4** (R55, Task 25): On the plain-grid path (a click before the scene is ready) the first ~30 ms of the move may show the box's dark ground while the grid rasters: the box was showing that same dark ground before the click (spec 6.1 "until then the box shows its dark ground"), so it is not an emptied box. Cost if wrong: two dark frames on a rare early click.
- **RB5** (R55, Task 26): Task 26's own commits (gates, clean-out, carry-overs) are numbered R55.3a, R55.3b..; the part docs commit R55.3 is controller A's at the join, and the changes-2026-11.md rows the brief lists move to that part-docs commit. Cost if wrong: commit numbers out of alphabetical order in the log.
- **RB6** (R55, Task 26): The cost gates are run once, on the final framing: Task 26 now finishes everything else (tooling, mini-preview clean-out and tests, README, load metrics against 6f98c1c, which the reading box's framing does not change) and keeps its home-scroll/hero/cost-film numbers provisional in its report; Task 30 then runs home-scroll.json, the hero change and the box-open cost films under the lock on its final head and writes docs/redesign/compare/round7/r55-home-scroll-gate.json. Task 26 is marked complete after its review with the gate record handed to Task 30. Cost if wrong: if Task 30 is cut off before its gate run, the R55 gate file is missing until a successor runs it (named in the ledger).
- **RB7** (R55, Task 26): Aditya's rule of 16 Nov: no second review per task; one review, one fix round, the controller verifies; minors go to Task 20 (the coordinator's text named it RB6, which was already the gate-order ruling). Cost if wrong: none, a process rule.
- **RB8** (R55, Task 26): The hero's painting change is not part of R55 and costs the same or worse on the base (6f98c1c); for R55 the gate during the change is "no worse than the base with a box on screen", measured side by side; the hero change's own frames (also while the hero is off screen) go to Task 20's whole-branch review as a finding. Cost if wrong: the hero change keeps its 50-66 ms frames until Task 20.
- **RB9** (R55, Task 26): The flat wall's thumbnails load only once the client has decided its box is not live (no thumbnail request for a live visitor); without JavaScript the box shows its dark ground and the block's words. Cost if wrong: a no-JS visitor sees no mini wall.
- **RB10** (R55, Task 30): The reading box's framing never draws the row larger than the open page does (containFraming's scale is capped at 1), so the opening only grows the books at every size; at 844x390 landscape the row in the box is about 5% smaller than "as large as fits". Cost if wrong: a slightly smaller row in the box on landscape phones.
- **RB11** (R55, Task 30): Frame-compare's shelf dpr 2 bar is 2.5% for the new comparison (the framed picture moved to the box framing, a resample at about a third of the scale; one frame measured 2.00%); RB1's 2% stays for the wall. Cost if wrong: a 0.5% looser check on the shelf's framed picture, guarded by the controller's look at the sheets.
- **RB12** (R55, Task 30): At 844x390 the opening's first-100 ms box diff reads 9.1%, constant from the first frame, because the floating dock pill lies over the box before the click and hides at the click (seen on the sheet); the scene's own picture does not change at the click (RF5 0%), so spec 6.2's under-1% rule is met for the box's picture. Cost if wrong: a visible change at the click on landscape phones (owner device check).

**For Aditya to check by eye or on a device**
- The page change's new look (Task 32, R58): whether it reads as the hero's liquid on your screens; the push on phones (72 px at 844 high) smears the map's chart labels near the edges mid-change; one faint half-pixel colour flick about 0.8 s in (R132); Safari, Firefox, 120 Hz and a real iPhone not seen.

On a device (Chromium on your Mac is the setup the numbers come from):

- Safari, Firefox and an iPhone: the page change (its fringe and bend, and `plus-lighter` for the glow), the map, the live boxes, the walls. None has been seen outside headless Chrome.
- A 120 Hz display: the page change was measured at 60 Hz on a quiet machine.
- A slower phone: the first arrival of each home box (cold frames at two vsyncs), the shelf's first closing and the end of its first opening, the 400 ms wait before the plain grid when you click a box too early, the 1.5 s scene give-up of earlier builds (R93, RF1), and whether the wall edges and the map's depth blurs cost too much on a real GPU.
- The first change after a page load, and a change from home: single dropped frames (R67, R72, R114, R125).
- The hero painting's own change: any 50 ms frames, also with the hero off screen (RB8).
- The first load of home at 1440 by 900: two frames of 82 to 133 ms while the name types in.

By eye, taste calls to confirm or overrule:

- The intro plays only on a direct landing on `/`; a visit that starts elsewhere and goes home by the dock skips it (R53). The book drop-in on opening is gone (R55).
- The change's finish: the reveal looks done a little before its end because of the in-out ease (R63); a click in the last moments is taken as the press that finishes it.
- The dock: tint 0.61 and no drop shadow on every page (R123, R124); look at home, a wall and My experience beside the old dock in the comparison page.
- The About and Credits cards keep their orange rail when open (R70).
- The home wall block's tile size is read as half the width of round 6 (about 138 px at 1440), so the block only just covers a desktop screen (R82); the home shelf's small row is not widened (R94).
- The portfolio: one ring of large tiles on phones and no short form on the phone's rings (R116, R118); about half of the videos are not in the desktop rings (R120); coverage 0.279 against the 0.30 asked for (R121); tiles pass under the dock's glass and a focused tile is turned clear (R56.4).
- The reading box's row on a landscape phone is about 5% smaller than the room (RB10), and at 844 by 390 the dock pill lies over the box before the click and hides at the click, so the box looks different for a moment (RB12).
- My experience: on small screens the fact and credit lines are hidden visually (R106); at 844 by 390 the first-load glide is 67 px, at 320 by 568 it is 35 px, and three beads sit under the dock in My climb at 844 by 390 (reachable by arrow keys and stepping); a bead's neighbours share its touch area at the smallest sizes (each owns at least 45%); the "now" bead appears orange rather than fading in from white; the words' entrance, the trail's trace and the timings of both are mine (the spec leaves them open).
- The Eclipse ground under reduced motion and without WebGL is a still picture (R64, R66).
- Content: the real short form videos and clients, spine photographs for the `series` designs, real publish dates, and the wording of every moment in `content/site/experience.json`.

**Next**

When this section was written: Task 32, then the modern web pass, then main and the public link, the git tidy-up and the case study, in the order you set on 17 November. Task 32 and the pass are built since (the pass in the section below, as one pull request on top of #33). What comes next, all the coordinator's: main and the public link, the git tidy-up and the case study. The security audit's suggestions were not left for you to choose from: after your "All together" they were applied on the coordinator's judgment, and what only you can do is listed in the section below.

## The modern web pass: final status (18 November 2026)

*Written on 18 November, before the release. Its statements that nothing is merged and that the release is still to come were true then; see [Release (18 November 2026)](#release-18-november-2026).*

This is the summary for someone who has not followed the build. On 16 November he asked for three things, using the Modern Web Guidance skill: modernize legacy code, perform a security audit and suggest improvements, improve performance. On 17 November he answered "All together": the pass is done before the release, in one push, and the security fixes are applied on the coordinator's judgment and reported to him. The pass is built (R59, Tasks 33 to 36, branch `r7/r59-web-pass`) and goes up as one pull request on top of #33 (Task 32's). Nothing is merged and the public link still shows the old site. The look did not change: pictures before and after each task are the same (the home picks its painting at random; Tasks 33 and 34 tracked pictures of the home and My experience only, Tasks 35 and 36 of all five pages at three sizes). On the production build `yarn typecheck`, `yarn lint` and `yarn build` are clean and `yarn test` passes 2,561 tests in 187 files (round 7 ended at 2,476 in 174).

The full write-ups are `security-audit-2026-11.md`, `performance-2026-11.md` and `modernize-2026-11.md` in this folder; the records (every number below) are in `compare/web-pass/`.

**His first ask, modernize** (Task 36, R59.4). The skill's scanner found two things in the site's code: a key handler on the video wall's canvas (not a text field, so the rule does not apply) and one hand-made deferred promise. That promise was turned into `Promise.withResolvers()`, reviewed and put back (R151): on Chrome before 119, Safari before 17.4 (iOS 16 and 17.0 to 17.3) and Firefox before 121 the home page would have shown the error page instead of the site (the call runs while the home is first drawn), for no visible gain. The finding is listed as left, and the TypeScript library level stays at ES2024 (type checking only; the built site does not change). Four of the skill's guides (JavaScript, CSS, HTML, motion) were then searched for every pattern they call old, and each hit is listed with its decision in `modernize-2026-11.md`: the site's code was already close to them, and what was found was left where changing it could change the look or the motion without a test to show otherwise (a hand-made dialog, the reduced-motion switches, physical CSS properties, five images without sizes). The measuring scripts keep their findings (they are not shipped and have no tests). Node: the project says 26, `package.json` says 22, and Vercel builds with `package.json`; it stays 22 because the build and all 2,561 tests pass on it here and the preview build was made with it.

**His second ask, a security audit with improvements** (Task 34, R59.2). The site had no security headers anywhere. Now every page carries the full set, a strict rule that only the site's own scripts (each marked with a fresh code on every response) may run, and a small endpoint that logs a violation if one ever happens. The counter no longer counts requests that another website's visitors make through their browsers. The logo's picture is no longer written as HTML. Links, picture requests and dependencies were tightened (274 known-advisory paths down to 60, all that remain are in build and test tools or need a new major version of Remix; the reasons are in the report). The proof is a script that opens every page, both home boxes, the wall and the shelf and all page changes with the rule enforced: no violation, no console error, no picture or font that failed; the old build fails 107 of its header checks. Two calls were made along the way: the strongest injection defence (Trusted Types) ships in report-only form, because enforcing it blanked the whole page when a browser extension added an element (the review reproduced it), and the script rule also lists `'self'` for old browsers. The fonts task before it (Task 33, R59.1) moved the eleven font families from Google to the site itself: no request to Google's font servers on any page, the text boxes equal on 6,714 measured boxes.

**His third ask, performance** (Tasks 33 and 35, R59.1 and R59.3). Everything was measured first (five pages at two sizes, cold, three runs; `baseline.json`). First visits did not get faster or slower: the home's largest paint comes at 3.7 to 3.9 s and My experience's at 5.2 s because round 7 times the arrival on purpose; no page has any layout shift (0); the work pages paint in 0.2 to 1.1 s. What changed is the second visit: the pictures of `public/` (paintings, the Mars map, grounds, portraits, stack icons) are now kept for a day and served stale for a week, so a returning visitor's browser asked the server for 3 to 4 things on the home (9 before), 1 on the work page (12 before) and 1 on each of the other three pages (3 to 4 before), and waited 2 to 254 ms for the pictures instead of 248 to 1,858 ms (measured at 120 ms of network delay). Tried and taken out because they gained nothing measurable: the counter's request after the page is idle, one or two books a step for the shelf, splitting a cover-colour read, preloading fonts.

**What was left, and why.** The home's first paint timing, My experience's map timing and three.js's size (round 7's design, and the spec said to leave them); a 70 ms step in the shelf's build and an 80 ms hydration frame on the home at four times slower CPU (moving them changes when the hero and the boxes appear, or made the dropped-frame gate worse); the home not being restored from the back/forward cache about half the time in headless Chrome (the browser's, no cause of ours found); an accessibility audit, a service worker, speculation rules and a move to React Router 7 (not asked for, or a migration).

**What only he can do** (settings in other companies' dashboards and decisions about the domain; nothing here was changed by the build; details in the security report): (1) in Vercel, switch on Deployment Protection for previews; (2) in Vercel's Firewall, add a rate limit for `/api/page-view` and `/api/csp-report`; (3) in Upstash, make a Redis user that may only add to the counter and replace the token with its token; (4) keep the preview and production environment variables pointing at different databases; (5) before a custom domain's first visit, put every subdomain on HTTPS or remove `includeSubDomains` from the Strict-Transport-Security header, and submit for preloading only after that; (6) watch the Vercel runtime logs for lines that start `csp-report` after the release (a few from extensions are normal); (7) the project's Node setting reads 26 while `package.json` says 22 and wins; set the project to 22 to make them agree, or move both to 24 or later when 22 reaches its end in April 2027; (8) the coordinator's check of a preview build used `vercel curl`, which made a deployment-protection bypass token in the project; revoke it; (9) check Back on the home in a real browser (`NotRestoredReasons` in field data or Chrome's back/forward cache test); (10) on a quiet machine, run the page change's 1920 by 1080 cost gate again, which fails now and then on the old build as well.

**Rulings of the pass** (every one is his to overrule; each says what it costs if wrong)

- **R133** (Task 33): no font file is preloaded: on a slow link a preload made the text pages' first paint and largest paint 120 to 180 ms later. Cost if wrong: a few hundred milliseconds in the fallback face on a slow link, no shift; one line to reverse.
- **R134** (Task 34): Trusted Types ships report-only while the script rule is enforced (the design's own allowed outcome). Cost if wrong: a script-writing route is reported, not blocked.
- **R135** (Task 34): the script rule also lists `'self'` as the fallback for a browser without `'strict-dynamic'`. Cost if wrong: none for current browsers.
- **R136** (Task 34, replaced by R144): the 1920 dropped frames were called environmental. Cost if wrong: a real dropped-frame cost at 1920 hidden by the machine's load (R144 holds the later finding).
- **R137** (Task 35): the counter's idle low-priority request is out: eight paired rounds a size with an A/A control show a gain inside the noise; the patch is kept in `compare/web-pass/counter-beacon-taken-out.patch`. Cost if wrong: on a slow phone link the counter competes a little with the first pictures; one `git apply` restores it.
- **R138** (Task 35, replaced by R144): the 1920 gate accepted as passing on four alternated pairs. Cost if wrong: a real dropped-frame cost at 1920 hidden by the machine's load (compositor and display limits held in every run; R144 holds the later finding).
- **R139** (Task 35): the home's back/forward cache flush is the browser's and is left. Cost if wrong: Back reloads the home for some visitors.
- **R140** (Task 35): no `yield` helper was written (there was no loop of the site's own to cut). Cost if wrong: none.
- **R141** (Task 35): the pictures are three before and after sheets of generated tiles, not thirty files. Cost if wrong: one command makes them again.
- **R142** (Task 35): one book a step stays only if the box's first live draw is not later beyond noise and no frame is longer; the result is R143. Cost if wrong: a box that shows its dark ground a few frames longer.
- **R143** (Task 35): the shelf stays at three books a step (one book drew the box about 30 ms later; two books failed the 1920 dropped-frame gate five times as often). Cost if wrong: the 70 ms shelf step at four times slower CPU stays; one line to change.
- **R144** (Task 35, replaces R136 and R138): the 1920 dropped-frame failures are the old build's own intermittent fault (2 of 20 invocations at any load, one frame 30 to 50 ms into the change), so the gate counts as passing for this pass, cause unknown and listed above. Cost if wrong: an intermittent dropped frame at 1920 on the live site, as before the pass.
- **R145** (Task 35): the cache lifetimes are that task's only shipped change; the first round's blocking-time gains are withdrawn with the books change. Cost if wrong: none.
- **R146** (Task 36): the measuring scripts keep their eight scan findings (not shipped, no tests). Cost if wrong: the scan still lists eight things in `scripts`; nothing a visitor meets.
- **R147** (Task 36, withdrawn by R151): `Promise.withResolvers()` with no fallback was proposed and built. The review found its cost: the call runs while the home is first drawn, so on Chrome before 119, Safari before 17.4 (iOS 16 and 17.0 to 17.3) and Firefox before 121 the home would have shown the error page instead of the site, for no visible gain. Made, reviewed and reverted (R151).
- **R148** (Task 36): `engines.node` stays `22.x` although the Vercel project says 26. Cost if wrong: the two settings keep disagreeing on the project's page; the build uses 22 either way.
- **R149** (Task 36, replaced by R152): accepting the glass cost gate's outcome on the build with the `withResolvers` change was proposed. The review corrected the counts: three 1920 invocations of that build failed, two of them over the 450 ms compositor limit; 4 of 63 alternated 1512 runs of that build were over 450 ms against 0 of 72 on the clean builds; the first seven 1512 invocations of that build failed. With the revert the shipped app code equals `ca22d72`'s, whose gates passed in Task 35's fix round (R152).
- **R150** (Task 36): the sweep's remaining hits (reduced-motion shapes, the two hand-made dialogs, physical CSS properties, five images without sizes, the inline error page) are left as listed in `modernize-2026-11.md`. Cost if wrong: the code keeps patterns the guides call old; none shows to a visitor.
- **R151** (Task 36, withdraws R147): the `Promise.withResolvers()` change is reverted: `shelf-spine-fonts.ts` is back to its lines at `ca22d72`, and the finding is listed as left (the old pattern works on every browser the site ran on before). The TypeScript library level stays at ES2024 (type checking only; the target stays ES2022, so the built site does not change). Cost if wrong: the code keeps one hand-made deferred promise the guide calls old.
- **R152** (Task 36, replaces R149): with R151 the app code equals `ca22d72`'s byte for byte, and its timing gates passed in Task 35's fix round, so the fix round re-ran typecheck, lint, the tests and the build only. The failures and over-limit times recorded on the build with the change are kept as they happened and no longer bear on what ships. Cost if wrong: none for the shipped code (it is the code Task 35's gates passed).

**Next**

The pass goes up as one pull request on top of #33. After it, in the order he set on 17 November: main and the public link (the release), the git tidy-up and the case study; all three are the coordinator's. The list above is what only he can do.

## Release (18 November 2026)

**What happened**

- The modern web pass (Tasks 33 to 36, pull request #34) finished on 18 November.
- Before the merge, commit `daac826` (R59.5) replaced the local folder path with `<repo>` in five `vitest.out` record files under `compare/web-pass/` (nothing else changed).
- All 34 pull requests (the stack from `redesign/home` up to `r7/r59-web-pass`) were retargeted to `main` first, so GitHub shows all 34 as merged. The whole stack was then merged into `main` with one merge commit, `bb7198a`, "Release: the redesigned site (rounds 1 to 7 and the modern web pass)". `main` had one separate commit (`6ece176`, an edit to `README.md` only); the merge takes the stack's `README.md`.
- The 35 merged branches were deleted on GitHub and locally; `main` is the only branch. No commit history was rewritten and nothing was force-pushed.
- The site was deployed to production with the Vercel CLI from `main` and is live at https://fragtaco-portfolio.vercel.app.

**Checks on the live site right after the deploy**

- `/`, `/work` and `/experience` answer 200 and an unknown path answers 404.
- The headers are present: `Content-Security-Policy` with a nonce and `strict-dynamic`, Trusted Types as report-only, `Strict-Transport-Security` for two years with `includeSubDomains` and `preload`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `Cross-Origin-Opener-Policy: same-origin-allow-popups` and `Reporting-Endpoints`.
- A painting under `/paintings/` is served with `Cache-Control: public, max-age=86400, stale-while-revalidate=604800`.
- The page loads no Google Fonts host.
- The home and the experience page loaded in a real browser with no console errors.

**Settings**

- The Vercel project has no environment variables set, so the page-view counter runs at its baseline (the code handles this: `app/lib/page-views.server.ts`). Setting `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` is the owner's job; the other items only he can do are in [The modern web pass: final status](#the-modern-web-pass-final-status-18-november-2026) and [the security audit](security-audit-2026-11.md).
- Deploys are made by hand with the Vercel CLI, on the owner's go-ahead; as observed on 18 November 2026 there are no automatic deploys from GitHub.

**Documentation after the release.** The README was rewritten for the released site, [the case study](../case-study.md) was written, and the index of this folder was brought up to date.

**Next**

A change to the list of hero paintings, waiting for the owner's signal.

## Round 8: the work page, redone as one simple page (2026-11-29)

Given on 29 November, after the release. The quotes below keep his spelling. This round redoes the work page only; the home page stays as released.

**Asked for**

- "We have to redo the whole work page. We need to make it into a linear one page with all the necessary links in a nice designed fashion so that it's easier for anyone to click and view the video."
- "I will also add a 1 min Work Show reel so that becomes a major highlight"
- "For all YT videos, I want to take out views as well for that video."
- "I want you to come up with 3 page layouts with some good design without any heavy animations."
- "The current website, lags heavily with glichtes on webkit so need to avoid that but work page needs to become nice and simple with a hevaier focus on good layout, typography and design."
- "You can keep the my experience tab as it is but remove the LF SF and my experience sub section on the nav bar."
- On https://alimdesigner.com/#works: "We can show the show reel in the middle and all other videos on the sides so make this as a 4th layout."
- "We kepe the home page as a great one and the work page a simple no braine"

**Readings and calls made for the previews**

These are the builder's calls, open to his correction.

- "Take out views" is read as: fetch each video's view count and show it next to the video.
- The dock's second row (long form, short form, my experience) goes, so the experience link moves into the dock's one remaining row: home, work, experience.
- The showreel does not exist yet, so its slot shows a stand-in picture (a thumbnail of one of the long videos) with a play button until the reel arrives.
- Every video links straight to YouTube and opens in a new tab.
- Shorts stay as the 35 placeholders (12 tiles shown, with the line "35 shorts, links to come").
- The five real channels from the long form list stand in for the placeholder client list.
- All view counts are shown, including very low ones (the lowest are 77 and 402). Hiding counts under a threshold is an option if he prefers.

**The data**

Views, lengths and subscriber counts were read from YouTube with yt-dlp on 29 November 2026 and are in `round8-preview/data.js`: 21 long videos with 2,172,291 views in total, across 5 channels.

| Channel | Videos | Views |
| --- | --- | --- |
| Roshan Kotla | 4 | 994,167 |
| SCALER | 3 | 646,601 |
| Bharat in Germany! | 5 | 440,909 |
| All Risk is Creative | 7 | 89,846 |
| Samder Khangarot | 2 | 768 |

**Fixed across the four previews**

So that he compares layout only, everything else is the same in all four.

- The look: the site's dark ground and cream text, orange only on the reel's play button, Space Grotesk for headings and text, Space Mono for numbers and labels, one corner radius, no shadows or glass.
- The WebKit rules: no `backdrop-filter`, `filter`, blend mode, mask, canvas, scroll listener, scroll-driven or entrance animation. Hover, focus and press feedback only. Thumbnails are loaded from YouTube at view time and never stored in the repo.

**The four layouts**

- **A, Index.** A list led by type. A large "Selected work" heading, the intro and three totals on the left, the reel poster on the right. Then every long video as one row (a small picture, title, channel, year, length, views), most watched first, with shorts, channels and tools below.
- **B, Channels.** Cards grouped by channel, each group under a channel label that stays in view while its cards scroll past (sticky).
- **C, Programme.** A full-width reel at the top, then the three most watched with big view numbers, the full list, and a side index that lists the sections.
- **D, Gallery.** A still version of the reference site: the reel in the middle and six videos on each side, folded back like two wings. Below it, the full list.

**Where they are**

`docs/redesign/round8-preview/`: `index.html` (a chooser), `a.html` to `d.html` and `data.js`. View them with `python3 -m http.server 5190 --directory docs/redesign`, then open `/round8-preview/`. The small A B C D switcher at the top right is review tooling, not part of the design.

**Skills installed**

On 29 November, at his request, and read before use: ui-ux-pro-max, emil-design-eng, web-design-guidelines, and Jakub Krehel's better-typography, better-layout, better-ui, better-interface, better-colors, better-accessibility, better-motion, better-writing, interface-review, variant and explain-interface. The taste skill was already installed.

**The owner's verdict on the first four (30 November)**

His words, again with his spelling kept:

- "the 4th layout should be soethinglike this / the first 3 are not good."
- "I don't want to show them by channels / They are more liek those works which are my best and well run not everything I ahve / SO long form short form can be the two categories / but I liekt he layout in the video more"
- "COme up with somethjing else as well I hate all 4 you made. / It should be simple but with good typography"

He sent a screen recording of the reference site. It is a light, nearly empty page. Frames hang on the left and right walls of a corridor and recede to one frame on the far wall. Scrolling walks forward, and clicking a frame steps up to it. A small breadcrumb sits at the top left and a pill nav at the bottom. A copy of the recording is kept only in the git-ignored local folder.

What changed in response (the builder's readings, open to his correction):

- A selection instead of everything: the 8 most viewed long videos and 8 shorts, as stand-ins until he names his picks.
- Two categories only, "Long form" and "Short form".
- No channel grouping, no channel stats, no totals row and no tools list. Far less text.
- One type family, Archivo with its width axis, in place of Space Grotesk with Space Mono.
- A light and dark switch in the review bar of each preview.
- `a.html` to `d.html` stay in the folder as the rejected first set.

**The second set (30 November)**

- **E, Corridor.** The layout in his recording. Long form hangs on the left wall, short form on the right wall and the showreel on the far wall. Scrolling walks forward by moving one layer. Clicking a frame turns it to face the reader with its title, views and a "Watch on YouTube" link; Esc or scrolling steps back. A "View as list" switch changes to a flat list, and the flat list is used automatically under 820px and under reduced motion. This is the one preview that moves. It is transform-only on a handful of layers, with no blur, canvas or filter, and it has not been tested in Safari or any WebKit browser yet.
- **F, Titles.** The page is almost only type: the titles in large condensed capitals, with the views at the left of each row. One picture appears at the bottom right for the row under the pointer; on touch screens and under 1100px each row has its own small picture. The reel is a wide strip on top, and short form is a row of tiles.
- **G, Split.** "Work" and the two category links stand still on the left (plain CSS sticky), with the reel control at the bottom of that column. The reel and the videos scroll past large on the right: the first two at full column width and the rest two across.

Checks made so far: each of E, F and G loaded in a Chromium browser at 1440 by 900 and at 375 wide with no console errors and no sideways scroll. E's walk and step up were exercised by script. Nothing was checked in Safari or Firefox, at tablet width or at 1920.

**The owner's verdict on the second set (30 November, later)**

His words, with his spelling kept:

- "I hate all of them - the thumbnails are too big, it feels too much in your face."
- "I want you to ideate properly before understadning the job."
- "Additionally, I want to highlight the fact that I am not just an editor but more of a swiss knife kinda guy who can shoot, edit, write, ideate, from concept to publish (worsding dhould be better)"
- "Addint gimages as visual references and one website for another format: https://jackiezhang.co.za/ / Don't copy the website , understand the flow and see if we can do it better."
- "One website idea I want in terms of stamps. / 3 stamps plus typography / One main stamp for the showreel / And then 2 stamps for lf and sf. / Figure out motion between these."
- "The collage I have added in the firts 2 photos can have the show reel and all the main info up at first / For that layout, ther eis no scroll / At the center would be all the things / Around it will come the clients I work with (around it horinzontally or certically) and on the other side has the button or something to the experience page. / This is not a layout which is good but just and idea, you can reject it and make something which is better for UX."
- "Also the color palette, typefaces should not deviate from anithing / IF we are usign a set of fonts for the home page, I want the same everywhere."
- "https://github.com/jpoindexter/typography-skills / Install this skill to understand typography bettr."
- "I want 3-4 more layouts, I reject everything before this. / Use a random image for the showreel as palceholder."
- "1 - Stamp Layout which has motion and camera movements slightly without ha,pering permance with tracing lines etc https://www.francobollimontilessini.com/ / 2. Grid layout like images. / 3. Mind map layout but it should look empty with some particle effects as well. / 4. Your own after idaeting yourself"

He attached four pictures: a poster of large type broken into fragments with small pictures between them; a poster on a visible grid of cells with pictures and type snapped to it; a mind map poster of small pictures joined by thin lines to a centre; and a block of three perforated stamps. Copies are kept only in the git-ignored local folder.

What was looked at before designing:

- The two sites. The first is one long desk: who he is and what he believes, then the work as small tilted cards on a mat, then about, then contact. Everything is a small object and nothing fills the screen. The second is a large surface of stamps; a camera travels from one stamp to the next along a dashed trail, each stamp has two giant words around it, and an "all" view lays every stamp out as a sheet.
- The live home page: Doto in heavy capitals for display, IBM Plex Mono for running text, Space Mono for labels, cream on a warm charcoal ground with a faint dot screen, and orange only as an accent.
- The typography skills he named were read before use and installed (21 skills, plain text, no scripts run).

What changed in response (the builder's readings, open to his correction):

- All seven earlier previews are rejected. `a.html` to `g.html` stay in the folder as the record.
- The home page's fonts and colours exactly, dark only. Archivo and the light theme are gone.
- Small pictures. No video picture is wider than 200px on a 1440px screen, and the showreel is at most about a third of the width. Pictures are grey and a little dim until pointed at, then full colour, so loud thumbnails stop shouting.
- More than half of the first screen is empty ground in every layout.
- His point that he is more than an editor is on every page, with a different wording on each so he can choose: "Idea to upload.", "Not just the edit. The whole video.", "Idea, script, camera, cut, upload. One person." and "Concept to publish." The five steps are always Ideate, Write, Shoot, Edit, Publish.
- The clients are the five channel names as text, and every layout has a link to the experience page.
- The showreel's picture is a random photograph, loaded when the page is viewed and never stored.

**The third set (30 November)**

- **H, Stamps.** His idea. The page opens on a block of three stamps beside the headline: long form and short form on top and the showreel as the wide main stamp, with a postmark. The face value printed on each video's stamp is its view count. Scrolling moves a camera over a larger surface along a dashed trail, with a small dot riding the trail: the sheet, a sheet of eight long form stamps, a row of eight short form stamps, and a postcard with the clients as the address lines and a stamp that links to the experience page. Picking the long form or short form stamp travels there.
- **I, Collage.** His two posters. One screen with no scroll: a visible grid of sixteen by sixteen cells, the sentence "Not just the edit. The whole video." broken across it in two fragments, the showreel in the middle, long videos as small landscape tiles and shorts as small portrait tiles, so the shape tells the two apart. The clients run along one row above the centre and the experience link is an inverted cell on the other side. Pointing at a small tile shows it in the middle frame with its title and views.
- **J, Map.** His mind map. One screen with no scroll: the showreel at the centre, thin lines to the five things he does, to long form and short form with their eight small nodes each, to the clients and to the experience page. Small orange pulses run along the lines and a few motes drift, drawn on one small canvas at thirty frames a second and stopped when the tab is hidden or reduced motion is asked for.
- **K, Cut.** The builder's own. The page is an edit: a small monitor and a timeline with three tracks (reel, long form, short form). Each long video is a clip whose length follows its views. Moving along the timeline shows the clip under the playhead in the monitor; clicking it opens the video. Above the tracks, the five steps of a video sit in a row with a long bracket under all five, "what I do", and a short one under Edit alone, "what an editor does".

Checks made on the third set: each of H, I, J and K loaded in a Chromium browser at 1440 by 900, 1280 by 720 and 375 wide with no errors and no sideways scroll, and the pictures all loaded. In H the camera was moved to each of the four stations by script and a stamp was pointed at. In I and K a small tile and a clip were pointed at and the middle frame and the monitor followed. J ran at the screen's full frame rate with its pulses and motes on. Not checked: Safari or any WebKit browser, Firefox, a real phone, tablet width and 1920. H and J are the two that move, so those two need the Safari and iPhone look most.

**The owner's verdict on the third set (30 November, night)**

His words, with his spelling kept:

- "I like I and J"
- "But Mind Map needs to be more dense / It starts out with titles / Showreel middle / What I do - is not eneded and the five words are very unprofessional - need to use proper words / LF / SF / Clients"
- "Then when I Click on the last three, then we zoom into long form, short form, clients, and then you display those. In the zoom out version, they should just look like a bunch of particles, blinking or having some kind of a motion around long form. Long form should also get like some sort of a bubble. Then it zooms into that. Then you can see all the long form videos. Then it zooms into short form, and then you can see all the short form videos. All the motion needs to be simple, not too quick, not too long, but like a very simple and easy motion as well."
- "So fix the mind map which you already made depending on the above feedback. Ask questions again. I am asking you again and again to ask questions to make sure we have a right direction before we proceed ahead. And then make one more with the other effect, like the reference image I have attached."
- "For the collage one, what I want you to do is we need to start with show reel, long form, clients, brand, and all those things. Show reel can be in the middle, and all these other things can appear as text, and add placeholder images or just use like my editing stack. Then once I click on long form, the page doesn't change. It's just that items rearrange themselves. Like there are text animations, pop-in animations, scale in, fade in, whatever looks good. And then let's say if I click on long form, then the long form videos come up. If I click on short form, then the short form videos come up, and something like that. So we need a one main page, then one main page, and then once I click on it, we need three stages: one for long form, one for short form, and one for clients as well, and one also like a mechanism to come back again. Motion needs to be smoother, easier, without any problems."

He attached one more picture: a poster of small cards scattered over the sheet, with a thin red thread curving from every card to the head of a figure at the lower right, and a very large title across the bottom. A copy is kept only in the git-ignored local folder.

Questions asked before building, and his answers:

- The five words. Asked whether to keep them with craft words, keep them with role words, or remove the branch. His answer: "Role Words but they should look exactly like branches / Branches are only for LF SF and Clients / My expreince is seaprate and reach out is also seaprate again no branches". Asked once more to be sure, he chose: plain text near the showreel with no lines; lines only to long form, short form and clients; "My experience" and "Reach out" as separate buttons with no lines. The words are Creative Director, Writer, Cinematographer, Editor, Publisher.
- What "brand" means on the collage's first screen. His answer: the same as clients. So there are three stages.
- Where the threads run to in the thread version (the showreel, a cut-out photo of him, or the big title). His answer: "Do all 3 and make seaprate viewing for this / I want to see all three and again using orange threads as per the wbesite".
- What a client shows when clients is opened. His answer: the name and a link to the channel.
- How many videos appear when long form or short form is opened. His answer: everything (all 21 long videos and all 35 shorts). This replaces the earlier reading of 8 picks each.

What changes in response:

- H (stamps) and K (cut) are not taken further. They stay in the folder as the record.
- **J, Map, reworked.** The first screen is titles only: the showreel in the middle, the role words as a line of plain text, and three bubbles joined to the showreel by a line each. A cloud of small blinking particles drifts round each bubble, one per item, shaped like what it stands for. Clicking a bubble zooms into it and its items appear round it: 21 long videos, 35 shorts or 5 clients. Back, Esc and the browser's Back return to the map.
- **I, Collage, reworked.** The first screen has the showreel in the middle and the three words LONG FORM, SHORT FORM and CLIENTS as the big type, with his tools and a few small pictures in the cells. Clicking a word does not change the page: the word stays or moves to the top, the showreel shrinks into a small monitor at the side, and that stage's tiles pop into the grid. There is a Back cell, and each stage links to the other two.
- **L, Threads, new.** The thread poster as a page, with orange threads, in three views: the threads run to the showreel, to a stand-in figure, or to the big title. It opens into the same three stages by zooming.
- Motion in all three: one ease, about two thirds of a second for a change, transform and opacity only, instant under reduced motion. The stage is kept in the address so the browser's Back works.
- The client channel addresses were read from YouTube on 30 November.

Checks made on this pass: I, J and L (all three views) loaded in a Chromium browser at 1440 by 900, 1280 by 720 and 375 wide with no errors and no sideways scroll. In each, the first screen was looked at, every stage was opened (by a click, and by loading its address), a video was pointed at, and Esc returned to the first screen with the address cleared. J and L ran at the screen's full frame rate with the browser pane in view. Not checked: Safari or any WebKit browser, Firefox, a real phone, tablet width, 1920, and how the moves feel by hand, since they were triggered by script. One note on measuring: with the browser pane hidden, a page that draws on a canvas is slowed to a couple of frames a second by the browser itself; the numbers above were taken with the pane in view.

**The owner's next brief (2 December)**

His words, with his spelling kept. He attached a short video of a colourful pattern of cells (squares, circles, crosses and hatches) that grows and dies like a cellular automaton; frames of it are kept only in the git-ignored local folder.

- "Shelf all other but keep the mind map and the board one for now (chnages to come)."
- "I want something of an ASCII art now. / Something like this but it follows the cursor of the person without being too distracitve / We replicate conways's game of life on a macro scale so that the liens which form are very thin but creative."
- "On top of this while this runs on the backgroudn very subtly / https://niinale.com/ / I want something like this but in our dark theme. / The top section + the feature work section. / The feature work section is too big in this - rather than having 2 in a row - we should have 3-4 in a row with thumbnails / For short form their can be 8-9 in a row, all should be in those margins and grids / At the top instead of Nina, will be my name / and I want that text animation as well of perioid decoding"
- His line for the changing words: "I am a video editor / I am a social media manager / I am a graphics designer / I am a videographer / I am a motion graphic designer / I am a creator". "I need something like this replacing nina's words"
- "The ASCII animation can be 2 options for preview / One is a sun but very similar style to Nina's / other one is the Fragtaco logo but it's revealed and hideen by a mtoin of ascii patterns / Let's come up with a good concept for this as prioirty 1"
- "For the board, I want the stamp effect" and, of the same six lines: "you can remove 'I am a' from this and then keep pills/chips/boxe of texts something which goes witht he site for Long Form, SHort Form - / People can click on those and then a shuffle animation happens and onyl then you reveal the long form videos as a list. / Same for short form / On the main screen for the board, you can have the showreel, cutouts of my imagesm the desginations, and the links to LF and SF"
- "For the mind map. / Everything branches out from the logo / One line to LF / One to SF / One to Client List / One to show reel. / LF AND SF on one side / Client list on other side / Showreel below the logo / Above the logo comes the desingations in the Nina style / We can keep the Fragtaco placement and logo from the home page meaning that the logo stays in the exact same place but the background around it changes for the work page. / Then LF and SF have sub branches into small dots which scale in only when you click on them. / Slight zoom in animation for that / Actually replace LF and SF with featured work so there are just 3 branches in total"
- "Again ask questions before starting"

Questions asked before building, and his answers:

- How the top line reads on the new page. His answer: "Hey I am Aditya, a ..." with the last words changing through the six designations.
- What goes in the featured grid. His answer: a selection, with a "Show all" control (8 long videos and 18 shorts first, the rest opened in place).
- The colour of the game of life cells. His answer: thin cream lines with a hint of orange (cells born at the cursor are orange for a moment).
- Where the background pattern lives. His answer: the whole page.
- Which things on the board become stamps. His answer: "only photos - show reel plays in a rounded contrainer".
- What a row of the board's list shows. His answer: a small picture, the title and the views.
- What a dot on the mind map is. His answer: the dots grow into pictures.
- What stands in for his cut-out photos. His answer: grey stand-ins; he sends photos later.

What changes in response:

- L (threads), H (stamps) and K (cut) are shelved. They stay in the folder as the record.
- **N, Grid, new (first priority).** After the reference site, in the home page's dark theme: a framed column with hairlines and small crosshair marks; a top section with a small animation, the line "Hey I am Aditya, a video editor." whose last words decode into the next designation every few seconds, and one comment line; then "Featured work" in ruled cells, four long videos in a row with the showreel as the first, larger cell, and nine shorts in a row, each group with "Show all". Two views of the top animation: a pixel sun (`?a=sun`) and the FragTaco logo revealed and hidden by sweeping characters (`?a=logo`). Behind the whole page, Conway's game of life on large cells, drawn only as hairline squares, circles and crosses, born where the cursor goes, orange for a moment and then cream. The builder's calls here: the showreel is the first cell of the grid, the comment line reads "Concept to publish, one person", and the clients and the two links close the page.
- **I, the board, reworked.** The first screen has his name, the showreel in a rounded container, three perforated stamps for his photos (grey stand-ins), the six designations as chips, and two large chips for long form and short form (a smaller one for clients is kept from the last pass; he did not ask for it this time). Picking one shuffles everything on the board like cards and only then shows the list: rows with a small picture, the title and the views.
- **J, the map, reworked.** The FragTaco logo is the centre, in the same place and size as on the home page, with the decoding line above it. Three branches: featured work on the left, clients on the right, the showreel below. Picking featured work zooms in slightly, grows two sub branches for long form and short form, and small dots scale in and then grow into pictures. Clients opens the same way on the other side.
- The designations replace the five role words chosen on 30 November.

Checks made on this pass: N (both views), I and J loaded in a Chromium browser at 1440 by 900, 1280 by 720 and 375 wide with no errors and no sideways scroll. On N the sun, the logo in characters, the decoding line, the background cells born under the pointer, and the grid with its ruled cells were looked at; "Show all" was checked by the builder's script. On I the shuffle was caught half way and the long form and short form lists opened; Esc returned to the first screen. On J featured work and clients opened and closed. N ran at the screen's full frame rate with its tab in front, and its drawing took about a quarter of a millisecond a frame. Not checked: Safari or any WebKit browser, Firefox, a real phone, tablet width, 1920, and how the moves feel by hand. The logo view of N was unreadable in the first build and was redone as a proper character rendering of the logo.

**The owner's verdict on N (2 December, later)**

His words, with his spelling kept:

- "WE do N2 but there needs to be a good animation as both home page adn work page have the logos"
- "The expeirence button should be on tht top / And the top section should be less hight."
- "Before you start the actual work, give me some variation for the game of life. / Current one can be C1 / C2 can be lines which trace out and follow / C3 can be something else than GoL which have a repeating pattern which fades away."
- "Also the side margins can be a bit more like Nina's website so that the content is not very zoomed in / Let's do perviews first"

Questions asked, and his answers:

- What the logo's animation should do (a hand over from the home page, a richer loop, or both). His answer: "Figure out a good 2 way interaction so that it can go from the solid version on home papget o work page and then back as well".
- Which idea to preview for C3. His answer: "Something liek GoL, mathermatical pattern, give me text options befor previews". Four were offered in words: Rule 90 triangles, Langton's ant, Brian's Brain, and wave rings. His answer: "Do both C and D and shoe mw" (Brian's Brain and wave rings).

What changes in response, on N only:

- The logo view is the page; the sun is removed.
- Four backgrounds to compare, by `?bg=`: C1 the game of life as built; C2 thin lines that start at the pointer and follow it along the grid in right-angle steps, fading behind; C3 the automaton called Brian's Brain, small sparks that glide in straight lines with a fading tail; C4 rings that spread from where the pointer stops and light a repeating pattern of marks where they cross.
- The logo both ways: a stand-in for the home page holds the solid logo in the home page's place; going to work, the ground changes, the logo moves up and one sweep turns it from solid into characters; going home is the reverse. On the work page the character logo now holds steady with a soft band passing through it, where before it hid and returned in a loop.
- The top section is shorter, the experience button is at the top beside the breadcrumb, and the column is narrower with more padding in the cells.

Checks made on these previews: N loaded in a Chromium browser at 1440 by 900, 1280 by 720 and 375 wide with no errors and no sideways scroll. Each of the four backgrounds was watched for five seconds with the pointer moved by script; C1, C2 and C3 read clearly and differ, and C4 was too faint in its first build and was redone on a finer lattice of dots so the rings can be seen. The logo's move was played in both directions and caught half way going to work: the left half already in characters, the right half still solid, one clean front. Not checked: Safari or any WebKit browser, Firefox, a real phone, and how any of it feels with a real hand on the pointer.

**More backgrounds asked for (2 December, night)**

After looking at C1 to C4 he asked: "are there any other mathematical patterns which we can use?" Ten were described in words (the 10 PRINT maze, Chladni figures, a flow field, Truchet tiles, Rule 90 triangles, the Hilbert curve, phyllotaxis, Voronoi cells, Langton's ant, the abelian sandpile). His answer: "Do 1,2,6,8,9,10".

So six more are added to N for comparison: C5 the maze of diagonal strokes that rewires under the pointer, C6 the plate lines that morph with the pointer's position, C7 the single folded curve that draws itself outward from the pointer, C8 cells whose borders redraw as points are dropped, C9 the ant that walks until it builds a repeating highway, and C10 sand that piles under the pointer and topples into diamond patterns.

Checks made on C5 to C10: each was loaded in a Chromium browser at 1440 by 900 and watched after five to twelve seconds of pointer movement made by script, with no errors and no sideways scroll. All six show their pattern. C9, the ant, is the busiest: with three ants it reads as a field of small squares, and the repeating highway was not seen. C6, the plate, is the faintest. Not checked: Safari or any WebKit browser, a real phone, and a real hand on the pointer.

**His pick of backgrounds (2 December, late)**

His words: "Keep c1 and c10 / Make c1 pattern smaller in scale at least 75% more smalerer / Add some motion to c10 after it / is there a name for c10". He was told C10 is the abelian sandpile (the Bak, Tang and Wiesenfeld sandpile). Asked what motion C10 should have once a pile has settled, he chose: it keeps dripping, so grains keep falling on their own where the pointer last rested and the pile keeps toppling and growing.

So on N: C2 to C9 are removed; C1 runs on cells a quarter of the size (6px where it was 26px), with a richer seed at the pointer and a longer life per cell so the finer pattern can travel; C10 keeps dripping after the pointer stops, and fades more slowly so a pile can grow.

Checks made on this pass: C1 and C10 loaded in a Chromium browser at 1440 by 900 with no errors and no sideways scroll. C1 was watched after six seconds of pointer movement made by script: a fine lace of small marks along the pointer's path, orange where newly born. C10 was watched three seconds and thirteen seconds after the pointer stopped in one place: the pile was larger the second time. The builder measured a drawn frame of C1 at about a third of a millisecond with 36,000 cells. Not checked: Safari or any WebKit browser, a real phone, and a real hand on the pointer.

**His decision on the work page, and a change to the home page (2 December, night)**

His words, with his spelling kept. He attached a picture of a brain drawn in particles with small square markers and lines running out of it, the Valorant Ascendant rank badge, and a short video of fine white particles that bunch into bright knots and filaments (copies kept only in the git-ignored local folder).

- "Do C10 but make them follow the scroll"
- "Also we have a liquid refraction animation between those pages so we can skip the logoalignment thing and only do the proper refraction animation which you have to check if it works properly on all browsers."
- "Let's build this page and start with the final preview link."
- "Before that. / I want to change the shelves on the main page, they look out of place and random on the home page. / I want a brain (metaphor for my brain) out of which multiple branchesare comin out. / Two main oones are the shelfs, you might have to change the container box and sizes for those. / Others are / Ascendant 1 Rank holder in valorant / Cat dad with a cutout of my cat's face / Typography here should be an icon and text on the side / For now this much"
- "Added a refrence for the brain, it should have some aprticle effects like the video I am attaching. / Build a proper preview of the home page so that I can view this"
- "Figure out a way to remove or keep the animation for the shefl wher eyou preload the page. / We can maybe remove that and go head with a simpler ascii animation reveal or particle reveal for those for theme"

Questions asked before building, and his answers:

- How the brain and its branches are laid out. His answer: the brain in the centre, the branches around it.
- What the two shelves become and how they open. His answer: small live boxes, opened by a particle reveal (in place of the present opening that needs the scene preloaded).
- Which icon the Valorant item uses, his own drawn mark or Riot's badge. His answer: Riot's official badge. This is his call; the badge is Riot's artwork, and their notice goes in the credits when it is built into the site. Until then the picture stays in the local-only folder and is not committed.
- What kind of preview. His answer: a mockup page first.
- What the sand does as the page scrolls. His answer: the piles ride with the page (the pointer still drops the sand; the piles are attached to the page and scroll with the content).
- How Safari is checked for the liquid glass change. His answer: he checks Safari himself, from a short list.
- What the final preview link is. His answer: a private Vercel preview.
- The order. His answer: the brain mockup first, then the work page build.

So: the logo's two-way move on N is dropped in favour of the site's existing liquid glass page change. The home page brain mockup (`home.html`) is built first. After he has seen it, the work page is built for real on a branch (N with the character logo, the sandpile background riding with the page, featured work in ruled cells) and deployed as a private preview.

**The brain mockup (2 December, night):** `round8-preview/home.html`. A stand-in for the hero, then the new section: a side view of a brain drawn in about seven thousand particles that drift and bunch, with pulses of light running along its folds; four small square markers on it with a line each to the reading box at the left, the watching box at the right, "Ascendant 1" with the rank badge at the top and "Cat dad" with a stand-in cat at the bottom. Picking a shelf box bursts it into particles that spread across the screen while a stand-in for the full shelf fades in; Esc or Close gathers them back.

Checks made: loaded in a Chromium browser at 1440 by 900 and 375 wide with no errors and no sideways scroll; the section was looked at whole, the reveal was caught part way and at its end, and Esc returned focus to the box. The builder also checked 1280 by 720 and 1920 by 1080 by script for overlaps. Not checked: Safari or any WebKit browser, a real phone, a real hand on the pointer, and the frame rate (the browser pane throttles a page that draws on a canvas when it is not in view, so no number from here is trustworthy).

**His verdict on the brain mockup (2 December, late night)**

His words: "make the brain denser and brighter with our orange but not too much / the waves should be like the video / also the shelf opening animations are bad / we can do something simpler". Asked which simpler opening (the box growing to full screen, a plain fade, or a slide up), he chose the slide up.

What changes on `home.html`: about twice the particles, brighter, with a faint fill inside the outline; about one in five orange where it was one in eight; the pulses along the folds are replaced by slow bubbles whose edges gather the brain's own particles into bright curved filaments, as in his video; the particle burst is removed and the full shelf or wall slides up from the bottom like a sheet.

Checks made on this pass: `home.html` loaded in a Chromium browser at 1440 by 900 with no errors and no sideways scroll; the denser brain was looked at twice a few seconds apart, the slide was caught part way up and at its end, and Esc slid it back and returned focus to the box. With the pane in view the page ran at the screen's 60 frames a second; the builder measured a drawn frame of the brain at about 3ms on average and 8ms at worst in a headless browser. Not checked: Safari or any WebKit browser, a real phone, and whether the bubble edges read as soft as in his video (the builder's own note is that they look crisper).

**His second verdict on the brain mockup, and the go-ahead (2 December)**

His words: "make the wave edges softer like the video / the waves should only happen when curosr is passed through it / make the brain lines 20% thicker / start the build after thi". And on how the build runs: "execute with sonnet 5.5 not fable / build it and review only once with OPUS".

What changed on `home.html`: about 19,000 particles on the lines with a wider core, so the lines read about a fifth thicker; no waves at rest, the brain only breathes; moving the pointer across it leaves slow bubbles behind whose edges gather the particles into a soft haze (a wide, weak pull and a gradual rise in brightness, where before it was a tight ring); the faint fill inside the outline was doubled so those soft edges can be seen; the drawing moved to a single pixel buffer per frame to stay cheap.

Checks made: loaded in a Chromium browser at 1440 by 900 with no errors; looked at at rest (no waves) and about a second after a pointer sweep made by script (a brighter soft band along the sweep). The builder measured a drawn frame at about 3.5ms on average and about 10ms at worst in a headless browser. Not checked: Safari, a real phone, a real hand on the pointer. The builder's own note: the edges read as loose beaded curves and are less continuous than in his video.

The real work page build started on 2 December from the spec and plan in `docs/superpowers/` (dated 2 December), built by Sonnet in three tasks, with one review by Opus at the end.

**The work page, built (2 December)**

Built on branch `r8/work-page` from the spec `docs/superpowers/specs/2026-12-02-round8-work-page-design.md` and the plan beside it, as the owner asked: Sonnet 5.5 built it in three tasks, Opus 5.5 reviewed it once, and Sonnet made one round of fixes.

- Task 1, data: the sync script now reads each long video's view count (all 21 were read live from YouTube on 2 December); `work.json` gained the six designations, a showreel entry and the five real clients; a small module picks the featured videos (those marked, or else the eight most viewed).
- Task 2, three tested modules ported from the mockup: the sandpile, the character logo's sampling, and the decoder of the top line.
- Task 3, the page: `/work` is one route and one page; `/work/long-form`, `/work/short-form` and the old `?view=` links redirect to it; the rings, the two walls, the dock's second row and the moving ground on `/work` are removed with their tests.
- The review found nothing critical and six important points, all fixed: the sand stretched for a moment when "Show all" changed the page's height; the page-tall sand canvas repainted in full all the time (it now repaints only what is on screen, at a lower resolution, skips what the column hides, and counts crowding over the visible rows); the logo redrew every character twelve times a second at rest; an empty character picture would have hidden the solid logo; a later sync would have wiped featured marks and could drop a view count. Five smaller points went in the same round.

Calls made by the builder where the brief was silent: the showreel cell is a plain placeholder reading "Showreel, coming soon" (the real site does not load a stand-in photograph); "Reach out" goes to the same mail link as the dock, since the home page has no reach out target of its own; only the first two thumbnails load eagerly.

Checks made: typecheck, lint, 2,131 tests and the build all pass. In a Chromium browser at 1440 by 900 and 375 wide: the page renders complete with no errors and no sideways scroll; a pile forms under the pointer and rides with the page when it scrolls; "Show all 21" opens the rest, the canvas matches the new height within two frames and focus moves to the first added video; the liquid glass page change ran from work to home and from home to work and was caught part way each time; `/experience` loads without the dock's second row. A private preview was deployed for the owner (its address is given to him directly and is not written here). Not checked: Safari or any WebKit browser (the owner checks it from a list), Firefox, a real phone, tablet width and 1920.

**His verdict on the built work page: three bugs, and the brain goes into the home page (2 December, morning)**

His words: "now build the brain into the real home page / also on the work page let the fragtaco already in ASCII and not a switch / it should directly. load the ascii one / major bug: / the transiton in webkit is not working. once I click on home or work - the next page loads for a few frames and glitches back to the 1st oage and then the animation starts. There are major performance issues on chromium as well / Check what is causing the main performance issue, if it's the page transitions we can change that to something simpler / on the nav bar, I have to click twice or thrice to come back to home or work, once I click on home there is a bounce as well which I really hate".

What was found, before anything was changed:

- The glitch was reproduced in real WebKit (Safari in the iPhone simulator, iOS 27) and recorded frame by frame. Work to home: the home page shows for one or two frames, the work page comes back, and only then does the circle start. Two more recordings narrowed it down. With the glass switched off and the browser's own crossfade in its place, the change is clean. With the glass on and its hold at the first frame switched off, the flash is still there. So the cause is the glass reveal itself: the arriving page's picture is opaque and hidden only by a mask worked out from an animated custom property, and WebKit paints the first frames before that mask takes hold.
- The two or three clicks: by design, a press made while a change shows its pictures only finished the change and was swallowed, and a change lasted 2.25 seconds plus a hold of up to half a second. A second click on the dock in that time did nothing.
- The bounce: the home page put the dock down on every arrival and raised it again with the hero's cards. That is right on the first load with the intro and wrong on an arrival from another page, where the dock was already up.
- The logo's switch: the characters waited for the page change to end, for the fonts and for a picture of the logo to decode, and then swept in; the solid logo stood in until then, so it showed all through the change.
- Chromium: in the built-in browser the main thread held 60 frames a second through a change (one frame of 117 ms when the home page mounts) and on the work page at rest, under the pointer and while scrolling. The built-in browser draws small and at a pixel ratio of 1, so this does not measure his screen. The parts of the glass that cost the graphics card (two full-screen pictures bent by a displacement filter for 2.25 seconds, sheets of tiles prepared in idle time) go away with the glass.

Asked (question dialog) and answered:

- What replaces the liquid glass page change (a quick fade, recorded clean in Safari; a plain soft circle; or keeping the glass and repairing it)? "Fade but not too quick".
- What the brain's two boxes show (flat previews of his real books and videos, or the live 3D scenes as today)? Flat previews.
- What the "Cat dad" branch shows until his cat's cut-out arrives (an outline stand-in, nothing, or text only)? The outline stand-in.

**The fixes and the brain, built (2 December)**

Built on branch `r8/work-page` by Sonnet 5.5 from three briefs, reviewed once by Opus 5.5, with one round of fixes, as he asked for the work page.

- R63, the logo and the dock: the work page's logo is drawn in characters synchronously when the page mounts, from the logo's own shapes, so the picture of the arriving page already holds it; there is no solid logo for a visitor with JavaScript and no sweep. The dock starts up when the home page is reached by a page change; the first load with the intro is unchanged.
- R64, the page change: the liquid glass is removed (all of `app/components/page-change/`, the hold, the swallowed presses). Every change is the browser's own crossfade over 500 ms (120 ms under reduced motion). A press on the dock during the fade ends the fade and is delivered to the tab under it.
- R65, the brain: the section "Inside my head" replaces the two shelf blocks under the hero. A particle brain (still at rest, soft waves only where the pointer passes), four branches: the reading shelf and the watching wall as boxes with flat previews made from his real books and videos, Ascendant 1 with Riot's badge (his call; Riot's notice is in the credits as "Trademarks"), and Cat dad with an outline stand-in until his cut-out arrives. The shelf and the wall open by sliding up (450 ms up, 350 ms down); their 3D scenes no longer run inside the boxes, and the section's own moving ground is gone, so nothing below the hero runs WebGL until a box is opened. Under 900 px the section is a column.

While this was being built he added: "send me the preview link once the review is done / I want a public link". Asked which kind of public link (a share link with no login, a release to the live site, or turning preview protection off himself), he answered: "release to live site btu FIX EVERYTHING and let me know before you do it". And: "also on phone / you can remove the box icons as they won't be ineterative on them" (the square plus marks on the column's stems were removed; the stems stay).

The review found nothing critical. Three important points, all fixed in R65.1: a change could be ended by another page's commit when two tabs were clicked in quick succession, leaving the second fade untracked; a skipped transition could leave an unhandled rejection in the console; the brain could stay frozen in a wave frame after a layer was opened over it. Smaller points fixed in the same round: a lost press is re-delivered only to the dock's own page links; the logo's font is requested at startup and the solid logo shows after 1.5 seconds if it never arrives; an idle step is cancelled on unmount; a broken fact picture falls back to its stand-in; the canvas is named for assistive technology only once it has painted; a minimum stage height keeps the items off the brain on short wide screens; the unused ground files, the box scenes' engine paths and stale comments are removed.

Calls made where he had not decided: the fade is 500 ms (one constant, `FADE_MS`); the moving ground behind the old blocks is not drawn in the new section, as in the mockup; the hero's bottom seam was matched to the page's ground colour (three levels lighter); the brain is fully still at rest (the mockup shimmered); a click on the other box while a layer is opening or closing is not heard.

Checks made: typecheck, lint, 2,027 tests and the build pass. In real WebKit (Safari in the iPhone simulator), recorded frame by frame: the fade is clean both ways with no flash of the old page, the logo is in characters all through the fade, the dock stays still on arriving home; the phone column of the brain section is right and its plus marks are gone; the shelf opens and shows its books. In Chromium at 1440 by 900 (headless, real mouse events): work then home 260 ms later lands on home; three clicks 60 ms apart land on the last one; no console errors; the brain draws, waves follow the pointer, the shelf and the wall open, Esc closes them and focus returns to the box; the brain is back at rest seven seconds after a layer closes; 1366 by 768 and 1024 by 600 have no sideways scroll and no overlap with the brain. Not checked: a real iPhone and desktop Safari on his Mac, Firefox, reduced motion on a real device, Back and Forward through several pages by hand, a slow network, and how the slide feels on a slow machine while the 3D scene starts.

**His verdict on the brain and the fade, before the release (2 December, midday)**

He was told the build was ready for the live site and was sent a private preview. His words: "remove the cursor wave effect from the brain, that feels too heavy on the browser / We can animate the brain like the video we had sent / Thumbnails should load properly here / And for both / What I'm reading can come in the middle of the box on the left and the other text as well / Thumbnails can become a vertical wall which fade awya on the top and bottom / Books can become a vertical stack on the right of the box / On work page, / both left middle and right margins should be equal in wdith so reduce the margins in the middle and adjust content accordingly. / In worked with add / Edit Perfumes - their instagram / ishtum - their instagram / Frido - their instagram / Nykaa vaseline - IG / Upstox - Youtube / Uplearn by Upstox - youtube / antimattr - their instagram / House of Govinda - Instagram / Pop UPI - Instagram / Scalpe shampoo - Youtube / Terractive - Instagram / Remove samder". With it he sent two pictures of the boxes as built (the watching box with four dark cells among its thumbnails, the reading box with its books standing).

Asked (question dialogs) and answered:

- How the brain should move like his video, given it felt heavy (a pre-made video loop, live drawing on a light budget, or a still with a slow glow)? The pre-made loop.
- Whether the wall of thumbnails moves (a slow drift, still, or only on hover)? "Moves only on hover".
- Which margins on the work page (the gaps between the cards, the page's side margins, or the top section)? The gaps between the cards.
- What "Nykaa vaseline" links to (Vaseline India, Nykaa, or two entries)? Two entries.
- The accounts I could not confirm: he gave the addresses himself for Edit Perfumes, ishtum, House of Govinda and antimattr, confirmed Upstox's channel, and said "skip scalpe". Uplearn by Upstox has no channel of its own that could be found, so it is listed without a link.

My reading of "thumbnails should load properly": the mockup's four plain cells read as pictures that failed, so every cell now holds a thumbnail.

While that round was being built he added: "there is still some delay when I click on home / we need to find a way around that / When i am at work and I click at home, I get a slight delay before the page loads / also remove uplearn by upstox too".

The cause of the delay, measured: the home route's loader answers `no-store` (it picks a painting per visit), so every move to the home page waited for a request to the server before the page could change, and nothing fetched ahead could be reused. Against the live site that request took 0.36 to 0.59 seconds from his city (2 seconds on a cold start); the function runs in a US region. The work route's data may be kept for fifteen minutes, which is why the work page opened at once.

**That round, built (2 December, afternoon)**

- R66, the work page: neighbouring pictures are 20 px apart, the same as at the grid's edges, with the two edge tracks 10 px wider so every picture is the same size. The worked-with list is the fourteen he named, each with its link: Roshan Kotla, SCALER, Bharat in Germany!, All Risk is Creative, Edit Perfumes, ishtum, Frido, Nykaa, Vaseline, Upstox, antimattr, House of Govinda, POP UPI, Terractive. Samder Khangarot, Scalpe and Uplearn by Upstox are not on it.
- R67, the home page opens from memory: the route keeps its content in the browser, picks the first painting there (never one shown recently while others remain), and is fetched in the background once another page has settled, together with the painting it will show. The dock's tab lights the moment it is pressed. Measured on the production build in Chromium: 65 ms from the press to the home page, with no data request at the press.
- R68, the brain: the cursor waves and all live drawing are removed. A script (`yarn make:brain`, needs ffmpeg) renders the bubbling brain once, after his reference video, into an 8 second seamless loop (`public/brain/`: an MP4 of 1.4 MB, a WebM of 1.0 MB, a poster). The page plays it only while it is on screen and shows the poster under reduced motion or where it will not play. The two boxes hold their text at the left, centred; the books lie in a pile on a line; the thumbnails are a tall wall with every cell filled, fading at the top and bottom, gliding only while the box is hovered or focused.

Found and fixed while checking: the video's ground decoded three levels darker than the page in Chromium and showed as a rectangle (one `lighten` blend on the video, with the ground behind it, makes it exact); Safari in the iPhone simulator would not play the loop with the WebM listed first (the MP4 is first now); the first pile came out as hairlines floating above their line (a stylesheet rule out-ranked the pile's); books bound in black were invisible against the box (a hairline round every book); the first equal-gap version left the edge pictures 10 px narrower.

Checks made: typecheck, lint, 2,092 tests and the build pass. Chromium at 1440 by 900 and 390 wide: no sideways scroll, no console errors, every long form picture 225 by 126.6 px, the loop plays, the video's ground equals the page's ground to the level. Safari in the iPhone simulator: the loop plays, no rectangle shows, the column layout and both boxes are right. Not checked: his own Safari and iPhone, Low Power Mode, reduced motion on a device, the wall's glide by a real pointer.

One more review by Opus, of R66 to R68, because the round is headed for the live site: nothing critical, and "safe to release". Fixed from it in R68.2: the brain's still picture was an attribute of the video and so downloaded on every home visit (it is a lazy picture under the video now); the loop is not loaded on a data-saver connection; the loop's files carry a version in their names, because they are cached for a week; a warm-up check that could never be true was replaced by a real one; a first painting whose file is gone drops the kept copy so the next arrival asks the server again. Also changed after measuring: the loop starts loading only when the brain itself begins to show (with a 400 px head start it loaded on every visit, since the section lies straight under the hero). Checks after these: typecheck, lint, 2,105 tests and the build pass; in Chromium at the top of the home page only the badge and the still picture are fetched, and the loop plays once the brain is scrolled into view.

**The logo's flowing field (2 December, evening)**

His words: "the frag taco on work / needs to have a flowing ascii animation meaning I don't want it to be 100% visible at all times / a pattern flows of ascii bits flow through randomly / basivally the logo is static but the pattern is above it changing constantly / like how Nina's top half had / it will dive a slightly more dyammic look / keep the lighsweep though / make" (the message ended there).

Asked (question dialog) and answered: how much of the logo the pattern takes at any moment (always readable, comes and goes, or subtle)? "Comes and goes". Whether the characters stay inside the logo or also drift through the space around it? "Spills around the logo".

Built as R69: five large soft patches drift over the logo all the time; inside a patch the logo thins into loose light characters, and the same patches show as faint characters in the space around the logo and between its letters, fading out at the edge of a small margin. The share of the logo taken swings between about 12% and 50 to 64% over a 12 second cycle and is capped so at least a third of it always shows. The light sweep is kept. The first frame is the whole logo and the field eases in over a second; reduced motion shows the whole still logo. Checks: typecheck, lint, 2,135 tests and the build pass; in Chromium at 1440 and 390 wide the field was captured over twelve seconds (the logo comes and goes as described, 61 frames a second, no errors, no sideways scroll). Not checked: Safari, a real phone.

His verdict on the field, after a clip of it: "too big patch / don't let it spill out stay in the logo / keep the patch small and there can be 3-4 patches like that". Changed in R69.1: four small patches, each about one letter of the logo across (10 to 12.5% of its width), three or four showing at any moment; loose characters only in cells the logo covers, nothing around it or between its letters; 8 to 25% of the logo taken at a time (16% in the middle of the range), so the name reads at every moment. The spill margin, the wider canvas and the 12 second cycle are removed. Checks: typecheck, lint, 2,132 tests and the build pass; captured over twelve seconds in Chromium at 1440 wide (61 frames a second, no errors). Not checked: Safari, a real phone.

**The last round before the release (2 December, night)**

His words on the small patches: "make the patches smaller  and more in numbers around the logo (they intersect if they come together) and they reveal the orange logo behind / also on the work page / either on the headings or something, add the orange color somwhere / maybe on the lines / Not sure myself but take an objective call but don't overdo the color too / remove the years from all videos / just keep the title". Then: "after this deploy on main and send me the link". Then: "make sure documentation is done properly on the github repo / also I want you to generate a detailed graphic on a 1920x1080 image format about all the changes the website has gone through - after this work is done / Flowchart, graph not sure what would look best but it should be detailed, you can avoid text but maximalist approach".

Asked what the orange inside a patch looks like (the logo's own characters in orange, a solid orange logo, or a solid orange logo with characters over it), he chose the orange characters.

Built: R70, eight to ten small patches (each about a twentieth of the logo's width) drift over the logo and merge where they meet; inside one every character keeps its place and turns to the accent, about one in eight flickering a step; 7 to 24% of the logo is orange at a time; nothing is drawn outside the logo; the light sweep stays. R71, the years are gone from every video (long form shows the channel, the title and the views; shorts show the title); the accent appears in four small places and nowhere else: the plus marks where the hairlines cross, the comment markers (`//`, `/*`, `*/`), and a long form cell's channel tag on hover and focus. The call on the colour was left to me; it is kept off the headings, the hairlines, the pills and the titles so it stays an accent. (R70 was replaced the same night: see below.)

Checks: typecheck, lint, 2,140 tests and the build pass. In Chromium at 1440 by 900: the logo captured over twelve seconds (61 frames a second, no errors), the grid with no years, the marks and markers in the accent, the hovered cell's tag in the accent. Not checked: Safari, a real phone. In the frames captured the patches gathered more over the middle letters than over the last two.

What followed, the same night, each after he had seen the last version on the local build:

- "remove the patches thing completly / keep the original one here but change the color to #fc4c00". R72: the patches and their code were removed; the logo was the settled characters with their shimmer and light sweep, drawn in the accent.
- "make the ascii pattern hapoening slower and slightly bigger / it should feel nice and smooth / also it feels dull / the color doesn't look rich enough". Built but not kept: characters a fifth bigger at full strength, the letters filled with the densest characters, a faint flat orange behind them, changes held for over a second and cross-faded, a wider and slower sweep.
- "this looks worse / let's go back to the original / only change the color of the designation which keep on changing / keep it bright and proper". R73: the logo is the original again (cream characters, the shimmer, the light sweep, as it was before any patches), and the designation that keeps changing in "Hey I am Aditya, a ..." is in the accent at full strength. The accent on the work page is now in five small places: the plus marks, the comment markers, the changing designation, and a long form cell's channel tag on hover and on focus.

Checks after R73: typecheck, lint, 2,113 tests and the build pass; the top of the work page was looked at in Chromium at 1440 wide (cream logo, orange designation, no errors). Not checked: Safari, a real phone.

He then asked for a background for the brain section ("this section background feels a little bland / can we have a bit of a texture or a subtle noise gradient dyamically to complement the brain / we will add more sections to the brain to remove teh negative space later"), chose a film grain with a slow warm glow when asked, and a few minutes later called it off: "wait on the brain", "don't do the background", "directly proceed to main and other tasks". Nothing of it was kept; the section's ground is as before. More sections round the brain are his plan for later.

Last, before the release: "and remove \"Hey\" \"aditya,\" / just keep the designations and I am prefix". R74: the top line reads "I am a ..." with the designation changing in the accent; the sentence for assistive technology says the same. Checks: typecheck, lint, 2,113 tests and the build pass; looked at in Chromium at 1440 and 390 wide.

## Round 8: released (2 December 2026)

On his word ("after this deploy on main and send me the link", "directly proceed to main and other tasks") the branch `r8/work-page` (R60 to R74, with the documentation) was merged into `main` and deployed to the public address. What went live: the work page as one page; the brain section on the home page; the plain fade between pages; the home page opening from memory; the documentation for the round. Typecheck, lint, 2,113 tests and the build passed on the merged state.

**Next**

A picture of everything the site has gone through, 1920 by 1080, which he asked for after the release. Still to come from him: the showreel, the real shorts, a cut-out of his cat, more sections round the brain, and cut-out photos for the board's stamps. A choice that is his: the site's functions run in a US region, and moving them nearer to India would shorten every first load. The board and the map wait for his changes. The change to the hero paintings waits for his signal.

## The hero's paintings (2 December 2026)

**What he asked on 18 November 2026.** His words: "remove 07 - 08 - 14 - 19. I will provide some images from my end and you see if you can use those. You can go ahead and manage the size for performance later but take a look at all of them and add the proper name later. Don't go for the changes right away, just make a note of this. we do it after the current tasks are done - and after my signal". The change was held until his signal.

**His decisions the same day.** "Use commons for Merson's / For riverie use the cooler one / Cruousity is 1893". So Merson's picture is the Wikimedia Commons file, Rivière's is the cooler version, and the year of Curiosity is 1893.

**His signal on 2 December 2026.** "if you are waiting / do the paintings changes as well and push that to pain as well". The change was made on the branch `content/hero-paintings`.

**What left.** Four works, as numbered in his list: The Fall of Babylon (John Martin), Witches' Sabbath (Goya), The Destruction of Pompeii and Herculaneum (John Martin) and The Fall of the Giants (Giulio Romano). Their entries are out of `content/site/hero-paintings.json`, and the master and every sized copy are out of `public/paintings/`. The size cap exception that `yarn paintings` kept for the Giants engraving is gone with it.

**What joined.** Four works he prepared, public domain on Wikimedia Commons. Their names, artists, years and holding museums are in [credits](credits.md).

- Orpheus Leading Eurydice from the Underworld, Corot, 1861 (the master is 3840 px wide, made from a much larger Commons file).
- Curiosity, Horatio Henry Couldery, 1893 (2728 px wide).
- Rest on the Flight into Egypt, Luc-Olivier Merson, 1879 (2752 px wide; the Commons file is a scan of a print).
- Daniel in the Lions' Den, Briton Rivière, 1872 (the cooler version, 1600 px wide).

They are at the end of the list. The list is still 26 works, 22 with a file, so its own note did not change.

**The sizes made** by `yarn paintings` (WebP and JPEG, in KB):

| Painting | 1600 px wide | 2560 px wide |
| --- | --- | --- |
| Orpheus | 211 and 210 | 561 and 563 |
| Curiosity | 120 and 130 | 309 and 372 |
| Merson | 95 and 104 | 230 and 291 |
| Daniel | 123 and 137 | 128 and 147 |

Daniel's master is only 1600 px wide. The script never enlarges a picture, so its 2560 copies are 1600 px wide too and nothing was changed in the script for it. The other three have real 2560 px copies. Every WebP is under its cap at the base quality.

**Still to do.** The focal points are the draft's proposals, made from still crops at 1440 by 900 and 390 by 844 (Orpheus 78% 85%, Curiosity 30% 75%, Merson 12% 50%, Rivière 80% 60%). They have not been looked at in the real hero yet.

The focal points were then looked at as crops at the hero's desktop shape (1440 by 900) and phone shape (390 by 844), with the pictures the site serves. Orpheus, Merson and Daniel keep the draft's points: the figures are in the picture at both shapes. Curiosity moved from 30% to 40% across, so two of the cats' faces are whole on a phone. Not checked: the paintings in the running hero with its lockup and cards over them, and on a real phone.

## After the release: two bugs and the first visit (2 December 2026, afternoon)

His words, with a screen recording: "bug 1 on webkit - nav bar error / bug 2 - don't make a scroll back up when you click on work / if I am at the brain section on home page and I click work / it does a scroll up thing to take me to the top / that should no happen / it should directly start at the top / same vice versa / lot of performance issues when I first start it on a new broswer which is not a great look. / Fix the bugs and then let me know how can we improve. What do we need to sacrifice or change / Write it first in proper format without too much fluff". And: "If you need more time, you can increase the loader time so that the caching happens there". The recording could not be opened (the system keeps that temporary folder closed), so he described the first bug: "the navbar bug is the highlight box glitching when it goes betwen home and work / it glithces for a frame or two and then just teleports", "also when I come backt o home page / the two side boxes have a sight moving glitch which should not be there". On the six performance options written up for him he said "do the perfomance effects" (the three recommended), then "publish to main if everything checks out".

What was found and done:

- The scroll up (R76): the page had a global smooth scroll, which also animated the router's own jump to the top on a page change. The rule is removed; scrolls that should glide ask for it themselves. Checked in Chromium: leaving the home page from the brain section, the work page is at the top in the first frame.
- The dock's highlight (R77): since the highlight began to move at the press, it slid for two or three frames on the old dock, was frozen while the page was swapped, and then jumped. A version that carried one slide across the swap ran whole in Chromium, but Safari, recorded frame by frame in the iOS simulator, still showed the stall and the jump. So on a page change the highlight is placed at its tab at once (one clean frame in both browsers), and during a change the dock is no longer cross-faded: the old dock's picture is hidden and the new dock is shown live. The slide's code stays behind one constant, off.
- The hero's side cards (R77): they started outside the screen and came in on every mount of the home page. On an arrival from another page they now start in their resting place with nothing animating; the first load with the intro is unchanged.
- The first visit (R77). Measured on the live site in Chromium with the processor slowed four times, the longest freezes were 0.52 s at the hero's start, 0.12 s when the brain section came near (the 3D shelf and wall were prepared then), 0.43 s at the first opening of the shelf and 0.20 s at the first opening of the wall; the first load was about 2 MB, most of it two large paintings. Three changes, of the six offered: the loader is the cover on a first visit (it lifts when the first painting is decoded, the fonts are in and the hero has drawn, at its normal 4.8 s or up to 1.5 s later, and warms the work page meanwhile); the next painting is fetched only 4 s before its turn and never in the first 6 s; nothing of the 3D shelf or wall is loaded or built until a box is hovered, focused or pressed, with a quiet "Opening" line while a cold scene starts and a longer wait before giving up (3 s cold, 1.5 s warm). Measured the same way on the new build: no freeze when the brain section comes near, the worst frame at the hero's start 0.20 s (behind the loader), and the first opening of the shelf 0.25 s. Not offered or not taken: a smaller first painting, a lighter brain loop, and moving the functions' region nearer to India, which is his setting.

Checks: typecheck, lint, 2,155 tests and the build pass. Chromium at 1440 by 900: both page changes with the highlight and the cards traced frame by frame, the wall and the shelf opened from cold, no errors. Safari in the iOS simulator: the dock recorded at sixty frames a second through both changes. Not checked: his own Safari and Chrome before the release (he asked to publish if the checks passed), a real iPhone, a slow connection.

## The repository's front page (2 December 2026, evening)

His words: "also in vercel, delete the deployments which are no longer needed / Keep the documentation on git and remove the vercel one to optimise storage", then "label all the things on git", then "the read me is too technical / it should be simple and easy and focused on ym work and tnot too long".

- Vercel: of 90 deployments, 88 were deleted on his choice (all 83 previews and 5 older production ones). The live deployment and the one before it stay, so a rollback is still possible. Nothing in git was touched.
- GitHub: all 38 pull requests carry a round label and area labels; the two public releases are tagged `v1.0.0` (18 November) and `v2.0.0` (2 December) with notes; the repository has a description, the site's address and topics. He was asked which of these he meant and chose these three; the merged branches were left.
- The README: rewritten in his voice, about fifty lines: who he is, what he does, five videos with their views, who he has worked with, where to find him, and two links for the rest. What it said before is kept whole in `docs/development.md`.
- The README's opening (R78.2): he sent his own words for it, used as written: "I'm Aditya Bhoir. Most of the internet knows me as FragTaco. I am a freelance creative strategist from Mumbai. The site brings together who I am, what I have worked on, and how to reach me." They replace the opening that called him a video editor with six years of cutting. The site itself and the repository's description still say "video editor"; they were left as they are until he says otherwise.
- The short README reaches GitHub: he then pasted the old long README, which GitHub was still showing because the rewrite was waiting in a pull request, and said: "This is too long for the readme page - out this somehwere else or heavily compact this". Asked whether to merge the short one, he chose "Merge it now". It was merged to main the same evening.

## A way to reach out, and the way to My experience (2 December 2026, night)

His words, with a picture of another site's large "Reach out" section with three cards: "at the end of work / I want a section like this but very minimal / only two button / book a call / email me / also my expreience button should be orange and slightly prominent to guide people theree".

He was asked how the section should look, and answered: "similar style to work page - not copy this". For Book a call he chose "Build it, link later". For the experience button he chose "Solid orange pill".

What was built (R79):

- The closing block: under the "Worked with" row and a hairline, a "Reach out" heading in the same style as "Featured work", one comment line under it ("Have something to make? Pick one.", with the page's orange comment marker), and two buttons on the right, stacked under the words on a phone. No cards, no new colours. "Book a call" is the filled one (cream with the dark ground on it) and "Email me" is the page's outline pill. Both are at least 44 px tall, keep the page's focus ring, change only their colour on hover and do not move.
- Where they go: "Email me" opens the same Mail link as the dock. "Book a call" opens a booking link when the content has one; it has none yet, so for now it opens the Mail link with the subject "Book a call". The booking link is one optional field, `reachOut.callUrl` in `work.json` (https only), which also holds the block's heading and line. With no Mail link only a booking link button shows, and with neither the block is left out.
- The old "Reach out" pill in the clients' row is removed, so the list of names stands alone.
- The "My experience" button is now a solid orange pill with the dark ground's colour on it (5.7 to 1), a step larger than the other pills, with a small ">" after the label. On hover or focus the ">" moves 2 px and nothing else changes; with reduced motion it does not move. The orange now appears in six places, and the test that counts them was changed on purpose.

Checks: typecheck, lint and the tests pass. Not checked: the page by eye, the buttons on a phone, the Gmail window opening with the subject filled in, and the arrow in a real browser.

## The credits card (2 December 2026, night)

His words: "also make the credits section smaller / give credits to both ohshin and nina / ohshin's new website is ohshin.dev".

He was asked how it should get smaller, and answered: "Keep Photo, a nice pragrah to each of them, their socials as well, 3 at most". He was asked how Nina's credit should read, and answered: "both are design inspiration".

What was built (R80):

- The card holds two people and then two small facts. `credits` in `home.json` is now `people` (one to four, each with a name, a role, a paragraph, an optional photo and up to three links) and `facts`. The placeholder note (the dashed box) is gone from the content, the types and the styles, and the Framework, Styling and Type rows are gone. The Paintings and Trademarks rows are unchanged, and the Riot Games notice is word for word as before.
- Each person is a compact entry: a 52 px square photo with the old photo's rounded corners at half their size, the name on one line in the dot matrix face at 22 px (the old heading was two lines at 28 to 46 px), the role as a small 12 px label, the paragraph as 13 px body text instead of the large italic lead, and the links in one row that wraps only when it has to. Each link is at least 28 px tall. A hairline separates the two people and sets off the facts, which are last, at 11 px and dimmer than the people.
- Ohshin's entry reads "Design inspiration", links to ohshin.dev, his GitHub and his X, and keeps his photo. Nina's entry reads "Design inspiration" and links to niinale.com. It has no photo because none was supplied, so it shows a tile of the same size with her first letter. The tile is also what any entry shows when its photo is missing or fails to load, as the brain's facts do. Her site shows no social links, so only the site is linked. Both paragraphs were written for him and are his to change.
- The card's height was left alone: it keeps the shared size of the cards, so a card that needs less room simply ends early and the slide in and out and the rail are untouched. On a phone the card still scrolls when its content needs more room.
- Ohshin's row in `docs/redesign/credits.md` now reads "Design inspiration" with ohshin.dev, Nina has a row, and the three rows for the removed facts are gone. `content/README.md` describes the new fields.

Checks: typecheck, lint and the tests pass, with new tests for more than three links, no people, and a person with no photo. Not checked: the page by eye, whether the content now fits the card at 1440 by 900 without scrolling, the phone sizes, or the first-letter tile in a browser.

After the build, both changes were looked at in Chromium and reviewed once (R80.1):

- Seen at 1440 by 900, 375 and 320 wide: the Reach out block sits in one row on a wide screen and stacks on a phone, both buttons carry the mail link (the call button with the subject "Book a call"), and the orange pill reads clearly at the top. The credits card's content is 807 px tall where it was 1,011: both people show without scrolling at 1440 by 900, and only the two facts need a short scroll. On a phone the card scrolls as before.
- The review's fixes. The mail link is drawn only when it is a `mailto:` or an `https:` address, so a bad value in the content can no longer become a script link on the two buttons. On screens under 760 px the orange pill is the size of the page's other pills (44 px tall, 13 px type); at its full size it ran past the column's line at 320 wide. A photo in the credits card has an empty alternative text, because the name is the heading right beside it and was read twice. List keys in the card carry their position, so two entries with the same name or address do not clash. A link whose scheme is written in capitals still opens in a new tab and says so. An unused id on the block's heading was removed.
- Left as they are, from the same review: content objects do not refuse unknown keys, a Gmail address that routes after a `#` gets no subject (the site's own does not), and the credits card has no render test of its own.

Checks: typecheck, lint and 2,190 tests pass. Not checked: Safari, a real phone, and Gmail opening with the subject filled in.

Both changes were released on his word "merge" (3 December 2026). The live work page was checked for the Reach out block, its two buttons and the orange pill, and the live home page for both credits.

## A timeline of the journey (3 December 2026)

His words: "just show timeline for the journery".

He was asked what kind of picture, and chose "Milestone line" over a denser chart, with "Short labels".

What was made: one picture, 1920 by 1080, with a copy at twice the size. A single line runs from 9 July to 3 December 2026 with thirteen points: the site as it was, rounds 0 to 8, the pass on fonts, security and speed, the two releases, and the Reach out and credits changes. Each point has a date and a few words. Orange marks only the two releases and the line's end. A break mark reading "16 weeks" stands for the quiet stretch between July and November. Every date was checked against the git history and this log; the date of rounds 0 and 1 comes from this log alone. The picture and the script that draws it are kept outside the repository's history for now, until he says where it should live.

## The loader on the work page too (4 December 2026)

His words: "I want, on the website for the work page, the loader to also appear for someone coming to the website for the first time (because I might just send website/work to a few people, and I want the loader to appear on that page as well). It should not appear again and again for someone who is just refreshing the website. I just want the loader to appear the first time and not again and again, but it should appear on both pages."

The home loader ends by opening a painting and the work page has none, so he was asked what the loader should look like there. Of a full-length form (4.8 s, with the small name and the roles) and a name-only form (2 s), he chose "Name, logo, then page". He was asked how long the site should remember it, and of once a day and once ever he chose "Once per visit".

What was built (R81):

- A first landing on `/work` opens on a black cover: "Aditya Bhoir" grows and comes into focus and rolls away, the FragTaco logo rises letter by letter, and at 3.3 s the black fades over 0.45 s to the work page. The name and the logo are the home loader's own, at the same size, place and timing, so the two loaders read as one. The page loads behind the cover meanwhile.
- One loader per visit, shared by both pages. Whoever has seen it on `/work` does not get it on the home page, and the other way round. A refresh never replays it. A new tab, or coming back after closing the browser, plays it once more. Arriving on `/work` from another page of the site plays nothing, as before.
- It is skipped for a visitor who asks for reduced motion, and a visitor without JavaScript never sees the cover.
- The cover never traps anyone. It lifts when the page's fonts are in, at the latest a second and a half after its normal time, and the page unlocks by itself at 4.9 s even if the site's script never arrives.
- My experience has no loader: he asked for both pages, and it keeps its own arrival.
- The home loader is unchanged.

A fault found by looking at it and fixed before the review: the letters of the name never showed on the work page, only a black screen and then the logo. The easing the letters use was defined for the home page alone, and a style that names a missing value is dropped whole. The cover now carries the value itself, and a test checks that every value the cover's styles name exists on the work page.

Checks: typecheck, lint and 2,273 tests pass. Seen in Chromium on the local server at 1440 by 900 and at 375 wide: the name, the logo, the fade, the seen flag after it, no cover on a refresh, the home page's skipped form after the work loader, the home loader still playing on a fresh visit to the home page, and no cover on the way from home to work. Not checked: Safari, a real phone, a slow connection, and the built site (the local server is the development one).

After the build it was reviewed once (R81.1), and these were fixed:

- On a slow first visit the last letters of the logo could jump into place as the black faded. The cover's motion starts a little later than the page's first script, by the time the styles take to arrive, and the lift was timed from the script. The lift now follows the motion itself, and the longest wait went from one second to a second and a half to leave room for it.
- If the work page failed to load and showed the error page, the page stayed locked for a few seconds with nothing to unlock it. An error page no longer gets the loader's script. The home page had the same fault and is fixed with it.
- The address with a slash at the end (`/work/`) showed no loader and still counted the loader as seen. It now plays there as on `/work`.
- The Tab key could reach links behind the cover that nobody could see. It is held until the cover lifts.
- Tests were added for each of these, and one that checked nothing was replaced.

Left as it is, and worth knowing: a visit that starts on My experience and then goes to home or work by the dock sees no loader at all in that tab, because moving to either page from inside the site counts it as seen. The home page already worked this way.

Checks after the fixes: typecheck, lint and 2,286 tests pass, and the loader was looked at again in Chromium on the local server. The slow-connection case was reasoned from the code and covered by tests, not seen on a slow connection.

## The work page's loader opens like home's (4 December 2026, later)

His words, on seeing the loader on the work page: "Openings animation like the reveal on home page is missing here".

On home the painting opens from the centre behind a wobbling glass edge that bends the picture. That bend only works on a picture, and the work page is live text and videos, so he was asked how the page should open. Of a soft round opening and the plain fade as built, he chose "Glass edge from the centre". He was asked what the loader's logo should do meanwhile, and of fading out as the page opens and staying in the middle, he chose "Moves up into the page's logo".

What was built (R81.2):

- After the logo has risen, the black opens from the centre with the home reveal's own edge: the same uneven, moving outline, the same glint of light and the same warm rim, slowing as it nears the corners the way home's does. It takes 1.6 seconds. The one thing it does not do is bend what is behind the edge.
- Half a second into the opening, the solid logo glides up to where the page's logo in characters sits and dissolves into it, so one becomes the other. The page's own logo stays hidden until the solid one lands, so there is never a moment with two.
- The whole loader is now 4.4 seconds, up from 3.3, because the opening needs time to cross the screen. The page shows through the centre from about 3 seconds. Scrolling, clicks and the Tab key are held until the end.
- Where the browser has no graphics support, or the opening is not ready in time, the loader ends with the plain fade as before. The page unlocks by itself at 6.1 seconds if the site's script never arrives.
- The home loader is unchanged. Its opening's easing is now shared by both pages from one place.

Seen in Chromium on the local server at 1440 by 900 and 375 wide: the opening with its edge and glints, the logo's glide, the dissolve into the characters, and the page unlocked at the end. For about a third of a second the gliding logo passes over the line "I am a ..." under the page's logo; that is the path between the two places.

Checks: typecheck, lint and 2,408 tests pass. Not checked: Safari, a real phone, a slow connection, a browser without graphics support (covered by tests only), and the built site.

After the build it was reviewed once (R81.3), and these were fixed:

- A script that arrives very late (five seconds or more after the page) could start the opening with too little time left, and the safety timer would unlock the page in the middle of it: two logos for a moment, and the Tab key held a little past the unlock. Now an opening only starts when it can finish before the safety timer; otherwise the loader ends with the plain fade. If the safety timer does get there first, the loader stops at its next step and lets the Tab key go.
- If the opening is cut short (the graphics context is lost on the way), the solid logo used to stay where its glide had reached while the page's own logo appeared. It now fades out at once.
- On a browser that cannot animate the solid logo, it could sit over the page's logo. It now fades by a plain transition there.
- The dissolve is timed from the start of the opening, so a late timer earlier on does not push it past the end.
- The opening used to wait 200 milliseconds for a first frame that could never arrive after that point. The wait is gone: with no first frame, the plain fade takes over at once.
- Three notes in the code and one in the technical notes said things that were not true, and were corrected.

Left as they are, and recorded: the opening's shader is compiled the moment the loader starts, which on a slow device could cost a frame or two during the name; a browser with only software graphics still gets the opening (home's painting behaves the same way); and resizing the window during the glide lands the solid logo slightly off for the last moment before it dissolves.

Checks after the fixes: typecheck, lint and 2,425 tests pass, and the loader was looked at again in Chromium on the local server at 1440 by 900 (opening at about 2.9 seconds, the dissolve complete before the page unlocks at about 4.5). The late-script and cut-short cases are covered by tests, not seen in a browser.

## Real shorts, and the work page's logo (4 December 2026, evening)

His words, sent while the fixes above were being finished:

"Links to Short Forms" (21 links, listed below) "Add these for short form"

Under the seventh link: "(don't keep this and the one above side by side)"

"Also for the logo
can you move the logo up slightly slowly after the page reveal
and then add a linear vertical reveal for the page when it finally bblends"

"also fragtaco in ascii looks illegible on phones so we need to make the pattern borders proper"

"also when fragtaco moves up in it's place, do a simple fade effect rather than a hard cut for a smooth transition"

The links, in his order, with the share tracking after the question mark left off:

1. instagram.com/reel/DfXC6IBOmiy
2. instagram.com/reel/DcGh1SijcRN
3. instagram.com/reel/DdBBp3eIiZ7
4. instagram.com/reel/DWTqSygDSdS
5. youtube.com/shorts/lRohArXMeJ8
6. instagram.com/reel/DWY-H3pS-mB
7. instagram.com/reel/DYXO8t0s-Ia (not beside the sixth)
8. instagram.com/reel/DPoUQ0lDMad
9. instagram.com/reel/DPWURCjDKlg
10. instagram.com/reel/DAqenHOo0Xu
11. instagram.com/reel/C-IKYTaS69Q
12. youtube.com/shorts/s75uHy9C-Zg
13. instagram.com/reel/DIRIzigSczh
14. instagram.com/reel/DRugNdnDDUT
15. instagram.com/reel/DIWb6Y1yAy5
16. instagram.com/reel/C_afUweBetO
17. instagram.com/reel/DNQkPcdyhZl
18. instagram.com/reel/DKpOBwSyTvL
19. youtube.com/shorts/s4VzS7wJTSo
20. instagram.com/reel/DV_PbmpCNk-
21. instagram.com/reel/DQySTIFDM_e

He was asked four things before anything was built.

- How the short tiles should look, since Instagram gives no picture a site can load for long (its picture links expire within days). Of text tiles, his own cover frames, and a mix, he chose "My own cover frames": he exports one still per short and sends them, and until they arrive the tiles are text tiles.
- When the logo's move should start and how slow it should be. Of three, he chose "After the opening, slow": the black opens fully with the logo resting in the centre, then the logo drifts up over about 1.6 seconds.
- Which blend he wanted when the solid logo becomes the logo in characters. He chose "Soft wipe, top to bottom": a soft-edged line travels down the logo over about 0.8 seconds, the characters above it and the solid logo below.
- How the logo in characters should be made readable on phones. His answer, in his own words: "Fogure it out to just make sure that everyone can read it".

### What was built (R82)

**The shorts.** The 21 links are in `content/site/work.json` in his order, with one change: the seventh and eighth swap places, so the two Atique Kudchi reels sit two apart and are never beside or above each other at any column count the grid uses (9, 6 and 4). A test holds that. Each short is one link that opens in a new tab: a 9:16 tile, the client's name in brackets under it, then a title. Until his cover stills arrive the tile is plain with a small "IG" or "YT" mark in its corner. No picture was taken from Instagram or YouTube. A cover is a file under `public/work/shorts/` named after the short's id, and the tile shows it once the entry names it (`content/README.md` says how).

Calls made here, his to change:

- The titles are written from each reel's caption, since reels carry no title. He can reword any of them.
- His own four reels are tagged "FragTaco".
- Savaari and Atique Kudchi are new names. They are on their shorts but were not added to the "Worked with" list.

**The logo's move.** The black opens with the logo resting in the centre. As the opening finishes (1.5 s in) the logo drifts up to its place over 1.6 s on an ease that starts and ends slowly. The glow round the logo fades out on the way up, so there is none left for the wipe to cut in a straight line.

**The blend.** When the logo lands, a soft-edged line travels down it over 0.8 s. Above the line is the logo in characters, below it the solid logo, and the two add up to one whole logo at every moment, so nothing cuts or doubles. Browsers that cannot do the wipe cross-fade instead. The line under the logo ("I am a ...") and the comment line are hidden until the logo lands and fade in over 0.6 s, so the logo never travels over them.

**The length.** The opening now runs 3.8 s after its cue, about 6.6 s from the first paint, and the page stays locked until the logo lands. The safety unlock moved to 8.3 s. If the script arrives too late for the full opening to fit (after about 4.4 s), the plain fade plays as before.

**The logo in characters on phones and tablets.** Under 1056 px wide a thin cream outline of the logo's shape and a faint fill sit under the characters, so the word reads at any size even where the characters are too coarse to carry it. Under 760 px the logo also spans the full column (343 px on a 375 px phone, up from 280). The wide layout is unchanged.

### What was checked, and what was not

Checked in Chromium on the dev server at 1440 by 900, 900 by 1000 and 375 by 812: the opening, the drift, the wipe frozen at four points, the landing within a pixel of the page's own logo, the top lines fading in, the lock ending and the visit being remembered. No sideways scroll at any of the three. Typecheck and lint are clean and all 2,470 tests pass.

Not checked: Safari, a real phone, a slow connection, a browser without WebGL, and the built site.

### The review, and its fixes (R82.1)

One Opus review of the shorts and R82. It found nothing serious: no way for the page to stay locked or the cover to stay up, the shorts' data clean, each short's link named properly for screen readers. Six small things were fixed:

- **A work tab opened in the background.** A hidden tab draws no frames, so the black never opened while the logo moved behind it, and the solid logo showed over the page's logo at the end. A canvas that has drawn nothing by the logo's cue now takes the plain fade.
- **The wipe's line now moves for all of its 0.8 s.** It had been visibly moving for only about 0.5 s of it, with a still stretch before and after.
- **The glow is gone before the wipe starts.** It fades over the 1.5 s before the wipe, not the whole 1.6 s of the drift, so no trace of it is cut in a straight line.
- **The logo no longer flashes back** if the safety unlock gets in first: its fade starts from how it looks at that moment, not from full.
- **Only the two lines under the logo wait for the landing.** The rule had also caught the comment line in the closing block at the foot of the page (never seen, since the page is locked at the top then).
- **A browser that will not animate the glow still gets the drift**, and a drift that fails outright falls back to the fade.

Left as it is: the finished animations stay on the hidden cover's logo after a normal end. Nothing shows, and clearing them would need one more timer.

Checked again in Chromium at 1440 by 900: the wipe frozen near its start and its end, no glow left at the landing, the cover hidden and the visit remembered at the end. Typecheck and lint are clean and all 2,484 tests pass. The background-tab case is covered by tests only.

## The work page's loader: logo first, then the whole page (5 December 2026)

After the final preview of R82 he wrote:

> the logo goes up very slow
> make it slightly faster and after the logo goes up the page appears all of the oage appears after that not just the top part

### What was asked back, and his answers

Two questions, with options.

1. **How the whole page appears once the logo is up.** The new order was put to him first: black screen with the logo, the logo glides up to its place, and only then the whole page appears (in R82 the page opened first and only the "I am a ..." line waited). Options: a top to bottom wipe of the whole screen (recommended; the glass opening would no longer play on this page), the glass opening moved later, or a plain fade. His answer: **"Top to bottom wipe (Recommended)"**.
2. **How fast the logo glides up** (1.6 s in R82). Options: 1.2 s (recommended), 1.0 s, 0.8 s. His answer: **"1.0 second"**.

### More asks while R83 was being built (5 December 2026)

Three messages, in this order.

> can you also fetch the cover image for all the IG adn YT reels for now

He was asked where the 18 Instagram covers should live, since Instagram's picture links expire within days and a cover only shows if a copy is saved. Options: in the site for now (recommended; they then also sit in the public repo, replacing the earlier rule that no Instagram picture is stored there, until he sends his own frames), or on this computer only. His answer: **"In the site, for now (Recommended)"**. The 3 YouTube Shorts load their picture from YouTube when the page is viewed, as the long videos do.

> also rename
>
> Atique Kudchi to Frido
> Fragtaco to personal
>
> and for long form
> Show the 2026 ones first and then the older
> Two videos from the same channel should be spaced apart
>
> Remove the //Long form and //short form
>
> Duplicate featurework - increase font size slightly and make them
>
> Featured Long Form
> Featured Short Form

> In Clients add
> Licious
> Elra
> Savaari Foods
> Scalpe
> Supa
>
> Add IG pages for all except supa
> https://heysupa.com/ ad thiis for that

### What was built (R83)

**The loader's new order.** Black screen, the name, the solid logo rises in the centre, as before. Then the logo glides up to its place over the black in 1.0 s (it was 1.6 s). Only then does the page appear: one soft line travels down the whole screen in 0.9 s, with the page above it and black below it. The logo turns into characters as the line passes it. About 5.2 s in all, down from 6.6 s. The safety unlock moved from 8.3 s to 6.85 s.

**What went.** The glass opening no longer plays on the work page, and its files were removed. Home is untouched. Nothing on the page is hidden under the cover any more, so the rules that held back the "I am a ..." line and the logo in characters are gone too.

**Fallbacks.** If the page's logo cannot be found, the wipe starts with the logo still in the centre. If the script arrives too late for the whole sequence, or the tab is in the background when the logo is due to move, the black fades out instead. Browsers that cannot do the wipe fade the black out over the same 0.9 s.

### The review of R83, and its fixes (R83.1)

One Opus review. Nothing serious: no way for the page to stay locked or for the black to stay up or come back. Five small things were fixed:

- **The end now waits for the wipe.** The loader's end was timed from the logo's cue, so a busy moment could cut the last of the wipe short. It is now timed from the moment the wipe starts, with 50 ms to spare.
- **A tab in the background.** If the logo's cue comes while the tab is hidden, the black fades out instead of playing a glide nobody sees.
- **Three tidy-ups**: a test that checked nothing, a test with a stale name, and a muddled comment.

### What was built for the other asks

**Covers.** All 18 Instagram covers were fetched from each reel's own page on 5 December 2026 (360 by 640) and saved with the site's files, on his answer above. The 3 YouTube Shorts load their picture from YouTube when the page is viewed. They are stand-ins until he sends his own frames.

**Tags.** "Atique Kudchi" is now "Frido" and "FragTaco" is now "Personal" on the shorts.

**Long form order.** All of 2026 first, then 2025, 2024 and 2023. Inside a year no two videos for the same channel sit next to each other where that can be avoided, and the most viewed come first. The first eight of that order are the first view. The five older videos are all Bharat in Germany!, so those do sit together.

**Headings.** The "// Long form" and "// Short form" rows are gone, and with them the "8 of 21" count (the "Show all 21" button still gives the total). "Featured work" became two headings, "Featured Long Form" and "Featured Short Form", at 28 px (it was 24). On a phone they shrink a little so each stays on one line. The "Reach out" heading shares the style and is 28 px too.

**Clients.** Licious, Elra, Savaari Foods, Scalpe and Supa were added to "Worked with". Licious and Savaari Foods link to their Instagram pages and Supa to heysupa.com. Elra and Scalpe are plain names for now: their Instagram pages could not be confirmed, and he was asked for the links.

### What was checked, and what was not

Checked in Chromium on the dev server at 1440 by 900, 900 by 1000 and 375 by 812: the glide landing exactly on the page's logo, the wipe frozen halfway (page above the line, black below), the end with no flash, the lock ending and the visit being remembered; the new headings, the long form order with "Show all", all 21 covers loading, the tags and the client list. No sideways scroll at any width. Typecheck and lint are clean and all 2,429 tests pass.

Not checked: Safari, a real phone, a slow connection, and the built site. The background-tab and late-script cases are covered by tests only.

### The recent work video (5 December 2026)

He sent a video file ("Recent Work.mp4", 35 seconds) and its YouTube link, `https://youtu.be/lbf5MSALiB8`, and wrote:

> Add this video in the showreel, but call it a highlight of my recent work and not a showreel

He was asked how it should show in the big cell. Options: play silently in the cell (recommended; a compressed copy of his file, muted and looping once it scrolls into view, a click opens YouTube with sound, a still under reduced motion), or a thumbnail that opens YouTube. His answer: **"Play silently in the cell (Recommended)"**.

Once the video was in the cell he sent a picture of the empty band under the line "A highlight of my recent work." and wrote:

> reduce this negative space

The band was there because the cell covers two rows of the grid, which is taller than a 16 to 9 video of that width with its two lines of text. A first fix let the video fill the cell, which removed the band but cropped about a third of the video's width. He was shown that and asked how the big cell should use its space. Options: a wider cell with the whole video (recommended; three columns wide, two videos stacked beside it), keep the cropped fill, or the whole video with a larger caption. His answer: **"Wider cell, whole video (Recommended)"**.

### What was built for the recent work video

**The video.** A small silent copy of his file was made for the site: 960 by 540, no sound, 3.1 MB (his file is 90 MB), with its first frame as the still. It plays muted on a loop inside the big cell once about a third of the cell is on screen, pauses when it leaves the screen or the tab is hidden, and is only fetched when it first plays. Visitors who ask for reduced motion see the still. A click opens the YouTube video in a new tab, with sound.

**The words.** The cell reads `[RECENT WORK] [35 SEC]` and "A highlight of my recent work." Nothing a visitor sees or hears says "showreel" any more.

**The wider cell.** On wide screens the cell is three columns wide and two rows tall, with the first two long form videos stacked beside it. On tablets and phones it takes a whole row. The video is 16 to 9 at every width and is never cropped. On wide screens a little space is left under its text, 19 px at 1440 wide (the band he pointed at was about 157 px).

**The first view** of long form is six videos, down from eight, so every row is complete at every width. "Show all 21" adds the rest.

Checked in Chromium on the dev server at 1440, 1280, 1100, 900 and 375 wide: the video playing muted, shown whole, no sideways scroll, six videos and no empty cells in the first view. Not checked: Safari, a real phone, and the built site with its production headers.

One short Opus review of the video cell and the wider cell found nothing serious. Two small things were fixed: the technical notes still described the cropped fill, and the `video` field now takes only a file from the site itself (a video from another site would be blocked by the site's own security policy and the cell would silently show a still). Left as it is: on a wide screen the video can start loading while the first-visit loader is still up. It cannot delay the loader, and it means the video is already moving when the page appears.

### The recent work video in colour (5 December 2026)

Looking at the dev server, he wrote:

> show the showreel in color always

Until now the recent work video was grey and a little dim at rest, and in full colour only while the pointer or the keyboard focus was on its cell, like every other picture on the page. It is now in full colour and at full brightness all the time, as is its still (the picture shown before it plays and under reduced motion). The long form thumbnails and the shorts' covers are unchanged: grey at rest, colour on hover and focus.

This was one rule in the page's styles, a test for it and the notes, so it was made directly, with no separate build or review pass. Checked in Chromium on the dev server at 1440 and 375 wide: the video has no grey filter and full opacity at rest, and a long form thumbnail beside it is still grey.

## The brain: more videos, more books, two new nodes (5 December 2026)

He sent two pictures (the Chess.com pawn and the McLaren Formula 1 Team logo) and wrote:

> on the home page for the brain
> refresh the playlist to add the rest of the videos in the wall
>
> Books you have to add-
> Careless People
> The SIlent Patient
> The Outsider by Vir das
> Butter
> Range by David Epstein
> Madonna in a furcoat
> The Black Swan by taleb
> The Vegetarian
>
> Add new nodes - use better headings and subtexts for these when you put it
>
> 1000+ rating in chess - use the icon
> Mclaren F1 - WHatever it takes (make the black part white)

He was asked four things about the two new nodes before anything was built.

- **Where they stand on a wide screen.** Options: the two empty corners (recommended; chess top left, McLaren bottom right, mirroring Ascendant 1 and Cat dad), under the two boxes, or all four facts further out in the corners. His answer: **"The two empty corners (Recommended)"**.
- **How the McLaren logo shows.** Options: the whole logo beside the words (recommended), the whole logo above the words, or only the orange mark in the same 52 px square as the other icons. His answer: **"Only the orange mark"**. So the letters he asked to turn white are not shown at all, and the name is in the words.
- **The chess node's words.** Options: "1000+ ELO / Chess rating" (recommended), "1000+ ELO / Still hanging my queen", "CHESS 1000+ / Climbing, one blunder at a time". His answer: **"1000+ ELO / Still hanging my queen"**.
- **The McLaren node's words.** Options: "WHATEVER IT TAKES / McLaren F1 fan" (recommended), "TEAM PAPAYA / Whatever it takes", "MCLAREN F1 / Whatever it takes". His answer: **"TEAM PAPAYA / Whatever it takes"**.

While the eight books were being added to the fourteen already on the shelf, he wrote:

> remove the previous books
> only keep the current ones I sent

So the shelf holds only his eight. The fourteen that were there before were stand-ins chosen when the shelf was built.

Then, with the two new nodes on the page, he wrote:

> also add a box around the nodes of chess mclaren and valorant cat
> It can be a differnet liquid glass box so that it doesn't feel flat

He was sent one picture of three glass boxes drawn on the real page and asked which the four nodes should get. Options: B, a liquid capsule (recommended; round ends like the dock, a bright top edge and a deep shadow), A, clear glass (the corners of the reading and watching boxes, a faint fill and a thin bright rim), C, tinted glass (a rounded rectangle whose glass picks up each icon's colour), or the capsule of B with the tint of C. His answer: **"C: Tinted glass"**.

### What was built for the brain

**The wall.** The playlist was read again: it has 115 videos now, 6 more than before. The wall could hold only 112 (its thumbnails share one picture in the graphics card, and that picture has a largest size), so the room for each thumbnail was made a little shorter and the wall now holds up to 128. A thumbnail is stored slightly squeezed and stretched back on its tile, which does not show at the size the tiles are. Past 128 videos the wall would need a second picture.

**The books.** The shelf now holds his eight books and nothing else, in his order: Careless People (Sarah Wynn-Williams), The Silent Patient (Alex Michaelides), The Outsider (Vir Das), Butter (Asako Yuzuki), Range (David Epstein), Madonna in a Fur Coat (Sabahattin Ali), The Black Swan (Nassim Nicholas Taleb) and The Vegetarian (Han Kang). Each has a spine in the family of the others (its own cloth colour, one ink and a title face the shelf already uses, with no small emblem at the top), and its real cover from Open Library, loaded when the shelf is viewed. The Outsider has no cover on Open Library yet, so it shows a cover drawn by the site, and its dark blue and gold are a choice of mine, not taken from the book. Page counts are from Open Library. The books' heights are estimates for seven of the eight. Each book carries a stand-in note until he writes his own. The spine designs of the fourteen books that were removed are kept in the code, unused, in case some of them come back.

**The two nodes.** Chess stands top left with the pawn he sent: "1000+ ELO" and "Still hanging my queen". McLaren stands bottom right with the orange mark cut out of the logo he sent: "TEAM PAPAYA" and "Whatever it takes". Each has its own thin line to the brain. On a phone the order is Ascendant 1, 1000+ Elo, Cat dad, Team Papaya. Nothing that was there moved.

**The glass boxes.** Each of the four facts sits in a rounded glass box: a faint cream fill with a bright top edge, a soft glow of the icon's own colour behind the icon (green for the pawn and the rank badge, orange for the McLaren mark, cream for the cat) and a shadow in the same colour under the box. The reading and watching boxes are unchanged. Nothing in the glass blurs or moves, so it costs the page nothing.

**Credits.** A line was added under Riot's notice, which is unchanged: "Other marks: The Chess.com pawn and the McLaren speedmark are trademarks of their owners, Chess.com, LLC and McLaren Racing Limited. This site is not affiliated with or endorsed by either." This line was not asked for. It was added because the two marks belong to others, as the Valorant badge does.

### What was checked

In Chromium on the dev server: the six nodes at 1440, 950 and 375 wide with nothing overlapping and no sideways scroll; the wall opening with "115 videos" and its thumbnails undistorted; the Credits card holding the new line. The 3D shelf was checked in a headless Chrome at 1440 by 900 and 390 by 844, first with all 22 books and then with his eight: it draws, the eight fit the screen whole at 1440 by 900 and slide sideways on a phone. In the reading box the pile of books is shorter than it was, because there are fewer books in it.

Not checked: Safari, a real phone, and the built site.

The glass boxes were checked in a headless Chrome at 1440 by 900 and 950 by 700 and in Chromium at 375 wide: nothing overlaps, the section is still exactly one screen tall at 1440 by 900 (the boxes' extra height goes outward, away from the brain), and on a phone the four boxes are the same width.

One Opus review of the wall, the books and the two nodes found nothing serious in the code. Its small points were fixed: the page's own test now checks all four facts and their order, and a test name and a comment that still described the old sizes. Left as they are: two of the audit tool's recorded step files (`scripts/audit/box-open.json` and `scripts/audit/wall.json`) still carry the old counts of books and videos. Those tools were not run in this round and are regenerated when they are next used.

A second short Opus review, of the cut to his eight books and of the glass boxes, also found nothing serious. Two small gaps in the tests were closed: the checks on how a spine is laid out now also run over three of the designs kept off the shelf (his eight have no emblem, so that part was no longer being checked), and the list of the fourteen old designs is now checked name by name. Left as it is: `docs/case-study.md` still says 14 books. The case study is rewritten once at the end.

## The line under the name (5 December 2026)

His words: "also changed the home page subtext  to / Editor - Creative - Design / merge after this".

The line under his name on the home page now reads "Editor - Creative - Design". It was "Creative Editor - Side Quests Maxxer". Nothing else changed: the About card still says "Creative Editor, Mumbai." because he asked only for the line under the name.

He gave the word to merge this branch to main after the change.

## A real domain, and being found in search (5 December 2026)

### The domain

His words: "I want to buy domain and chage the vercel link to a dproper domain / What are the steps I shoudl follow". Then, with Namecheap's offer of a paid SSL certificate pasted in: "so i need to buy this". Then: "i am buying it from namecheap".

He was given the steps: buy the name, add it to the project in Vercel, copy the two DNS records Vercel shows into Namecheap, wait for it to verify, then redirect the old address. The paid SSL certificate is not needed, because Vercel issues the certificate itself for free. Nothing was bought or changed by me. The domain is his to buy, and the name was not known when this was written.

### Search

His words: "we also need to improve metadata and seo of the website so that when people search fragtaco video editor my name it shows up".

What was found on the live site: the title was "FragTaco - Aditya Bhoir"; no page had a description (one was written long ago, but each page's own title replaced it); a pasted link showed no picture or text; there was no robots file, no sitemap, and nothing telling a search engine which address is the real one or who the site is about.

He was asked three things.

- The title in search results. He picked the first option, "Aditya Bhoir (FragTaco) - Video Editor, Mumbai", and wrote: "first one but make it cretive strategistfirst one but make it". So the title is "Aditya Bhoir (FragTaco) - Creative Strategist, Mumbai".
- The description under it. He picked "Editor and strategist": "Aditya Bhoir, known online as FragTaco, is a video editor and creative strategist from Mumbai. See his work for YouTube creators and brands, his experience, and how to reach him."
- The picture a pasted link shows. He picked "Home page look": the logo over The School of Athens.

While it was being built he added: "remove the boxes on the side in the final image (for pasting links) / just the image and the center text boxes".

### What was built

- Every page now has its own title and description. Home has the two above. The work page: "Work - Aditya Bhoir (FragTaco)" and "Videos, shorts and brand work by Aditya Bhoir (FragTaco), video editor and creative strategist from Mumbai." The experience page: "My experience - Aditya Bhoir (FragTaco)" and "How Aditya Bhoir (FragTaco) went from engineering student to video editor, producer and freelance creative editor, told as a climb up Olympus Mons on Mars." The words for the work and experience pages are mine, not his.
- "Video editor" is not in the home title, by his choice. It is in all three descriptions and in the facts given to search engines, so that a search for it can still find him.
- A pasted link now shows a picture, a title and a description on WhatsApp, X, LinkedIn and the like. The picture is the home page as it opens, 1200 by 630: only the painting, his name, the logo and the line under it. The side tabs, the dock, the "My Interests" cue and the painting's caption are left out, as he asked.
- Every page tells search engines, in the form they read, that the site is about a person named Aditya Bhoir, also known as FragTaco, a creative strategist and video editor in Mumbai, and that the YouTube, Instagram and X accounts are his.
- A robots file and a sitemap of the three pages (home, work, experience).
- Each page names its one real address, so the old and new addresses are not counted as two sites.
- A page that does not exist asks search engines not to list it.
- The site's address is written in one place in the code. When his domain is live, that one line changes.

### What was checked

On the dev server: each of the three pages serves its title, description, address, share picture and the facts about him; the robots file and the sitemap answer; a missing page asks not to be listed. The share picture was looked at.

Not checked: how Google, WhatsApp or X show it, which can only be seen once it is live; Safari; a real phone.

### What is his to do after it is live

Google does not list a site at once. Adding the site to Google Search Console and sending it the sitemap is the quickest way, and needs his Google account. Putting the site's link in his YouTube, Instagram and X bios also helps, since those accounts already come up for "fragtaco".

### The review, and the merge

When the picture was shown he wrote: "merge fast to public as well".

One Opus review. It found one thing that mattered: the facts about him were first put in through the home page's own tags, which the site's security rules do not like (that kind of tag carries no security stamp, and the browser would have made it afresh, and reported it, on every return to the home page). They are now written once into the frame every page shares, with the stamp, and so sit on all three pages. Also fixed: a test that would have failed on the day the address changes to his domain; the facts now give the home address in the same form as everywhere else and say plainly that the site is this person's; three lines in the technical notes that were not accurate. Left as it is: wrapping the facts in a "profile page" form, which is optional.

Not checked: the security rules are only sent by the live site, so the stamp was checked on the dev server and in the tests, not under the live rules before the merge.

## The designations on the work page (5 December 2026)

His words: "on the work page designations / Video Editor / Video grapher / Graphic Designer / Motion graphics designer / Social media manager / social should be last".

The line "I am a ..." at the top of the work page now goes through five words in this order: Video Editor, Videographer, Graphic Designer, Motion Graphics Designer, Social Media Manager. It was six: Video Editor, Social Media Manager, Graphics Designer, Videographer, Motion Graphic Designer, Creator.

Read from his list, not said in so many words: "Creator" is gone because it is not in his list; "Video grapher" is written as the one word "Videographer", as it was; the capitals follow the old list.


He then wrote: "merge directly don't preview". So it was merged to main without being looked at in a browser first. The tests, typecheck and lint pass.

## A paragraph out of the About card (5 December 2026)

His words, sent while the designations were being merged: "It started with gaming montages. Syncing frags to beat drops taught me the one lesson that still runs my whole practice: the edit is felt before it is seen. If the cut lands a frame late, everyone notices and nobody can tell you why. / Remove this from about as well".

That paragraph is gone from the About card on the home page. The card now has three paragraphs: who he is, his recent work, and what he collects. Nothing else in the card changed.

It was merged to main without a look in a browser, on his word just before ("merge directly don't preview"), read as covering this change too because he sent it "as well" while that merge was running.

## A run of small changes to the home page (5 December 2026)

He sent these one after another while the earlier ones were being built, and asked for one merge at the end: "do all this and then finally merge for the main website", and later "merge to main after all these changes and after that clean up vercel's backend to make sure storage is optimised".

### The About text

His words: "Most recently, I led content strategy end-to-end for Bharat in Germany (editing, packaging, and publishing cadence across YouTube and Instagram) while running a freelance practice on the side: brand films, music videos, and motion graphics packages built from scratch. / When I'm not on the timeline, I'm collecting references: title sequences, anime openings, Renaissance paintings with better composition than most modern posters. / this too / replace with / Most recently, I led content strategy end-to-end for Bharat in Germany (editing, packaging, and publishing cadence across YouTube and Instagram). I left the full-time role in December 2025 to start my freelance practice for agencies, brands, YouTube channels ranging from Long Form documentaries to Short Form videos, podcasts and much more / Improve the wording on this to amke sure it ssounds proper".

Read as: both paragraphs go, and his new one takes their place. The About card now has two paragraphs. The second reads: "Most recently, I led content strategy end-to-end for Bharat in Germany (editing, packaging, and publishing cadence across YouTube and Instagram). In December 2025 I left that full-time role to start my own freelance practice, working with agencies, brands and YouTube channels on everything from long-form documentaries to short-form videos, podcasts and more." The wording of the second sentence is mine, from his.

### The tabs' highlight

His words, with a picture of a tab's corner: "the highlight on about and credits is clipping fix that as well". Then: "also the highlights on adbout it doesn't show up until you click on it and save that info. The highlights show up as soon as the mouse is hovering on it and if it has been clicked on."

The cream ring on the About and Credits tabs was a square, cut off by the card's round corners. It now bends with them. It also used to appear only once a tab had been pressed. It now shows as soon as the pointer is over a tab, stays while that tab's card is open, and still shows for the keyboard.

### The push-out on hover

His words, with a picture: "the boxes push out with an orange boxbut the pushed out section should be dark like the actual box when it opens up", then "both boxes".

When the pointer is over a tab the card comes out a little. The strip that showed beside the tab was painted orange, so the tab seemed to grow wider. That orange band is removed on both tabs: the strip is now the card's own dark body, the same as when the card opens.

### A thank you in the credits

His words: "also add a divider at the bottom of credits / Special thanks to my girlfriend Yashashvi for being the best girlfriend and incredibly supportive of everything that I do. / Improve the wording".

The Credits card now ends with a thin line and, under it: "Special thanks to my girlfriend, Yashashvi, for being the best and for supporting everything I do." The wording is mine, from his.

### The two boxes on the brain

His words: "give the book shelf and youtibe wall a tint as well to match all other boxes / consistent design on that brain section".

The reading box and the watching box are now the same tinted glass as the four facts: the same corners, a bright top edge, a thin line and a soft shadow in the tint, with the tint gathered at the left behind the words. The colours are my pick, not his: a warm amber for reading and red for watching.

### The Creation of Adam

His words, with the painting: "also fix the creation of adam with this website and adjust the pos and scale so that the hands are in the center".

Read as: make this painting sit properly on the home page, with the two hands in the middle. The stored picture was trimmed so the point where the fingers almost meet is its exact centre, and it is shown centred. A quarter of the width at the right and a little at the bottom are gone from the file; on a wide screen those parts were mostly off screen once the hands are centred. The fingers now meet behind the logo, at the join between its two halves. The picture he attached was not put in: it is the same painting as the stored one, which is larger.

### What was checked

In a headless Chrome on the dev server: the ring on both tabs at rest, under the pointer, with the card open and after it closes; the dark strip on hover; the Credits card open and scrolled to the new line; the About card open; the brain at 1440 by 900 (still exactly one screen), 950 by 700 and 390 wide; the Creation of Adam at 1440 by 900, 1920 by 1080 and 390 wide.

Not checked: Safari and a real phone.

