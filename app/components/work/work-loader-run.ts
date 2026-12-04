import { INTRO_KEY, introMode, joinLoader } from "../../lib/intro-session";
import { LIFT_POLL_MS } from "../home/hero/loader-timeline";
import { WORK_LOADER, WORK_LOCK_MS, workLiftPlan } from "./work-loader-timeline";

/** What the work page's loader needs from the browser: passed in, so the whole of it can be run against fakes in a test. */
export type WorkLoaderEnv = {
  /** The classes of <html>. */
  classes: { contains(name: string): boolean; remove(...names: string[]): void };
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
};

export type WorkLoaderRun = {
  /** Clears the timers. Runs on every cleanup, StrictMode's included. */
  stop: () => void;
  /** The visitor has left the work page for good: never leave it locked, and have home take its skipped form. */
  leave: () => void;
};

/**
 * Starts the script side of the work page's loader (see useWorkLoader, which calls it from an effect). It reads the same inputs as the home
 * hero's loader and takes one of three forms, by `joinLoader` with the work page's lock bound (WORK_LOCK_MS):
 * join (schedule the lift: workLiftPlan), late (unlock, mark seen) or skip (unlock).
 */
export function startWorkLoader(env: WorkLoaderEnv): WorkLoaderRun {
  const unlock = () => env.classes.remove("intro", "intro-timeout");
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

  let timer: number | undefined;
  let lifted = false;
  let releaseTab: (() => void) | undefined;
  const letTabGo = () => {
    releaseTab?.();
    releaseTab = undefined;
  };

  if (joined === "join" && t0 !== undefined) {
    const clock = () => env.now() - t0;
    let fontsReady = env.fonts === undefined;
    const ready = () => {
      fontsReady = true; // a font that cannot load is not worth waiting for
    };
    void env.fonts?.ready.then(ready, ready);
    releaseTab = env.holdTab?.();
    const lift = () => {
      timer = undefined;
      if (workLiftPlan({ now: clock(), shown: env.shown?.() ?? null, fontsReady }) === "wait") {
        timer = env.setTimeout(lift, LIFT_POLL_MS);
        return;
      }
      lifted = true;
      letTabGo();
      unlock();
      markSeen();
      delete env.win.__introT0;
    };
    timer = env.setTimeout(lift, Math.max(0, WORK_LOADER.done - clock()));
  } else {
    unlock();
    if (joined === "late") markSeen();
  }

  return {
    stop: () => {
      if (timer !== undefined) env.clearTimeout(timer);
      timer = undefined;
      // a stopped run can no longer lift, so it must not go on holding the key (StrictMode's second run holds it afresh)
      letTabGo();
    },
    leave: () => {
      letTabGo();
      unlock();
      if (joined === "join" && !lifted) markSeen();
      delete env.win.__introT0;
    },
  };
}
