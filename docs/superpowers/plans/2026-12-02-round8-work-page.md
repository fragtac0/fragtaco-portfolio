# Round 8 work page: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the ring-based `/work` with the one-page design the owner approved, with view counts, the character logo, the decoding line and the sandpile background.

**Architecture:** Three pure, tested modules (the sandpile, the character logo's sampling, the decoder) ported from the approved mockup, a data layer that adds view counts and a featured selection, and a set of small React components on the existing `/work` route. The two canvases are client-only components; the server renders the page complete without them.

**Tech Stack:** Remix 2 (Vite), React 18, TypeScript strict, zod schemas, vitest, yt-dlp for the sync script.

**Spec:** `docs/superpowers/specs/2026-12-02-round8-work-page-design.md`. The approved mockup to port from: `docs/redesign/round8-preview/n.html` (read it; never import from it).

## Global Constraints

- Run yarn with `COREPACK_HOME="$HOME/.cache/corepack-alt"`. `yarn typecheck`, `yarn lint`, `yarn test` and `yarn build` must pass at the end of every task.
- No code or test reads from `docs/`.
- On the work page: no `backdrop-filter`, no `mix-blend-mode`, no CSS `mask`, no WebGL, no scroll-driven animation; transitions on `transform`, `opacity` and colours only.
- Fonts and colours only from `app/styles/tokens.css` and the interface fonts (Doto, IBM Plex Mono, Space Mono).
- No em dashes or en dashes in visible copy or comments' prose. No serif.
- Do not commit, do not push, do not change git configuration. Do not touch `docs/redesign/`, `.claude/` or anything under `app/components/home/`, `app/components/page-change/` and `app/lib/page-change*`.
- Never write a Vercel address or a local absolute path into any file.

## Review Focus

- A long video with no `views` (a failed sync): the page must render it without a views line, and the featured selection must still work (treat missing as 0).
- `work.json` with fewer than 8 long videos or fewer than 18 shorts: no "Show all" button, no empty cells that break the grid.
- A very long title or channel name: clipped to two lines, never widening a cell.
- The canvases failing (no 2D context, zero size): the page is complete and usable without them; the solid logo stays.
- JavaScript off: the server-rendered page shows every featured video as a working link, the solid logo and the first designation.

---

### Task 1: data and sync

**Files:** `app/content/schemas.ts`, `app/types` (wherever `SiteWork` is defined), `scripts/ytdlp.ts`, `scripts/work-sources.ts`, `scripts/sync-work.ts`, `content/site/work.json`, new `app/components/work/work-select.ts` and `work-select.test.ts`; existing tests of the schema and the sync helpers.

**Interfaces (produces):**
- `SiteWorkVideo` gains `views?: number` and `featured?: boolean`. `SiteWork` gains `designations: string[]` and `showreel: { length: string; url?: string; poster?: string }`.
- `app/components/work/work-select.ts`:
  - `orderByViews(videos: SiteWorkVideo[]): SiteWorkVideo[]` (most views first, missing views as 0, stable).
  - `featuredLong(videos: SiteWorkVideo[], count = 8): SiteWorkVideo[]` (those with `featured: true` in file order; none marked: the first `count` of `orderByViews`).
  - `featuredShort(videos: SiteWorkVideo[], count = 18): SiteWorkVideo[]` (the first `count`).
  - `formatViews(n: number): string` ("798.6K", "2.1M", "949", via `Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 })`).
  - `channelTag(name: string): string` (the upper-cased name for the bracket tag).

- [ ] Tests first for `work-select.ts`: ordering with ties and missing views; featured by flag versus by views; counts larger than the list; `formatViews(798609) === "798.6K"`, `formatViews(949) === "949"`, `formatViews(2090925) === "2.1M"`.
- [ ] Extend the zod schemas and types; the schema's own tests cover the new optional fields and reject a negative or fractional `views`.
- [ ] `scripts/ytdlp.ts`: add `view_count` to `FIELDS`; `parseVideoRecord` and `toWorkVideo` carry it to `views`; their tests cover a record with and without it.
- [ ] Run `yarn sync:work` (it calls yt-dlp over the network; if it fails, leave `work.json`'s long form as it is, add `views` by hand from `docs/redesign/round8-preview/data.js` as numbers copied into the JSON, and say so in your report).
- [ ] In `work.json`: add `designations` and `showreel` as in the spec; replace `clients` with the five real channels (name, handle, the channel address as `url`, the existing placeholder avatar path, one youtube social each): Roshan Kotla `https://www.youtube.com/@RoshanKotla`, SCALER `https://www.youtube.com/@SCALER`, Bharat in Germany! `https://www.youtube.com/@BharatinGermany`, All Risk is Creative `https://www.youtube.com/@AllRiskIsCreative9`, Samder Khangarot `https://www.youtube.com/@TheSamderShow`.
- [ ] All four checks pass. Report: files changed, test counts, anything unsure.

### Task 2: the three engines

**Files (all new, under `app/components/work/engines/`):** `sandpile.ts` and test, `logo-chars.ts` and test, `decode.ts` and test.

**Interfaces (produces; document each export with one line):**
- `sandpile.ts`: `createSandpile(cols: number, rows: number): Sandpile` where `Sandpile` has `cols`, `rows`, `grains: Uint8Array` (0 to 3 after settling; more while unstable), `toppledAt: Float64Array` (the time a cell last toppled, 0 if never), `add(cx: number, cy: number, count: number): void`, `step(now: number, maxTopples: number): number` (topples done; uses a queue so work is bounded), `fade(fraction: number, random: () => number, keep?: (cx: number, cy: number) => boolean): void`, `occupied(): number`, `unstable(): boolean`.
- `logo-chars.ts`: `RAMP = " .:-=+*#%@"`; `coverageToChar(c: number): string`; `sampleCoverage(alpha: Uint8ClampedArray, width: number, height: number, cols: number, rows: number): Float32Array` (average alpha per cell, with the max used for thin cells whose average is between 0.03 and 0.3, as the mockup does); `charAt(coverage: number, progress: number): string` (the character a cell shows `progress` 0..1 of the way through its reveal climb); `alphaFor(coverage: number): number`.
- `decode.ts`: `GLYPHS`; `article(word: string): "a" | "an"`; `decodeFrames(from: string, to: string, random: () => number): string[]` (the sequence of strings shown, one per 40ms step, ending exactly at `to`, length growing or shrinking one character at a time, each position passing through 2 to 4 random glyphs before settling left to right).

- [ ] Port the logic from the mockup's script (read `docs/redesign/round8-preview/n.html`; the sandpile is the C10 engine, the logo sampler is in the logo view, the decoder drives the top line). Pure functions only: no DOM, no canvas, no timers, no `Math.random` (take `random` as an argument).
- [ ] Tests first. Sandpile: 4 grains on one cell topple to 1 on each neighbour; 16 grains in the middle of a 5 by 5 grid settle to the known pattern; grains fall off the edges; `step` never does more than `maxTopples`; `fade` leaves kept cells alone; totals are conserved by toppling away from edges. Logo: ramp ends, monotone, thin-cell rule. Decode: last frame equals `to`; lengths change by at most one per frame; settled prefix never changes again; `article("editor") === "an"`.
- [ ] All four checks pass. Report as in task 1.

### Task 3: the page

**Depends on:** tasks 1 and 2 (read their modules before writing).

**Files:** `app/routes/work.tsx`, `work._index.tsx`, `work.long-form.tsx`, `work.short-form.tsx` (become redirects), `app/routes/experience.tsx`, `app/components/work/*` (new components and one stylesheet; the ring, wall, switcher and focus files and their tests are deleted), `app/components/site-nav.tsx` and the dock row files if nothing else uses them, `app/utils/nav.ts` and test, `app/components/ground/eclipse-look.ts` and test.

- [ ] Read the spec in full and the mockup; list for yourself what each section needs from tasks 1 and 2.
- [ ] Build the page as small components: the frame and top row; the top section (the solid SVG logo from the same source the home page uses, rendered on the server; a client-only canvas component that draws the characters with `logo-chars.ts` and hides the SVG once it has drawn; the decoding line driven by `decode.ts`); the featured grid with the showreel placeholder cell and "Show all"; the short form grid; the closing row.
- [ ] The sandpile canvas: a client-only component positioned in the page (not fixed), sized to the page, pixel count capped as the spec says, driven by `sandpile.ts`, with the pointer, drip, wanderer, fading, visibility and reduced-motion rules of the spec.
- [ ] Routes: `/work/long-form` and `/work/short-form` redirect to `/work` with 301; `legacyViewTarget` sends every old `?view=` to `/work`; tests updated.
- [ ] Remove the dock's second row everywhere and the Eclipse ground from `/work`; update or delete the tests that described them; delete dead code and its tests (nothing may be left importing a deleted module).
- [ ] Add what the Review Focus lists as tests where a pure function can carry it (selection with missing views, short lists), and handle the rest in the components.
- [ ] All four checks pass. Report: files added, changed and deleted; test count before and after; what you could not verify without a browser.
