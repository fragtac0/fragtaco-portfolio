/**
 * The logo with the flow over it, cell by cell, as pure functions: the grid of the logo's characters, what every cell shows at a
 * tick, and which cells changed since the last one. The canvas code only draws what these say.
 *
 * Every cell of the logo always shows its settled character (with its shimmer), in its place; the flow changes only its colour.
 * Under a patch a cell is orange (`orange` at its full alpha, and no cream under it), with about one in eight flickering to a
 * neighbouring glyph for a tick or two; across a patch's edge, one or two cells wide, the orange glyph is drawn at a rising alpha
 * over the cream one, so the edge is soft. Only the logo's own cells are ever drawn: nothing round it and nothing in the gaps
 * between its letters. The soft band of brightness lifts the glyph of whatever it crosses, cream or orange alike (an orange cell
 * gets a heavier orange glyph, not white).
 */
import { EDGE_BAND, cappedThreshold, fillField, flicker, flowPatches, flowThreshold, type Patch } from "./engines/logo-flow";
import { holdIndex, type LogoCells, type LogoMetrics } from "./logo-frame";

/** Alpha is kept in this many steps (a cell is drawn again only when its glyph or its step changes). */
export const ALPHA_STEPS = 64;
const quantise = (alpha: number): number => Math.round(alpha * ALPHA_STEPS);

export interface DriftGrid {
  /** The metrics of the logo's grid. */
  metrics: LogoMetrics;
  cols: number;
  rows: number;
  /** Each cell's rest position on the ramp (0 where the logo does not cover it), its rest alpha in steps, and 1 for a cell of the logo. */
  rest: Uint8Array;
  restAlpha: Uint8Array;
  mask: Uint8Array;
  patches: Patch[];
}

/** The grid of the logo's cells (from `logoCells`) with its flow. */
export function makeDriftGrid(logo: LogoMetrics, cells: LogoCells, seed?: number): DriftGrid {
  const restAlpha = new Uint8Array(cells.alpha.length);
  const mask = new Uint8Array(cells.idx.length);
  for (let k = 0; k < cells.idx.length; k++) {
    restAlpha[k] = quantise(cells.alpha[k]);
    mask[k] = cells.idx[k] > 0 ? 1 : 0;
  }
  return { metrics: logo, cols: logo.cols, rows: logo.rows, rest: Uint8Array.from(cells.idx), restAlpha, mask, patches: flowPatches(seed) };
}

/**
 * What the canvas shows now: each cell's ramp position, the alpha step of its cream glyph and of the orange glyph drawn over it (0
 * for none), the field and the threshold of the last tick (kept to be read, not drawn).
 */
export interface DriftState {
  idx: Uint8Array;
  alpha: Uint8Array;
  orange: Uint8Array;
  field: Float32Array;
  /** The threshold the cells were taken by at the last tick: a logo cell whose field is above it was orange. 1 before any tick. */
  th: number;
}

/** The state of the complete settled logo (the still frame). */
export function restState(grid: DriftGrid): DriftState {
  return { idx: Uint8Array.from(grid.rest), alpha: Uint8Array.from(grid.restAlpha), orange: new Uint8Array(grid.cols * grid.rows), field: new Float32Array(grid.cols * grid.rows), th: 1 };
}

export interface DriftTick {
  /** The tick's number (the time in 12ths of a second), which the shimmer and the loose glyphs are made from. */
  step: number;
  /** The band's x in the logo's box (`bandX`), or far off. */
  band: number;
  /** Milliseconds since the flow began, and how far its ease-in has got (0 to 1). */
  flowMs: number;
  ease: number;
}

/**
 * Works out every cell for this tick and returns the cells that differ from `state` (kept up to date here): empty when nothing
 * changed. At ease 0 nothing is taken, so the logo is whole but for its shimmer and the band.
 */
export function driftStep(grid: DriftGrid, state: DriftState, tick: DriftTick): number[] {
  const { cols, rows, rest, restAlpha, metrics } = grid;
  const { cw, ox } = metrics;
  const { step, band, flowMs, ease } = tick;
  const changed: number[] = [];

  let th = flowThreshold(ease);
  const field = state.field;
  if (th < 1) {
    fillField(field, grid.patches, flowMs, cols, rows);
    th = cappedThreshold(field, grid.mask, th);
  } else field.fill(0);
  state.th = th;
  const edge = EDGE_BAND * ease;

  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const k = j * cols + i;
      const base = rest[k];
      let idx = 0;
      let aq = 0;
      let oq = 0;
      if (base > 0) {
        const f = field[k];
        idx = holdIndex(base, i, j, step, ox + (i + 0.5) * cw, band, false);
        aq = restAlpha[k];
        // how orange: 0 (cream) to 1 (orange), rising across the patch's edge
        const depth = f > th ? 1 : edge > 0 && f > th - edge ? (f - (th - edge)) / edge : 0;
        if (depth > 0) {
          oq = Math.round(aq * depth);
          if (depth >= 1) {
            aq = 0; // all orange: no cream under it
            idx += flicker(i, j, step, idx);
          }
        }
      }
      if (idx === 0) aq = oq = 0;
      if (idx !== state.idx[k] || aq !== state.alpha[k] || oq !== state.orange[k]) {
        state.idx[k] = idx;
        state.alpha[k] = aq;
        state.orange[k] = oq;
        changed.push(k);
      }
    }
  }
  return changed;
}
