/**
 * Gives back the press the browser loses during a page change. While a change fades, the dock is captured under its own
 * `view-transition-name` and is not hit-testable (`elementFromPoint` answers the root element), so a press on a dock tab lands on <html>
 * and nothing happens, however the pictures are set (page-transition.css). This finds that press and makes it work:
 *
 * - on a `pointerdown` that lands on <html> or <body> while a change shows its pictures, the change is finished at once (`finishShowingChange`: the
 *   transition skips to its end, the new page is live; it ends the usual way). Any other press is left alone and the fade runs on;
 * - the `click` that follows that press (same pointer, within `CLICK_WINDOW_MS`, within `CLICK_SLOP_PX`) is also on <html> (down on the root, up on the new
 *   tab), so it is stopped, the point is hit-tested again now that the pictures are going or gone (on the transition's end and on every animation frame, for at
 *   most `GIVE_UP_MS`), and the nearest interactive element is clicked once. If nothing real is found in time, nothing happens.
 *
 * Nothing is ever swallowed that a page could have used: a click whose own target is a real element is not touched, and a press is never prevented.
 * The keyboard needs none of this (focus is not hit-tested). The decisions are pure functions; `watchPresses` is the wiring.
 */
import { finishShowingChange } from "./page-change";

/** A click follows a press if it comes this soon after it (ms)... */
export const CLICK_WINDOW_MS = 700;
/** ...and this near it (px). */
export const CLICK_SLOP_PX = 8;
/** The second hit test gives up this long after the click (ms). */
export const GIVE_UP_MS = 300;
/** What a click activates: the nearest of these above the element found. */
export const INTERACTIVE = 'a[href], button, [role="button"], input, summary, label';

export interface Press {
  x: number;
  y: number;
  /** `performance.now()` at the press. */
  t: number;
  pointerId: number | undefined;
}

/** Pure: was the hit lost, that is, did it land on the root element or <body> and not on a thing of the page? */
export function isLostHit(target: unknown, root: unknown, body: unknown): boolean {
  return target === null || target === root || target === body;
}

/** Pure: is this click the one that follows `press`: same pointer (when both say), soon, near, and from a pointer (`detail` 0 is a keyboard's or a script's)? */
export function isFollowingClick(press: Press, click: { clientX: number; clientY: number; pointerId?: number; detail: number }, now: number): boolean {
  if (click.detail === 0) return false;
  if (press.pointerId !== undefined && click.pointerId !== undefined && press.pointerId !== click.pointerId) return false;
  return now - press.t <= CLICK_WINDOW_MS && Math.hypot(click.clientX - press.x, click.clientY - press.y) <= CLICK_SLOP_PX;
}

/** Pure: the nearest interactive element at or above `el`, or null. */
export function interactiveAncestor(el: { closest?: (selector: string) => unknown } | null): unknown {
  return el && typeof el.closest === "function" ? (el.closest(INTERACTIVE) ?? null) : null;
}

/** What the wiring needs from the page, so a test can give it fakes. */
export interface PressEnv {
  root: unknown;
  body: unknown;
  /** `document.elementFromPoint`. */
  elementAt(x: number, y: number): unknown;
  /** Calls `fn` on the next animation frame. */
  nextFrame(fn: () => void): void;
  now(): number;
  /** Finishes the change if it is showing its pictures: the promise of its end, or null when there is nothing to finish. */
  finish(): Promise<void> | null;
}

export function pageEnv(): PressEnv {
  return {
    root: document.documentElement,
    body: document.body,
    elementAt: (x, y) => document.elementFromPoint(x, y),
    nextFrame: (fn) => void requestAnimationFrame(fn),
    now: () => performance.now(),
    finish: finishShowingChange,
  };
}

type Target = Pick<Window, "addEventListener" | "removeEventListener">;

/** Watches the window's presses (capture phase, ahead of the page). Returns the function that stops watching. */
export function watchPresses(target: Target = window, env: () => PressEnv = pageEnv): () => void {
  let press: (Press & { ended: Promise<void> | null }) | null = null;
  let stopped = false;

  const onPointerDown = (e: Event) => {
    const p = e as PointerEvent;
    press = null;
    const here = env();
    if (!isLostHit(p.target, here.root, here.body)) return; // a press that landed on the page works as it is
    const ended = here.finish();
    if (ended) press = { x: p.clientX, y: p.clientY, t: here.now(), pointerId: p.pointerId, ended: ended.then(() => undefined, () => undefined) };
  };

  const onClick = (e: Event) => {
    const c = e as MouseEvent & { pointerId?: number };
    const mine = press;
    press = null;
    const here = env();
    if (!mine || !isLostHit(c.target, here.root, here.body) || !isFollowingClick(mine, c, here.now())) return;
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
    // hit-test again now that the pictures are gone: on the transition's end, and every frame until something real is found or the time is up
    const { x, y } = mine;
    const deadline = here.now() + GIVE_UP_MS;
    let over = false;
    const attempt = () => {
      if (over || stopped) return;
      const found = here.elementAt(x, y);
      if (!isLostHit(found, here.root, here.body)) {
        over = true;
        const el = interactiveAncestor(found as { closest?: (s: string) => unknown });
        if (el && typeof (el as { click?: () => void }).click === "function") (el as { click: () => void }).click(); // once
        return;
      }
      if (here.now() >= deadline) {
        over = true; // nothing real in time: nothing happens
        return;
      }
      here.nextFrame(attempt);
    };
    void mine.ended?.then(attempt);
    attempt();
  };

  target.addEventListener("pointerdown", onPointerDown, { capture: true });
  target.addEventListener("click", onClick, { capture: true });
  return () => {
    stopped = true;
    target.removeEventListener("pointerdown", onPointerDown, { capture: true });
    target.removeEventListener("click", onClick, { capture: true });
  };
}
