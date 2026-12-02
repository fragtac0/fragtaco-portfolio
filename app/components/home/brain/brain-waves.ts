/**
 * The waves: the pointer leaves slow, soft cells behind it that lean the dust toward their edges. A wave starts where the pointer
 * passes over the cerebrum (or within 20 pixels of its outline), grows for 3.5 to 5 seconds, and fades out in the 1.5 seconds after;
 * with none alive the brain is the still picture. At most `MAX_WAVES` at once and one every 0.26 seconds. Pure: the clock and the
 * random source come from the caller, so every rule here is tested without a browser.
 */

export const MAX_WAVES = 7;
/** At least this long (seconds) between two waves. */
export const SPAWN_GAP_S = 0.26;
/** A wave's smallest and widest radius, in the 560 px design size (brain-paint scales it to the brain's real width). */
export const RADIUS_MIN = 50;
export const RADIUS_SPAN = 60;
/** How long it takes to grow (seconds): 3.5 to 5, and then it fades for this much more. */
export const GROW_MIN_S = 3.5;
export const GROW_SPAN_S = 1.5;
export const FADE_S = 1.5;
/** The wave comes in over this long. */
const FADE_IN_S = 0.6;

type Wave = { cx: number; cy: number; radius: number; grow: number; life: number; born: number };

/** What the paint reads, rewritten by `step`: `count` waves, each a centre (canvas CSS pixels), a radius (pixels) and a strength (0 to 1). */
export type WaveField = {
  count: number;
  cx: Float32Array;
  cy: Float32Array;
  radius: Float32Array;
  strength: Float32Array;
};

export type Waves = {
  field: WaveField;
  /** The pointer is at (x, y) in canvas CSS pixels at time `t` (seconds): true when that starts a wave. */
  spawn(x: number, y: number, t: number): boolean;
  /** Recomputes `field` for time `t`, the wave radius scaled by `k` (the brain's width over 560). Dead waves are left out. */
  step(t: number, k: number): void;
  /** Whether any wave is still alive at `t`. */
  alive(t: number): boolean;
  /** Drops every wave (a resize, reduced motion). */
  clear(): void;
};

const smooth = (u: number) => u * u * (3 - 2 * u);

/** `canSpawn` says whether a point (canvas CSS pixels) is where a wave may start. */
export function createWaves(random: () => number, canSpawn: (x: number, y: number) => boolean): Waves {
  const list: Wave[] = [];
  const field: WaveField = {
    count: 0,
    cx: new Float32Array(MAX_WAVES),
    cy: new Float32Array(MAX_WAVES),
    radius: new Float32Array(MAX_WAVES),
    strength: new Float32Array(MAX_WAVES),
  };
  let lastSpawn = -Infinity;
  const aliveAt = (w: Wave, t: number) => t < w.born + w.life;

  return {
    field,
    spawn(x, y, t) {
      if (t - lastSpawn < SPAWN_GAP_S) return false;
      let live = 0;
      for (const w of list) if (aliveAt(w, t)) live++;
      if (live >= MAX_WAVES) return false;
      if (!canSpawn(x, y)) return false;
      lastSpawn = t;
      const grow = GROW_MIN_S + random() * GROW_SPAN_S;
      const wave: Wave = { cx: x, cy: y, radius: RADIUS_MIN + random() * RADIUS_SPAN, grow, life: grow + FADE_S, born: t };
      const slot = list.findIndex((w) => !aliveAt(w, t));
      if (slot >= 0) list[slot] = wave;
      else list.push(wave);
      return true;
    },
    step(t, k) {
      let n = 0;
      for (const w of list) {
        const age = t - w.born;
        if (age < 0 || age >= w.life) continue;
        const u = Math.min(1, age / w.grow);
        const grown = 1 - Math.pow(1 - u, 3);
        const fin = smooth(Math.min(1, age / FADE_IN_S));
        const fout = smooth(Math.min(1, (w.life - age) / FADE_S));
        field.cx[n] = w.cx;
        field.cy[n] = w.cy;
        field.radius[n] = w.radius * k * grown;
        field.strength[n] = fin * fout;
        n++;
      }
      field.count = n;
    },
    alive(t) {
      return list.some((w) => aliveAt(w, t));
    },
    clear() {
      list.length = 0;
      field.count = 0;
      lastSpawn = -Infinity;
    },
  };
}
