import { INTRO_KEY, introMode, joinLoader } from "../../lib/intro-session";
import { LIFT_POLL_MS } from "../home/hero/loader-timeline";
import { WORK_GLOW_MS, WORK_LOADER, WORK_LOCK_MS, WORK_SEQUENCE_MS, wipePlan, workCueDue, workLiftPlan, workOpenFits } from "./work-loader-timeline";

/**
 * The opening's canvas, as the run sees it (work-glass.ts makes the real one): a transparent canvas inside the cover that draws the black with a
 * hole in it. It is made when the loader is joined, so that its shader is compiled and its first frame drawn during the name.
 */
export type Glass = {
  /**
   * The first full-black frame has been drawn and the context is alive: the cover's own black may give way to the canvas. That frame is
   * drawn as the canvas is made, so a canvas that is not ready will not become so.
   */
  ready(): boolean;
  /** The context was lost (or the canvas can no longer draw). A lost canvas is never `ready`. */
  lost(): boolean;
  /**
   * The opening has drawn its first frame, in which the cover's black was given up to the canvas (the same step that adds the class `opening`).
   * False for a canvas that was started and never drew: in a hidden tab no animation frame runs, so the cover is still solid black.
   */
  drew(): boolean;
  /**
   * Hands the black over (the cover's own background goes transparent in the frame the first opening frame is drawn in) and opens it over
   * `ms`. `onEnd` is called once: with true when the opening has run its course (the canvas is then only to be given back: the loader goes
   * on), with false when the canvas was lost on the way (the loader ends).
   */
  start(ms: number, onEnd: (completed: boolean) => void): void;
  /** Removes the canvas and gives the context back. Safe to call again. */
  dispose(): void;
};

/** The solid logo's flight to the page's logo (work-logo-travel.ts makes the real one). */
export type LogoTravel = {
  /**
   * Measures the solid logo and the page's logo and sets the solid one off over `ms`, by transform alone, its glow fading over `glowMs` (the time
   * the wipe's mask begins at, so that none is left for it to cut). Returns false, having done nothing, when the page's logo cannot be measured,
   * has no size or is not on screen.
   */
  fly(ms: number, glowMs: number): boolean;
  /** Fades the solid logo out over `ms` (when it did not fly, or an opening cut short). When it flew, the CSS wipe (work-loader.css) takes it away instead. */
  fade(ms: number): void;
  /** Takes every animation off the solid logo (the visitor left mid-flight). */
  reset(): void;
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
  /** How far the cover's own animations have run, in ms since they started (null when the browser cannot say). See workLiftPlan. */
  shown?: () => number | null;
  /** Holds the Tab key while the cover is up (the page behind it is in the tab order and cannot be seen); returns what lets it go. */
  holdTab?: () => () => void;
  /** Makes the opening's canvas (null where WebGL is not to be had or its shader does not build). Without it the loader ends in the plain fade. */
  glass?: () => Glass | null;
  /** The solid logo's flight. Without it the solid logo is only ever faded out. */
  logo?: LogoTravel;
};

export type WorkLoaderRun = {
  /** Clears the timers and gives the canvas back. Runs on every cleanup, StrictMode's included. */
  stop: () => void;
  /** The visitor has left the work page for good: never leave it locked, and have home take its skipped form. */
  leave: () => void;
};

/**
 * Starts the script side of the work page's loader (see useWorkLoader, which calls it from an effect). It reads the same inputs as the home
 * hero's loader and takes one of three forms, by `joinLoader` with the work page's lock bound (WORK_LOCK_MS):
 * join (see below), late (unlock, mark seen) or skip (unlock).
 *
 * A join makes the opening's canvas at once, unless the bundle came too late for an opening to end inside the lock bound. At the cue
 * (workCueDue) the canvas, if it is ready and the opening still fits (workOpenFits), takes over from the cover's black and opens it. When
 * the black is open (WORK_LOADER.logoAt) the solid logo drifts up to the page's logo; at WORK_LOADER.wipeAt, as it all but arrives, the class
 * `intro-landed` is added, which starts both wipes in CSS (the page's logo in characters from the top down, the solid logo out the same way);
 * and when they are done (WORK_SEQUENCE_MS) the classes come off, the loader is marked seen and the canvas goes. The canvas is given back
 * as soon as it reports its end (or when its time is up, if it stopped drawing), well before that, and the cover stays transparent.
 * If there is no canvas, it is lost before the cue, it has no first frame or the cue came too late, the loader ends in the plain fade
 * instead (workLiftPlan): the classes come off at its own cue, the cover fades, and the solid logo goes with it.
 *
 * An opening can be cut short: the canvas is lost on the way, or the head script's failsafe has taken html.intro off before the run's own
 * end (timers held back in a hidden tab). The run then ends at once, wherever it is, and the solid logo, left wherever its flight had
 * taken it, is faded out, since the page's own logo is showing from that moment (unless the wipe had begun: then the CSS owns the solid logo,
 * and it goes with `intro`).
 *
 * A canvas that is started and never draws (no animation frame runs in a hidden tab, so the cover's black is never given up and stays solid)
 * is no opening: at the logo's cue, or when its time is up if that comes first, the loader takes the plain fade instead (`plainFade`), with
 * whatever the logo had started cancelled.
 */
export function startWorkLoader(env: WorkLoaderEnv): WorkLoaderRun {
  // intro-landed lets the page's logo in (work-loader.css), and has no use without intro: it goes whenever intro does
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
  const cancel = (id: number) => {
    env.clearTimeout(id);
    timers.delete(id);
  };
  const clearTimers = () => {
    for (const id of timers) env.clearTimeout(id);
    timers.clear();
  };

  let ended = false;
  /**
   * The opening has started; and the solid logo is taken care of, either told to fade (it did not fly) or handed to the CSS wipe (`intro-landed`
   * added). Between the two, an end has to fade it itself.
   */
  let opened = false;
  let logoHandled = false;
  let glass: Glass | null = null;
  let releaseTab: (() => void) | undefined;
  const letTabGo = () => {
    releaseTab?.();
    releaseTab = undefined;
  };
  const dropGlass = () => {
    glass?.dispose();
    glass = null;
  };

  /** The loader is over, by whichever way: the classes come off (which starts the cover's fade), it is marked seen, the canvas goes. */
  const end = () => {
    if (ended) return;
    ended = true;
    clearTimers();
    letTabGo();
    // An opening cut short leaves the solid logo solid, wherever its flight had taken it, over a page whose own logo shows from here: it goes
    // quickly. Otherwise it is left as it is: it has gone by now, or the wipe's CSS goes with `intro` (see work-loader.css), or (the plain
    // fade) it goes with the cover.
    if (opened && !logoHandled) {
      logoHandled = true;
      env.logo?.fade(WORK_LOADER.logoFadeMs);
    }
    unlock();
    markSeen();
    delete env.win.__introT0;
    dropGlass();
  };

  /**
   * The opening never showed: its canvas was started but has drawn no frame (no animation frame runs in a hidden tab, so the cover is still solid
   * black, and the flight and the wipe would play behind it). The plain fade is taken instead: whatever the logo has started is cancelled, and,
   * as in the plain fade, it goes with the cover (`opened` is false again, so `end` does not fade it by script).
   */
  const plainFade = () => {
    env.logo?.reset();
    opened = false;
    end();
  };

  if (joined === "join" && t0 !== undefined) {
    const clock = () => env.now() - t0;
    let fontsReady = env.fonts === undefined;
    const ready = () => {
      fontsReady = true; // a font that cannot load is not worth waiting for
    };
    void env.fonts?.ready.then(ready, ready);
    releaseTab = env.holdTab?.();
    // a bundle that joins too late for an opening to end inside the lock bound makes no canvas: it takes the plain fade
    glass = workOpenFits(Math.max(clock(), WORK_LOADER.open)) ? (env.glass?.() ?? null) : null;
    /** The head script's failsafe has taken html.intro off (it runs on a timer of its own): there is nothing left to time, only to tidy. */
    const unlocked = () => !env.classes.contains("intro");
    /** A step of the opening, unless the failsafe got there first: then the run ends instead. */
    const step = (fn: () => void) => () => (unlocked() ? end() : fn());

    /** The opening, at `at` on the head script's clock: false when the canvas would not start (and the plain fade takes over). */
    const open = (g: Glass, at: number): boolean => {
      try {
        // finishing only gives the canvas back (the loader goes on: the logo's drift and the wipe are still to come); losing it on the way ends everything
        g.start(WORK_LOADER.openMs, (completed) => (completed ? dropGlass() : end()));
      } catch {
        return false;
      }
      opened = true;
      if (ended) return true;
      // every later time is measured from the opening's start, so one late timer does not push the next
      const until = (ms: number) => ms - (clock() - at);
      // A canvas that stopped drawing (a hidden tab) never reports its end: it is given back when its time is up all the same. One that never drew
      // at all (a canvas that is still there and has no first frame of the opening) left the cover solid black: the plain fade instead. One that is
      // already gone completed, so it drew.
      later(() => (glass && !glass.drew() ? plainFade() : dropGlass()), until(WORK_LOADER.openMs));
      // The solid logo's cue: it flies if the page's logo can be found, and the rest is timed by whether it did.
      let endTimer = 0;
      const logoCue = () => {
        // the black has not been opened (the canvas has drawn nothing): the logo is not sent over a cover that is still solid
        if (glass && !glass.drew()) return plainFade();
        let flew = false;
        try {
          flew = env.logo?.fly(WORK_LOADER.logoMs, WORK_GLOW_MS) ?? false;
        } catch {
          /* a flight that throws is a flight that could not be had: the solid logo fades and the page's logo is wiped in */
        }
        const plan = wipePlan(flew);
        if (plan.fadeAt !== null) {
          // it could not fly: it fades out where it is, and the page's logo is wiped in once that is done (so the two are never on screen together)
          logoHandled = true;
          env.logo?.fade(WORK_LOADER.logoFadeMs);
        }
        later(
          step(() => {
            // starts both wipes in CSS, in step: from here the CSS owns the solid logo
            logoHandled = true;
            env.classes.add("intro-landed");
          }),
          until(plan.landAt),
        );
        if (plan.endAt < WORK_SEQUENCE_MS) {
          cancel(endTimer);
          endTimer = later(end, until(plan.endAt));
        }
      };
      later(step(logoCue), until(WORK_LOADER.logoAt));
      // the end is on a timer of its own, so a canvas that stops drawing (a hidden tab) cannot hold the page locked
      endTimer = later(end, until(WORK_SEQUENCE_MS));
      return true;
    };

    const poll = () => later(tick, LIFT_POLL_MS);
    const tick = () => {
      if (unlocked()) return end();
      if (glass?.lost()) dropGlass();
      const state = { now: clock(), shown: env.shown?.() ?? null, fontsReady };
      if (glass) {
        if (!workCueDue(state)) return poll();
        const g = glass;
        if (g.ready() && workOpenFits(state.now) && open(g, state.now)) return;
        dropGlass(); // no first frame, too late to finish inside the lock bound, or it would not start: the plain fade
      }
      if (workLiftPlan(state) === "wait") return poll();
      end();
    };
    later(tick, (glass ? WORK_LOADER.open : WORK_LOADER.lift) - clock());
  } else {
    unlock();
    if (joined === "late") markSeen();
  }

  return {
    stop: () => {
      clearTimers();
      // a stopped run can no longer lift, so it must not go on holding the key (StrictMode's second run holds it afresh)
      letTabGo();
      if (!ended) {
        dropGlass();
        env.logo?.reset();
      }
    },
    leave: () => {
      clearTimers();
      letTabGo();
      dropGlass();
      unlock();
      if (joined === "join" && !ended) markSeen();
      delete env.win.__introT0;
    },
  };
}
