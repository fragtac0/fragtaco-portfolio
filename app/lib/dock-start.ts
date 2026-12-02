/**
 * Whether the dock is down (slid out of sight, out of the tab order) on the home page.
 *
 * On the document's first page the home page keeps the dock down until the cards rise (`revealed`), and the dock rises with them.
 * A home page that arrives by a page change (the dock tab on another page, Back) has no cards rising: the dock was already up on the
 * page being left, so it must be up from the first frame, and not slide down and back when the new page mounts. While a layer is
 * open (`hidden`) it is down in either case.
 */
export function homeDockDown(home: { revealed: boolean; hidden: boolean }, arrivedByChange: boolean): boolean {
  return (!home.revealed && !arrivedByChange) || home.hidden;
}

/**
 * Whether the page that is mounting arrives by a page change rather than being the document's first page (the server render and its
 * hydration). `commits` is how many pages the root layout has reported committed (`commitCount()` in lib/change-state.ts): none yet
 * while the first page renders and hydrates (the root reports it after its children are in), at least one for every page after.
 * Read it once, as the page mounts: it goes up as soon as the first page is committed.
 */
export function arrivedByChange(commits: number): boolean {
  return commits > 0;
}
