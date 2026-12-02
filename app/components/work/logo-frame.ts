/**
 * What the character logo draws, cell by cell, as pure functions: how big the cells are, which character and how
 * bright each logo cell is at rest, how it shimmers, where the soft band of brightness is, and what a cell shows
 * while the one reveal sweeps across. The canvas component only draws what these say.
 */
import { RAMP, alphaFor, charAt, coverageToChar } from "./engines/logo-chars";

/** The reveal's front is this many pixels wide: a cell climbs the ramp while the front crosses it. */
export const REVEAL_WIDTH = 90;
/** How long the one reveal sweep takes, in milliseconds. */
export const REVEAL_MS = 1000;
/** A cell is a character about 5 by 9 CSS pixels (4.7 by 8.4 at the widest logo), never narrower than 3. */
const COLUMNS_ACROSS = 176;
const MIN_CELL_WIDTH = 3;
const CELL_RATIO = 1.8;
const FONT_RATIO = 0.89;
/** The left part of the logo (the Hindi letters, thin strokes) is never fainter than this, as in the mockup. */
export const LEFT_SHARE = 0.42;
export const LEFT_FLOOR = 0.7;
/** The soft band of brightness passes through once in this many milliseconds, taking 1500 of them. */
const BAND_EVERY_MS = 9000;
const BAND_PASS_MS = 1500;
const BAND_HALF_WIDTH = 30;
const BAND_OVERSHOOT = 60;

export interface LogoMetrics {
  /** Cell width, height and the font size, in CSS pixels. */
  cw: number;
  ch: number;
  fontSize: number;
  cols: number;
  rows: number;
  /** The grid's offset inside the canvas, so it is centred. */
  ox: number;
  oy: number;
}

/** The grid of characters that fills a canvas of `width` by `height` CSS pixels. */
export function logoMetrics(width: number, height: number): LogoMetrics {
  const w = Math.max(0, Math.round(width));
  const h = Math.max(0, Math.round(height));
  const cw = Math.max(MIN_CELL_WIDTH, w / COLUMNS_ACROSS);
  const ch = cw * CELL_RATIO;
  const cols = Math.floor(w / cw);
  const rows = Math.floor(h / ch);
  return { cw, ch, fontSize: ch * FONT_RATIO, cols, rows, ox: (w - cols * cw) / 2, oy: (h - rows * ch) / 2 };
}

/** A small integer hash of a cell and a step, the same everywhere (the mockup's). */
export function hash(a: number, b: number, c: number): number {
  let h = Math.imul(a + 1, 374761393) ^ Math.imul(b + 1, 668265263) ^ Math.imul(c + 1, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}

export interface LogoCells {
  /** Each cell's rest position on the ramp, 0 (blank) to 9. */
  idx: Uint8Array;
  /** Each cell's rest brightness, 0 to 1. */
  alpha: Float32Array;
}

/** The ramp position and brightness of every cell from its coverage; the left share of the logo is lifted. */
export function logoCells(coverage: Float32Array, cols: number): LogoCells {
  const idx = new Uint8Array(coverage.length);
  const alpha = new Float32Array(coverage.length);
  for (let k = 0; k < coverage.length; k++) {
    const i = cols > 0 ? k % cols : 0;
    idx[k] = RAMP.indexOf(coverageToChar(coverage[k]));
    alpha[k] = idx[k] > 0 ? alphaFor(coverage[k], i < cols * LEFT_SHARE ? LEFT_FLOOR : 0) : 0;
  }
  return { idx, alpha };
}

/** The x of the soft band of brightness at time `now`, or -1e9 while it is not on the logo. Once in 9 seconds, it crosses in 1.5. */
export function bandX(now: number, width: number): number {
  const t = (now % BAND_EVERY_MS) / BAND_PASS_MS;
  return t <= 1 ? t * (width + 2 * BAND_OVERSHOOT) - BAND_OVERSHOOT : -1e9;
}

/**
 * The ramp position a logo cell shows while the logo holds: its rest position, now and then (about one cell in a
 * hundred, each 12th of a second) a step lighter or darker, and one step brighter in the band. `still` (reduced
 * motion) is its rest position.
 */
export function holdIndex(rest: number, i: number, j: number, step: number, xCenter: number, band: number, still: boolean): number {
  if (rest <= 0) return 0;
  let idx = rest;
  if (!still) {
    if (hash(i, j, step) % 100 === 0) idx += hash(i, j, step + 5) & 1 ? 1 : -1;
    if (Math.abs(xCenter - band) < BAND_HALF_WIDTH) idx += 1;
    idx = Math.min(RAMP.length - 1, Math.max(1, idx));
  }
  return idx;
}

/** Where the reveal's front is, in pixels, at `progress` (0 to 1). */
export function revealFront(progress: number, width: number): number {
  return progress * (width + REVEAL_WIDTH);
}

/**
 * What a cell shows while the reveal sweeps: a logo cell climbs the ramp as the front crosses it; just behind the
 * front, cells that are not the logo flash a faint dot. Returns null for a blank cell.
 */
export function revealGlyph(coverage: number, rest: number, alpha: number, i: number, j: number, xCenter: number, front: number): { ch: string; alpha: number } | null {
  if (rest > 0) {
    const s = (front - xCenter) / REVEAL_WIDTH;
    if (s <= 0) return null;
    const ch = charAt(coverage, s);
    return ch === " " ? null : { ch, alpha };
  }
  const behind = front - xCenter;
  if (behind >= 0 && behind < 40) return { ch: hash(i, j, 0) & 1 ? "." : ":", alpha: 0.14 };
  return null;
}

/**
 * Which logo cells must be drawn again for this step of the hold: those whose ramp position now differs from the one on the
 * canvas (`shown`, kept up to date here). A cell that shimmered or lay in the band last time and no longer does comes back to
 * its rest position and is listed too. With the band away and no cell shimmering the list is empty and nothing is drawn.
 */
export function updateHold(cells: LogoCells, shown: Uint8Array, cols: number, cw: number, ox: number, step: number, band: number, still: boolean): number[] {
  const changed: number[] = [];
  if (cols <= 0) return changed;
  for (let k = 0; k < cells.idx.length; k++) {
    const rest = cells.idx[k];
    if (rest === 0) continue;
    const i = k % cols;
    const j = (k - i) / cols;
    const idx = holdIndex(rest, i, j, step, ox + (i + 0.5) * cw, band, still);
    if (idx !== shown[k]) {
      shown[k] = idx;
      changed.push(k);
    }
  }
  return changed;
}
