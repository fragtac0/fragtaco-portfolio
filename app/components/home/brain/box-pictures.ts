import type { SiteBook, SiteVideo } from "../../../types";
import { drawingWidth } from "../reading/spine-paint";
import { designFor } from "../reading/spine-series";
import { spineColours } from "../reading/spine-styles";

/**
 * The flat pictures in the two boxes, made from the real content: a row of coloured spines for the shelf and a small still grid of
 * video thumbnails for the wall. Pure: the components only lay them out.
 */

/** The tallest spine in the row, in pixels (the picture is 96 px tall with its floor). */
export const SHELF_MAX_H = 92;
/** The shortest a spine is drawn, so a very short book is still a spine. */
export const SHELF_MIN_H = 40;

export type ShelfBar = {
  id: string;
  /** Its share of the row's width (the flex weight), the height in pixels and the cloth colour. */
  weight: number;
  height: number;
  colour: string;
};

/**
 * One bar per book, in the shelf's order: as wide as the real spine would be (from its pages), as tall as the book is (the tallest book is
 * `SHELF_MAX_H`), in the colour of the cloth its spine wears in the 3D shelf. No books, no bars.
 */
export function shelfBars(books: readonly SiteBook[]): ShelfBar[] {
  if (books.length === 0) return [];
  const tallest = Math.max(...books.map((b) => b.heightIn));
  return books.map((book) => ({
    id: book.id,
    weight: Math.max(1, Math.round(drawingWidth(book.pages) / 4)),
    height: Math.max(SHELF_MIN_H, Math.round((book.heightIn / tallest) * SHELF_MAX_H)),
    colour: designFor(book, spineColours({ dominant: book.color, secondary: book.color })).cloth,
  }));
}

/** The wall picture is 4 columns by 3 rows; these cells (every third) stay plain, as in the mockup. */
export const WALL_CELLS = 12;
const PLAIN_CELLS = new Set([2, 5, 8, 11]);

export type WallCell = { kind: "plain" } | { kind: "thumb"; id: string };

/**
 * The twelve cells of the wall picture, row by row: four plain ones and up to eight thumbnails, spread evenly over the list (which is the
 * wall's own shuffled order). Fewer than eight videos leave the last cells plain; none leaves all twelve plain.
 */
export function wallCells(videos: readonly Pick<SiteVideo, "id">[]): WallCell[] {
  const slots = WALL_CELLS - PLAIN_CELLS.size;
  const shown = Math.min(slots, videos.length);
  const picks = Array.from({ length: shown }, (_, i) => videos[Math.floor((i * videos.length) / shown)].id);
  let next = 0;
  return Array.from({ length: WALL_CELLS }, (_, i) =>
    PLAIN_CELLS.has(i) || next >= picks.length ? { kind: "plain" } : { kind: "thumb", id: picks[next++] },
  );
}

/** Small thumbnails only: the box never loads the big ones. */
export const thumbUrl = (id: string) => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;
