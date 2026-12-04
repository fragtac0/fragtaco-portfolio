import { LIFT_POLL_MS } from "../home/hero/loader-timeline";

/**
 * The work page's loader: the home loader's opening (the name, then the logo), then the black opens from the centre with home's
 * liquid-glass edge while the solid logo glides up into the page's own logo. The name and the logo run on the home loader's own times
 * (LOADER in home/hero/loader-timeline.ts, mirrored in work-loader.css); the ending is its own.
 *
 * Up to the opening's cue the times are on the cover's animation clock (as far as the cover has played, but never past the head script's
 * clock: see workCueDue). From the moment the opening actually starts they are offsets from that moment, so a wait for the fonts moves all
 * of them together and nothing overlaps differently.
 */
export const WORK_LOADER = {
  /** When the opening is due, on the cover's clock: home's own reveal cue (LOADER.reveal), as the logo's last group has risen. */
  open: 2800,
  /** How long the black takes to open, from the cue. The cover is gone, and the page free, when it is over. */
  openMs: 1600,
  /** After the opening starts: the solid logo sets off for the page's logo. The last group's fade ended at 3160 on the cover's clock, 360 ms after the cue, and its rise is all but over by then. */
  logoAt: 500,
  /** How long the glide takes, on home's ease. By 800 of its 900 ms that ease is within 1% of the end, so the dissolve may begin there. */
  logoMs: 900,
  /** After the opening starts: the solid logo dissolves into the page's logo (the cross-fade of the one with the other). It ends with the opening. */
  dissolveAt: 1300,
  /** How long the cross-fade takes, and how long the page's logo takes to fade in (work-loader.css). */
  dissolveMs: 300,
  /** The plain fade's cue (the fallback, and what the loader did before the opening): when the cover lifts, on the cover's clock. The logo's last group has faded in by about 3.2 s. */
  lift: 3300,
  /**
   * How long past a cue (`open` for the opening, `lift` for the plain fade) on the head script's clock the wait goes on, at most: for the page's
   * fonts, and for the cover's own animations to have run that far (they start with the first style pass, which on a cold visit is later
   * than the head script by a stylesheet's download).
   */
  readyMaxWait: 1500,
  /** How long the black takes to fade out in the plain fade, once html.intro is removed (the cover's opacity transition in work-loader.css). */
  fadeMs: 450,
} as const;

/** How long before the lock bound an opening must be over, so that its own end (a timer) comes before the head script's failsafe (another timer). */
const LOCK_SPARE_MS = 100;

/**
 * The longest the work page may stay scroll-locked, on the head script's clock: the opening's cue, the longest the cue can wait, the
 * opening's length, a poll more (the cue is found by polling) and 100 ms to spare (6.1 s). The head script's failsafe removes html.intro
 * here, so a slow or failed bundle can only ever delay the visuals, never the page. An opening is only ever started when it can end before
 * this (workOpenFits); a bundle that joins too late for that, or a cue found too late, takes the plain fade, which lifts by
 * `lift + readyMaxWait` plus a poll, or at once when that has passed. Should the failsafe get there first all the same (timers held back
 * in a hidden tab), the run ends the moment it next looks (work-loader-run.ts).
 */
export const WORK_LOCK_MS = WORK_LOADER.open + WORK_LOADER.readyMaxWait + WORK_LOADER.openMs + LIFT_POLL_MS + LOCK_SPARE_MS;

/**
 * Whether an opening started at `now` (the head script's clock) would be over before the lock bound, with the spare. The latest start is
 * a poll past the cue's cap. A later one would have the failsafe take html.intro off in the middle of it.
 */
export function workOpenFits(now: number): boolean {
  return now + WORK_LOADER.openMs + LOCK_SPARE_MS <= WORK_LOCK_MS;
}

/**
 * Whether the cover may lift in the plain fade (remove html.intro, which starts the fade; this is the fallback when the opening cannot be had). `now` is the head script's clock (ms since it ran). `shown` is how
 * far the cover's own animations have run (ms since the first style pass; null when the browser cannot say, and then `now` stands in).
 * The two differ on a cold visit: the animations start when the stylesheets are in, later than the head script, and the logo's last
 * group is only just up at `lift`. Lifting on the head script's clock alone would take html.intro off, and the animations with it, while
 * the last letters are still rising, and they would jump into place under the fading cover.
 * So it never lifts before the animations have reached `lift`; from then it lifts as soon as the fonts are loaded (the logo in characters
 * can then be drawn behind the cover); and at `lift + readyMaxWait` on the head script's clock it lifts regardless.
 */
export function workLiftPlan(s: { now: number; shown: number | null; fontsReady: boolean }): "lift" | "wait" {
  if (s.now >= WORK_LOADER.lift + WORK_LOADER.readyMaxWait) return "lift";
  const played = s.shown === null ? s.now : Math.min(s.now, s.shown);
  if (played < WORK_LOADER.lift) return "wait";
  return s.fontsReady ? "lift" : "wait";
}

/**
 * Whether the opening's cue has come: the cover's own animations have reached `open` and the fonts are loaded (the logo in characters can then be
 * drawn behind the cover), or `open + readyMaxWait` has passed on the head script's clock, whatever is missing. `now` and `shown` are as in
 * workLiftPlan, and it never fires before the animations have run that far (the logo's last group is only just up).
 */
export function workCueDue(s: { now: number; shown: number | null; fontsReady: boolean }): boolean {
  if (s.now >= WORK_LOADER.open + WORK_LOADER.readyMaxWait) return true;
  const played = s.shown === null ? s.now : Math.min(s.now, s.shown);
  return played >= WORK_LOADER.open && s.fontsReady;
}

/**
 * When the solid logo dissolves and the page's logo is let in, as ms after the opening started. `travels` is whether the logo is gliding to the page's logo (it was
 * measured at its cue and found): then both begin at `dissolveAt`, in the last stretch of the glide, and last `dissolveMs`, so they end with the opening.
 * When it was not (the page's logo cannot be measured or is not on screen) the solid logo fades out at its own cue, and the page's logo is let in when that is
 * done, so the two are never on screen together.
 */
export function dissolvePlan(travels: boolean): { fadeAt: number; landAt: number } {
  return travels
    ? { fadeAt: WORK_LOADER.dissolveAt, landAt: WORK_LOADER.dissolveAt }
    : { fadeAt: WORK_LOADER.logoAt, landAt: WORK_LOADER.logoAt + WORK_LOADER.dissolveMs };
}
