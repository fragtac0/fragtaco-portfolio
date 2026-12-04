import { LIFT_POLL_MS } from "../home/hero/loader-timeline";

/**
 * The work page's loader: the home loader's opening (the name, then the logo), then the black opens from the centre with home's
 * liquid-glass edge. Only when the black is open, with the solid logo resting in the centre, does the logo drift slowly up to the page's
 * own logo, and as it arrives a soft line travels down it: above the line the logo in characters, below it the solid logo. The name and
 * the logo run on the home loader's own times (LOADER in home/hero/loader-timeline.ts, mirrored in work-loader.css); the ending is its own.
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
  /**
   * After the opening starts: the solid logo sets off for the page's logo. The black is visually open by now (home's reveal ease is
   * at 99.8% of its way at 1500 of the 1600 ms), so the logo has rested in the centre, alone, for a moment first.
   */
  logoAt: 1500,
  /** How long the glide takes, on a gentle in-out ease (FLIGHT_EASE, work-loader-flip.ts): slow to set off, slow to arrive. */
  logoMs: 1600,
  /**
   * After the opening starts: the soft wipe begins, 100 ms before the glide's end, where the glide's ease is within 0.5% of its end
   * (the logo has all but arrived): the page's logo in characters is wiped in from the top down and the solid logo wiped out the same way, in step.
   */
  wipeAt: 3000,
  /** How long the wipe takes (a linear motion), in work-loader.css too: the soft line is on the logo, moving, for the whole of it. */
  wipeMs: 800,
  /** How long the solid logo takes to fade out by script: when the page's logo cannot be flown to, and when an opening is cut short. (When it flies, the CSS wipe takes it away.) */
  logoFadeMs: 300,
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

/** How long the solid logo's glow takes to fade on its flight: until the wipe begins, so that none is left for the wipe's mask to cut. */
export const WORK_GLOW_MS = WORK_LOADER.wipeAt - WORK_LOADER.logoAt;

/** The whole opening sequence, from the moment the opening starts to its end: the wipe's end (3.8 s). The loader is over then, with the classes off. */
export const WORK_SEQUENCE_MS = WORK_LOADER.wipeAt + WORK_LOADER.wipeMs;

/**
 * The longest the work page may stay scroll-locked, on the head script's clock: the opening's cue, the longest the cue can wait, the
 * whole sequence from the opening's start (WORK_SEQUENCE_MS: the black's opening, the logo's glide and the wipe, 3.8 s), a poll more (the
 * cue is found by polling) and 100 ms to spare (8.3 s). The head script's failsafe removes html.intro here, so a slow or failed bundle can
 * only ever delay the visuals, never the page. An opening is only ever started when its whole sequence can end before this (workOpenFits);
 * a bundle that joins too late for that, or a cue found too late, takes the plain fade, which lifts by `lift + readyMaxWait` plus a poll,
 * or at once when that has passed. Should the failsafe get there first all the same (timers held back in a hidden tab), the run ends the
 * moment it next looks (work-loader-run.ts).
 */
export const WORK_LOCK_MS = WORK_LOADER.open + WORK_LOADER.readyMaxWait + WORK_SEQUENCE_MS + LIFT_POLL_MS + LOCK_SPARE_MS;

/**
 * Whether an opening started at `now` (the head script's clock) would be over before the lock bound, with the spare: its whole sequence
 * (WORK_SEQUENCE_MS), not only the black's opening. The latest start is a poll past the cue's cap. A later one would have the failsafe
 * take html.intro off in the middle of it.
 */
export function workOpenFits(now: number): boolean {
  return now + WORK_SEQUENCE_MS + LOCK_SPARE_MS <= WORK_LOCK_MS;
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
 * The three moments of the logo's ending, as ms after the opening started. `travels` is whether the logo is gliding to the page's logo (it was
 * measured at its cue and found).
 * - When it travels, `fadeAt` is null: the solid logo is not faded by script at all, the CSS wipe takes it away. `landAt` (when `intro-landed`
 *   is added, which starts both wipes) is `wipeAt`, as the glide all but ends, and the sequence ends when the wipe does, at WORK_SEQUENCE_MS.
 * - When it was not (the page's logo cannot be measured or is not on screen) the solid logo fades out at its own cue, over `logoFadeMs`, `landAt`
 *   comes when that fade is done, so the two are never on screen together, the page's logo is wiped in over `wipeMs` and the sequence ends when
 *   that wipe does (earlier than WORK_SEQUENCE_MS). The wipe's CSS also hides the solid logo from the top down, which is harmless over a logo that is already gone.
 */
export function wipePlan(travels: boolean): { fadeAt: number | null; landAt: number; endAt: number } {
  if (travels) return { fadeAt: null, landAt: WORK_LOADER.wipeAt, endAt: WORK_SEQUENCE_MS };
  const landAt = WORK_LOADER.logoAt + WORK_LOADER.logoFadeMs;
  return { fadeAt: WORK_LOADER.logoAt, landAt, endAt: landAt + WORK_LOADER.wipeMs };
}
