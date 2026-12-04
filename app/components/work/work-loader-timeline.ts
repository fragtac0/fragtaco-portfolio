import { LIFT_POLL_MS } from "../home/hero/loader-timeline";

/**
 * The work page's loader: the home loader's opening (the name, then the logo), then the black fades out. The name and the logo
 * run on the home loader's own times (LOADER in home/hero/loader-timeline.ts, mirrored in work-loader.css); only the end is its own.
 */
export const WORK_LOADER = {
  /** When the cover lifts, in ms since the head script ran: the logo's last group has faded in by about 3.2 s. */
  done: 3300,
  /**
   * How long past `done` on the head script's clock the lift waits, at most: for the page's fonts, and for the cover's own animations to
   * have run that far (they start with the first style pass, which on a cold visit is later than the head script by a stylesheet's download).
   */
  readyMaxWait: 1500,
  /** How long the black takes to fade out once the lift has removed html.intro (the cover's opacity transition in work-loader.css). */
  fadeMs: 450,
} as const;

/**
 * The longest the work page may stay scroll-locked, on the head script's clock: the nominal lift, the longest the lift can wait
 * and a poll more (4.9 s), so the hook's own lift always comes first. The head script's failsafe removes html.intro here,
 * so a slow or failed bundle can only ever delay the visuals, never the page.
 */
export const WORK_LOCK_MS = WORK_LOADER.done + WORK_LOADER.readyMaxWait + LIFT_POLL_MS;

/**
 * Whether the cover may lift (remove html.intro, which starts the fade). `now` is the head script's clock (ms since it ran). `shown` is how
 * far the cover's own animations have run (ms since the first style pass; null when the browser cannot say, and then `now` stands in).
 * The two differ on a cold visit: the animations start when the stylesheets are in, later than the head script, and the logo's last
 * group is only just up at `done`. Lifting on the head script's clock alone would take html.intro off, and the animations with it, while
 * the last letters are still rising, and they would jump into place under the fading cover.
 * So it never lifts before the animations have reached `done`; from then it lifts as soon as the fonts are loaded (the logo in characters
 * can then be drawn behind the cover); and at `done + readyMaxWait` on the head script's clock it lifts regardless.
 */
export function workLiftPlan(s: { now: number; shown: number | null; fontsReady: boolean }): "lift" | "wait" {
  if (s.now >= WORK_LOADER.done + WORK_LOADER.readyMaxWait) return "lift";
  const played = s.shown === null ? s.now : Math.min(s.now, s.shown);
  if (played < WORK_LOADER.done) return "wait";
  return s.fontsReady ? "lift" : "wait";
}
