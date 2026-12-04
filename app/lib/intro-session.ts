/**
 * Once-per-session loader: the rules, and the inline head script that applies them before first paint. The home page and the work page each
 * have a loader, and they share one flag: seeing either means neither plays again in that tab session.
 */

import { INTRO_LOCK_MS } from "../components/home/hero/loader-timeline";
import { WORK_LOCK_MS } from "../components/work/work-loader-timeline";

declare global {
  interface Window {
    /** performance.now() when the head script started the loader; undefined when it is skipped. */
    __introT0?: number;
  }
}

/** The one flag both pages' loaders set, in sessionStorage. */
export const INTRO_KEY = "ft:intro-seen";

/** A deep link means the visitor wants that place now, so the loader is skipped. */
export const DEEP_LINKS: readonly string[] = ["#about", "#reading", "#watching"];

export function introMode(s: {
  seen: boolean;
  hash: string;
  reducedMotion: boolean;
}): "play" | "skip" {
  if (s.seen || s.reducedMotion) return "skip";
  if (DEEP_LINKS.indexOf(s.hash) !== -1) return "skip";
  return "play";
}

/**
 * The head script for a page whose loader may be locked for `lockMs`. Plain ES5, runs inline in <head> before any bundle. Same rules as
 * introMode (a parity test runs both over every combination of the three inputs);
 * blocked storage (getItem throws) counts as "not seen", so the loader plays.
 * Free variables: document, sessionStorage, location, matchMedia, setTimeout, performance, window.
 * When the loader will play it also records `window.__introT0` (performance.now()): the moment the
 * name's CSS animation starts, which the page's JavaScript (the hero's, or the work page's) reads to join the timeline in progress.
 * Failsafe: the class locks scrolling, and the page's script removes it when its loader is done, so a slow or failed bundle
 * would leave the page locked. A timer at `lockMs` removes it regardless and adds `intro-timeout`. Home's bound is INTRO_LOCK_MS (7.9 s: the loader's longest
 * length, its end plus the longest reveal wait and the longest wait for the page behind it to be ready, and a poll); loader.css uses `intro-timeout` to
 * show a finished hero (final lockup, blurred painting) until the hero's script takes over. The work page's bound is WORK_LOCK_MS (8.3 s: the opening's cue, the longest it waits, its whole sequence and a poll); there the
 * page is simply there once the class is gone.
 */
// The only values interpolated into the script are JSON.stringify of constants (the storage key, the deep links and the lock length), so
// there is nothing to escape. If one ever becomes user input, a "<" in it could close the <script> element: escape it as "\u003c" first.
export function introHeadScript(lockMs: number): string {
  if (!Number.isInteger(lockMs) || lockMs <= 0) throw new Error(`intro: the lock length must be a positive whole number of ms, got ${String(lockMs)}`);
  return [
    "try{",
    "var seen=false;",
    "try{seen=!!sessionStorage.getItem(" + JSON.stringify(INTRO_KEY) + ");}catch(e){}",
    "var reduced=false;",
    "try{reduced=!!matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(e){}",
    "var deep=" + JSON.stringify(DEEP_LINKS) + ".indexOf(location.hash)!==-1;",
    "if(!seen&&!reduced&&!deep){",
    "document.documentElement.classList.add('intro');",
    "window.__introT0=performance.now();",
    "setTimeout(function(){var c=document.documentElement.classList;" +
      "if(c.contains('intro')){c.remove('intro');c.add('intro-timeout');}}," +
      JSON.stringify(lockMs) +
      ");",
    "}",
    "}catch(e){}",
  ].join("");
}

/** The home page's head script (failsafe at INTRO_LOCK_MS). */
export const INTRO_HEAD_SCRIPT = introHeadScript(INTRO_LOCK_MS);
/** The work page's head script (failsafe at WORK_LOCK_MS). */
export const WORK_INTRO_HEAD_SCRIPT = introHeadScript(WORK_LOCK_MS);

/** The pages that have a first-visit loader, and the head script each one's document carries. */
const INTRO_SCRIPTS: ReadonlyMap<string, string> = new Map([
  ["/", INTRO_HEAD_SCRIPT],
  ["/work", WORK_INTRO_HEAD_SCRIPT],
]);

/** The head script for the page at `pathname`, or null when that page has no loader. */
export function introScriptFor(pathname: string): string | null {
  // "/work/" is the work page too (the router matches it), so it gets the same script: without it that address would show no loader and still mark it seen
  const trimmed = pathname.replace(/\/+$/, "");
  return INTRO_SCRIPTS.get(trimmed === "" ? pathname : trimmed) ?? null;
}

/**
 * Which page's head script the document still carries (a path from INTRO_SCRIPTS, or null for none). The server renders it on "/" and on "/work"
 * (the first render in the browser adopts it); it is never made again by the browser: React makes a script element through innerHTML so that it
 * stays inert (it would not run), and Trusted Types refuses that write. So it is kept only while the visitor has stayed on the path the document
 * was loaded on: `kept` is that path (null when the page was loaded on one with no loader, or the visitor has left it), `pathname` where the visitor is now.
 */
export function keepIntroScript(kept: string | null, pathname: string): string | null {
  return kept !== null && kept === pathname ? kept : null;
}

/**
 * How a page's script meets the loader (the hero's, or the work page's). `t0` is the head script's start time (undefined when it
 * never ran), `now` the same clock, `locked` whether html.intro is still present.
 * - skip: the intro is skipped (seen, reduced motion, deep link).
 * - late: the intro cannot play from its start: the head script never ran (a client navigation to
 *   "/", which is a page change that reveals the painting, not a loader that rises from black: R49.1),
 *   the lock bound has passed, or the failsafe already removed the class. Take the skipped form
 *   (final state, painting, mark seen) and never lock again.
 * - join: the head script ran and the page is still locked: pick the timeline up where it is.
 * `lockMs` is the page's lock bound: INTRO_LOCK_MS for home (the default), WORK_LOCK_MS for the work page.
 */
export function joinLoader(
  s: {
    mode: "play" | "skip";
    t0: number | undefined;
    now: number;
    locked: boolean;
  },
  lockMs: number = INTRO_LOCK_MS,
): "skip" | "late" | "join" {
  if (s.mode === "skip") return "skip";
  if (s.t0 === undefined) return "late";
  if (!s.locked || s.now - s.t0 >= lockMs) return "late";
  return "join";
}
