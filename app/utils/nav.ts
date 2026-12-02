import type { HomeSectionId, NavigationKey } from "../types";

/** Old links to `/#about` (and `/work#about`) still open the intro card. */
export function isHomeSectionId(value: string): value is HomeSectionId {
  return value === "about";
}

const underPath = (pathname: string, base: string) =>
  pathname === base || pathname.startsWith(base + "/");

/** Which dock tab a page belongs to: home on `/`, work on `/work`, under it and on `/experience` (reached from the work page). */
export function activeNavKey(pathname: string): NavigationKey | null {
  if (pathname === "/") return "home";
  if (underPath(pathname, "/work") || underPath(pathname, "/experience")) return "work";
  return null;
}

/**
 * The tab the dock lights: the one of the page the router is moving to (`pendingPathname`: its pending location, null when nothing is pending), at once
 * when a tab is pressed, so even a slow first load answers the press; the committed page's own tab otherwise, and when the pending page belongs to no tab.
 * Only the light moves: `aria-current` stays on the committed page's tab (`tabCurrent`).
 */
export function litNavKey(pendingPathname: string | null, committed: NavigationKey | null): NavigationKey | null {
  return pendingPathname === null ? committed : (activeNavKey(pendingPathname) ?? committed);
}

/** A tab's `aria-current`: "page" when the page is the tab's own address, "true" when the page only
 * belongs to the tab (the work tab on /experience), nothing otherwise. */
export function tabCurrent(href: string, pathname: string, isActive: boolean): "page" | "true" | undefined {
  if (pathname === href) return "page";
  return isActive ? "true" : undefined;
}

/** Round 5 linked the views as `/work?view=long`, `short` and `clients`: since round 8 the work page is one page, so each goes to it (null: not a round 5 link). */
export function legacyViewTarget(search: string): string | null {
  const view = new URLSearchParams(search).get("view");
  return view === "long" || view === "short" || view === "clients" ? "/work" : null;
}

/** A path without its trailing slashes (the root stays `/`). */
export const bare = (path: string) => (path.length > 1 ? path.replace(/\/+$/, "") : path);

/** Whether a link points at the page that is open: pressing it does nothing (no navigation, no page change). A link with a
 * query or a hash points somewhere else on the page, so it is not this. */
export function isOpenAddress(to: string, pathname: string): boolean {
  if (/[?#]/.test(to)) return false;
  return bare(to) === bare(pathname);
}
