import { insideOutline } from "./brain-shape";
import { seededRandom } from "./seeded";

/**
 * The bubbles: a handful of soft cells that drift and change shape inside the brain all the time, and along whose edges the brain's own
 * particles are gathered into bright filaments (brain-paint.ts). Every number that moves is a sine of a whole number of cycles over the loop,
 * so the field at time `loop` is exactly the field at time 0 and the last frame flows into the first. Pure: a seeded random source, and
 * the clock as a position in the loop, `u` in [0, 1).
 */

export const BUBBLES = 8;
/** The seed of the bubbles' places, sizes and rhythms. */
export const BUBBLE_SEED = 5;
export const TAU = Math.PI * 2;

export type Bubble = {
  /** Where it drifts about, in the drawing's 1000 by 780 units, the reach of the drift and its whole number of cycles on each axis. */
  x0: number;
  y0: number;
  ax: number;
  ay: number;
  kx: number;
  ky: number;
  px: number;
  py: number;
  /** Its mean radius (CSS pixels at the 560 px design size), how much it breathes, in whole cycles, with a phase. */
  radius: number;
  breath: number;
  kr: number;
  pr: number;
  /** Two lobes that make its outline wander: the size, the whole cycles (one runs the other way) and the phase of each. */
  m2: number;
  k2: number;
  p2: number;
  m3: number;
  k3: number;
  p3: number;
};

/** Builds the bubbles from a seeded random source: their centres are inside the cerebrum, spread so they do not all start in one place. */
export function makeBubbles(random: () => number, count = BUBBLES): Bubble[] {
  const out: Bubble[] = [];
  // a centre inside the outline and not on top of another; the number of tries is capped, so an odd seed cannot loop for ever
  for (let tries = 0; out.length < count && tries < 2000; tries++) {
    const x = 150 + random() * 700;
    const y = 120 + random() * 400;
    if (!insideOutline(x, y) || out.some((o) => Math.hypot(o.x0 - x, o.y0 - y) < 170)) continue;
    out.push({
      x0: x,
      y0: y,
      ax: 22 + random() * 33,
      ay: 22 + random() * 33,
      kx: 1,
      ky: 1,
      px: random() * TAU,
      py: random() * TAU,
      radius: 40 + random() * 30,
      breath: 0.08 + random() * 0.08,
      kr: 1 + Math.floor(random() * 2),
      pr: random() * TAU,
      m2: 0.05 + random() * 0.06,
      k2: 1 + Math.floor(random() * 3),
      p2: random() * TAU,
      m3: 0.04 + random() * 0.05,
      k3: 1 + Math.floor(random() * 3),
      p3: random() * TAU,
    });
  }
  return out;
}

/** The bubbles as the paint reads them for one moment: for each, its centre and mean radius in CSS pixels of the frame, and the lobes' angles. */
export type BubbleField = {
  count: number;
  cx: Float32Array;
  cy: Float32Array;
  radius: Float32Array;
  /** The shape's two lobe amplitudes and their current angles (radians). */
  m2: Float32Array;
  a2: Float32Array;
  m3: Float32Array;
  a3: Float32Array;
};

export function emptyField(count = BUBBLES): BubbleField {
  const f = () => new Float32Array(count);
  return { count, cx: f(), cy: f(), radius: f(), m2: f(), a2: f(), m3: f(), a3: f() };
}

/**
 * Writes the bubbles at `u` (the position in the loop, 0 to 1; `u` and `u + 1` are the same moment) into `field`, in the frame's CSS
 * pixels: the drawing's units are `scale` pixels, with `padX` and `padY` of room round it.
 */
export function bubblesAt(bubbles: readonly Bubble[], u: number, scale: number, padX: number, padY: number, field: BubbleField): void {
  const phase = TAU * u;
  field.count = bubbles.length;
  bubbles.forEach((b, i) => {
    const gx = b.x0 + b.ax * Math.sin(b.kx * phase + b.px);
    const gy = b.y0 + b.ay * Math.sin(b.ky * phase + b.py);
    field.cx[i] = gx * scale + padX;
    field.cy[i] = gy * scale + padY;
    field.radius[i] = b.radius * (1 + b.breath * Math.sin(b.kr * phase + b.pr));
    field.m2[i] = b.m2;
    field.a2[i] = b.k2 * phase + b.p2;
    field.m3[i] = b.m3;
    field.a3[i] = -b.k3 * phase + b.p3;
  });
}

/** The radius of bubble `i` in the direction `theta` from its centre: its mean radius with the two lobes. */
export function edgeRadius(field: BubbleField, i: number, theta: number): number {
  return field.radius[i] * (1 + field.m2[i] * Math.sin(2 * theta + field.a2[i]) + field.m3[i] * Math.sin(3 * theta + field.a3[i]));
}

/** The furthest any bubble's edge can be from its centre, for the cull in the paint. */
export const REACH = 1.25;

/** The default bubbles: the same ones every run. */
export const defaultBubbles = (): Bubble[] => makeBubbles(seededRandom(BUBBLE_SEED));
