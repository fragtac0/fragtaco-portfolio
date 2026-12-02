/**
 * The logo with the flow over it, cell by cell, as pure functions: the grid of the logo's characters, what every cell shows at a
 * tick, and which cells changed since the last one. The canvas code only draws what these say.
 *
 * A cell the flow has not taken shows its settled character, exactly as logo-frame.ts gives it (with its shimmer); a taken one
 * shows a light loose character from the ramp's lower end at a lower alpha, or nothing (about one in three); at a patch's edge, one
 * or two cells wide, the settled character steps down the ramp towards the loose ones. Only the logo's own cells are ever drawn:
 * nothing round it and nothing in the gaps between its letters. The soft band of brightness lifts whatever is in the cells it
 * crosses, settled or loose.
 */
import { EDGE_BAND, LOOSE_LAST, cappedThreshold, fillField, flowPatches, flowThreshold, looseBlank, looseGlyph, type Patch } from "./engines/logo-flow";
import { BAND_HALF_WIDTH, holdIndex, type LogoCells, type LogoMetrics } from "./logo-frame";

/** Alpha is kept in this many steps (a cell is drawn again only when its glyph or its step changes). */
export const ALPHA_STEPS = 64;
const LOOSE_ALPHA = 0.34;
/** The band lifts a loose character by this much alpha, at most to the cap. */
const BAND_LIFT = 0.2;
const BAND_ALPHA_CAP = 0.6;
/** Where the settled character steps down to at the very edge of a patch: the middle of the loose ones. */
const EDGE_TARGET = 3;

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

/** What the canvas shows now: each cell's ramp position and alpha step, the field and the threshold of the last tick (kept to be read, not drawn). */
export interface DriftState {
  idx: Uint8Array;
  alpha: Uint8Array;
  field: Float32Array;
  /** The threshold the cells were taken by at the last tick: a logo cell whose field is above it showed a loose character. 1 before any tick. */
  th: number;
}

/** The state of the complete settled logo (the still frame). */
export function restState(grid: DriftGrid): DriftState {
  return { idx: Uint8Array.from(grid.rest), alpha: Uint8Array.from(grid.restAlpha), field: new Float32Array(grid.cols * grid.rows), th: 1 };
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
      if (base > 0) {
        const f = field[k];
        const xc = ox + (i + 0.5) * cw;
        if (f > th) {
          if (!looseBlank(i, j)) {
            idx = looseGlyph(i, j, step);
            aq = quantise(LOOSE_ALPHA);
            if (Math.abs(xc - band) < BAND_HALF_WIDTH) {
              idx = Math.min(LOOSE_LAST + 1, idx + 1);
              aq = Math.min(quantise(BAND_ALPHA_CAP), aq + quantise(BAND_LIFT));
            }
          }
        } else {
          idx = holdIndex(base, i, j, step, xc, band, false);
          aq = restAlpha[k];
          if (edge > 0 && f > th - edge) {
            // the edge of a patch: the settled character steps down towards the loose ones
            const depth = (f - (th - edge)) / edge;
            if (idx > EDGE_TARGET) idx = Math.round(idx - depth * (idx - EDGE_TARGET));
            aq = Math.round(aq + depth * (quantise(LOOSE_ALPHA) - aq));
          }
        }
      }
      if (idx === 0) aq = 0;
      if (idx !== state.idx[k] || aq !== state.alpha[k]) {
        state.idx[k] = idx;
        state.alpha[k] = aq;
        changed.push(k);
      }
    }
  }
  return changed;
}
