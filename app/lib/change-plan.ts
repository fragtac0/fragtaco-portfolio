/**
 * What a page change looks like on this screen: pure, and the browser's answers it reads. Every change is the same plain
 * crossfade, `FADE_MS` (500 ms), or the shorter `FADE_REDUCED_MS` (120 ms) under reduced motion, or none where View
 * Transitions are not supported (the page just changes). The length is written here once: page-change.ts puts it on <html> as
 * `--change-ms`, and page-transition.css reads it from there. The running of a change is in page-change.ts, which re-exports all of this.
 */

export type ChangeKind = "fade";

export interface ChangePlan {
  kind: ChangeKind | "none";
  /** The fade's length in ms (0 for `none`). */
  ms: number;
}

/** The one length of a page change: the old page fades out as the new one fades in over this long. The easing is the site's own (`--ease-panel`, page-transition.css). */
export const FADE_MS = 500;
/** The same under reduced motion. */
export const FADE_REDUCED_MS = 120;

/** What the screen is like: whether the browser can run View Transitions, and reduced motion. */
export interface ChangeEnv {
  supported: boolean;
  reduced: boolean;
}

/** Pure: what a change looks like. The same for every pair of pages. No View Transitions support gives `none`. */
export function planChange(env: ChangeEnv): ChangePlan {
  if (!env.supported) return { kind: "none", ms: 0 };
  return { kind: "fade", ms: env.reduced ? FADE_REDUCED_MS : FADE_MS };
}

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
export const planNow = (): ChangePlan => planChange({ supported: "startViewTransition" in document, reduced: reduced() });
