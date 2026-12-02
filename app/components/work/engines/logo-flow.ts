/**
 * The flow that drifts over the work page's logo: a few small soft patches, each about one letter of the logo across, that wander
 * slowly across it, change shape a little, and fade out and return somewhere else. A logo cell the field is above the threshold in is
 * "taken": it shows a loose character (or nothing) instead of its own. Only the logo's cells take part; nothing is drawn round it
 * or in the gaps between its letters. The logo itself never moves, and the name stays readable at every moment: no more than a quarter
 * of its cells are ever taken.
 *
 * Pure arithmetic, no DOM and no Math.random: the same seed and time give the same field everywhere. Positions are in units of the
 * logo's width, so the flow looks the same at every size: x runs 0 to 1 across the logo, y 0 to 296/1228 down it.
 */
import { hash } from "../logo-frame";

/** The drawing's ratio: the logo is this many widths tall. */
const ASPECT = 296 / 1228;
/** The seed the page uses. */
export const FLOW_SEED = 7;
/** Four patches, each fading out for a moment in turn, so that three or four are on the logo at any time. */
export const PATCH_COUNT = 4;

/** The field's value a cell must pass to be taken (once the flow has eased in). A patch at full strength is as wide as the field's 0.5 contour. */
export const FLOW_THRESHOLD = 0.5;
/** At most this share of the logo's cells is ever taken. */
export const MAX_TAKEN = 0.25;
/** The flow eases in over this long once it starts. */
export const FLOW_EASE_MS = 1100;
/** The settled character steps down the ramp over this much of the field below the threshold (one to two cells wide). */
export const EDGE_BAND = 0.1;

/** The light end of the ramp the loose characters are taken from: . : - = + (positions 1 to 5). */
export const LOOSE_FIRST = 1;
export const LOOSE_LAST = 5;
/** A loose character holds its glyph for three or four ticks. */
const HOLD_MIN = 3;

/** A patch's life: it comes up, drifts across the logo and fades out, over about this long, then returns elsewhere (each patch a little different). */
const CYCLE_MS = 20000;
const CYCLE_SPREAD = 0.008;
/** The share of its life a patch spends fading in, and fading out. */
const FADE = 0.08;
/** A patch at full strength is this wide (its visible diameter, in widths): about one letter. */
const SIZE_MIN = 0.1;
const SIZE_SPAN = 0.025;
/** How far a patch drifts across the logo in one life, in widths, and how much it breathes in shape. */
const TRAVEL_MIN = 0.35;
const TRAVEL_SPAN = 0.15;
const BREATH = 0.08;

const rnd = (seed: number, a: number, b: number): number => hash(seed, a, b) / 4294967296;
const TAU = Math.PI * 2;
/** The Gaussian's spread that makes its 0.5 contour `size` wide at full strength: diameter = 2 sigma sqrt(2 ln 2). */
const SIGMA_PER_SIZE = 1 / (2 * Math.sqrt(2 * Math.LN2));

export interface Patch {
  /** The life's length in milliseconds and where in it the patch is at time 0 (0 to 1). */
  period: number;
  offset: number;
  /** Its width at full strength (widths), its height, as a share of the width, and the breath of its shape (period in ms, phase). */
  size: number;
  tall: number;
  pb: number;
  fb: number;
  /** Its small vertical wander (period in ms, phase). */
  py: number;
  fy: number;
  seed: number;
  k: number;
}

/** The patches of a seed: four, evenly spread over a life so that their fades never meet, each a little different in size and speed. */
export function flowPatches(seed: number = FLOW_SEED): Patch[] {
  const out: Patch[] = [];
  for (let k = 0; k < PATCH_COUNT; k++) {
    const r = (n: number) => rnd(seed, k, n);
    out.push({
      period: CYCLE_MS * (1 + CYCLE_SPREAD * (2 * r(1) - 1)),
      offset: k / PATCH_COUNT + 0.02 * (r(2) - 0.5),
      size: SIZE_MIN + SIZE_SPAN * r(3),
      tall: 0.85 + 0.3 * r(4),
      pb: 9000 + 6000 * r(5),
      fb: TAU * r(6),
      py: 14000 + 8000 * r(7),
      fy: TAU * r(8),
      seed,
      k,
    });
  }
  return out;
}

/** One patch at one moment. */
export interface PatchNow {
  cx: number;
  cy: number;
  sx: number;
  sy: number;
  /** Its strength, 0 to 1: it fades in and out at the ends of its life, where it moves to somewhere new while it cannot be seen. */
  amp: number;
  /** How wide it shows (the width of its taken part), in widths: 0 while it is too faint to take any cell. */
  diameter: number;
}

const smooth = (v: number): number => {
  const t = v < 0 ? 0 : v > 1 ? 1 : v;
  return t * t * (3 - 2 * t);
};

/** The patches `tMs` into the flow. */
export function patchesAt(patches: Patch[], tMs: number): PatchNow[] {
  return patches.map((p) => {
    const u = tMs / p.period + p.offset;
    const life = Math.floor(u);
    const w = u - life; // 0 to 1 through this life
    const r = (n: number) => rnd(p.seed, p.k, n + life * 16);
    // where this life's path runs: a straight, slow drift of `travel` widths, kept inside the logo
    const travel = TRAVEL_MIN + TRAVEL_SPAN * r(100);
    const mid = 0.04 + travel / 2 + (0.92 - travel) * r(101);
    const dir = r(102) < 0.5 ? -1 : 1;
    const row = ASPECT * (0.3 + 0.4 * r(103));
    const breath = Math.sin((TAU * tMs) / p.pb + p.fb);
    const sx = p.size * SIGMA_PER_SIZE * (1 + BREATH * breath);
    const sy = p.size * p.tall * SIGMA_PER_SIZE * (1 - BREATH * breath);
    const amp = smooth(w / FADE) * smooth((1 - w) / FADE);
    return {
      cx: mid + dir * travel * (w - 0.5),
      cy: row + 0.012 * Math.sin((TAU * tMs) / p.py + p.fy),
      sx,
      sy,
      amp,
      diameter: amp > FLOW_THRESHOLD ? 2 * sx * Math.sqrt(2 * Math.log(amp / FLOW_THRESHOLD)) : 0,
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
 * The field at cell (i, j) of a logo grid of `cols` by `rows` cells, `tMs` after the flow began, 0 to 1. Continuous in space and in
 * time (a patch is faded right out at the moment its path jumps to a new one).
 */
export function flowAt(i: number, j: number, tMs: number, cols: number, rows: number, seed: number = FLOW_SEED): number {
  return valueAt(patchesAt(flowPatches(seed), tMs), (i + 0.5) / cols, ((j + 0.5) / rows) * ASPECT);
}

/** The field over a whole logo grid of `cols` by `rows` cells, written into `out` (row by row). Each patch's factor is made once for each column and each row. */
export function fillField(out: Float32Array, patches: Patch[], tMs: number, cols: number, rows: number): void {
  const now = patchesAt(patches, tMs);
  const n = now.length;
  const gx = new Float64Array(n * cols);
  const gy = new Float64Array(n * rows);
  for (let p = 0; p < n; p++) {
    for (let I = 0; I < cols; I++) {
      const d = ((I + 0.5) / cols - now[p].cx) / now[p].sx;
      gx[p * cols + I] = Math.exp(-0.5 * d * d);
    }
    for (let J = 0; J < rows; J++) {
      const d = (((J + 0.5) / rows) * ASPECT - now[p].cy) / now[p].sy;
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

/** 0 to 1 over the first second of the flow: the threshold rises from nothing taken to its normal value, never a sudden bite. */
export function flowEase(sinceStartMs: number): number {
  return smooth(sinceStartMs / FLOW_EASE_MS);
}

/** The threshold: `FLOW_THRESHOLD`, lifted towards 1 (where nothing is taken) while the flow eases in (`ease`, 0 to 1). */
export function flowThreshold(ease: number = 1): number {
  return 1 - (1 - FLOW_THRESHOLD) * ease;
}

/**
 * The threshold, raised if need be so that no more than `cap` of the cells whose `mask` is set are taken (the field's values over the
 * others are not counted): the guard that keeps the name readable whatever the patches are doing.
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
