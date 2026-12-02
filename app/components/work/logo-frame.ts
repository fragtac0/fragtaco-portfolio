/**
 * What the character logo draws at rest, cell by cell, as pure functions: how big the cells are, which character and how
 * bright each logo cell is at rest, how a settled cell shimmers, and where the soft band of brightness is. The flow that
 * drifts over the logo is in logo-drift.ts (and engines/logo-flow.ts); the canvas code only draws what these say.
 */
import { RAMP, alphaFor, coverageToChar } from "./engines/logo-chars";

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
export const BAND_HALF_WIDTH = 30;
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
