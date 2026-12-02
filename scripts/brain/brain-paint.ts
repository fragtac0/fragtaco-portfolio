import { TAU, REACH, edgeRadius, type BubbleField } from "./bubbles";
import type { Particles, Placed } from "./brain-particles";

/**
 * Draws one frame of the brain loop into a buffer: the brain's particles (a square of 2 or 3 device pixels each, the brighter winning where
 * two overlap, as the page's still picture was) with the slow drift, and, along each bubble's edge, the particles gathered into a bright,
 * soft filament, brighter still where two edges meet; inside a bubble the dust thins out. Pure: a frame is a function of the particles, the
 * bubble field and `u`, the position in the loop, so every rule is tested without ffmpeg. The drift is a sine of one or two whole cycles
 * over the loop, like the bubbles, so frame 0 follows the last frame.
 */

/** The page's ground, --ground in app/styles/tokens.css (a test keeps them equal): every pixel that holds no particle is exactly this. */
export const GROUND_RGB = [14, 14, 13] as const;
/** The cream and the accent, --cream and --accent in tokens.css (a test keeps them equal). */
export const CREAM_RGB = [253, 252, 230] as const;
export const ACCENT_RGB = [252, 76, 0] as const;
/** Brightness steps for each colour: finer than the live picture's ten, so a soft filament has no steps. */
export const LEVELS = 24;

/** The filaments, in CSS pixels at the 560 px design size: how far from an edge the dust is gathered, the strongest pull, how soft the glow is. */
export const BAND = 34;
export const PULL = 12;
export const GLOW = 5.5;
/** How much more the dust is drawn to an edge than the unit pull says, so the filaments hold enough of it to read as lines. */
export const GATHER = 1.3;
/** One edge's glow, so that two edges meeting (a knot) reach 1 and a single edge stays under it. */
export const EDGE_GLOW = 0.55;
/** What is left of the dust deep inside a bubble. */
export const THIN = 0.55;
/** The drift's size, as before. */
const HALF = 0.5;

/** Pixel values for a little-endian Uint32 view of RGBA: index = orange * LEVELS + level - 1. `ALPHA` is the alpha byte of the same entries. */
export const PALETTE = new Uint32Array(LEVELS * 2);
export const ALPHA = new Uint8Array(LEVELS * 2);
for (let o = 0; o < 2; o++) {
  const [r, g, b] = o ? ACCENT_RGB : CREAM_RGB;
  for (let l = 1; l <= LEVELS; l++) {
    const alpha = Math.round((l * 255) / LEVELS);
    PALETTE[o * LEVELS + l - 1] = ((alpha << 24) | (b << 16) | (g << 8) | r) >>> 0;
    ALPHA[o * LEVELS + l - 1] = alpha;
  }
}

export type PaintSize = {
  width: number;
  height: number;
  /** Device pixels per CSS pixel. */
  dpr: number;
};

/** The squared reach of each bubble, rewritten on every paint so a paint allocates nothing. */
const REACH2 = new Float32Array(64);
const smooth = (u: number) => u * u * (3 - 2 * u);

/**
 * Paints into `buf` (width times height Uint32 values, cleared first): zero where there is no particle, else a palette colour. `u` is the
 * position in the loop, 0 to 1.
 */
export function paintBrain(buf: Uint32Array, size: PaintSize, p: Particles, placed: Placed, field: BubbleField, u: number): void {
  const { width, height, dpr } = size;
  buf.fill(0);
  const phase = TAU * u;
  for (let b = 0; b < field.count; b++) {
    const reach = field.radius[b] * REACH + BAND;
    REACH2[b] = reach * reach;
  }
  for (let i = 0; i < p.count; i++) {
    const x = placed.x[i];
    const y = placed.y[i];
    const ph = p.phase[i];
    const th1 = x * 0.07 + y * 0.045 + phase;
    const th3 = y * 0.065 - x * 0.05 + phase + 2.1;
    let dx = HALF * (3.4 * Math.sin(th1) + 1.8 * Math.sin(y * 0.11 - phase + 1.7) + 0.8 * Math.sin(phase + ph));
    let dy = HALF * (3.4 * Math.sin(th3) + 1.8 * Math.sin(x * 0.1 + phase) + 0.8 * Math.sin(2 * phase + ph * 1.7));
    const f = 1 - 1.3 * HALF * (0.238 * Math.cos(th1) + 0.221 * Math.cos(th3));
    let a = p.base[i] * f;
    let glow = 0;
    for (let b = 0; b < field.count; b++) {
      const ex = x - field.cx[b];
      const ey = y - field.cy[b];
      const d2 = ex * ex + ey * ey;
      if (d2 > REACH2[b]) continue;
      const d = Math.sqrt(d2) || 0.001;
      const e = d - edgeRadius(field, b, Math.atan2(ey, ex));
      const ae = e < 0 ? -e : e;
      if (e < 0) a *= e < -BAND ? THIN : THIN + (1 - THIN) * smooth(1 + e / BAND);
      if (ae < BAND) {
        let w = Math.sin((Math.PI * ae) / BAND) * PULL * p.response[i] * GATHER;
        if (w > ae * 0.9) w = ae * 0.9;
        const g = (e > 0 ? -w : w) / d;
        dx += ex * g;
        dy += ey * g;
        const ed = (ae - w) / GLOW;
        glow += Math.exp(-ed * ed) * EDGE_GLOW;
      }
    }
    if (glow > 0) a += glow;
    let level = Math.round((a > 1 ? 1 : a) * LEVELS);
    if (level < 1) level = 1;
    const key = p.orange[i] * LEVELS + level - 1;
    const X = Math.round((x + dx) * dpr);
    const Y = Math.round((y + dy) * dpr);
    const side = placed.side[i];
    if (X < 0 || Y < 0 || X + side > width || Y + side > height) continue;
    const colour = PALETTE[key];
    const alpha = ALPHA[key];
    for (let yy = 0; yy < side; yy++) {
      let ix = (Y + yy) * width + X;
      for (let xx = 0; xx < side; xx++, ix++) if (buf[ix] >>> 24 < alpha) buf[ix] = colour;
    }
  }
}

/**
 * Turns a painted buffer into opaque RGB (3 bytes a pixel) on the page's ground: a pixel with no particle is exactly `GROUND_RGB`, a lit one
 * is its colour at its alpha over the ground. This is what is handed to the encoder.
 */
export function flatten(buf: Uint32Array, out: Uint8Array): void {
  const [gr, gg, gb] = GROUND_RGB;
  for (let i = 0, o = 0; i < buf.length; i++, o += 3) {
    const v = buf[i];
    if (v === 0) {
      out[o] = gr;
      out[o + 1] = gg;
      out[o + 2] = gb;
      continue;
    }
    const a = (v >>> 24) / 255;
    out[o] = Math.round(gr + ((v & 0xff) - gr) * a);
    out[o + 1] = Math.round(gg + (((v >>> 8) & 0xff) - gg) * a);
    out[o + 2] = Math.round(gb + (((v >>> 16) & 0xff) - gb) * a);
  }
}
