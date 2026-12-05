/**
 * The small decisions of the work page's grids, as pure functions: the words on the buttons,
 * the views line, which cells follow the featured ones, and how many empty cells finish the last row. No DOM, so
 * the server renders the same answers the browser does.
 */
import type { WorkClient } from "../../types";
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
 * How many cells the reel covers in a grid of `columns`, as columns wide and rows tall: 3 by 2 from 4 columns (the two cells beside it stack
 * in the fourth column), and the whole row, 1 high, below that (the 3 column grid and the phone's 2). work.css gives the cell the same spans
 * for each column count, and a test keeps the two in step.
 */
export function reelSpan(columns: number): { w: number; h: number } {
  const n = Math.max(1, Math.floor(columns));
  return n >= 4 ? { w: 3, h: 2 } : { w: n, h: 1 };
}

/**
 * How many empty ruled cells finish a grid of `columns`, so its rows end square. `items` is the number of one-cell items.
 * `reel` adds the showreel, which covers `reelSpan(columns)` cells (so the grid has as many rows as the reel is tall at least, with the
 * cells beside the reel left over when there are few items).
 */
export function fillerCount(items: number, columns: number, reel: boolean): number {
  if (columns < 1) return 0;
  const { w, h } = reel ? reelSpan(columns) : { w: 0, h: 0 };
  const used = items + w * h;
  const rows = Math.max(h, Math.ceil(used / columns));
  return rows * columns - used;
}

/** The sentence a screen reader gets in place of the changing word: "I am a video editor, ... and creator." */
export function designationSentence(designations: readonly string[]): string {
  const lower = designations.map((d) => d.toLowerCase());
  if (lower.length === 0) return "";
  if (lower.length === 1) return `I am a ${lower[0]}.`;
  return `I am a ${lower.slice(0, -1).join(", ")} and ${lower[lower.length - 1]}.`;
}

/**
 * Which side of the column each cell of a grid touches, for each cell in order ("l", "r", "l r" or ""), so the stylesheet can give the
 * outer sides 20px and the inner sides 10px (and so 20px between neighbours). The cells are placed as the browser places them: row by
 * row, each after the one before, the reel (the first cell when `reel`) covering `reelSpan(columns)` cells.
 */
export function cellEdges(count: number, columns: number, reel: boolean): string[] {
  const out: string[] = [];
  if (columns < 1) return out;
  const span = reelSpan(columns);
  const taken = new Set<string>();
  let row = 0;
  let col = 0;
  for (let k = 0; k < count; k++) {
    const isReel = reel && k === 0;
    const w = isReel ? span.w : 1;
    const h = isReel ? span.h : 1;
    for (;;) {
      if (col + w > columns) {
        row++;
        col = 0;
        continue;
      }
      let free = true;
      for (let y = 0; y < h && free; y++) for (let x = 0; x < w; x++) if (taken.has(`${row + y}:${col + x}`)) free = false;
      if (free) break;
      col++;
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) taken.add(`${row + y}:${col + x}`);
    out.push([col === 0 ? "l" : "", col + w === columns ? "r" : ""].filter(Boolean).join(" "));
    col += w;
  }
  return out;
}

/** How a client's tag in the closing row is made: a link to `href` with a name that says it opens in a new tab, or plain text (no link, no focus) with its own name. */
export function clientTag(client: Pick<WorkClient, "name" | "url">): { href: string; label: string } | { href: null; label: null } {
  return client.url ? { href: client.url, label: `${client.name}, opens in a new tab` } : { href: null, label: null };
}

/** The side padding of a cell that touches the column's line, and of one beside a neighbour, in pixels (work.css gives cells these through the edge attributes). */
export const EDGE_PAD = 20;
export const INNER_PAD = 10;

/**
 * How many pixels wider than an equal share of `100% - 20px` each track of a grid of `columns` is. A cell on the column's side has
 * 10px more padding than one beside neighbours on each side it touches, so for every picture to be the same width its edge
 * tracks must be 10px wider than the inner ones. (`columns` of 2 or more.)
 */
export function trackExtras(columns: number): number[] {
  const n = Math.max(0, Math.floor(columns));
  return Array.from({ length: n }, (_, i) => (i === 0 || i === n - 1 ? EDGE_PAD - INNER_PAD : 0));
}

/** The `grid-template-columns` of a grid of `columns`: each track a share of the width less 20px, the two edge tracks 10px wider. */
export function gridTracks(columns: number): string {
  return trackExtras(columns)
    .map((extra) => `minmax(0, calc((100% - ${2 * INNER_PAD}px) / ${columns}${extra ? ` + ${extra}px` : ""}))`)
    .join(" ");
}
