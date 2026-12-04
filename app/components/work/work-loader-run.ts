import { INTRO_KEY, introMode, joinLoader } from "../../lib/intro-session";
import { LIFT_POLL_MS } from "../home/hero/loader-timeline";
import { WORK_LOADER, WORK_LOCK_MS, wipePlan, workCueDue, workOpenFits } from "./work-loader-timeline";

/** The solid logo's glide to the page's logo (work-logo-travel.ts makes the real one). */
export type LogoTravel = {
  /**
   * Measures the solid logo and the page's logo and sets the solid one off over `ms`, by transform alone. Returns false, having done nothing,
   * when the page's logo cannot be measured, has no size or is not on screen. There is no fade of the logo: the cover is opaque behind it until
   * the page's wipe, which takes it away with the cover.
   */
  fly(ms: number): boolean;
  /** Takes every animation off the solid logo (the visitor left mid-flight). */
  reset(): void;
};

/** The cover element, as the run sees it (use-work-loader.ts has the real one). */
export type Cover = {
  /**
   * The page's wipe is about to start: marks the cover (the class `wiped`) so that, when the loader ends and html.intro comes off, it goes
   * straight to hidden and does not fade its black back in for an instant (work-loader.css).
   */
  wiped(): void;
};

/** What the work page's loader needs from the browser: passed in, so the whole of it can be run against fakes in a test. */
export type WorkLoaderEnv = {
  /** The classes of <html>. */
  classes: { contains(name: string): boolean; add(name: string): void; remove(...names: string[]): void };
  /** sessionStorage; asking for it may throw (blocked storage). */
  storage: () => Pick<Storage, "getItem" | "setItem">;
  reducedMotion: boolean;
  hash: string;
  /** window: the head script's clock lives here. */
  win: { __introT0?: number };
  /** The same clock as the head script's (performance.now()). */
  now: () => number;
  setTimeout: (fn: () => void, ms: number) => number;
  clearTimeout: (id: number) => void;
  /** document.fonts, when the browser has it. */
  fonts: { ready: Promise<unknown> } | undefined;
  /** How far the cover's own animations have run, in ms since they started (null when the browser cannot say). See workCueDue. */
  shown?: () => number | null;
  /** Holds the Tab key while the cover is up (the page behind it is in the tab order and cannot be seen); returns what lets it go. */
  holdTab?: () => () => void;
  /** The solid logo's glide. Without it the solid logo stays in the centre, and the page's wipe takes it away there. */
  logo?: LogoTravel;
  /** Whether the tab is hidden (document.visibilityState). A cue that comes in a hidden tab takes the plain fade: nobody is there to see a glide or a wipe. */
  hidden?: () => boolean;
  /** The cover element's handle. Without it the cover is not marked when the wipe starts (and may fade its black back in for an instant at the end). */
  cover?: Cover;
};

export type WorkLoaderRun = {
  /** Clears the timers and takes the logo's animations off. Runs on every cleanup, StrictMode's included. */
  stop: () => void;
  /** The visitor has left the work page for good: never leave it locked, and have home take its skipped form. */
  leave: () => void;
};

/**
 * Starts the script side of the work page's loader (see useWorkLoader, which calls it from an effect). It reads the same inputs as the home
 * hero's loader and takes one of three forms, by `joinLoader` with the work page's lock bound (WORK_LOCK_MS):
 * join (see below), late (unlock, mark seen) or skip (unlock).
 *
 * A join waits, by polling, for the cue (workCueDue): the cover's own animations have reached WORK_LOADER.cue (the logo has risen) and the
 * fonts are loaded, or the cue's cap has passed. At the cue the solid logo glides up to the page's logo over the still-black cover (WORK_LOADER.logoMs).
 * As it all but arrives (wipePlan: `landAt`) the cover is marked (`cover.wiped()`) and the class `intro-landed` is added, which starts the page's
 * wipe in CSS: one soft line travels down the whole screen, the page above it and the black below, and the solid logo, a child of the cover, goes
 * with the black. The end is timed from the landing, not from the cue: `wipeMs + wipeSpare` after it (so a late landing moves the end with it, and the
 * wipe is never cut off), the classes come off, the loader is marked seen and the Tab key is let go. If the page's logo
 * cannot be found the logo does not glide: the wipe starts at once, and takes the logo away where it is, in the centre.
 * If the cue is found too late for the whole sequence to end inside the lock bound (workOpenFits), or in a hidden tab, the loader ends in
 * the plain fade instead: the classes come off at once, the cover fades, and the solid logo goes with it.
 *
 * The head script's failsafe can take html.intro off before the run's own end (timers held back in a hidden tab). The run then ends at its
 * next step, wherever it is: nothing more is started, and the cover fades out with the logo on it, wherever its glide had taken it.
 */
export function startWorkLoader(env: WorkLoaderEnv): WorkLoaderRun {
  // intro-landed starts the page's wipe (work-loader.css), and has no use without intro: it goes whenever intro does
  const unlock = () => env.classes.remove("intro", "intro-timeout", "intro-landed");
  const markSeen = () => {
    try {
      env.storage().setItem(INTRO_KEY, "1");
    } catch {
      /* blocked storage: the loader plays again next visit */
    }
  };

  let seen = false;
  try {
    seen = !!env.storage().getItem(INTRO_KEY);
  } catch {
    /* blocked storage counts as not seen, as in the head script */
  }
  const mode = introMode({ seen, hash: env.hash, reducedMotion: env.reducedMotion });
  const t0 = env.win.__introT0;
  const joined = joinLoader({ mode, t0, now: env.now(), locked: env.classes.contains("intro") }, WORK_LOCK_MS);

  // every timer the run has pending, so that one call clears them all
  const timers = new Set<number>();
  const later = (fn: () => void, ms: number): number => {
    const id = env.setTimeout(() => {
      timers.delete(id);
      fn();
    }, Math.max(0, ms));
    timers.add(id);
    return id;
  };
  const clearTimers = () => {
    for (const id of timers) env.clearTimeout(id);
    timers.clear();
  };

  let ended = false;
  let releaseTab: (() => void) | undefined;
  const letTabGo = () => {
    releaseTab?.();
    releaseTab = undefined;
  };

  /** The loader is over, by whichever way: the classes come off (which starts the cover's fade, or hides it at once if it was wiped), it is marked seen. */
  const end = () => {
    if (ended) return;
    ended = true;
    clearTimers();
    letTabGo();
    unlock();
    markSeen();
    delete env.win.__introT0;
  };

  if (joined === "join" && t0 !== undefined) {
    const clock = () => env.now() - t0;
    let fontsReady = env.fonts === undefined;
    const ready = () => {
      fontsReady = true; // a font that cannot load is not worth waiting for
    };
    void env.fonts?.ready.then(ready, ready);
    releaseTab = env.holdTab?.();
    /** The head script's failsafe has taken html.intro off (it runs on a timer of its own): there is nothing left to time, only to tidy. */
    const unlocked = () => !env.classes.contains("intro");
    /** A step of the sequence, unless the failsafe got there first: then the run ends instead. */
    const step = (fn: () => void) => () => (unlocked() ? end() : fn());

    /** The sequence, from the cue found at `at` on the head script's clock. */
    const sequence = (at: number) => {
      // every later time is measured from the cue, so one late timer does not push the next
      const until = (ms: number) => ms - (clock() - at);
      let flew = false;
      try {
        flew = env.logo?.fly(WORK_LOADER.logoMs) ?? false;
      } catch {
        /* a glide that throws is a glide that could not be had: the logo stays in the centre and the wipe takes it there */
      }
      const plan = wipePlan(flew);
      // the page's wipe: the cover is marked first (so that it goes straight to hidden when the classes come off), then the class starts the wipe
      // The end is timed from here, not from the cue: if this step runs late, the wipe (which only starts now) still gets its whole time. It is
      // on a timer of its own, so a page that is not drawing cannot hold the page locked.
      const land = () => {
        env.cover?.wiped();
        env.classes.add("intro-landed");
        later(end, WORK_LOADER.wipeMs + WORK_LOADER.wipeSpare);
      };
      if (plan.landAt <= 0) land();
      else later(step(land), until(plan.landAt));
    };

    const tick = () => {
      if (unlocked()) return end();
      const state = { now: clock(), shown: env.shown?.() ?? null, fontsReady };
      if (!workCueDue(state)) return void later(tick, LIFT_POLL_MS);
      // a cue that comes while the tab is hidden: nobody sees a glide or a wipe, and the page's timers may be held back; the plain fade
      if (env.hidden?.()) return end();
      // a cue found too late for the whole sequence to end inside the lock bound: the plain fade (the classes off, the cover fades with the logo on it)
      if (!workOpenFits(state.now)) return end();
      sequence(state.now);
    };
    later(tick, WORK_LOADER.cue - clock());
  } else {
    unlock();
    if (joined === "late") markSeen();
  }

  return {
    stop: () => {
      clearTimers();
      // a stopped run can no longer end, so it must not go on holding the key (StrictMode's second run holds it afresh)
      letTabGo();
      if (!ended) env.logo?.reset();
    },
    leave: () => {
      clearTimers();
      letTabGo();
      unlock();
      if (joined === "join" && !ended) markSeen();
      delete env.win.__introT0;
    },
  };
}
