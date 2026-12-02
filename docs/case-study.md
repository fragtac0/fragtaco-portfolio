# Case study: redesigning the FragTaco portfolio

This is the story of how the personal site of Aditya Bhoir (FragTaco), a video editor in Mumbai, went from an older Remix site to the redesigned one that went live on 18 November 2026, and how round 8 (29 November to 2 December) then redid the work page, the home page's two blocks and the page change. It is written for someone who was not there: what Aditya asked for in each round, what was built in response, what was tried and taken out, and how the site changed along the way.

The site is live at https://fragtaco-portfolio.vercel.app. The code is a Remix and React app; [the technical notes](development.md) say how to run it. The 18 November release is the story's first ending. Round 8 is built and is not part of that release: it sits on the branch `r8/work-page`, and [the log](redesign/feedback-log.md) records when it reaches the live site. Where a section below describes the site "as released", it means 18 November.

Every number below comes from a file in this repository, and each section says which. Where two files disagree, the later one is used and the text says so. The full record is [the feedback log](redesign/feedback-log.md) (about 1,450 lines, one section per round). This page is the short version of it. [The docs index](redesign/README.md) lists everything else.

## Contents

1. [The site at a glance, then and now](#the-site-at-a-glance-then-and-now)
2. [Where it started](#where-it-started)
3. [Round 0 and round 1: the brief and the first mockup (1 November)](#round-0-and-round-1-the-brief-and-the-first-mockup-1-november)
4. [Round 2 and round 3: v3 and v4, signed off (2 November)](#round-2-and-round-3-v3-and-v4-signed-off-2-november)
5. [Round 4: the built shelf and walls (5 November)](#round-4-the-built-shelf-and-walls-5-november)
6. [Round 5: audit, polish and the work page (11 November)](#round-5-audit-polish-and-the-work-page-11-november)
7. [Round 6: feedback on the built preview (11 to 13 November)](#round-6-feedback-on-the-built-preview-11-to-13-november)
8. [Round 7: previews, build and four follow-ups (12 to 17 November)](#round-7-previews-build-and-four-follow-ups-12-to-17-november)
9. [The modern web pass (16 to 18 November)](#the-modern-web-pass-16-to-18-november)
10. [The release (18 November)](#the-release-18-november)
11. [Round 8: one simple work page, the brain and a plain fade (29 November to 2 December)](#round-8-one-simple-work-page-the-brain-and-a-plain-fade-29-november-to-2-december)
12. [The three pages, as released (18 November)](#the-three-pages-as-released-18-november) and [the pages after round 8](#the-pages-after-round-8)
13. [How the work was run](#how-the-work-was-run)
14. [Tried and taken out](#tried-and-taken-out)
15. [What is left for the owner](#what-is-left-for-the-owner)

## The site at a glance, then and now

| | Round 4 (5 November, the first public review link) | Released (18 November) | After round 8 (2 December) |
| --- | --- | --- | --- |
| Pages | The redesigned home page, and the work page from the older site | The home page, `/work` (My portfolio), `/work/long-form`, `/work/short-form` and `/experience` (My experience) | The home page, `/work` (one page) and `/experience`. The two old work addresses redirect to `/work` |
| Home | Painting hero, two cards, two blocks, a 3D shelf and a video wall that opened as layers | The same scene, rebuilt: the two blocks hold the live shelf and wall, drawn small, and opening is one move | The hero is the same. Under it, "Inside my head": a looping video of a particle brain with four branches. The boxes hold flat pictures, and the shelf and the wall open by sliding up |
| Work | The older work page, still as it was before the redesign | Four rings turning around a short intro, and two flat walls of videos | One page: the logo in characters, a decoding line, featured long and short form with view counts, a "Worked with" list, and a sandpile behind it |
| Experience | Not built | A map of Olympus Mons on Mars with a trail of nine milestones | The same map, reached from a link at the top of the work page |
| Moving between pages | A plain page load | One slow radial reveal from the centre of the screen, with the hero painting's liquid at the edge | A plain crossfade of 500 ms |
| Fonts | Google's font servers | Eleven families served from the site itself | The same |
| Security headers | None | A full set, with an enforced content policy | The same, unchanged by round 8 |
| Tests | Not counted in the log | 2,561 tests in 187 files | About 2,100 (2,113 at the last log entry). The tests of the removed rings, walls and glass left with them |

The tests row is from the end of the web pass ([the log's final status](redesign/feedback-log.md#the-modern-web-pass-final-status-18-november-2026)). Round 7 ended at 2,476 tests in 174 files. The round 8 figure is the last count in [the log](redesign/feedback-log.md).

![The released home page at 1440 by 900: the Consummation of Empire by Thomas Cole behind the FragTaco logo, with the credits and about tabs at the sides and the dock at the bottom](redesign/compare/round7/r7-tabs-rest-1440.jpg)

## Where it started

Before this work, `main` held an older site. The only record of it is the commit history (July and August 2026) and the content files it had: a hero with a shuffling painting, a "fact shuffler", a row of editing tools, a reel page with a timeline drawn like a video editor's scrubber, and a clients section. It had two routes (the home page and `work`) and the page-view counter's endpoint. The history from 9 July to 30 August 2026 is numbered T1 to T7 and R1 to R23 in the commit subjects, so the redesign's commits carry on from R24.

The redesign did not start from that code. It started from a brief and a mockup, which is why this story starts with round 0.

## Round 0 and round 1: the brief and the first mockup (1 November)

Source: [feedback log, rounds 0 and 1](redesign/feedback-log.md#round-0-the-brief-2026-11-01).

**What he asked for (round 0).** A loader (the name, then the logo, then a liquid-glass refraction that reveals a painting). A hero with the name, logo and roles centred ("Creative Editor - Side Quests Maxxer"). Three directions out of the hero: right for an intro with a photo, left for Ohshin's credits, down for books and YouTube recommendations. A video section built from a 51-video YouTube playlist, and a 3D books section. The process was set at the start: design first, then a detailed build plan, then one pull request per part, with commits numbered on from R23.

**What was built.** Nothing yet. The first step was a mockup, [v1](redesign/mockups/home-v1.html), with two options each for the books and the videos.

**Round 1 feedback on v1.**
- The logo was cut off and sat in a box. It should be the two SVGs side by side in cream, the Devanagari word outlined and TACO filled.
- The side panels should be blocks that slide over a blurred hero, not separate pages.
- Books: take option B, the shelf, with real texture. Videos: option B, the fisheye wall, no duration stamps, a large wall that moves very slowly.
- The loader should grow from the centre, name first, then logo, then reveal, with paintings changing through liquid glass.
- Below the hero: two blocks, "What I am reading" and "What I am watching", each expanding into the real thing. He asked whether this was a good idea.

**What v2 did.** Rebuilt the logo, made the cards slide over a blurred hero with a breathing glow at the edges, gave the shelf cloth-grain spines and the wall a drifting surface of all 51 thumbnails, and built the two blocks with live peeks. The answer to his question was yes, with conditions: the peeks must show real content, the expansion must stay on the page, Esc, Close and Back must all return, each view gets its own link (`#reading`, `#watching`), and the heavy scenes load only when asked.

## Round 2 and round 3: v3 and v4, signed off (2 November)

Source: [feedback log, rounds 2 and 3](redesign/feedback-log.md#round-2-feedback-on-v2-2026-11-02).

His reaction to v2: "I am liking this new version much better than previous." Round 2's requests were mostly about detail: Space Mono for the name and caption (the serif was dropped from the interface), chevrons removed from the card rails, "Scroll for books and videos" becoming "My Interests", animations that felt sluggish, a place for the navigation dock, and a wall that no longer bends the video you look at.

v3 answered with a performance rewrite as much as a look change: no full-screen blur layer, a hero that redraws only when something moves, heavy scenes loading lazily, and per-book soft shadows instead of a shadow map. The log's measured table shows 8.3 to 8.4 ms average frames in every scenario, on a 120 Hz development Mac, and says plainly that this proves nothing about slower hardware.

Round 3 asked for: a two-column intro card with the photo on the left, nothing visible below the hero until the loader ends, the shelf small enough to show every book, slower and smoother book motion, and a faint glow on the logo. v4 did those and was signed off. It went into a design document and a build plan, and the build began the same day: R24 to R29 (foundations, hero and loader, cards and gestures, the blocks, the reading shelf, the watching wall) as pull requests #1 to #6.

## Round 4: the built shelf and walls (5 November)

Source: [feedback log, round 4](redesign/feedback-log.md#round-4-feedback-on-the-built-shelf-and-walls-2026-11-05).

The first look at the real build. He asked for the opening book to slide out before it turns, the layer headings pulled in from the corner, the counts moved under the headings, a public link for review, and a new site icon (it was still Ohshin's photo; it became the TACO wordmark). R30 covered these, plus no-WebGL fallbacks, reduced motion and a Vercel project (pull request #7). The public link was created here. It showed the home redesign as it stood at round 4 (the audit of 11 November ran against it) and was not updated again until the release.

## Round 5: audit, polish and the work page (11 November)

Sources: [the audit](redesign/audit-2026-11-11.md), [the list of changes](redesign/changes-2026-11.md), [the design outline](superpowers/specs/2026-11-11-polish-and-work-page-design.md), [the build plan](superpowers/plans/2026-11-11-polish-and-work-page.md).

**What he asked for.** Analyse the whole site, fix every bug without changing how it looks, make the code cleaner, document every change. Named problems: the book case animations, a shelf clipped on a phone with no way to slide it, the phone view, the wall's depth, the loader, the hero, font and card sizes, and glitch frames between pages. Paintings should change every 10 seconds. The dock's first tab should be "home" and "reel" becomes "work". Between pages, a quick blur. And two new things: a completely new work page built on rotating rings, and a timeline of his roles as a grid of squares, one per day.

His standing rule for the round: balance and clean up so it looks finished, and do not change so much that the site looks different.

**What was produced.** The audit found 65 findings with evidence. The three that mattered most: the loader could hold the page hostage on a slow connection, returning from the work page showed a black hero, and the shelf and wall could open empty for five seconds or more. There were also 116 small review notes at the audit (119 in the end), kept in a separate file; each was later fixed or closed with a reason.

**What was built (R31 to R39).** One stylesheet per area and a tokens file; a dock reading "home" and "work"; lighter WebP paintings with blurred placeholders and the first painting chosen on the server; a type scale of a few sizes and three text strengths; a shelf that pans with a mouse, trackpad or touch; a wall with depth; a hardened video sync; a keyboard and reduced-motion pass. Then the two new pages: `/work` with four rings (tools, long form, short form, clients) turning round an intro, and `/timeline`, one square per day since 1 December 2020 (2,172 days at the time).

**Measured.** Every scenario had no frame over 20 ms in headless Chrome at three sizes. On a slow phone profile, the largest paint was 5.0 s, because the loader reveals the roles line on purpose. The log notes that all of this was a fast laptop, so three device checks (an Android phone, an iPhone, an integrated-graphics laptop) were left for Aditya.

Pull requests #8 to #16 held this round, stacked.

## Round 6: feedback on the built preview (11 to 13 November)

Sources: [feedback log, round 6](redesign/feedback-log.md#round-6-feedback-on-the-built-preview-2026-11-11), [spec](superpowers/specs/2026-11-11-round6-design.md), [plan](superpowers/plans/2026-11-11-round6.md).

He looked at the round 5 build and gave a long list. The order of work he set: every asset and install first, then bugs, then features.

**Asked for.**
- Work page: the stack marks become the real app icons; everything bigger than the screen "like the Vitra chairs page"; the clients panel removed; a better background; a bottom row of Long form, Short form and My experience; the long form and short form walls built like the ObsidianUI art gallery.
- Page changes: home to work was "buggy and laggy", and every change should use the painting's liquid-glass refraction.
- My experience, replacing the timeline: Olympus Mons on Mars seen from straight above, with a line toward the peak marking his main moments, a "now" that pings like a radar, and two zoom states.
- YouTube wall: less glow, no lifting on hover, a click that brings the video to the middle.
- Shelf: flat, face-on spines, a book that lifts up and shows its cover.
- Whole site: dark and orange is right, but it must not feel sad.

**What was built (R40 to R45, pull requests #17 to #22).** The real icons from Wikimedia Commons (sources in [credits](redesign/credits.md)); work addresses `/work`, `/work/long-form`, `/work/short-form` and `/experience`; rings rebuilt wide so no two items can touch; a deep layered ground drawn with a WebGPU package; warmer, cleaner dark tokens; a liquid-glass page change from the clicked control; a flat YouTube wall and a flat shelf with spines drawn by code in five styles; and the Mars map, a 13.7 MB pyramid of tiles drawn on one canvas with a route, nine moment markers and a ping at "now".

![The round 6 map: Olympus Mons with the trail drawn over a toned, saturated picture](redesign/screenshots/r45-experience-desktop-overview.jpg)

**The page change gate.** The banded bend passed the speed check: on the production build at 1440 by 900, dpr 2, with the CPU slowed four times, 21 changes had every animating frame at 16.7 to 16.8 ms except two single 33.3 ms frames. The bend only runs in Chromium; other browsers get the reveal without it.

**What was left.** Real content was still placeholder (the 70 videos, the clients, spine photographs). The route stopped short of the summit on purpose. Safari, Firefox and an iPhone had never been seen running the glass reveal, the WebGPU ground, the wall or the shelf: only headless Chrome had been used.

## Round 7: previews, build and four follow-ups (12 to 17 November)

Sources: [feedback log, round 7](redesign/feedback-log.md#round-7-feedback-on-the-round-6-build-2026-11-12), [spec](superpowers/specs/2026-11-13-round7-design.md), [plan](superpowers/plans/2026-11-13-round7.md), and the four follow-up specs and plans in [the docs index](redesign/README.md).

### The feedback

Round 7 is the heaviest round. He came back with seven reference pictures and two screen recordings (neither could be read, so they were asked for again) and this list:

- Walls: something wrong appears every time the page opens; if the warp causes it, the warp goes; the frames get bigger. The "rings" button goes and a Back button like the shelves' takes its place.
- Page changes: too fast and in step with nothing; they should be slow and easy, the same everywhere. Going home from work showed a black frame. The dock bounced on Home and not on Work.
- Home: the painting's words appear before the next painting; the About and Credits tabs lost their glow; the painting ends abruptly at its lower edge; the ground behind the shelves is flat; the small shelf shows the old books.
- Shelves: opening or closing blanks the box and reads as a glitch; the line of text at the bottom goes; the headings are hard to read; a finite, shuffled YouTube wall of smaller thumbnails (the playlist was now 109 videos) with a camera that moves to a clicked video.
- My experience: "the map looks ugly", far too much text in the overview, the picture should be calm and toned down, "Better labels for Journey and Places".
- Content: 12 listed long form videos plus every long form video on two channels, 21 in all.

His rule for how to proceed: ask questions properly, show a quick preview with several variations before committing, and document everything in git.

### The previews: choosing by looking

Instead of building and hoping, nine throwaway HTML previews were made and he reacted to each. Each step is in [the log](redesign/feedback-log.md#round-7-feedback-on-the-round-6-build-2026-11-12). The short version:

| Preview | What he said |
| --- | --- |
| 1 | The map's ember look, but as a real orange picture with no contour lines. A real transition into a tilted night contour in My climb. The line-map idea (a non-Mars alternative) was rejected. None of the backgrounds liked. Real spine photographs could not be found online (1 of 14), so draw them like Stripe Press's. |
| 2 | "The map is far better. Keep this direction." The camera lifts then drops. Eclipse is the background. Page change: 3.5 seconds, radial from the centre, settled. |
| 3 | The loop round the mountain is rejected, go back to the first trail. Hide the "mountain" view. The background needs grain. |
| 4 | Cards cover the map; no line of help text; the camera snaps; the grain cannot be seen. The rock ledge is the shelf, and no gradient behind it. |
| 5 | A black bar showed at one edge; a grid and small marks would make it feel finished. Grain far too strong. |
| 6 | The grid is too big. "Barely" is the right grain. The shelf ground is a field of tiny moving dots. |
| 7 | "My experience" and "Olympus Mons" in capitals; the grid is needed in My climb too, faded. |
| 8 | The words' colours should show their order of importance. |
| 9 | No feedback recorded; the build ports this one: title large in cream, description small, the mountain's name in warm orange. |

Several decisions here changed what was built. The Mars picture became a calm toned one, the trail returned to its first shape, the Mountain view and the line map were dropped, a rock ledge replaced the shelf's ground, and the page change was fixed at 3.5 s radial from the centre of the screen.

### The build, part by part (R47 to R58)

Eleven stacked pull requests, #23 to #33 (with Task 32 as the last).

- **R48 assets and content.** The 21 real long form videos, the 109-video playlist read with yt-dlp (the old page reader stopped at 100), local placeholder art for short form, the toned Viking relief and the MOLA height picture for the map.
- **R49 bugs.** No black frame when returning home; the painting's words fade out and come back only once the new painting is up; the dock's highlight slides with no bounce.
- **R50 what every page shares.** One radial page change from the centre of the screen, 3.5 s on the painting's ease; a press or key finishes it at once without activating what is under it; the Eclipse ground; orange About and Credits tabs with white text.
- **R51 portfolio and walls.** The page reads "My portfolio" (the dock tab stays "work"); glass icon tiles; real long form thumbnails in the rings; both walls without a warp, one flat grid with the largest tile that keeps every video on screen; a Back pill.
- **R52 shelves.** The YouTube wall as a finite shuffled block with a camera; dark, blurred, fringed edges; one small glass pill for Close and Back; fourteen designed spines on the 3D books; the rock ledge and a dot field.

![The reading shelf: fourteen designed spines standing on one line, the heading "What I'm reading" at the top left](redesign/compare/round7/r52-4-spines-1440x900.jpg)

- **R53 My experience.** The Olympus Mons map from the ninth preview: a toned overview with a chart and frame, My climb as a tilted contour map drawn from MOLA heights, nine milestones as icon beads, a radar on the current one, and glass cards that never cover the beads.

![The released overview: Olympus Mons toned orange, the title in capitals, the trail in white with the current moment in orange](redesign/compare/round7/r53-4-overview-1440x900.jpg)

![My climb: a tilted contour map with the nine milestones as beads and a glass card for the current one](redesign/compare/round7/r53-4-climb-1440x900.jpg)

### Four follow-ups, while the build was still running

These came from him looking at the build on his own machine. They are in the log as dated entries.

**14 November: the opening and the page change.** The shelf and wall opening on the home page was still jarring ("we see a preview of the wall but that fades away into something else"). His idea was to load the page inside the box on the home page and expand that to full screen. The log's diagnosis: the box was a flat copy and the open page a 3D scene, so any dissolve between them was the glitch. A tenth preview let him choose, and he picked "the whole open page, small", opening in 1.0 s, a "wider and stronger" edge for the page change, and a 2.5 s length. He also asked for larger portfolio thumbnails. Result (R54, R55): the home boxes hold the live scene, drawn small, and opening only changes the frame round it; the portfolio's thumbnails are larger (200 px long side at 1440 by 900).

**15 November: the change as built was heavy.** He wrote that the animation between pages "is now lagging a lot and the page shifts in position once it loads". The measurements in the log showed the cost was bookkeeping per frame: about two thirds of the bend's cost was the 24 map pictures each filter carried. His choices were: keep the look and make it leaner (one map picture per filter, a warm-up after load, the bend dropped if frames slip); finish the arriving page before the reveal; and half-strength bend on the arriving page (the edge look of 17 November, below, later replaced that half push; ruling R125). This is the "change and arrival" round (Tasks 27 and 28, R56). It reversed two earlier rulings (the wall arriving after the reveal, and the dock's second row closing during a change).

**16 November: the second look.** With two half-built builds side by side he listed: a dark box behind the dock, walls that loaded late, the nav bar dropping and coming back on My experience, shelves that still "open weird", and books that need "the stems" visible. The shadow behind the dock was the cut-out made in R54; it went and thumbnails now pass under the dock's glass. The books in the home box now show whole, standing on the ledge. His later note that night: "shelves are so far good to go", plus a request for My experience: the title in the middle to the left of the mountain, Olympus Mons on the right, both appearing as the transition completes, and a tracing animation for the path travelled. That became Task 31: the words come in letter by letter as the reveal ends, and the trail draws itself from the first milestone to now.

The page change length is a good example of the rule "use the later source": 3.5 s (R50), then 2.5 s (R54), then 2.25 s (R56.4, his number from the second look). The released length is 2.25 s.

**17 November: the edge look.** While the two build lanes were joined he wrote that the fringe was missing from the page change and that even on the running build it "just looks like a weird ripple". The log's diagnosis: the bend was a radial lens, one ring travelling outward, with colour only where it crossed a hard edge. The hero painting's change is different: a push along the gradient of a smooth noise, strongest at the front with a wake behind it. He did not want to wait for an in-app preview, so an eleventh preview was a standalone page with four looks and a strength slider. He picked "Hero liquid" at about 150%. That became Task 32 (R58): red pushed 1.4 times and blue 1/1.4 times as far as green, a peak of 8.55% of the viewport's height up to 96 px, on both pages. A review finding led to one more change: the noise moved into the screen-fixed vignette picture and the bend's tiles carry only the strength, so nothing slides when a tile swaps (ruling R129).

![A sheet of frames from the page change at 30, 50 and 70 percent, from home to portfolio and on to My experience, at four window sizes](redesign/compare/round7/r58-edge-look-sheet.jpg)

### What round 7 did not get right

The round 7 final status lists these plainly, and they are repeated here because they belong to the story.

- Some frame gates were not met everywhere and were ruled rather than hidden: single 50 to 83 ms frames on cold first changes; one dropped frame at the first frame of a change from home, because the home page's live boxes are in the picture (ruling R125, used a second time for the join); and the hero painting's own change costing 50 to 66 ms frames in some earlier runs, on the base build too.
- Numbers below the brief: the portfolio's covered share was 0.279 at 1440 by 900, not the 0.30 asked for; phones reached 1.13 to 1.19 times the old coverage, not 1.3.
- Work built and then reversed: the home boxes' poster and its crossfade (replaced by the live scene), the wall arriving after the reveal, the dock row closing for every change, the keep-out round the dock, and the lens bend itself.
- The builders were cut off by network outages, session restarts and the account's weekly limit, several times; none was resumed, and a fresh implementer read the uncommitted work first.
- Content he had not supplied went live as placeholders: real short form videos, clients, and photographs of spines.

The whole-branch review found no critical issue and one important one (the plain grid in an opened home box started under the heading). It and nine minor ones were fixed. On the top branch `yarn test` passed 2,476 tests in 174 files.

## The modern web pass (16 to 18 November)

Sources: [security audit](redesign/security-audit-2026-11.md), [performance](redesign/performance-2026-11.md), [modernize](redesign/modernize-2026-11.md), [spec](superpowers/specs/2026-11-17-modern-web-pass-design.md), [plan](superpowers/plans/2026-11-17-modern-web-pass.md).

On 16 November he installed a skill, Modern Web Guidance, and asked for three things "once you are done": modernize legacy code, perform a security audit and suggest improvements, improve performance. On 17 November he answered "All together": one pass before the release, one push. Because he would not pick from a report first, security fixes were applied on the coordinator's judgment and reported to him. The standing rule held: polish must not change the look. Every task that touched what a visitor sees took pictures before and after, and the pictures matched (the home picks its painting at random, so only layouts could be compared there).

The pass was four tasks (33 to 36, branch `r7/r59-web-pass`, pull request #34).

### Task 33: the baseline and the fonts

First, every page was measured at two sizes, cold, three runs each (`scripts/audit/web-vitals.mjs`, record `baseline.json`), so every later change could be judged against it. Then the eleven font families moved from Google's servers to the site's own origin, using the open-licensed Fontsource packages. The result: no request to Google's font servers on any page, and the text boxes were equal on 6,714 measured boxes. One idea was tried and dropped: preloading font files made first paint 120 to 180 ms later on a slow link (ruling R133).

### Task 34: security

The site had no security headers anywhere. The pass added the full set (listed in [the technical notes](development.md#security-headers)), a content policy that lets only the site's own scripts run (each response gets a new nonce), a small endpoint that logs a violation if one ever happens, a page-view counter that refuses requests from other sites, a logo no longer written as HTML, tightened links and picture requests, and dependency patches. `yarn audit` went from 274 advisory paths (4 critical, 134 high, 114 moderate, 22 low) to 60 (3 critical, 20 high, 35 moderate, 2 low). Everything left is in build and test tools or needs a new major version of Remix, with the reasons in the report.

The proof is a script anyone can run (`scripts/audit/security.mjs`): every page, both home boxes, the wall, the shelf and all page changes with the policy enforced. No violation, no console error, no failed picture or font. Run against the build from before, it fails 107 header checks, as it should.

Two calls along the way are worth telling. The strongest injection defence, Trusted Types, ships in report-only form: enforcing it made the whole page go blank when a browser extension added an element at the start of the page (the review reproduced it), and the only fix would have been a policy that lets that write through, which switches the protection off. And the script rule lists `'self'` as a fallback for browsers without `'strict-dynamic'`.

### Task 35: performance, and an honest result

Everything was measured on one busy machine, alternated between the clean build and the build with the change, with an A/A control (the same build on two ports) where a claim was about noise. A change stayed in only if it showed a gain and no gate moved.

What came out of it:

- **Kept: a day of cache for the pictures of `public/`.** Paintings, the Mars map, grounds, portraits and stack icons get `Cache-Control: public, max-age=86400, stale-while-revalidate=604800`. On a second visit the home asked the server for 3 to 4 things (9 before), the work page 1 (12 before), and each of the other three pages 1 (3 to 4 before). The wait for pictures fell from 248 to 1,858 ms to 2 to 254 ms, at 120 ms of network delay.
- **First visits did not change.** The home's largest paint stays at 3.7 to 3.9 s, and My experience's at 5.2 s: round 7 times the arrival on purpose and the pass was told to leave it. No page has any layout shift.
- **Tried and reverted: the shelf's books a step.** The shelf paints its 14 spines in steps of three books. One book a step looked better on blocking time, but the first live draw of the box came 29 ms later, against an A/A of minus 1. Two books a step failed the page change's 1920 by 1080 dropped-frame gate in 10 of 21 invocations, against 2 of 20 for the clean build. Back to three (rulings R142 and R143). The first round of the task had kept one book; its gains were withdrawn.
- **Taken out: the counter's idle request.** A low-priority request after idle gained less than the A/A pair's own difference. The patch is kept in `compare/web-pass/counter-beacon-taken-out.patch` (ruling R137).
- **Taken out: splitting the cover-colour read.** The cost is in one function, which the split only moved.
- **Measured and left:** the home's hydration (80 ms at four times slower CPU), the home sometimes not restored from the back/forward cache in headless Chrome (nothing of the site's was found to cause it), three.js's size.

One earlier finding was corrected. Two rulings (R136, R138) called the 1920 dropped-frame failures environmental. A later series showed they belong to the old build too (2 of 20 invocations at any load), and ruling R144 replaced both.

### Task 36: modernize

The skill's scanner found two things in the site's code: a key handler on the video wall's canvas (the rule is about text fields, so it does not apply) and one hand-made deferred promise. The promise was turned into `Promise.withResolvers()`. The review found that on Chrome before 119, Safari before 17.4 and Firefox before 121 the home page would show the error page instead of the site, for no visible gain, so it was reverted (ruling R151). The TypeScript library level moved to ES2024, which affects type checking only. A sweep of four guides (JavaScript, CSS, HTML, motion) listed every old pattern found and left, with a reason. The code the site ships did not change in this task. Node stays at 22: the Vercel project's own setting reads 26 while `package.json` says 22, and the build uses `package.json`.

The gates of the final build: typecheck, lint and build clean, 2,561 tests in 187 files, and the page change, arrival and cost gates as recorded in [the performance report](redesign/performance-2026-11.md#9-gates). The one gate that fails now and then, the 1920 cost gate, does so on the old build too.

## The release (18 November)

Facts from the git history and the release notes in [the log](redesign/feedback-log.md#release-18-november-2026).

- The whole stack of 34 pull requests (the stack from `redesign/home` up to `r7/r59-web-pass`) was merged into `main` with one merge commit, `bb7198a`. All 34 had been retargeted to `main` first, so GitHub shows all 34 as merged.
- `main` had one separate commit, which edited the README only. The merge takes the stack's README (which this release's documentation then rewrote).
- Before the merge, one commit replaced a local folder path with `<repo>` in five test-record files. No history was rewritten and nothing was force-pushed.
- The 35 merged branches were deleted on GitHub and locally. `main` is the only branch.
- The site was deployed to production with the Vercel CLI from `main`. Checks right after: `/`, `/work` and `/experience` answer 200 and an unknown path answers 404; the security headers are present; a painting under `/paintings/` is served with the day-long cache header; no Google fonts host is contacted; the home and My experience load in a real browser with no console errors.

His instruction on 17 November set the order: complete all tasks, then the additional ones, then the modern web pass, then push to main and get the public link ready, then, in his words, "cleanup git so that it doesn't look unprofessional and build a proper documentation of all the changes". This page and the rewritten README are the last of those.

## Round 8: one simple work page, the brain and a plain fade (29 November to 2 December)

Sources: [feedback log, round 8](redesign/feedback-log.md#round-8-the-work-page-redone-as-one-simple-page-2026-11-29) (it runs to the end of the file), [spec](superpowers/specs/2026-12-02-round8-work-page-design.md), [plan](superpowers/plans/2026-12-02-round8-work-page.md), [the changes list for December](redesign/changes-2026-12.md) and the previews in [round8-preview/](redesign/round8-preview/index.html).

Round 8 came after the release. It was built on one branch, `r8/work-page`, with commits numbered R60 to R74. At the time of writing, the last entry of the log says he asked for it to go to `main` after the last change. The log records the release when it happens, and until then the live site shows the 18 November release.

### What he asked for (29 November)

The brief was about the work page only. His words, with his spelling kept:

- "We have to redo the whole work page. We need to make it into a linear one page with all the necessary links in a nice designed fashion so that it's easier for anyone to click and view the video."
- "I will also add a 1 min Work Show reel so that becomes a major highlight"
- "For all YT videos, I want to take out views as well for that video."
- "The current website, lags heavily with glichtes on webkit so need to avoid that but work page needs to become nice and simple with a hevaier focus on good layout, typography and design."
- "You can keep the my experience tab as it is but remove the LF SF and my experience sub section on the nav bar."
- "We kepe the home page as a great one and the work page a simple no braine"

The two requests that mattered most for what followed were "without any heavy animations" and the WebKit lag. Both came back later, on the home page and the page change.

### The previews: five passes before one was chosen

As in round 7, the direction was chosen by looking. The first three sets held eleven previews, A to K. A fourth set reworked two of them and added a twelfth, L, and a fifth made N. All stay in `docs/redesign/round8-preview/` as the record. His rule from round 7 got stronger. After the third set he wrote: "Ask questions again. I am asking you again and again to ask questions to make sure we have a right direction before we proceed ahead." From then on a question round came before each build, and the answers are in the log.

| Set | What was shown | His verdict, in his words |
| --- | --- | --- |
| First (29 November): A Index, B Channels, C Programme, D Gallery | Four layouts with everything else held equal (the site's dark ground, no blur, canvas or scroll motion), every long video listed, grouped by channel in B | "the 4th layout should be soethinglike this / the first 3 are not good." On B: "I don't want to show them by channels / They are more liek those works which are my best and well run not everything I ahve / SO long form short form can be the two categories / but I liekt he layout in the video more". And: "COme up with somethjing else as well I hate all 4 you made. / It should be simple but with good typography" |
| Second (30 November): E Corridor, F Titles, G Split | The layout of a reference site he recorded (frames on the walls of a corridor), a page that is almost only type, and a split page; a selection of videos in two categories, one type family, light and dark | "I hate all of them - the thumbnails are too big, it feels too much in your face." And: "I want you to ideate properly before understadning the job." He also asked for the fonts and colours to match the home page everywhere and rejected everything before this set: "I want 3-4 more layouts, I reject everything before this." |
| Third (30 November): H Stamps, I Collage, J Map, K Cut | His ideas as pages: three stamps, a collage on a grid, a mind map, and (the builder's own) a page laid out as a video edit | "I like I and J". But on J: "Mind Map needs to be more dense / It starts out with titles / Showreel middle / What I do - is not eneded and the five words are very unprofessional - need to use proper words / LF / SF / Clients" |
| Fourth (30 November, night): I and J reworked, L Threads new | The collage opened into three stages without changing page, the map zoomed into long form, short form and clients, and a page of orange threads running to a figure | No verdict on L is recorded. On 2 December L, H and K were put away and I and J stayed as the board and the map: "Shelf all other but keep the mind map and the board one for now (chnages to come)." He then asked for something new |
| Fifth (2 December): N Grid | A grid page after another reference site, with his name at the top, a decoding line and featured work in ruled cells | Chosen: "WE do N2 but there needs to be a good animation as both home page adn work page have the logos" |

The first two rejections taught different things. After the first, the page was no longer an archive of everything: a selection, two categories and no channel groups. After the second, the problem was scale and noise: pictures were too large and the page too loud. So the third set used the home page's own fonts and colours exactly, kept every picture under about 200 px on a 1440 px screen, greyed them until pointed at, and left more than half of the first screen empty.

He also gave a line about himself that the third set had to carry: "I want to highlight the fact that I am not just an editor but more of a swiss knife kinda guy who can shoot, edit, write, ideate, from concept to publish (worsding dhould be better)". The previews tried four wordings. The page that was built ended with one: "Concept to publish, one person".

The questions asked before the fourth set show how the direction came about. Asked whether the five role words on the map should stay, he answered: "Role Words but they should look exactly like branches / Branches are only for LF SF and Clients / My expreince is seaprate and reach out is also seaprate again no branches". Asked what the collage's "brand" meant, he said the same as clients. Asked how many videos should open, he said everything. Asked what a client shows, he said the name and a link to the channel.

### What he chose: N, and a sandpile that follows the page

N came from his brief of 2 December: "I want something of an ASCII art now. / Something like this but it follows the cursor of the person without being too distracitve / We replicate conways's game of life on a macro scale so that the liens which form are very thin but creative." On top of that background he asked for the top section and the featured work of a reference site, in the dark theme, with "3-4 in a row with thumbnails" for long form and "8-9 in a row" for short form, his name at the top, and the changing line of designations. The builder asked first, and his answers fixed the top line ("Hey I am Aditya, a ..."), a "Show all" control, thin cream cells with a hint of orange, and the pattern behind the whole page.

After N was chosen he asked for background options, and the answer to "are there any other mathematical patterns which we can use?" was ten, of which he picked six: "Do 1,2,6,8,9,10". With C1 (the game of life) and C10 on the table he cut it down: "Keep c1 and c10 / Make c1 pattern smaller in scale at least 75% more smalerer / Add some motion to c10 after it / is there a name for c10". C10 is the abelian sandpile (the Bak, Tang and Wiesenfeld sandpile), and he chose that grains keep dripping where the pointer last rested. The final call came with the work page's go-ahead: "Do C10 but make them follow the scroll". So the page's piles are drawn on a canvas as tall as the page and scroll with it.

### The work page as built

Built from the spec and plan of 2 December, by Sonnet in three tasks: the data (view counts read by `yarn sync:work`, six designations, a showreel entry, the clients), three tested modules ported from the previews (the sandpile, the character logo, the decoder), and the page itself. `/work` is one route. `/work/long-form`, `/work/short-form` and the old `?view=` links redirect to it, and the rings, the two walls, the dock's second row and the moving Eclipse ground are removed with their tests.

One review by Opus found nothing critical and six important points, all fixed: the sand stretched for a moment when "Show all" changed the page's height; the page-tall canvas repainted in full all the time; the logo redrew every character twelve times a second at rest; an empty character picture would have hidden the solid logo; and a later sync would have wiped featured marks and could drop a view count.

The showreel does not exist yet, so its cell is a frame that reads "Showreel, coming soon". The 35 shorts are still placeholders. Every video links straight to YouTube in a new tab.

### The brain

Mid-way through, on 2 December, he turned to the home page: "I want to change the shelves on the main page, they look out of place and random on the home page. / I want a brain (metaphor for my brain) out of which multiple branchesare comin out. / Two main oones are the shelfs, you might have to change the container box and sizes for those. / Others are / Ascendant 1 Rank holder in valorant / Cat dad with a cutout of my cat's face". He sent a reference for the brain and a video of bunching white particles, and said: "Build a proper preview of the home page so that I can view this".

The mockup (`home.html`) went through three passes, each with his verdict:

- "make the brain denser and brighter with our orange but not too much / the waves should be like the video / also the shelf opening animations are bad / we can do something simpler". He chose a slide up for the opening.
- "make the wave edges softer like the video / the waves should only happen when curosr is passed through it / make the brain lines 20% thicker / start the build after thi".
- On how to build: "execute with sonnet 5.5 not fable / build it and review only once with OPUS".

The first build drew the brain live, with soft waves where the pointer passed. It replaced the two shelf blocks under the hero, and the shelf and the wall slid up over the page. The two boxes held flat pictures made from his real books and videos, because he chose those over the live 3D scenes, and no scene ran inside them. The section had four branches: the reading shelf, the watching wall, "Ascendant 1" with Riot's badge (his call, with Riot's notice in the credits), and "Cat dad" with an outline of a cat's face until the cut-out arrives.

Then, on a private preview: "remove the cursor wave effect from the brain, that feels too heavy on the browser / We can animate the brain like the video we had sent". Asked how, he chose a pre-made video loop. The result (R68) is `yarn make:brain`, which draws the brain once in Node and encodes an 8 second seamless loop (an MP4 of 1.4 MB and a WebM of 1.0 MB), and a page that computes nothing for it. He also asked for the boxes to be reworked: the text in the middle of the left of each box, books as a stack at the right, thumbnails as a tall wall that fades at the top and bottom and moves only on hover. A second review by Opus found nothing critical.

Found on the way: the video's ground decoded three levels darker than the page in Chromium and showed as a rectangle (a `lighten` blend over the page's own ground fixed it exactly), and Safari in the iPhone simulator would not play the loop with the WebM listed first, so the MP4 comes first.

### The page change: what the frame by frame recordings found

His first plan for the page change was to keep the glass: "Also we have a liquid refraction animation between those pages so we can skip the logoalignment thing and only do the proper refraction animation which you have to check if it works properly on all browsers." He then tried the built page and wrote: "the transiton in webkit is not working. once I click on home or work - the next page loads for a few frames and glitches back to the 1st oage and then the animation starts. There are major performance issues on chromium as well / Check what is causing the main performance issue, if it's the page transitions we can change that to something simpler / on the nav bar, I have to click twice or thrice to come back to home or work, once I click on home there is a bounce as well which I really hate".

Before anything was changed, the glitch was reproduced in real WebKit (Safari in the iPhone simulator, iOS 27) and recorded frame by frame. What it showed:

- **The glitch.** From work to home, the home page shows for one or two frames, the work page comes back, and only then does the circle start. Two more recordings narrowed it down. With the glass off and the browser's own crossfade in its place, the change was clean. With the glass on and its hold at the first frame switched off, the flash stayed. So the cause was the glass reveal itself: the arriving page's picture was opaque and hidden only by a mask worked out from an animated custom property, and WebKit paints the first frames before that mask takes hold.
- **The two or three clicks.** By design, a press made while a change showed its pictures only finished the change and was swallowed, and a change lasted 2.25 seconds plus a hold of up to half a second.
- **The bounce.** The home page put the dock down on every arrival and raised it again with the hero's cards. That is right on the first load with the intro, and wrong on an arrival from another page.
- **The logo's switch.** The work page's characters waited for the change to end, for the fonts and for a picture to decode, and the solid logo stood in until then.
- **Chromium.** The main thread held 60 frames a second through a change. What the glass cost was on the graphics card (two full-screen pictures bent by a displacement filter, and sheets of tiles). The log notes that the built-in browser draws small at a pixel ratio of 1, so it does not measure his screen.

He was offered a quick fade, a plain soft circle, or keeping the glass and repairing it. His answer was "Fade but not too quick". So R64 removed the liquid glass entirely: every change is the browser's own crossfade over 500 ms (120 ms under reduced motion), and a press on the dock during the fade ends it and is delivered to the tab under it. R63 put the logo in characters from the first frame, and on an arrival at home from another page the dock now stays up, where it used to go down and rise again (the first load with the intro is unchanged). Recorded in Safari in the iPhone simulator, the fade is clean both ways, with no flash of the old page. This reverses the liquid glass page change that rounds 6 and 7 had built and tuned.

### The half second delay on the home page

Just before the release he wrote: "there is still some delay when I click on home / we need to find a way around that / When i am at work and I click at home, I get a slight delay before the page loads".

The cause, measured: the home route's loader answers `no-store`, because it picks a painting per visit. So every move to the home page waited for a request to the server before the page could change, and nothing fetched ahead could be reused. Against the live site that request took 0.36 to 0.59 seconds from his city, and 2 seconds on a cold start. The site's functions run in a US region. The work route's data may be kept for fifteen minutes, which is why the work page opened at once.

R67 fixed it by keeping the page's content in the browser. The home route has a `clientLoader`: the first copy comes from the document, from a background warm-up once another page has settled, or from the router's first fetch, and each later arrival gets it from memory with a first painting picked in the browser by the server's rule (never one shown lately while others remain). The dock's tab lights the moment it is pressed. Measured on the production build in Chromium: 65 ms from the press to the home page, with no data request at the press. Moving the functions nearer to India would shorten every first load, and that choice is his.

### The logo's field: built, shown and removed in one day

His words on 2 December: "the frag taco on work / needs to have a flowing ascii animation meaning I don't want it to be 100% visible at all times / a pattern flows of ascii bits flow through randomly / basivally the logo is static but the pattern is above it changing constantly / like how Nina's top half had / it will dive a slightly more dyammic look / keep the lighsweep though / make". He chose that the pattern comes and goes, and that it spills around the logo.

R69 built that: large soft patches drifted over the logo, thinning it into loose characters, and the same patches showed as faint characters in the space around the logo and between its letters. How much of the logo they took swung widely over a 12 second cycle.

He watched a clip and said: "too big patch / don't let it spill out stay in the logo / keep the patch small and there can be 3-4 patches like that". R69.1 made them small, kept the characters inside the logo, and left the name readable all the time.

His next word came in the final round before the release: "make the patches smaller  and more in numbers around the logo (they intersect if they come together) and they reveal the orange logo behind". R70 made the patches smaller and more numerous. They merged where they met, and inside one the logo's own characters turned orange and kept their places. The same message added: "add the orange color somwhere / maybe on the lines / Not sure myself but take an objective call but don't overdo the color too / remove the years from all videos / just keep the title". R71 took the years off every video and put the accent in four small places.

Each version was built, seen on the local build and then judged the same night. After seeing the orange patches he wrote: "remove the patches thing completly / keep the original one here but change the color to #fc4c00". R72 removed the patches and their code, and drew the settled logo in the accent. Then: "make the ascii pattern hapoening slower and slightly bigger / it should feel nice and smooth / also it feels dull / the color doesn't look rich enough". A richer, slower version was built (bigger characters, the letters filled with the densest ones, a faint flat orange behind, changes held for over a second and cross-faded, a wider and slower sweep) and was not kept, because his answer was: "this looks worse / let's go back to the original / only change the color of the designation which keep on changing / keep it bright and proper".

R73 is the end of it. The logo is the original again: cream characters, with their shimmer and the light sweep, as before any patches. There is no patch code left. The designation that keeps changing in "Hey I am Aditya, a ..." is in the accent at full strength. The accent is now in five small places on the work page: the plus marks where the hairlines cross, the comment markers, the changing designation, and a long form cell's channel tag on hover and on focus. The patches, the all-orange logo and the richer version are in the log and the git history only.

### Checks, and what was not checked

The numbers come from the log: typecheck, lint, the tests and the build passed at each step (2,027, 2,092, 2,105, 2,135, 2,132, 2,140 and 2,113 tests at R65, R68, R68.2, R69, R69.1, R71 and R73). Browser checks were made in Chromium at 1440 by 900 and 375 or 390 wide, with no console errors and no sideways scroll, and the page change and the brain's section were recorded in Safari in the iPhone simulator.

What the log says was not checked: Safari on his own Mac, a real iPhone, Firefox, reduced motion on a real device, Low Power Mode, Back and Forward through several pages by hand, a slow network, the wall's glide by a real pointer, and tablet width and 1920 for the work page. Every number measured in the built-in browser is flagged in the log as not trustworthy for his screen.

### Who built, who reviewed

As he asked ("execute with sonnet 5.5 not fable / build it and review only once with OPUS"), the log records that Sonnet 5.5 built each part and Opus 5.5 reviewed each round once, with one round of fixes. The review of the work page and the review of the brain and the fade each found nothing critical. A later review of R66 to R68, made because the round was headed for the live site, ended with "safe to release".

## The three pages, as released (18 November)

Where the sections above follow time, this one follows the pages. The routes are listed in [the technical notes](development.md#routes). **This is the site as released on 18 November.** Round 8 replaced the work page and the two blocks of the home page, and removed the page change described here. The section after this one says what is there now.

### Home (`/`)

- **Arrival.** The loader plays once per session, and only on a direct landing on `/`. A visit that starts on another page and goes home by the dock skips it (ruling R53). The name's letters are in the server's HTML and animate from first paint, and the page is never locked past 6.3 seconds even on a slow connection (round 5, R33).
- **The hero.** A public-domain painting changes every 10 seconds through the liquid-glass sweep, with its caption fading out and then in once the new painting is up. The first painting is chosen on the server and preloaded. The roles line reads "Creative Editor - Side Quests Maxxer".
- **The cards.** About and Credits are orange tabs at the edges that slide in over a blurred hero. The About card is two columns, the portrait on the left.
- **The two blocks.** "What I am reading" and "What I am watching" each hold the live scene, drawn small. Opening is one move of 1.0 s. The scene grows from the box to the window, the home page sinks behind it, and closing returns into the box.
- **The shelf.** Fourteen books standing in one row on a rock ledge, face on, with spines drawn by code in five styles from each book's colours. A book lifts and turns to its cover beside a note. A book can take a photograph of its real spine (`spine` in `content/site/books.json`), but no book has one yet.
- **The wall.** A finite block of all 109 videos in a fixed shuffled order, floating a few pixels at rest. A click moves the camera so the chosen video comes to the middle and grows while the others push away. The edges darken, blur and fringe toward the corners.

### Work (`/work`, `/work/long-form`, `/work/short-form`)

- **My portfolio.** Rings bigger than the screen turn round a short intro: one ring of eight real app icons in glass tiles, then up to four rings of videos that can never touch. Phones get one ring of large tiles.
- **The walls.** Long form shows 21 real videos and short form 35 placeholders drawn locally. Each wall is one flat grid with the largest tile that keeps every video on screen. Tiles come in from the centre outward on a first load; after a page change the arriving page is already complete.
- **The dock's second row.** Long form, Short form and My experience. Pressing the current one goes back to the rings. The row keeps its state through a page change.
- **The ground.** A WebGL picture called Eclipse, a still picture first and for reduced motion or no WebGL.
- **Clients.** Hidden everywhere; the list is still in `content/site/work.json` and nothing reads it.

### My experience (`/experience`)

- **Overview.** Olympus Mons from straight above, toned orange, under a chart (a faint grid, rings at 150 and 300 km, the summit mark) and a frame of corner marks, a readout and a scale bar. The title is "My experience" in capitals with one quiet line under it, and the mountain's name and a short caption stand in a second block (see "The words" below for where).
- **My climb.** The camera tilts into a contour map drawn from NASA's MOLA heights, with nine milestones as icon beads and a radar on the current one. A glass card shows the chosen milestone and never covers the beads. The move between the two states is one eased move, 3.6 s in and 3.2 s out.
- **The words.** Every visible word is in `content/site/experience.json`, so a later edit touches only that file. On a wide screen the title stands left of the mountain and the mountain's block on the right, and they come in as the page change completes. Then the trail traces itself from the first milestone to now.
- **Sources.** The facts carry the addresses of the USGS Gazetteer of Planetary Nomenclature or NASA; the picture is NASA's Viking mosaic.

## The pages after round 8

The same three pages, as the code has them on `r8/work-page`. The routes are in [the technical notes](development.md#routes).

### Home (`/`)

- **The hero** is as released: the painting every 10 seconds, the logo, the About and Credits cards. The first load still plays the intro once per session.
- **Inside my head.** Under the hero, a looping video of a brain drawn in particles, with four branches. A thin line ties each to the brain on a wide screen. Under 900 px the section is a column.
- **The boxes.** "What I'm reading" holds a pile of his real books lying flat. "What I'm watching" holds a tall wall of video thumbnails that fades at the top and bottom and glides only while the box is hovered or focused. Each is a real button. Pressing it slides the 3D shelf or the wall up over the page (450 ms up, 350 ms down). Nothing below the hero runs WebGL until a box is opened. `/#reading` and `/#watching` still open them directly.
- **The facts.** "Ascendant 1" with Riot's badge, and "Cat dad" with an outline of a cat's face until the cut-out arrives. Riot's trademark notice is in the Credits card.
- **Arriving from another page.** The route keeps its content in the browser, so a move to home needs no request.

### Work (`/work`)

- **One page, no sub pages.** `/work/long-form`, `/work/short-form` and the older `?view=` links redirect to it. The rings, the two walls, the dock's second row and the Eclipse ground are gone.
- **The top.** A breadcrumb and a "My experience" link; the FragTaco logo drawn in cream characters (they shimmer a little, and a soft band of light crosses them now and then); the line "I am a ..." (it began as "I am a ..."; he cut the greeting and the name on the day of the release) whose last words decode through six designations, in the accent; one comment line.
- **Featured work.** Long form: a grid of 4, 3 or 2 columns, the showreel first as a placeholder frame, the eight most viewed videos (or the ones marked `featured`), each with its channel, title and live view count, and "Show all 21". Short form: 9, 6 or 4 columns, the first 18 of 35 placeholders and "Show all".
- **The end.** A "Worked with" list of fourteen names with links, and "Reach out".
- **Behind it.** The abelian sandpile on one canvas as tall as the page, scrolling with it. It follows the pointer, drips where the pointer stops, and draws only what is on screen.
- **Accent.** Orange in five small places only: the plus marks where hairlines cross, the comment markers, the changing designation, and a long form cell's channel tag on hover and on focus. No video shows a year. Fonts and colours are the home page's.

### My experience (`/experience`)

The same map as released. Its entrance code was adjusted to the plain fade. The dock's second row is gone, the work tab stays lit on this page, and the page is reached from the work page's "My experience" link.

### The page change

Every change between pages is one crossfade of 500 ms (120 ms under reduced motion), made with the browser's View Transitions API. Where a browser lacks it, the page changes at once. A press on the dock during the fade ends it and is delivered to the tab under it.

### What the numbers add up to

| What | Number | Where it comes from |
| --- | --- | --- |
| Pull requests merged by the release | 34 (#1 to #34) | `gh pr list`, and the log |
| Audit findings, round 5 | 65 | [the audit](redesign/audit-2026-11-11.md) |
| Deferred review notes, all closed | 116 at the audit, 119 in the end | [deferred-review-notes.md](redesign/deferred-review-notes.md) |
| Videos on the YouTube wall | 109 | `content/site/videos.json` |
| Long form videos / short form placeholders | 21 / 35 | `content/site/work.json` |
| Views on the 21 long form videos (their sum on 2 December) | about 2.17 million | `content/site/work.json`, `views` |
| Names on the "Worked with" list / designations in the top line | 14 / 6 | `content/site/work.json` |
| Layout previews of the work page | 12 (A to L), then N | [round8-preview/](redesign/round8-preview/index.html) |
| Commits of round 8 | 30, R60 to R74 | `git log` |
| The brain's loop | 8 seconds, 1.4 MB (MP4) and 1.0 MB (WebM) | `public/brain/` |
| Books on the shelf | 14 | `content/site/books.json` |
| Milestones on My experience | 9 | `content/site/experience.json` |
| Font families served from the site | 11 | [the log](redesign/feedback-log.md#the-modern-web-pass-final-status-18-november-2026) |
| Advisory paths before and after the dependency patches | 274 to 60 | [the security audit](redesign/security-audit-2026-11.md#after-the-upgrade) |
| Header checks the old build fails in the security proof | 107 | [the security audit](redesign/security-audit-2026-11.md#the-proof) |
| Tests at the release | 2,561 in 187 files | [the log](redesign/feedback-log.md#the-modern-web-pass-final-status-18-november-2026) |
| Tests after round 8 | about 2,100 (2,113 at R73) | [the log](redesign/feedback-log.md) |

## How the work was run

Sources: [the handover](superpowers/plans/2026-11-11-handover.md), the specs and plans in [`docs/superpowers/`](superpowers/), and [the feedback log](redesign/feedback-log.md).

**Three roles.** The work was split by model. One model analysed the site, asked the questions, wrote the design documents and the plans (Fable: the log's round 6 section says "Fable analyses, asks and plans; Sonnet builds; Opus oversees"). Another built (Sonnet at high effort, one task per fresh agent, test first). A third reviewed (Opus 5.5, after each task, and again after each fix). A controller session dispatched the tasks one at a time, ran the browser checks, kept the ledger, pushed branches and opened pull requests, and wrote no product code.

**One pull request per part.** Each part (R24 to R59) is its own branch and pull request, stacked on the one before, so each could be read alone. There were 34 in all, #1 to #34. Round 8 (R60 to R74) was built on one branch, `r8/work-page`, as a series of commits.

**Specs and plans in git.** Every round has a design document and a build plan in `docs/superpowers/`: nine of each, from the home redesign's design and plan of 2 November to the web pass and the edge look of 17 November, plus the handover. Round 8 adds a tenth, of 2 December, for the work page. The brain, the fade and the faster home page were built from briefs given to the builders, which are not kept in the repository; the feedback log describes what they asked for. Each plan lists its tasks with files, interfaces and the checks that decide if the task is done.

**The feedback log as the record.** Every round of his feedback was written up and committed as it arrived, with what changed in response. On 14 November he asked for a Markdown case study of what every round did, to be written once the site is final; this page is built from that log, the changes list, the audits and the specs.

**Rulings.** When a build met a conflict (a spec and a brief disagreeing, a gate missed by a hair, a taste call), the controller made a ruling, numbered it (up to R152 across the project, plus RB1 to RB12 for the live boxes) and wrote its cost if wrong. Every ruling is his to overrule.

**Measuring, not guessing.** The audit tools in [`scripts/audit/`](../scripts/audit/README.md) drive headless Chrome over the DevTools protocol for screenshots, frame timing and load numbers. They exist because the in-app browser does not animate while its window is hidden. Gates (no frame over 34 ms in a page change, a compositor-time limit, dropped-frame rules, an arrival check) were run on the production build and their records are committed under `docs/redesign/compare/`. A gate that missed was recorded and ruled, not hidden. Round 8 did not re-run them, and many are stale now that the glass, the rings, the walls and the live home boxes are gone; [the technical notes](development.md#audit-and-performance-tools) says which. Round 8's own checks were made in Chromium and in Safari in the iPhone simulator, recorded frame by frame where a glitch was in question.

**Rules that were easy to break.** The home page must still look like itself; never commit a picture that shows YouTube thumbnails or book covers (those stay in a git-ignored local folder); never put his email address in a file; no em or en dashes in copy; never push to `main` or deploy to production until the release. The log says where each rule was made.

**Limits.** From 16 November there was one review and one fix round per task (ruling RB7), not a second review. In round 8 he set the same rule himself: "build it and review only once with OPUS". Network outages, session restarts and a weekly usage limit cut builders off without a report on several tasks (listed in the round 7 final status).

## Tried and taken out

A short list of things that were built or measured and then removed, with the reason. Each is in the log or the reports.

| What | Why it went |
| --- | --- |
| The old fisheye lens on the video wall (round 2) | It bent the videos too much. A flat, sharp tile reads as "in focus". |
| Wall depth planes and the lean against the pointer (round 5) | Replaced by one flat plane in round 6. |
| Clients on the work page (round 6) | He asked to hide them everywhere. They came back in round 8 as the "Worked with" list, fourteen names with links. |
| The round 6 tile map and the Places view | Replaced by the round 7 map; Places went. |
| A loop of the trail round the mountain (preview 3) | He rejected it and the camera glitched. |
| The "Mountain" view and a line-map idea | Hidden then dropped at his request; rejected. |
| A poster copy of the home boxes and its crossfade | It was a different picture from the scene, so the dissolve looked like a glitch. Replaced by the live scene. |
| The wall arriving after the reveal | Reversed when the arriving page was made to finish before the reveal. |
| The dock cut-out over the portfolio's thumbnails | It read as a dark box. Thumbnails now pass under the dock's glass. |
| The radial lens bend of the page change | It read as "a weird ripple". Replaced by the hero painting's liquid. |
| Font preloads | A slow link painted its text later. |
| One or two books a step on the shelf | Later first draw, or the dropped-frame gate failed more often. |
| The counter's idle request | No gain outside the noise. |
| `Promise.withResolvers()` | Would have shown the error page to older browsers. |
| Enforced Trusted Types | Blanked the page when an extension added an element. Report-only instead. |
| The liquid glass page change and the hero painting's liquid at its edge (rounds 6 and 7) | Recorded frame by frame in Safari, its reveal flashed the old page, a press during it was swallowed and it cost the graphics card. He chose "Fade but not too quick": a 500 ms crossfade. |
| The work page's rings, the two walls, the dock's second row and the Eclipse ground (rounds 6 and 7) | Replaced by one simple page. The old addresses redirect. |
| The ObsidianUI gallery port for the walls | It went with the walls. The untouched reference copy stays in `vendor/obsidianui/`. |
| The live 3D shelf and wall drawn small in the home boxes (round 7) | Round 8 made the boxes flat pictures. The scenes run only once a box is opened, and the opening is a slide up. |
| The brain drawn live, with waves under the cursor (R65) | "that feels too heavy on the browser". Replaced by a pre-made video loop (R68). |
| The mockup's particle burst when a box opened | He found the opening animations bad and chose a slide up. |
| Twelve work page previews, A to L | N was chosen. A to G were rejected, H, K and L shelved, and I (the board) and J (the map) wait for his changes. All stay in `round8-preview/`. |
| The game of life and eight other background patterns | He kept two, C1 and C10, and chose C10 alone, the sandpile. |
| The logo's flowing field of patches (R69, R69.1, R70) and the logo in solid orange (R72) | Built, shown and judged the same day: "too big patch / don't let it spill out stay in the logo", then smaller patches, then "remove the patches thing completly". A richer, slower version was dropped too ("this looks worse / let's go back to the original"). R73 restored the original logo. |
| The year on each video (R71) | "remove the years from all videos / just keep the title" |

## What is left for the owner

These are taken from the final-status sections of [the log](redesign/feedback-log.md) and from [the security audit](redesign/security-audit-2026-11.md). Nothing here was changed by the build.

**Settings in other companies' dashboards.**
1. Vercel: switch on Deployment Protection for previews.
2. Vercel: add rate limits for `/api/page-view` and `/api/csp-report` in the Firewall.
3. Upstash: make a Redis user that may only add to the counter's keys and use its token. The Vercel project has no environment variables set, so the counter runs at its baseline until the two Upstash values are set.
4. Keep the preview and production environment variables pointing at different databases once they are set.
5. Before a custom domain's first visit: put every subdomain on HTTPS or remove `includeSubDomains` from the Strict-Transport-Security header, and submit for preloading only after that.
6. Watch the Vercel runtime logs for lines that start `csp-report` after the release. A few from browser extensions are normal.
7. The project's Node setting reads 26 while `package.json` says 22 and wins. Set the project to 22, or move both to a newer version when 22 reaches its end in April 2027.
8. A deployment-protection bypass token was made in the project while a preview was checked. Revoke it.

**Checks on real devices.**
- Round 8 was recorded in Safari in the iPhone simulator (the fade, the brain section, the shelf opening) and measured in Chromium. Safari on his Mac, a real iPhone and Firefox have not been used, and the map and the work page have not been seen in any WebKit.
- The brain video under the production headers. The `Permissions-Policy` header switches off `autoplay`, and the video is muted and started by script. On a local production build with the real headers it started and played in Chromium, and in Safari in the iOS simulator it played on the development server. Not checked: Safari with the production headers, a real iPhone, and Low Power Mode.
- A 120 Hz display and a slower phone, and how the slide and the fade feel on them. Low Power Mode and reduced motion on a real device.
- Back on the home in a real browser, since headless Chrome sometimes flushes the back/forward cache.

**Content that is still placeholder.** The showreel (its cell reads "Showreel, coming soon"), the 35 short form videos, his cat's cut-out (an outline stands in), cut-out photos for the board's stamps, and photographs for the book spines (the designed spines stand in), the wording and dates of the moments on My experience (`content/site/experience.json`), and real publish dates.

**Taste calls to confirm or overrule.** The intro plays only on a direct landing on `/`; the About and Credits cards keep an orange rail when open; the dock's tint and no drop shadow on every page; the portfolio's coverage of 0.279; the fade's length (one constant, `FADE_MS`), where the orange accent appears on the work page, the comment line "Concept to publish, one person", the map caption's "tallest mountain" and the 27 km height, which the round 6 status says need his word; the words' entrance and the trail's trace on My experience (the spec left their timings open).

**His choices.** The site's functions run in a US region, and moving them nearer to India would shorten every first load.

**Next.** A change to the list of hero paintings, waiting for his signal. The board and the map (previews I and J) wait for his changes.

## Source files

- [feedback-log.md](redesign/feedback-log.md): every round, rulings, final statuses.
- [changes-2026-11.md](redesign/changes-2026-11.md): one row per audit finding fixed.
- [changes-2026-12.md](redesign/changes-2026-12.md): what round 8 added, changed and removed, by area, with the commit labels R60 to R74.
- [round8-preview/](redesign/round8-preview/index.html): the work page previews and the brain mockup (serve them from `docs/redesign`, see the docs index).
- [audit-2026-11-11.md](redesign/audit-2026-11-11.md): the round 5 audit.
- [security-audit-2026-11.md](redesign/security-audit-2026-11.md), [performance-2026-11.md](redesign/performance-2026-11.md), [modernize-2026-11.md](redesign/modernize-2026-11.md): the modern web pass.
- [docs/superpowers/](superpowers/): the specs and plans.
- [compare/index.html](redesign/compare/index.html): the before and after page (open it from disk).
