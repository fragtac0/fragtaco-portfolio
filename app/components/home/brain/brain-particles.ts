import { insideOutline, measure, STROKES } from "./brain-shape";

/** How many line particles the brain has on a wide screen and on a narrow one (fewer, so a phone draws less). */
export const LINES_WIDE = 19000;
export const LINES_NARROW = 9500;
/** The seed of the brain's particles: the same brain on every visit. */
export const BRAIN_SEED = 11;
/** The soft fill inside the cerebrum: 4000 particles with the wide count, 2000 with the narrow one. */
const FILL_WIDE = 4000;
const FILL_NARROW = 2000;
/** Where the fill is tried: the cerebrum's bounding box, in the drawing's space (a try outside the outline is thrown away). */
const FILL_AREA = { x: 60, w: 900, y: 40, h: 540 } as const;

/**
 * The brain's dust, in the drawing's 1000 by 780 space (brain-shape.ts). The first `lines` particles sit along the strokes, each
 * pushed a little along the stroke's normal; the rest fill the cerebrum. One field per column, so the draw loop reads arrays.
 */
export type Particles = {
  count: number;
  lines: number;
  /** Where it sits on its stroke, and the stroke's unit normal there. */
  ux: Float32Array;
  uy: Float32Array;
  nx: Float32Array;
  ny: Float32Array;
  /** How far it is pushed along the normal. */
  spread: Float32Array;
  /** 1 or 1.5 drawn pixels. */
  size: Float32Array;
  /** Its resting brightness, 0 to 1. */
  base: Float32Array;
  /** 1 for the accent orange, 0 for the cream. */
  orange: Uint8Array;
  /** A phase for the slow drift, a lottery number for turning orange in a wave, and how strongly a wave moves it. */
  phase: Float32Array;
  lottery: Float32Array;
  response: Float32Array;
};

function empty(count: number, lines: number): Particles {
  return {
    count,
    lines,
    ux: new Float32Array(count),
    uy: new Float32Array(count),
    nx: new Float32Array(count),
    ny: new Float32Array(count),
    spread: new Float32Array(count),
    size: new Float32Array(count),
    base: new Float32Array(count),
    orange: new Uint8Array(count),
    phase: new Float32Array(count),
    lottery: new Float32Array(count),
    response: new Float32Array(count),
  };
}

/** The line count for a window: the narrow count under the column breakpoint. */
export function lineCountFor(narrow: boolean): number {
  return narrow ? LINES_NARROW : LINES_WIDE;
}

/**
 * The particles for `lines` line particles (and the fill that goes with that count), from a seeded `random`. The same generator in the
 * same state gives the same brain; every particle is inside the drawing's space. One in five line particles is orange.
 */
export function buildParticles(random: () => number, lines: number): Particles {
  const fill = lines > 12000 ? FILL_WIDE : FILL_NARROW;
  const p = empty(lines + fill, lines);
  const strokes = STROKES.map((def) => ({ def, m: measure(def.d) }));
  const total = strokes.reduce((sum, s) => sum + s.m.length * s.def.w, 0);
  let k = 0;
  strokes.forEach(({ def, m }, di) => {
    const n = di === strokes.length - 1 ? lines - k : Math.round((lines * m.length * def.w) / total);
    const seed = random() * 6.28;
    for (let j = 0; j < n && k < lines; j++, k++) {
      const s = random() * m.length;
      const a = m.at(s);
      const b = m.at(Math.min(m.length, s + 1.5));
      const tx = b.x - a.x;
      const ty = b.y - a.y;
      const tl = Math.sqrt(tx * tx + ty * ty) || 1;
      const nx = -ty / tl;
      const ny = tx / tl;
      const wig = def.wig ? def.wig * Math.sin(s * 0.05 + seed) + def.wig * 0.5 * Math.sin(s * 0.13 + seed * 2.3) : 0;
      p.ux[k] = a.x + nx * wig;
      p.uy[k] = a.y + ny * wig;
      p.nx[k] = nx;
      p.ny[k] = ny;
      p.spread[k] = random() < 0.08 ? (random() * 2 - 1) * 9 : (random() + random() + random() + random() - 2) * 2.16;
      p.size[k] = random() < 0.12 ? 1.5 : 1;
      p.base[k] = 0.45 + random() * 0.55;
      p.orange[k] = random() < 0.2 ? 1 : 0;
      p.phase[k] = random() * 6.28;
      p.lottery[k] = random();
      p.response[k] = 0.6 + random() * 0.4;
    }
  });
  // a light fill inside the cerebrum, so it reads as a soft mass
  while (k < p.count) {
    const fx = FILL_AREA.x + random() * FILL_AREA.w;
    const fy = FILL_AREA.y + random() * FILL_AREA.h;
    if (!insideOutline(fx, fy)) continue;
    p.ux[k] = fx;
    p.uy[k] = fy;
    p.size[k] = random() < 0.12 ? 1.5 : 1;
    p.base[k] = 0.12 + random() * 0.13;
    p.orange[k] = random() < 0.12 ? 1 : 0;
    p.phase[k] = random() * 6.28;
    p.lottery[k] = random();
    p.response[k] = 3.5 + random() * 1.5;
    k++;
  }
  return p;
}

/** The particles placed on a canvas: their resting place in canvas CSS pixels and the side of the square each is drawn as, in device pixels. */
export type Placed = {
  x: Float32Array;
  y: Float32Array;
  side: Uint8Array;
};

/** Places the particles for a brain `scale` canvas pixels per drawing unit wide, on a canvas with `pad` CSS pixels of room round it, at `dpr`. */
export function placeParticles(p: Particles, scale: number, pad: number, dpr: number): Placed {
  const placed: Placed = { x: new Float32Array(p.count), y: new Float32Array(p.count), side: new Uint8Array(p.count) };
  for (let i = 0; i < p.count; i++) {
    placed.x[i] = p.ux[i] * scale + p.nx[i] * p.spread[i] + pad;
    placed.y[i] = p.uy[i] * scale + p.ny[i] * p.spread[i] + pad;
    placed.side[i] = Math.max(1, Math.floor(p.size[i] * dpr + 0.25));
  }
  return placed;
}
