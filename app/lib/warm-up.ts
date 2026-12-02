/**
 * Work done ahead of a click, once a page has settled and the browser has nothing better to do: the home content and its first painting's picture
 * (so a move to home commits from memory, lib/home-cache.ts), and the other dock tabs' code and data (site-nav.tsx). Never on a data-saver
 * connection. The decisions are pure and the effects injected, so all of it is tested.
 */
import { afterSettled } from "./page-change";
import type { HomeLike } from "./home-cache";

/** Pure: may the page spend the visitor's data on things they may never open? Not when the connection says save-data. */
export function warmUpAllowed(connection: { saveData?: boolean } | undefined): boolean {
  return connection?.saveData !== true;
}

/** `warmUpAllowed` for this browser. */
export function warmUpAllowedHere(): boolean {
  return typeof navigator === "undefined" ? false : warmUpAllowed((navigator as { connection?: { saveData?: boolean } }).connection);
}

/** The pages whose code and data the loader warms while it covers the page (the dock's other tab). */
export const LOADER_WARM_PAGES: readonly string[] = ["/work"];

/**
 * Pure: whether to warm the next click's page while the first-visit loader is up and the main thread is otherwise idle: only when the loader is
 * playing (a visit that skips it has the dock's own warm-up, once the page has settled) and never on a data-saver connection.
 */
export function warmDuringLoader(s: { introPlaying: boolean; allowed: boolean }): boolean {
  return s.introPlaying && s.allowed;
}

/** How long the browser may take to be idle before the work is done anyway (ms), and the wait where there is no idle callback. */
export const IDLE_TIMEOUT_MS = 4000;
export const NO_IDLE_WAIT_MS = 1500;

/** Runs `fn` when the browser is idle (at the latest after `IDLE_TIMEOUT_MS`). Returns the function that cancels it. */
export function whenIdle(
  fn: () => void,
  env: Pick<Window, "setTimeout" | "clearTimeout"> & Partial<Pick<Window, "requestIdleCallback" | "cancelIdleCallback">> = window,
): () => void {
  if (typeof env.requestIdleCallback === "function") {
    const id = env.requestIdleCallback(fn, { timeout: IDLE_TIMEOUT_MS });
    return () => env.cancelIdleCallback?.(id);
  }
  const id = env.setTimeout(fn, NO_IDLE_WAIT_MS);
  return () => env.clearTimeout(id);
}

/** Runs `fn` once the page has settled (the change is over) and the browser is idle, where it is allowed. Returns the function that cancels it. */
export function warmWhenSettled(fn: () => void): () => void {
  if (!warmUpAllowedHere()) return () => undefined;
  let cancelIdle = () => {};
  const cancelSettled = afterSettled(0, () => {
    cancelIdle = whenIdle(fn);
  });
  return () => {
    cancelSettled();
    cancelIdle();
  };
}

/** What `warmHome` uses of the cache. */
export interface WarmCache {
  has(): boolean;
  fill(serverLoader: () => Promise<HomeLike>): Promise<unknown>;
  nextPick(): string | null;
  fileOf(id: string): string | null;
  dropPick(id: string): void;
}

/**
 * Pure: is there anything left for a warm-up to do? Not once the content is kept and the picture of the painting the next arrival will show has been
 * asked for (or the hero remembers a painting, so no picture is wanted): a later page's warm-up then does no work at all.
 */
export function warmNeeded(deps: {
  cache: Pick<WarmCache, "has" | "nextPick">;
  remembered: () => boolean;
  loaded: ReadonlySet<string>;
}): boolean {
  if (!deps.cache.has()) return true;
  if (deps.remembered()) return false;
  const id = deps.cache.nextPick();
  return id !== null && !deps.loaded.has(id);
}

/**
 * Loads the home content once (a click that comes first joins the request: the cache's `fill`), then loads the picture of the painting the
 * next arrival will show, once per painting, so it is sharp on arrival. A picture that fails to load drops that pick. Skipped when the hero already remembers a painting (an arrival shows that one
 * and not a new pick). Errors are swallowed: it is only a head start, and the arrival fetches by itself.
 */
export async function warmHome(deps: {
  cache: WarmCache;
  fetchHome: () => Promise<HomeLike>;
  remembered: () => boolean;
  /** Starts loading the picture; resolves with what loaded, or null when it failed (the file is gone). */
  loadPicture: (file: string) => Promise<unknown> | void;
  loaded?: Set<string>;
}): Promise<void> {
  const loaded = deps.loaded ?? new Set<string>();
  try {
    await deps.cache.fill(deps.fetchHome);
  } catch {
    return;
  }
  if (deps.remembered()) return;
  const id = deps.cache.nextPick();
  const file = id ? deps.cache.fileOf(id) : null;
  if (!id || !file || loaded.has(id)) return;
  loaded.add(id);
  const picture = await deps.loadPicture(file);
  // a picture that would not load says the pick is no good: the arrival then picks another, and a later warm-up loads that one
  if (picture === null) {
    deps.cache.dropPick(id);
    loaded.delete(id);
  }
}
