/**
 * Loader timings in ms, ported from the mockup's playLoader. The name's timings (grow,
 * lettersIn, letterStep, lettersOut, letterOutStep) are mirrored in loader.css, which runs them
 * from first paint; they are listed here so the two stay in step.
 */
export const LOADER = {
  grow: 60,
  lettersIn: 160,
  letterStep: 58,
  lettersOut: 1750,
  letterOutStep: 24,
  logo: 2120,
  logoFirstLetter: 200,
  logoLetterStep: 80,
  reveal: 2800,
  revealMs: 2000,
  nameSmall: 4050,
  roles: 4300,
  done: 4800,
  /** How long past its cue the reveal waits for the painting before it opens on the placeholder. */
  revealMaxWait: 1500,
  /** How long past its end the loader waits for the page behind it to be ready (the first painting decoded, the fonts loaded, the hero's graphics drawn) before it lifts regardless. */
  readyMaxWait: 1500,
} as const;

/** While the loader waits to lift, it asks again this often (ms). */
export const LIFT_POLL_MS = 100;

/**
 * The longest the page may stay scroll-locked, on the head script's clock: the nominal end of the
 * loader (4.8 s) plus the longest the reveal can be held (1.5 s) plus the longest the lift can wait for the page behind it (1.5 s),
 * which is the loader's longest length, 7.8 s, and one poll more so the hero's own lift always comes first. The head script's failsafe
 * removes html.intro here, so a slow or failed bundle can only ever delay the visuals, never the page.
 */
export const INTRO_LOCK_MS = LOADER.done + LOADER.revealMaxWait + LOADER.readyMaxWait + LIFT_POLL_MS;

/** The steps JavaScript performs, in order (CSS owns the name and the logo letters). */
export type LoaderStepName = "logo" | "reveal" | "nameSmall" | "roles" | "done";
export type LoaderStep = { at: number; step: LoaderStepName; index?: number };

/**
 * Nominal timeline, in ms since the head script ran. CSS owns the name (grow, letters in and out),
 * so only the steps JavaScript performs are listed, already in time order (the test pins it). The
 * hero shifts the reveal and every step after it by however long the reveal was held (the shift
 * starts at the reveal itself, see revealPlan); no wait is baked in here. The logo's
 * per-group delays (logoFirstLetter, logoLetterStep) are CSS transition delays, not steps.
 */
export function loaderSchedule(_name: string): LoaderStep[] {
  return [
    { at: LOADER.logo, step: "logo" },
    { at: LOADER.reveal, step: "reveal" },
    { at: LOADER.nameSmall, step: "nameSmall" },
    { at: LOADER.roles, step: "roles" },
    { at: LOADER.done, step: "done" },
  ];
}

export type RevealPlan = {
  /** sharp: open on the painting; placeholder: open on the blurred one; wait: not yet. */
  action: "sharp" | "placeholder" | "wait";
  /** When, on the loader's clock (ms since the head script ran). */
  at: number;
};

/**
 * What the reveal does at its cue. `paintingReadyAt` is when the sharp painting finished loading
 * (null while it has not), `now` the loader's clock, `revealAt` the nominal cue. Ready by the cue:
 * reveal it then. Ready within revealMaxWait after it: reveal the moment it is ready. Otherwise
 * wait until revealAt + revealMaxWait, then open on the placeholder (the sharp painting
 * crossfades in later). The steps after the reveal move by `at - revealAt`, so the loader is at
 * most revealMaxWait longer than nominal. `at` never lies before the cue.
 */
export function revealPlan(s: {
  paintingReadyAt: number | null;
  now: number;
  revealAt: number;
}): RevealPlan {
  const cutoff = s.revealAt + LOADER.revealMaxWait;
  if (s.paintingReadyAt !== null && s.paintingReadyAt <= cutoff) {
    return { action: "sharp", at: Math.max(s.paintingReadyAt, s.revealAt) };
  }
  if (s.now < cutoff) return { action: "wait", at: cutoff };
  return { action: "placeholder", at: Math.max(s.now, cutoff) };
}

/** What the page behind the loader needs before the loader lifts. */
export type LiftReady = {
  /** The first painting is decoded and ready to draw (or has failed for good: there is nothing more to wait for). */
  painting: boolean;
  /** The interface fonts are loaded (`document.fonts.ready`). */
  fonts: boolean;
  /** The hero's graphics have drawn their first frame. */
  graphics: boolean;
};

/**
 * Whether the loader may lift (remove html.intro, show the caption and the cue, give the page back). `now` is the loader's clock, `normalAt` when
 * it would lift today (its nominal end, moved by however long the reveal was held). It never lifts before `normalAt`; from then it lifts as soon as
 * all three things are ready, and at `normalAt + readyMaxWait` it lifts regardless. So it lifts at its normal time or when everything is ready,
 * whichever is later, and at most `readyMaxWait` later than it would have.
 */
export function liftPlan(s: { now: number; normalAt: number; ready: LiftReady }): "lift" | "wait" {
  if (s.now < s.normalAt) return "wait";
  if (s.now >= s.normalAt + LOADER.readyMaxWait) return "lift";
  return s.ready.painting && s.ready.fonts && s.ready.graphics ? "lift" : "wait";
}
