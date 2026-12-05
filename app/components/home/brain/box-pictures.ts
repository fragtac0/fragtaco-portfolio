import type { SiteBook, SiteVideo } from "../../../types";
import { drawingWidth } from "../reading/spine-paint";
import { designFor } from "../reading/spine-series";
import { spineColours } from "../reading/spine-styles";

/**
 * The flat pictures in the two boxes, made from the real content: a pile of books lying flat for the shelf, and a tall wall of video
 * thumbnails for the wall. Pure: the components only lay them out.
 */

/** The pile: its longest bar is the full width, the shortest is this share of it. */
export const PILE_MIN_LENGTH = 55;
/** A bar is between these thicknesses (pixels) by its pages; a pile that is too tall for its room thins them down to `PILE_FLOOR`, and past that drops books. */
export const PILE_MIN_THICK = 8;
export const PILE_MAX_THICK = 13;
export const PILE_FLOOR = 5;
/** The gap between two bars (pixels), and how far a bar leans to either side of the middle (a share of the width). */
export const PILE_GAP = 1;
const LEAN_STEP = 1.5;

export type PileBar = {
  id: string;
  /** Its length as a share of the pile's width, how far its left edge is from the pile's left (a share too), its thickness in pixels and its cloth. */
  lengthPct: number;
  leftPct: number;
  thickness: number;
  /** How far its underside is above the line the pile stands on, in pixels: 0 for the first book. */
  bottom: number;
  colour: string;
};

/**
 * The pile of books, lying flat on a line: the first book lies ON the line and the others stack upward from it with a pixel between. Each bar
 * is as long as its book is tall (the tallest is the full width), as thick as it has pages (8 to 13 px), in the colour of the cloth its spine
 * wears in the 3D shelf, and leans a little to one side or the other as a real pile does (the same lean every time). Fourteen books fill most
 * of a room of 150 px; fewer make a shorter pile on the same line; a pile too tall for `room` is made thinner, down to `PILE_FLOOR` px a bar,
 * and past that the books at the top are left out of the picture (the box's count still says how many there are). The eight books on the shelf now
 * make a pile of about 94 px in the box's 160 px, at full thickness. No books, no bars.
 */
export function pileBars(books: readonly SiteBook[], room: number): PileBar[] {
  if (books.length === 0) return [];
  const tallest = Math.max(...books.map((b) => b.heightIn));
  const pages = books.map((b) => drawingWidth(b.pages));
  const least = Math.min(...pages);
  const most = Math.max(...pages);
  const thick = pages.map((w) =>
    most > least ? PILE_MIN_THICK + ((PILE_MAX_THICK - PILE_MIN_THICK) * (w - least)) / (most - least) : (PILE_MIN_THICK + PILE_MAX_THICK) / 2,
  );
  // the most books that fit: all of them if they fit at full thickness, else thinned by one share down to the floor, else fewer
  let shown = books.length;
  let fit = 1;
  for (; shown > 1; shown--) {
    const used = thick.slice(0, shown).reduce((sum, t) => sum + t, 0);
    const gaps = PILE_GAP * (shown - 1);
    fit = used + gaps <= room ? 1 : (room - gaps) / used;
    if (Math.min(...thick.slice(0, shown)) * fit >= PILE_FLOOR) break;
  }
  if (shown === 1) fit = 1;
  const out: PileBar[] = [];
  let bottom = 0;
  for (let i = 0; i < shown; i++) {
    const book = books[i];
    const lengthPct = Math.round(Math.max(PILE_MIN_LENGTH, (book.heightIn / tallest) * 100));
    const lean = (((i * 7 + 3) % 9) - 4) * LEAN_STEP;
    const leftPct = Math.min(100 - lengthPct, Math.max(0, (100 - lengthPct) / 2 + lean));
    const thickness = Math.floor(thick[i] * fit * 10) / 10;
    out.push({
      id: book.id,
      lengthPct,
      leftPct: Math.round(leftPct * 10) / 10,
      thickness,
      bottom: Math.round(bottom * 10) / 10,
      colour: designFor(book, spineColours({ dominant: book.color, secondary: book.color })).cloth,
    });
    bottom += thickness + PILE_GAP;
  }
  return out;
}

/** How many thumbnails the wall holds: sixteen, eight rows of two (even, so the two columns end together). */
export const WALL_COUNT = 16;

/** What the wall shows (`shown`), what stands by to replace a picture that fails (`spare`, in order) and what has failed. */
export type WallState = { shown: string[]; spare: string[]; failed: string[] };

/**
 * The wall's first pictures: up to `WALL_COUNT` videos spread evenly over the list (which is the wall's own shuffled order), an even number
 * of them; the rest of the list waits as spares. One video is shown twice, none is nothing.
 */
export function wallPicks(videos: readonly Pick<SiteVideo, "id">[], count = WALL_COUNT): WallState {
  const ids = videos.map((v) => v.id);
  if (ids.length === 0) return { shown: [], spare: [], failed: [] };
  let n = Math.min(count, ids.length);
  if (n % 2 === 1) n -= 1;
  if (n === 0) return { shown: [ids[0], ids[0]], spare: [], failed: [] };
  const shown = Array.from({ length: n }, (_, i) => ids[Math.floor((i * ids.length) / n)]);
  return { shown, spare: ids.filter((id) => !shown.includes(id)), failed: [] };
}

/**
 * A thumbnail failed to load: every cell that holds it takes the next spare video's instead, never a blank. With no spare left it takes a
 * picture the wall already shows that has not failed (a repeat is better than a hole), and when everything has failed the state is as it was.
 */
export function replaceFailed(state: WallState, id: string): WallState {
  if (!state.shown.includes(id)) return state;
  const failed = state.failed.includes(id) ? state.failed : [...state.failed, id];
  const spare = state.spare.filter((s) => !failed.includes(s));
  const next = spare[0] ?? state.shown.find((s) => !failed.includes(s));
  if (next === undefined) return { ...state, failed, spare };
  return { shown: state.shown.map((s) => (s === id ? next : s)), spare: spare.filter((s) => s !== next), failed };
}

/**
 * The cells of the wall's reel: the pictures twice, one after the other. The reel glides up by exactly half its height and starts again, and
 * because the second half is the first the loop has no seam.
 */
export function reelCells(shown: readonly string[]): string[] {
  return [...shown, ...shown];
}

/** Small thumbnails only: the box never loads the big ones. */
export const thumbUrl = (id: string) => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;
