/**
 * The dock's highlight (the pill behind the active tab) makes ONE continuous slide from the old tab to the new one, across the page change.
 *
 * The slide starts at the press (the pressed tab is lit at once, site-nav.tsx), and about 50 ms later the new page commits and its own dock, a new
 * element, mounts with a new pill. So the slide's clock is kept here, outside any component (`{ from, to, start, duration }`): the dock that
 * mounts while a slide is in flight starts its pill at the place the old one had reached and plays the rest of the same motion (the same curve, set to
 * the same elapsed time), and the eye sees one movement. With no slide in flight a pill is simply at its tab. The browser's own cross-fade of the two
 * docks is switched off for the same reason (page-transition.css): the live dock is shown from the first frame.
 *
 * The eased position, the elapsed time and the decision are pure; the module state is the one clock. dock-nav.tsx draws it with the Web Animations API
 * on the pill's transform.
 */

/**
 * When false the pill is placed at its tab at once on a page change: no slide at all, in the old dock or the new. It is off: recorded frame by
 * frame in Safari (iOS simulator, 2 December 2026), the slide showed for two or three frames on the old dock, stalled while the page was swapped,
 * and then jumped to its end, which is the glitch the owner reported. Placed at once, the pill changes tab in a single clean frame in Safari and
 * Chromium alike. Turn it on again only with a recording that shows the slide whole in WebKit.
 */
export const DOCK_SLIDE_ACROSS_PAGES = false;

/** The slide's length in ms, and its easing: the site's own ease in and out (`--ease-panel`, tokens.css). */
export const SLIDE_MS = 260;
export const SLIDE_EASE = "cubic-bezier(0.65, 0, 0.35, 1)";
const CURVE = [0.65, 0, 0.35, 1] as const;

export interface Slide {
  /** Tab positions (an index; between two while the pill is on its way). */
  from: number;
  to: number;
  /** `performance.now()` when it began. */
  start: number;
  duration: number;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function bezier(t: number, a: number, b: number): number {
  const u = 1 - t;
  return 3 * a * u * u * t + 3 * b * u * t * t + t * t * t;
}

/** The eased progress (0 to 1) at linear progress `x`: `SLIDE_EASE` solved by bisection (the error is far below a pixel). */
export function easedProgress(x: number): number {
  const target = clamp01(x);
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (bezier(mid, CURVE[0], CURVE[2]) < target) lo = mid;
    else hi = mid;
  }
  return bezier((lo + hi) / 2, CURVE[1], CURVE[3]);
}

/** Whether the slide is still running at `now`. */
export function inFlight(slide: Slide | null, now: number): slide is Slide {
  return slide !== null && now - slide.start >= 0 && now - slide.start < slide.duration;
}

/** Where the pill is at `now`: the tab position, eased. */
export function positionAt(slide: Slide, now: number): number {
  return slide.from + (slide.to - slide.from) * easedProgress((now - slide.start) / slide.duration);
}

/** How much of the slide is left at `now`, in ms. */
export function remainderMs(slide: Slide, now: number): number {
  return Math.max(0, slide.start + slide.duration - now);
}

export type PillPlan =
  /** At its tab, no animation. */
  | { kind: "place" }
  /** Play `slide` from `elapsed` ms into it (0 for a slide that begins now). */
  | { kind: "slide"; slide: Slide; elapsed: number };

/**
 * Pure: what a pill does when it is made (a dock that came with a page change, or the same dock again in development's second effect run) or when its
 * lit tab changes (the press). `lastLit` is the tab that was lit last, on whichever dock; `slide` is the slide in flight, if any.
 * - Never an animation under reduced motion, or when `across` is false.
 * - A slide in flight to this tab is carried on, at its elapsed time: the new dock plays the remainder of the one movement.
 * - Otherwise a tab that differs from the last lit one (a change in place, or Back and Forward on a new dock) slides from where the pill is now:
 *   the last tab, or the place the running slide had reached.
 * - The same tab and nothing in flight: the pill is simply at its tab.
 */
export function planPill(input: { lit: number; lastLit: number | null; slide: Slide | null; now: number; reduced: boolean; across: boolean }): PillPlan {
  const { lit, lastLit, slide, now } = input;
  if (input.reduced || !input.across) return { kind: "place" };
  const flying = inFlight(slide, now);
  if (flying && slide.to === lit) return { kind: "slide", slide, elapsed: now - slide.start };
  const from = flying ? positionAt(slide, now) : lastLit;
  if (from === null || from === lit) return { kind: "place" };
  return { kind: "slide", slide: { from, to: lit, start: now, duration: SLIDE_MS }, elapsed: 0 };
}

/** The pill's keyframes: a translation of `from` and `to` tab steps (`step`: one tab's width plus the gap, in px). */
export function slideKeyframes(slide: Slide, step: number): Array<{ transform: string }> {
  return [{ transform: `translateX(${slide.from * step}px)` }, { transform: `translateX(${slide.to * step}px)` }];
}

// ---- the one clock

let lastLit: number | null = null;
let current: Slide | null = null;

/**
 * Decides what the pill does, and records it as the one clock: the slide that is now running, and the lit tab. Call it from the pill's layout effect.
 */
export function decidePill(lit: number, reduced: boolean, now: number = performance.now(), across: boolean = DOCK_SLIDE_ACROSS_PAGES): PillPlan {
  const plan = planPill({ lit, lastLit, slide: current, now, reduced, across });
  lastLit = lit;
  current = plan.kind === "slide" ? plan.slide : null;
  return plan;
}

/** For tests: forget the clock. */
export function resetDockSlide(): void {
  lastLit = null;
  current = null;
}
