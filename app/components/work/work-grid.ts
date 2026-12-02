/**
 * The small decisions of the work page's grids, as pure functions: the words on the comment rows and the buttons,
 * the views line, which cells follow the featured ones, and how many empty cells finish the last row. No DOM, so
 * the server renders the same answers the browser does.
 */
import { formatViews } from "./work-select";

/** Columns of the long form grid from 1100px, from 760px and below. */
export const LONG_COLUMNS = [4, 3, 2] as const;
/** Columns of the short form grid from 1100px, from 760px and below. */
export const SHORT_COLUMNS = [9, 6, 4] as const;

/** The first video thumbnails are asked for at once; the rest wait until they are near the screen. */
export const EAGER_THUMBS = 2;

/** "798.6K views", "1 view"; null when there is no count (a failed sync), so the page shows no views line. */
export function viewsLabel(views: number | undefined): string | null {
  if (views === undefined || !Number.isFinite(views) || views < 0) return null;
  return views === 1 ? "1 view" : `${formatViews(views)} views`;
}

/** Whether a grid has anything more to show than its first view (otherwise there is no "Show all" button). */
export function canShowAll(total: number, shown: number): boolean {
  return total > shown;
}

/** What the comment row says: "Long form, 8 of 21". The row draws "// " before it, hidden from assistive technology. */
export function commentText(name: string, shown: number, total: number): string {
  return `${name}, ${shown} of ${total}`;
}

/** The button under a grid: "Show all 21" while it is closed, "Show fewer" once it is open. */
export function showAllLabel(open: boolean, total: number): string {
  return open ? "Show fewer" : `Show all ${total}`;
}

/** The items of `all` that are not in `shown` (by id), in the order of `all`. */
export function remaining<T extends { id: string }>(all: readonly T[], shown: readonly T[]): T[] {
  const seen = new Set(shown.map((item) => item.id));
  return all.filter((item) => !seen.has(item.id));
}

/**
 * How many empty ruled cells finish a grid of `columns`, so its rows end square. `items` is the number of one-cell items.
 * `reel` adds the showreel, which covers 2 by 2 cells from 3 columns (so the grid has two rows at least, with the cells
 * beside the reel left over when there are few items) and a whole row below that.
 */
export function fillerCount(items: number, columns: number, reel: boolean): number {
  if (columns < 1) return 0;
  if (!reel) return (columns - (items % columns)) % columns;
  if (columns < 3) return (columns - ((items + columns) % columns)) % columns;
  const rows = Math.max(2, Math.ceil((items + 4) / columns));
  return rows * columns - (items + 4);
}

/** The sentence a screen reader gets in place of the changing word: "Hey I am Aditya: a video editor, ... and creator." */
export function designationSentence(designations: readonly string[]): string {
  const lower = designations.map((d) => d.toLowerCase());
  if (lower.length === 0) return "Hey I am Aditya.";
  if (lower.length === 1) return `Hey I am Aditya: a ${lower[0]}.`;
  return `Hey I am Aditya: a ${lower.slice(0, -1).join(", ")} and ${lower[lower.length - 1]}.`;
}
