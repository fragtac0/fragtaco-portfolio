import { LIFT_POLL_MS } from "../home/hero/loader-timeline";

/**
 * The work page's loader: the home loader's opening (the name, then the logo rising in the centre of the black), then the solid logo glides up to
 * the place of the page's own logo over the still-black cover, and only then does the whole page appear: one soft line travels down the screen,
 * top to bottom, the page above it and the black below, wiping the solid logo away as it passes. The name and the logo's rise run on the home
 * loader's own times (LOADER in home/hero/loader-timeline.ts, mirrored in work-loader.css); the ending is its own.
 *
 * Up to the cue the times are on the cover's animation clock (as far as the cover has played, but never past the head script's clock: see
 * workCueDue). From the moment the cue is found they are offsets from that moment, so a wait for the fonts moves all of them together and
 * nothing overlaps differently.
 */
export const WORK_LOADER = {
  /** The one cue, on the cover's clock: the logo's last group has risen by now (it is in place at 3160 ms). The glide sets off here. */
  cue: 3300,
  /** How long the glide takes, on a gentle in-out ease (FLIGHT_EASE, work-loader-flip.ts): slow to set off, slow to arrive. */
  logoMs: 1000,
  /**
   * After the cue: the page's wipe begins, 100 ms before the glide's end, where the glide's ease has all but arrived (within 1% of its end,
   * a pixel or two of the way): the solid logo is as good as on its place when the line starts at the top of the screen, and the line takes a while to get down to it.
   */
  wipeAt: 900,
  /** How long the page's wipe takes (a linear motion), in work-loader.css too: the soft line is on the screen, moving, for the whole of it. */
  wipeMs: 900,
  /** Spare time after the wipe's last frame is due, before the loader ends, so that the wipe's last frame is drawn before html.intro comes off. */
  wipeSpare: 50,
  /**
   * How long past the cue on the head script's clock the wait goes on, at most: for the page's fonts, and for the cover's own animations to
   * have run that far (they start with the first style pass, which on a cold visit is later than the head script by a stylesheet's download).
   */
  readyMaxWait: 1500,
  /** How long the black takes to fade out in the plain fade, once html.intro is removed (the cover's opacity transition in work-loader.css). */
  fadeMs: 450,
} as const;

/** How long before the lock bound a sequence must be over, so that its own end (a timer) comes before the head script's failsafe (another timer). */
const LOCK_SPARE_MS = 100;

/**
 * The whole sequence, from the cue to its end: the glide's last 100 ms are the wipe's first, so it is the landing, the wipe and its spare
 * (1.85 s). The loader is over then, with the classes off. The run times the end from the landing, not from the cue (work-loader-run.ts), so
 * a landing whose timer is late moves the end with it; this is the figure when nothing is late.
 */
export const WORK_SEQUENCE_MS = WORK_LOADER.wipeAt + WORK_LOADER.wipeMs + WORK_LOADER.wipeSpare;

/**
 * The longest the work page may stay scroll-locked, on the head script's clock: the cue, the longest it waits, the whole sequence from the
 * cue (WORK_SEQUENCE_MS: the glide, the wipe and its spare, 1.85 s), a poll more (the cue is found by polling) and 100 ms to spare (6.85 s). The head
 * script's failsafe removes html.intro here, so a slow or failed bundle can only ever delay the visuals, never the page. A sequence is only
 * ever started when it can end before this (workOpenFits); a bundle that joins too late for that, or a cue found too late, takes the plain
 * fade at once. Should the failsafe get there first all the same (timers held back in a hidden tab), the run ends the moment it next looks
 * (work-loader-run.ts).
 */
export const WORK_LOCK_MS = WORK_LOADER.cue + WORK_LOADER.readyMaxWait + WORK_SEQUENCE_MS + LIFT_POLL_MS + LOCK_SPARE_MS;

/**
 * Whether a sequence started at `now` (the head script's clock) would be over before the lock bound, with the spare. The latest start is a
 * poll past the cue's cap. A later one would have the failsafe take html.intro off in the middle of it.
 */
export function workOpenFits(now: number): boolean {
  return now + WORK_SEQUENCE_MS + LOCK_SPARE_MS <= WORK_LOCK_MS;
}

/**
 * Whether the cue has come. `now` is the head script's clock (ms since it ran). `shown` is how far the cover's own animations have run (ms
 * since the first style pass; null when the browser cannot say, and then `now` stands in). The two differ on a cold visit: the animations
 * start when the stylesheets are in, later than the head script, and the logo's last group is only just up at the cue. Going on the head
 * script's clock alone would send the logo off while the last letters are still rising.
 * So it is never due before the animations have reached `cue`; from then it is due as soon as the fonts are loaded (the logo in characters
 * can then be drawn behind the cover); and at `cue + readyMaxWait` on the head script's clock it is due regardless.
 */
export function workCueDue(s: { now: number; shown: number | null; fontsReady: boolean }): boolean {
  if (s.now >= WORK_LOADER.cue + WORK_LOADER.readyMaxWait) return true;
  const played = s.shown === null ? s.now : Math.min(s.now, s.shown);
  return played >= WORK_LOADER.cue && s.fontsReady;
}

/**
 * When the page's wipe starts, as ms after the cue (when `intro-landed` is added). `travels` is whether the solid logo is gliding to the
 * page's logo (it was measured at the cue and found).
 * - When it travels, the wipe starts at `wipeAt`, as the glide all but ends.
 * - When it was not (the page's logo cannot be measured or is not on screen) the logo stays where it is, in the centre, and the wipe starts
 *   at once and takes it away there: 0.
 * The end is not in the plan: it comes `wipeMs + wipeSpare` after the landing, timed from wherever the landing really happened.
 */
export function wipePlan(travels: boolean): { landAt: number } {
  return { landAt: travels ? WORK_LOADER.wipeAt : 0 };
}
