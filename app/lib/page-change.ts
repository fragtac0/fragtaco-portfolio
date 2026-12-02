/**
 * The one owner of page changes. Every move between pages goes through `changePage` (the links use
 * `PageLink`, Back and Forward are caught by `watchHistory`). The router starts the view transition
 * itself once the destination's data is loaded (so the old page stays live during the network round trip
 * and the transition's update step holds only the React commit); this module captures that transition,
 * so it holds the transition's own promises and can tell the rest of the app when the change is over
 * (`usePageSettled`). Heavy work on the arriving page (starting WebGL, starting the ring motion) waits for that, so
 * it never lands inside the fade.
 *
 * Every change is one plain crossfade, whatever the two pages are and whatever was clicked: `FADE_MS` (500 ms), the
 * old page fading out as the new one fades in, made by the browser from the pictures it takes of the two pages
 * (page-transition.css sets only its length and easing). It begins as soon as the pictures are up: nothing waits for the arriving page.
 * A page that times something to it reads `getReveal` (change-state.ts), whose fade starts when the transition is ready.
 *
 * Presses are never held back. The pictures take no pointer events (page-transition.css), so a click during the fade reaches the live
 * page under them, and a click on a dock tab starts the next change at once: `open` stops the one before it. The one thing the browser
 * loses is a press on an element captured under its own transition name (the dock): change-press.ts finishes the change and gives that click back.
 *
 * While a change runs, <html> carries `--change-ms` (the fade's length, read by page-transition.css). It is cleared when the
 * transition finishes, is skipped, or fails; nothing else is marked. Back and Forward (`watchHistory`) live in history-change.ts.
 */
import type { NavigateFunction } from "@remix-run/react";
import { planNow, type ChangePlan } from "./change-plan";
import { focusInDock, restoreDockFocus } from "./dock-focus";
import {
  beginReveal,
  captureNextTransition,
  commitCount,
  committedPathname,
  endReveal,
  skipReveal,
  startReveal,
  isPageSettled,
  nextCommit,
  onCommit,
  setBusy,
  subscribeSettled,
  type ViewTransitionLike,
} from "./change-state";

export { getReveal, guardViewTransitions, isPageSettled, pageCommitted, subscribeReveal, subscribeSettled, type Reveal } from "./change-state";
export { FADE_MS, FADE_REDUCED_MS, planChange, planNow, type ChangeEnv, type ChangeKind, type ChangePlan } from "./change-plan";

/**
 * Runs `fn` `quietMs` after the page is settled (that long after the change is over; at once plus the wait
 * when nothing is changing). For work that has no use during the arrival, such as warming a scene that is
 * below the fold. Returns the function that cancels it.
 */
export function afterSettled(quietMs: number, fn: () => void): () => void {
  let timer = 0;
  let off = () => {};
  const start = () => {
    off();
    timer = window.setTimeout(fn, quietMs);
  };
  if (!isPageSettled()) off = subscribeSettled(() => isPageSettled() && start());
  else start();
  return () => {
    off();
    window.clearTimeout(timer);
  };
}

/** Longest a change may keep the page unsettled, whatever the browser or the network does. A data wait
 * longer than this ends the change (marks cleared, page settled) before the router starts its transition;
 * that transition then runs unmarked, which is harmless. */
export const FAILSAFE_MS = 30000;

// ---- the change itself

interface Running {
  /** Skips the transition and frees what it waits for; its promise then resolves. */
  stop(): void;
  /** Skips the transition to its end (the new page is live); the change ends the usual way, when the transition has finished. */
  finish(): void;
  /** True once the browser is showing the two pictures (a transition is adopted) and the change has not been finished or ended. */
  showing(): boolean;
  /** Resolves when the change is over. */
  done: Promise<void>;
}
let current: Running | null = null;

/** The end of a pending skip of the router's own transition (history-change.ts sets it); a new change ends it first. */
export const skipHold: { end: (() => void) | null } = { end: null };

function mark(html: HTMLElement, plan: ChangePlan) {
  html.style.setProperty("--change-ms", `${plan.ms}ms`);
}
function unmark(html: HTMLElement) {
  html.style.removeProperty("--change-ms");
}

/**
 * The state of one change: the marks on <html>, the busy state, the failsafe and the promise. A newer
 * change takes over the marks and the busy state; the older one only resolves its promise.
 */
export function open(plan: ChangePlan) {
  skipHold.end?.(); // a pending skip must not take this change's transition
  const prev = current;
  current = null;
  prev?.stop();
  const html = document.documentElement;
  let transition: ViewTransitionLike | null = null;
  let finishing = false;
  const cleanups: Array<() => void> = [];
  const cleanup = () => cleanups.splice(0).forEach((fn) => fn());
  let failsafe = 0;
  let over = () => {};
  const done = new Promise<void>((resolve) => {
    let ended = false;
    over = () => {
      if (ended) return;
      ended = true;
      window.clearTimeout(failsafe);
      cleanup();
      if (current === entry) {
        current = null;
        unmark(html);
        endReveal(performance.now());
        setBusy(false);
      }
      resolve();
    };
  });
  const entry: Running = {
    done,
    finish() {
      finishing = true;
      skipReveal();
      try {
        transition?.skipTransition();
      } catch {
        /* already over */
      }
    },
    showing: () => transition !== null && !finishing,
    stop() {
      if (current === entry) skipReveal(); // a newer change begins its own reveal (its own beginReveal follows)
      cleanup();
      try {
        transition?.skipTransition();
      } catch {
        /* already over */
      }
      over(); // a newer change owns the marks by now (see `current`): this only resolves the promise
    },
  };
  current = entry;
  mark(html, plan);
  beginReveal(plan.ms);
  setBusy(true);
  failsafe = window.setTimeout(over, FAILSAFE_MS);
  return {
    done,
    over,
    hasTransition: () => transition !== null,
    onCleanup: (fn: () => void) => void cleanups.push(fn),
    /** Follows a view transition: the change is over when it finishes, whatever way. */
    adopt(t: ViewTransitionLike) {
      transition = t;
      t.updateCallbackDone.catch(() => undefined);
      t.finished.then(over, over);
      // the fade starts as soon as the pictures are up: the arriving pages time their entrances to this (use-entrance.ts)
      t.ready.then(
        () => {
          if (current === entry) startReveal(performance.now());
        },
        () => undefined,
      );
    },
  };
}
export type Change = ReturnType<typeof open>;

/** The pathname of an address: without its query and hash. */
export const pathOf = (to: string) => to.split(/[?#]/)[0];

/**
 * The router will make the view transition itself (once the destination's loaders are done, with the
 * old page live): take it when it does. A commit of the destination's own page with no transition (the same
 * place, a failed load) ends the change. Only that commit: a transition that a newer change skipped still
 * runs its update step and commits its own page, and that commit is not this change's (it must not end it
 * and leave the router's transition for this one to nobody). A redirect to another page is not ended here:
 * the router starts its transition for the page it lands on, and this takes that one.
 */
export function captureRouterTransition(c: Change, to: string) {
  const path = pathOf(to);
  const restore = captureNextTransition((t) => c.adopt(t));
  const offCommit = onCommit(() => {
    if (!c.hasTransition() && committedPathname() === path) c.over();
  });
  c.onCleanup(() => {
    restore();
    offCommit();
  });
}

/** The router will not make a transition: make one whose update step holds until the new page is committed. */
export function startOwnTransition(c: Change) {
  const seq = commitCount();
  let wake = () => {};
  const update = async () => {
    // the router may have committed already (before the browser took its picture)
    if (commitCount() !== seq) return;
    await nextCommit((w) => (wake = w));
  };
  c.onCleanup(() => wake());
  try {
    c.adopt(document.startViewTransition(update));
  } catch {
    void update().then(c.over, c.over);
  }
}

/** True while a change runs, whether it is fading or still waiting for the data (the old page is live then). */
export const isChangeRunning = () => current !== null;

/**
 * For a press the browser lost (change-press.ts): if a change is showing its pictures, skips its transition to the end, so the new page is live
 * and the change ends the usual way. Returns the promise that resolves when the change is over, or null when no change is showing its pictures
 * (the old page is live while the data loads, and a press works as usual).
 */
export function finishShowingChange(): Promise<void> | null {
  const c = current;
  if (!c?.showing()) return null;
  c.finish();
  return c.done;
}

/** True while the browser is showing the two pictures of a change. */
export const isChangeShowing = () => current?.showing() ?? false;

/**
 * Ends the running change at once, with nothing left behind (marks off, busy off, the transition skipped to its end),
 * and returns whether there was one. Back and Forward use it (R59): they land on the history target with no second fade.
 */
export function endChange(): boolean {
  const c = current;
  if (!c) return false;
  c.stop();
  return true;
}

/**
 * Goes to `to` with the page change. The navigation is the router's own, with `viewTransition`: it
 * loads the destination's data while the old page stays live and only then starts the view
 * transition, so rendering is never held for a network round trip. Resolves when the change is over,
 * whatever happened.
 */
export function changePage(navigate: NavigateFunction, to: string): Promise<void> {
  const go = (viewTransition: boolean) => Promise.resolve(navigate(to, { viewTransition }));
  if (typeof document === "undefined") {
    void go(false).catch(() => undefined);
    return Promise.resolve();
  }
  const plan = planNow();
  if (plan.kind === "none") {
    current?.stop();
    void go(false).catch(() => undefined);
    return Promise.resolve();
  }
  const fromDock = focusInDock(); // a keyboard user who picked a dock tab keeps their place (dock-focus.ts)
  const c = open(plan);
  captureRouterTransition(c, to);
  try {
    // a navigation that fails ends the change now, not at the failsafe
    go(true).catch(() => c.over());
  } catch (err) {
    console.error("page change: could not start the navigation", err);
    c.over();
  }
  return fromDock
    ? c.done.then(() => {
        if (isPageSettled()) restoreDockFocus(); // not when a newer change has taken over
      })
    : c.done;
}
