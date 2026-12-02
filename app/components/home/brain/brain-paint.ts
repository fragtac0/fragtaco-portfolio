import type { Particles, Placed } from "./brain-particles";
import type { WaveField } from "./brain-waves";

/**
 * Draws the brain's particles into a pixel buffer (the mockup's ImageData method: a square of 1 or 2 pixels per particle, the
 * brighter one winning where two overlap). Pure: it takes the buffer, the particles and the wave field and writes pixels, so it is tested
 * without a canvas. The picture is the same at every time `t` except where a wave is: `REST_T` is the time of the still picture.
 */

/** The time of the picture at rest (the slow drift is frozen there), so it is the same still every time and a wave ends on it with no jump. */
export const REST_T = 1.7;

/** The cream and the accent, as channel triples: --cream and --accent in app/styles/tokens.css (a test keeps them equal). */
export const CREAM_RGB = [253, 252, 230] as const;
export const ACCENT_RGB = [252, 76, 0] as const;
/** Brightness steps: 10 for each colour. */
const LEVELS = 10;

/** Pixel values for the (little-endian) Uint32 view of RGBA: index = orange * 10 + level - 1; `ALPHA` is the alpha byte of the same entries. */
export const PALETTE = new Uint32Array(LEVELS * 2);
export const ALPHA = new Uint8Array(LEVELS * 2);
for (let o = 0; o < 2; o++) {
  const [r, g, b] = o ? ACCENT_RGB : CREAM_RGB;
  for (let l = 1; l <= LEVELS; l++) {
    const alpha = Math.round(l * 25.5);
    PALETTE[o * LEVELS + l - 1] = ((alpha << 24) | (b << 16) | (g << 8) | r) >>> 0;
    ALPHA[o * LEVELS + l - 1] = alpha;
  }
}

/** The wave's reach beyond its edge (the band the dust leans in), the strongest pull, and the glow, in the 560 px design size. */
const BAND = 46;
const PULL = 6;
const GLOW = 18;
/** The drift's size. */
const HALF = 0.5;
/** The squared reach of each wave, rewritten on every paint (kept here so a paint allocates nothing). */
const REACH2 = new Float32Array(16);

export type PaintSize = {
  /** The buffer's size in device pixels. */
  width: number;
  height: number;
  dpr: number;
  /** The brain's width over 560: what the wave sizes are scaled by. */
  k: number;
};

export function paintBrain(
  buf: Uint32Array,
  size: PaintSize,
  p: Particles,
  placed: Placed,
  waves: WaveField,
  t: number = REST_T,
): void {
  const { width, height, dpr, k } = size;
  buf.fill(0);
  const band = BAND * k;
  const pull = PULL * k;
  const glow = GLOW * k;
  for (let b = 0; b < waves.count; b++) {
    const reach = waves.radius[b] + band;
    REACH2[b] = reach * reach;
  }
  for (let i = 0; i < p.count; i++) {
    const x = placed.x[i];
    const y = placed.y[i];
    const ph = p.phase[i];
    const th1 = x * 0.07 + y * 0.045 + t * 0.78;
    const th3 = y * 0.065 - x * 0.05 + t * 0.7 + 2.1;
    let dx = HALF * (3.4 * Math.sin(th1) + 1.8 * Math.sin(y * 0.11 - t * 0.9 + 1.7) + 0.8 * Math.sin(t * 0.85 + ph));
    let dy = HALF * (3.4 * Math.sin(th3) + 1.8 * Math.sin(x * 0.1 + t * 0.75) + 0.8 * Math.sin(t * 0.72 + ph * 1.7));
    const f = 1 - 1.3 * HALF * (0.238 * Math.cos(th1) + 0.221 * Math.cos(th3));
    let a = p.base[i] * f;
    let wake = 0;
    let orange = p.orange[i];
    for (let b = 0; b < waves.count; b++) {
      const ex = x - waves.cx[b];
      const ey = y - waves.cy[b];
      const d2 = ex * ex + ey * ey;
      if (d2 > REACH2[b]) continue;
      const d = Math.sqrt(d2) || 0.001;
      const e = d - waves.radius[b];
      const ae = e < 0 ? -e : e;
      if (ae < band) {
        const rs = p.response[i] * waves.strength[b];
        let w = Math.sin((Math.PI * ae) / band) * pull * rs;
        if (w > ae * 0.9) w = ae * 0.9;
        const g = (e > 0 ? -w : w) / d;
        dx += ex * g;
        dy += ey * g;
        const ed = (ae - w) / glow;
        const q = Math.exp(-ed * ed) * waves.strength[b];
        if (q > wake) wake = q;
      }
    }
    if (wake > 0) {
      a += (1 - a) * wake;
      if (p.lottery[i] < 0.15 * wake) orange = 1;
    }
    let level = Math.round((a > 1 ? 1 : a) * LEVELS);
    if (level < 1) level = 1;
    const key = orange * LEVELS + level - 1;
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
