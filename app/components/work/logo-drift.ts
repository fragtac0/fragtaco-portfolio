/**
 * The logo with the flow over it, cell by cell, as pure functions: the grid of characters (the logo's own cells and a margin round
 * them where loose characters spill), what every cell shows at a tick, and which cells changed since the last one. The canvas code
 * only draws what these say.
 *
 * Inside the logo a cell the flow has not taken shows its settled character, exactly as logo-frame.ts gives it (with its shimmer);
 * a taken one shows a light loose character from the ramp's lower end at a lower alpha, or nothing (about one in three); at a
 * patch's edge, two or three cells wide, the settled character steps down the ramp towards the loose ones. Round the logo (its
 * margin, and the gaps between its letters) faint loose characters show where the field is high, sparsely, and fade to nothing at
 * the outer edge of the grid. The soft band of brightness lifts whatever is in the cells it crosses, settled or loose.
 */
import { LOOSE_LAST, EDGE_BAND, cappedThreshold, edgeFade, fillField, flowPatches, flowThreshold, looseAround, looseBlank, looseGlyph, type Patch } from "./engines/logo-flow";
import { BAND_HALF_WIDTH, holdIndex, type LogoCells, type LogoMetrics } from "./logo-frame";

/** Alpha is kept in this many steps (a cell is drawn again only when its glyph or its step changes). */
export const ALPHA_STEPS = 64;
const LOOSE_ALPHA_IN = 0.34;
const AROUND_ALPHA_MIN = 0.1;
const AROUND_ALPHA_SPAN = 0.12;
/** The field's rise above the threshold over which a loose character round the logo goes from its faintest to its brightest. */
const AROUND_RISE = 0.25;
/** The band lifts a loose character by this much alpha, at most to the cap. */
const BAND_LIFT = 0.2;
const BAND_ALPHA_CAP = 0.6;
/** Where the settled character steps down to at the very edge of a patch: the middle of the loose ones. */
const EDGE_TARGET = 3;

const quantise = (alpha: number): number => Math.round(alpha * ALPHA_STEPS);

export interface Margin {
  cols: number;
  rows: number;
}

/**
 * How far past the logo's box the characters spill, in cells: three rows above and below and six columns left and right, less on
 * a narrow logo (a phone) so that it stays inside the screen's gutters and clear of the line under the logo.
 */
export function spillMargin(logoWidth: number): Margin {
  if (logoWidth >= 560) return { cols: 6, rows: 3 };
  if (logoWidth >= 360) return { cols: 4, rows: 2 };
  return { cols: 3, rows: 2 };
}

export interface DriftGrid {
  /** The metrics of the whole grid, margin included (same cell size and offsets as the logo's). */
  metrics: LogoMetrics;
  cols: number;
  rows: number;
  /** The margin in cells, and the logo's own cells' count across and down. */
  mc: number;
  mr: number;
  logoCols: number;
  logoRows: number;
  /** Each cell's rest position on the ramp (0 outside the logo), its rest alpha in steps, and 1 for a cell of the logo. */
  rest: Uint8Array;
  restAlpha: Uint8Array;
  mask: Uint8Array;
  patches: Patch[];
}

/** Puts the logo's cells (from `logoCells`) in the middle of a larger grid with `margin` all round. */
export function makeDriftGrid(logo: LogoMetrics, cells: LogoCells, margin: Margin, seed?: number): DriftGrid {
  const cols = logo.cols + 2 * margin.cols;
  const rows = logo.rows + 2 * margin.rows;
  const rest = new Uint8Array(cols * rows);
  const restAlpha = new Uint8Array(cols * rows);
  const mask = new Uint8Array(cols * rows);
  for (let j = 0; j < logo.rows; j++) {
    for (let i = 0; i < logo.cols; i++) {
      const from = j * logo.cols + i;
      const to = (j + margin.rows) * cols + i + margin.cols;
      rest[to] = cells.idx[from];
      restAlpha[to] = quantise(cells.alpha[from]);
      mask[to] = cells.idx[from] > 0 ? 1 : 0;
    }
  }
  return {
    metrics: { ...logo, cols, rows },
    cols,
    rows,
    mc: margin.cols,
    mr: margin.rows,
    logoCols: logo.cols,
    logoRows: logo.rows,
    rest,
    restAlpha,
    mask,
    patches: flowPatches(seed),
  };
}

/**
 * Where the canvas sits against the logo's box (`w` by `h` CSS pixels, with `m` its metrics): the margin of cells all round, as a
 * negative inset and a larger size. The grid fills it exactly, so no cell lies outside it and the logo's cells stay where they are.
 */
export function spillBox(m: LogoMetrics, margin: Margin, w: number, h: number): { left: number; top: number; width: number; height: number } {
  const mx = margin.cols * m.cw;
  const my = margin.rows * m.ch;
  return { left: -mx, top: -my, width: w + 2 * mx, height: h + 2 * my };
}

/** What the canvas shows now: each cell's ramp position and alpha step, the field and the threshold of the last tick (kept to be read, not drawn). */
export interface DriftState {
  idx: Uint8Array;
  alpha: Uint8Array;
  field: Float32Array;
  /** The threshold the cells were taken by at the last tick: a logo cell whose field is above it showed a loose character. 1 before any tick. */
  th: number;
}

/** The state of the complete settled logo, and nothing round it. */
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
  const { cols, rows, mc, mr, rest, restAlpha, metrics } = grid;
  const { cw, ox } = metrics;
  const { step, band, flowMs, ease } = tick;
  const changed: number[] = [];

  let th = flowThreshold(flowMs, ease);
  const field = state.field;
  if (th < 1) {
    fillField(field, grid.patches, flowMs, cols, rows, mc, mr, grid.logoCols, grid.logoRows);
    th = cappedThreshold(field, grid.mask, th);
  } else field.fill(0);
  state.th = th;
  const edge = EDGE_BAND * ease;

  for (let J = 0; J < rows; J++) {
    const j = J - mr;
    for (let I = 0; I < cols; I++) {
      const i = I - mc;
      const k = J * cols + I;
      const f = field[k];
      const xc = ox + (i + 0.5) * cw;
      const lit = Math.abs(xc - band) < BAND_HALF_WIDTH;
      const base = rest[k];
      let idx = 0;
      let aq = 0;
      if (base > 0) {
        if (f > th) {
          if (!looseBlank(i, j)) {
            idx = looseGlyph(i, j, step);
            aq = quantise(LOOSE_ALPHA_IN);
          }
        } else {
          idx = holdIndex(base, i, j, step, xc, band, false);
          aq = restAlpha[k];
          if (edge > 0 && f > th - edge) {
            // the edge of a patch: the settled character steps down towards the loose ones
            const depth = (f - (th - edge)) / edge;
            if (idx > EDGE_TARGET) idx = Math.round(idx - depth * (idx - EDGE_TARGET));
            aq = Math.round(aq + depth * (quantise(LOOSE_ALPHA_IN) - aq));
          }
        }
        if (f > th && idx > 0 && lit) {
          idx = Math.min(LOOSE_LAST + 1, idx + 1);
          aq = Math.min(quantise(BAND_ALPHA_CAP), aq + quantise(BAND_LIFT));
        }
      } else if (f > th && looseAround(i, j)) {
        const rise = Math.min(1, (f - th) / AROUND_RISE);
        aq = quantise((AROUND_ALPHA_MIN + AROUND_ALPHA_SPAN * rise) * edgeFade(I, J, cols, rows));
        if (aq > 0) {
          idx = looseGlyph(i, j, step);
          if (lit) {
            idx = Math.min(LOOSE_LAST + 1, idx + 1);
            aq = Math.min(quantise(BAND_ALPHA_CAP), aq + quantise(BAND_LIFT));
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
