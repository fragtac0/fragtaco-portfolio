import { LIFT_POLL_MS } from "../home/hero/loader-timeline";

/**
 * The work page's loader: the home loader's opening (the name, then the logo), then the black fades out. The name and the logo
 * run on the home loader's own times (LOADER in home/hero/loader-timeline.ts, mirrored in work-loader.css); only the end is its own.
 */
export const WORK_LOADER = {
  /** When the cover lifts, in ms since the head script ran: the logo's last group has faded in by about 3.2 s. */
  done: 3300,
  /** How long past `done` the lift waits for the page's fonts, at most. */
  fontsMaxWait: 1000,
  /** How long the black takes to fade out once the lift has removed html.intro (the cover's opacity transition in work-loader.css). */
  fadeMs: 450,
} as const;

/**
 * The longest the work page may stay scroll-locked, on the head script's clock: the nominal lift, the longest the lift can wait
 * for the fonts and a poll more, so the hook's own lift always comes first. The head script's failsafe removes html.intro here,
 * so a slow or failed bundle can only ever delay the visuals, never the page.
 */
export const WORK_LOCK_MS = WORK_LOADER.done + WORK_LOADER.fontsMaxWait + LIFT_POLL_MS;

/**
 * Whether the cover may lift (remove html.intro, which starts the fade). `now` is the loader's clock (ms since the head script ran).
 * It never lifts before `done`; from then it lifts as soon as the fonts are loaded (the logo in characters can then be drawn
 * behind the cover), and at `done + fontsMaxWait` it lifts regardless.
 */
export function workLiftPlan(s: { now: number; fontsReady: boolean }): "lift" | "wait" {
  if (s.now < WORK_LOADER.done) return "wait";
  if (s.now >= WORK_LOADER.done + WORK_LOADER.fontsMaxWait) return "lift";
  return s.fontsReady ? "lift" : "wait";
}
