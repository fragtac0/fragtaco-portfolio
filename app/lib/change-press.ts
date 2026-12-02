/**
 * Gives back the press the browser loses during a page change. While a change fades, the dock is captured under its own
 * `view-transition-name` and is not hit-testable (`elementFromPoint` answers the root element), so a press on a dock tab lands on <html>
 * and nothing happens, however the pictures are set (page-transition.css). This finds that press and makes it work, for the dock and only for the dock:
 *
 * - on a `pointerdown` that lands on <html> or <body> inside the dock's box (its bounding rectangle, which stays measurable while it is captured) while a
 *   change shows its pictures, the change is finished at once (`finishShowingChange`: the transition skips to its end, the new page is live; it ends the
 *   usual way). A press anywhere else (empty page space, a scrollbar, a thing of the page) is left alone: it does not cut the fade short and is not touched;
 * - the `click` that follows that press (same pointer, within `CLICK_WINDOW_MS`, within `CLICK_SLOP_PX`) is also on <html> (down on the root, up on the new
 *   tab), so it is stopped, the point is hit-tested again now that the pictures are going or gone (on the transition's end and on every animation frame, for at
 *   most `GIVE_UP_MS`), and the link found there is clicked once, but only when it is a link of the dock to a page of this site (`dockPageLink`): never a link
 *   that opens a new tab or another site (the dock's social links), never anything outside the dock. If nothing fitting is found in time, nothing happens.
 *
 * A click whose own target is a real element is not touched, and a press is never prevented. The keyboard needs none of this (focus is not hit-tested).
 * The decisions are pure functions; `watchPresses` is the wiring.
 */
import { finishShowingChange } from "./page-change";

/** A click follows a press if it comes this soon after it (ms)... */
export const CLICK_WINDOW_MS = 700;
/** ...and this near it (px). */
export const CLICK_SLOP_PX = 8;
/** The second hit test gives up this long after the click (ms). */
export const GIVE_UP_MS = 300;
/** The dock (site-nav.tsx): the header that holds the pill, and the pill itself, whose box is where a lost press is given back. */
export const DOCK = "header[data-site-nav]";
export const DOCK_BOX = "[data-dock-glass]";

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

export interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Pure: is the point inside the rectangle (a missing rectangle holds nothing)? */
export function pointInRect(x: number, y: number, rect: Rect | null): boolean {
  return rect !== null && x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
}

/** The slice of an element that `dockPageLink` reads. */
export interface LinkLike {
  closest?: (selector: string) => unknown;
  href?: string;
  target?: string;
  hasAttribute?: (name: string) => boolean;
}

/**
 * Pure: the link to click for the element found at a lost press, or null. Only a link inside the dock that goes to a page of this site (`origin`) and
 * opens in this tab (no `target` but `_self`, no `download`): the dock's page tabs, and not its social links, which open another site in a new tab.
 */
export function dockPageLink(found: LinkLike | null, origin: string): LinkLike | null {
  if (!found || typeof found.closest !== "function") return null;
  const link = found.closest("a[href]") as LinkLike | null;
  if (!link || typeof link.closest !== "function" || !link.closest(DOCK)) return null;
  if (link.target && link.target !== "_self") return null;
  if (link.hasAttribute?.("download")) return null;
  try {
    if (new URL(link.href ?? "", origin).origin !== origin) return null;
  } catch {
    return null;
  }
  return link;
}

/** What the wiring needs from the page, so a test can give it fakes. */
export interface PressEnv {
  root: unknown;
  body: unknown;
  /** `document.elementFromPoint`. */
  elementAt(x: number, y: number): unknown;
  /** The dock's box (its pill's bounding rectangle), or null when there is no dock. */
  dockRect(): Rect | null;
  /** This site's origin. */
  origin: string;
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
    dockRect: () => document.querySelector(DOCK_BOX)?.getBoundingClientRect() ?? null,
    origin: window.location.origin,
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
    if (!pointInRect(p.clientX, p.clientY, here.dockRect())) return; // the dock is the one thing the browser loses: any other press is the page's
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
        const el = dockPageLink(found as LinkLike, here.origin) as { click?: () => void } | null;
        if (el && typeof el.click === "function") el.click(); // once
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
