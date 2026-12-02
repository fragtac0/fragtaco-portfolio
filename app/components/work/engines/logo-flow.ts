/**
 * The flow that drifts over the work page's logo: a smooth field over the grid of character cells, made of a few large soft
 * patches that move slowly and change shape, and a threshold that breathes over a cycle of 12 seconds. A cell the field is above the
 * threshold in is "taken": the logo's cell there shows a loose character (or nothing) instead of its own, and a cell round the logo
 * shows a faint loose one. The logo itself never moves; the flow passes over it, so at the calm moments the name is whole and at the
 * peak of a wave more than half of it has dissolved into loose characters (never more than 64%: at least a third of the
 * logo always shows its own characters), and then it reforms.
 *
 * Pure arithmetic, no DOM and no Math.random: the same seed and time give the same field everywhere. Positions are in units of the
 * logo's width, so the flow looks the same at every size: x runs 0 to 1 across the logo, y 0 to 296/1228 down it.
 */
import { hash } from "../logo-frame";

/** The drawing's ratio: the logo is this many widths tall. */
const ASPECT = 296 / 1228;
/** The seed the page uses. */
export const FLOW_SEED = 7;
const PATCHES = 5;

/** The threshold's cycle, in milliseconds: calm, a wave through, calm. */
export const FLOW_CYCLE_MS = 12000;
/** The field's value a cell must pass to be taken, at the calm moments and at the peak of a wave. */
const TH_CALM = 0.78;
const TH_PEAK = 0.53;
/** A second, slower breath makes the peaks unequal: the peak threshold is lifted by up to this much, over this many milliseconds. */
const PEAK_VARIES = 0.08;
const PEAK_VARIES_MS = 31000;
/** At most this share of the logo's cells is ever taken, so the name never goes whole. */
export const MAX_TAKEN = 0.64;
/** The flow eases in over this long once it starts. */
export const FLOW_EASE_MS = 1100;
/** The settled character steps down the ramp over this much of the field below the threshold (two to three cells wide). */
export const EDGE_BAND = 0.08;

/** The light end of the ramp the loose characters are taken from: . : - = + (positions 1 to 5). */
export const LOOSE_FIRST = 1;
export const LOOSE_LAST = 5;
/** A loose character holds its glyph for three or four ticks. */
const HOLD_MIN = 3;

const rnd = (seed: number, a: number, b: number): number => hash(seed, a, b) / 4294967296;
const TAU = Math.PI * 2;
/** The patches' own clocks run this many times faster than the threshold's, so a patch's edge crosses a cell in roughly 150 to 250 ms where it is steep. */
const DRIFT_RATE = 3;

export interface Patch {
  /** Where the patch sits at rest and how far it wanders, in widths; the periods are in milliseconds. */
  bx: number;
  by: number;
  ax: number;
  ay: number;
  px: number;
  py: number;
  fx: number;
  fy: number;
  /** Its size (the Gaussian's spread, in widths), how much it breathes, and its peak strength. */
  sx: number;
  sy: number;
  pb: number;
  fb: number;
  pa: number;
  fa: number;
}

/** The patches of a seed. Large (a quarter to a third of the logo's width across where they are taken), slow, and different in shape. */
export function flowPatches(seed: number = FLOW_SEED): Patch[] {
  const out: Patch[] = [];
  for (let k = 0; k < PATCHES; k++) {
    const r = (n: number) => rnd(seed, k, n);
    out.push({
      bx: (k + 0.25 + 0.5 * r(1)) / PATCHES,
      by: ASPECT * (0.35 + 0.3 * r(2)),
      ax: 0.1 + 0.1 * r(3),
      ay: 0.04 + 0.04 * r(4),
      px: 50000 + 40000 * r(5),
      py: 25000 + 20000 * r(6),
      fx: TAU * r(7),
      fy: TAU * r(8),
      sx: 0.08 + 0.03 * r(9),
      sy: 0.09 + 0.05 * r(10),
      pb: 18000 + 16000 * r(11),
      fb: TAU * r(12),
      pa: 15000 + 10000 * r(13),
      fa: TAU * r(14),
    });
  }
  return out;
}

/** One patch at one moment. */
interface PatchNow {
  cx: number;
  cy: number;
  sx: number;
  sy: number;
  amp: number;
}

function patchesAt(patches: Patch[], elapsedMs: number): PatchNow[] {
  const tMs = elapsedMs * DRIFT_RATE;
  return patches.map((p) => {
    const breath = 1 + 0.22 * Math.sin((TAU * tMs) / p.pb + p.fb);
    return {
      cx: p.bx + p.ax * Math.sin((TAU * tMs) / p.px + p.fx),
      cy: p.by + p.ay * Math.sin((TAU * tMs) / p.py + p.fy),
      sx: p.sx * breath,
      sy: p.sy * (2 - breath),
      amp: 0.9 + 0.1 * Math.sin((TAU * tMs) / p.pa + p.fa),
    };
  });
}

/** The field at (x, y), in widths, for the patches at one moment: 0 to 1, the soft union of the patches. */
function valueAt(now: PatchNow[], x: number, y: number): number {
  let rest = 1;
  for (const p of now) {
    const dx = (x - p.cx) / p.sx;
    const dy = (y - p.cy) / p.sy;
    rest *= 1 - p.amp * Math.exp(-0.5 * (dx * dx + dy * dy));
  }
  return 1 - rest;
}

/**
 * The field at cell (i, j) of a logo grid of `cols` by `rows` cells (i and j may lie outside it, in the margin round the logo),
 * `tMs` after the flow began, 0 to 1. Continuous in space and in time.
 */
export function flowAt(i: number, j: number, tMs: number, cols: number, rows: number, seed: number = FLOW_SEED): number {
  return valueAt(patchesAt(flowPatches(seed), tMs), (i + 0.5) / cols, ((j + 0.5) / rows) * ASPECT);
}

/**
 * The field over a whole grid of `cols` by `rows` cells that has the logo's `logoCols` by `logoRows` cells in it, `mc` columns and
 * `mr` rows in from the corner, written into `out` (row by row). Each patch's factor is made once for each column and each row.
 */
export function fillField(out: Float32Array, patches: Patch[], tMs: number, cols: number, rows: number, mc: number, mr: number, logoCols: number, logoRows: number): void {
  const now = patchesAt(patches, tMs);
  const n = now.length;
  const gx = new Float64Array(n * cols);
  const gy = new Float64Array(n * rows);
  for (let p = 0; p < n; p++) {
    for (let I = 0; I < cols; I++) {
      const d = ((I - mc + 0.5) / logoCols - now[p].cx) / now[p].sx;
      gx[p * cols + I] = Math.exp(-0.5 * d * d);
    }
    for (let J = 0; J < rows; J++) {
      const d = (((J - mr + 0.5) / logoRows) * ASPECT - now[p].cy) / now[p].sy;
      gy[p * rows + J] = Math.exp(-0.5 * d * d);
    }
  }
  for (let J = 0; J < rows; J++) {
    for (let I = 0; I < cols; I++) {
      let rest = 1;
      for (let p = 0; p < n; p++) rest *= 1 - now[p].amp * gx[p * cols + I] * gy[p * rows + J];
      out[J * cols + I] = 1 - rest;
    }
  }
}

const smooth = (v: number): number => {
  const t = v < 0 ? 0 : v > 1 ? 1 : v;
  return t * t * (3 - 2 * t);
};

/** 0 to 1 over the first second of the flow: the threshold rises from nothing taken to its normal swing, never a sudden bite. */
export function flowEase(sinceStartMs: number): number {
  return smooth(sinceStartMs / FLOW_EASE_MS);
}

/**
 * The threshold at `tMs`: high (little taken) at the calm moments, low at the peak of a wave, a smooth swing over 12 seconds. `ease`
 * (0 to 1, `flowEase`) lifts it towards 1, where nothing is taken.
 */
export function flowThreshold(tMs: number, ease: number = 1): number {
  const wave = smooth(0.5 - 0.5 * Math.cos((TAU * tMs) / FLOW_CYCLE_MS));
  const peak = TH_PEAK + PEAK_VARIES * (0.5 - 0.5 * Math.cos((TAU * tMs) / PEAK_VARIES_MS));
  const th = TH_CALM + (peak - TH_CALM) * wave;
  return 1 - (1 - th) * ease;
}

/**
 * The threshold, lowered no further than lets `cap` of the cells whose `mask` is set be taken (the field's values over the others
 * are not counted): the guard that keeps the logo from going whole into loose characters, whatever the patches are doing.
 */
export function cappedThreshold(field: Float32Array, mask: Uint8Array, th: number, cap: number = MAX_TAKEN): number {
  let total = 0;
  let over = 0;
  for (let k = 0; k < field.length; k++) {
    if (!mask[k]) continue;
    total++;
    if (field[k] > th) over++;
  }
  const allowed = Math.floor(total * cap);
  if (over <= allowed) return th;
  const BINS = 256;
  const hist = new Uint32Array(BINS);
  for (let k = 0; k < field.length; k++) {
    if (!mask[k]) continue;
    hist[Math.min(BINS - 1, Math.floor(field[k] * BINS))]++;
  }
  let cum = 0;
  for (let b = BINS - 1; b >= 0; b--) {
    if (cum + hist[b] > allowed) return Math.max(th, (b + 1) / BINS);
    cum += hist[b];
  }
  return th;
}

/** The ramp position (1 to 5) of the loose character a cell shows at tick `step`: it holds one glyph for three or four ticks, staggered by the cell. */
export function looseGlyph(i: number, j: number, step: number): number {
  const hold = HOLD_MIN + (hash(i, j, 21) & 1);
  const slot = Math.floor((step + (hash(i, j, 22) % hold)) / hold);
  return LOOSE_FIRST + (hash(i, j, 23 + slot) % (LOOSE_LAST - LOOSE_FIRST + 1));
}

/** Whether a taken cell of the logo shows nothing at all (about one in three, the same ones each time). */
export function looseBlank(i: number, j: number): boolean {
  return hash(i, j, 3) % 3 === 0;
}

/** Whether a cell round the logo may show a loose character when the field is up (about one in three). */
export function looseAround(i: number, j: number): boolean {
  return hash(i, j, 11) % 3 === 0;
}

/** How much of its brightness a loose character keeps at cell (I, J) of a grid of `cols` by `rows`: 0 at the outer edge, 0.5 a cell in, 1 from two cells in. */
export function edgeFade(I: number, J: number, cols: number, rows: number): number {
  const d = Math.min(I, J, cols - 1 - I, rows - 1 - J);
  return d >= 2 ? 1 : d <= 0 ? 0 : d / 2;
}
