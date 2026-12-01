/**
 * Where the sandpile sits on the page: how many cells the page-tall canvas holds, how sharp its picture may be, which
 * cells lie under the logo, which cell a point falls in and where the wanderer is. Pure arithmetic.
 */
import { CELL } from "./sand-driver";

/** The canvas never holds more pixels than this; a taller page lowers the resolution, never the size. */
export const MAX_PIXELS = 8_000_000;
/** The sharpest the picture is drawn, in canvas pixels per CSS pixel. */
export const MAX_RESOLUTION = 2;

/** A box in CSS pixels from the canvas's top left. */
export interface Box {
  l: number;
  t: number;
  r: number;
  b: number;
}

/** The cells of a page `width` by `height` CSS pixels. */
export function gridSize(width: number, height: number): { cols: number; rows: number } {
  return { cols: Math.max(0, Math.ceil(width / CELL)), rows: Math.max(0, Math.ceil(height / CELL)) };
}

/**
 * Canvas pixels per CSS pixel: the screen's pixel ratio up to 2, lowered when the page is so large that the canvas
 * would pass `maxPixels`. Never above the ratio asked for; 1 or more is not promised on a very large page.
 */
export function canvasScale(width: number, height: number, ratio: number, maxPixels: number = MAX_PIXELS): number {
  const wanted = Math.min(MAX_RESOLUTION, Math.max(1, ratio || 1));
  const area = Math.max(1, width) * Math.max(1, height);
  return Math.min(wanted, Math.sqrt(maxPixels / area));
}

/** The cell (column, row) a point falls in, kept inside the grid. */
export function cellOf(x: number, y: number, cols: number, rows: number): { cx: number; cy: number } {
  const clamp = (v: number, hi: number) => Math.max(0, Math.min(hi, v));
  return { cx: clamp(Math.floor(x / CELL), cols - 1), cy: clamp(Math.floor(y / CELL), rows - 1) };
}

/** A box grown by `by` on every side. */
export function grow(box: Box, by: number): Box {
  return { l: box.l - by, t: box.t - by, r: box.r + by, b: box.b + by };
}

/** Whether the cell at (cx, cy) touches any of the boxes. */
export function cellBlocked(cx: number, cy: number, boxes: readonly Box[]): boolean {
  const x = cx * CELL;
  const y = cy * CELL;
  return boxes.some((box) => x + CELL > box.l && x < box.r && y + CELL > box.t && y < box.b);
}

/** The wanderer's place as a share (0 to 1) of the visible width and height at time `now`: a slow loop that never leaves the middle 80%. */
export function wanderShare(now: number): { x: number; y: number } {
  const t = now / 1000;
  return { x: 0.5 + 0.4 * Math.sin(t * 0.21), y: 0.5 + 0.38 * Math.sin(t * 0.133 + 1.1) };
}
