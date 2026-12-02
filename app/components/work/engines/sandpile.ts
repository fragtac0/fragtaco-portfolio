/**
 * The abelian sandpile behind the work page. A grid of cells each holding grains; a cell with 4 or more
 * topples, losing 4 and giving 1 to each of its four neighbours. Grains that leave the grid are lost.
 * Pure state and arithmetic: the caller owns the clock, the pointer, the drips and the drawing.
 */

/** A cell stops counting at this many grains (the grains are bytes). */
const MAX_GRAINS = 255;

export interface Sandpile {
  /** Columns in the grid. */
  readonly cols: number;
  /** Rows in the grid. */
  readonly rows: number;
  /** Grains per cell, row by row: 0 to 3 once settled, more while the pile is unstable. */
  readonly grains: Uint8Array;
  /** The time each cell last toppled, 0 if it never has. */
  readonly toppledAt: Float64Array;
  /** Drop `count` grains on a cell (ignored outside the grid); the cell topples on the next step. */
  add(cx: number, cy: number, count: number): void;
  /** Topple queued cells at time `now`, at most `maxTopples` of them; returns how many toppled. */
  step(now: number, maxTopples: number): number;
  /** Take one grain from each occupied cell with chance `fraction`, skipping cells `keep` says to keep. */
  fade(fraction: number, random: () => number, keep?: (cx: number, cy: number) => boolean): void;
  /** How many cells hold any grain. */
  occupied(): number;
  /** Whether some cell still holds 4 or more grains and waits to topple. */
  unstable(): boolean;
}

/** Make an empty sandpile of `cols` by `rows` cells. */
export function createSandpile(cols: number, rows: number): Sandpile {
  const c = Math.max(0, Math.floor(cols));
  const r = Math.max(0, Math.floor(rows));
  const count = c * r;
  const grains = new Uint8Array(count);
  const toppledAt = new Float64Array(count);
  // A first-in first-out queue of cells that may be unstable, with a read head so work stays bounded.
  let queue: number[] = [];
  let head = 0;

  const push = (i: number): void => {
    queue.push(i);
  };

  const give = (j: number): void => {
    if (grains[j] < MAX_GRAINS) grains[j]++;
    if (grains[j] >= 4) push(j);
  };

  return {
    cols: c,
    rows: r,
    grains,
    toppledAt,

    add(cx, cy, n) {
      const x = Math.floor(cx);
      const y = Math.floor(cy);
      const k = Math.floor(n);
      if (!(k > 0) || x < 0 || y < 0 || x >= c || y >= r) return;
      const i = y * c + x;
      grains[i] = Math.min(MAX_GRAINS, grains[i] + k);
      if (grains[i] >= 4) push(i);
    },

    step(now, maxTopples) {
      let done = 0;
      while (head < queue.length && done < maxTopples) {
        const i = queue[head++];
        if (grains[i] < 4) continue;
        const x = i % c;
        const y = (i - x) / c;
        grains[i] -= 4;
        toppledAt[i] = now;
        done++;
        if (x > 0) give(i - 1);
        if (x < c - 1) give(i + 1);
        if (y > 0) give(i - c);
        if (y < r - 1) give(i + c);
        if (grains[i] >= 4) push(i);
      }
      if (head >= queue.length) {
        queue = [];
        head = 0;
      } else if (head > 5000) {
        queue = queue.slice(head);
        head = 0;
      }
      return done;
    },

    fade(fraction, random, keep) {
      for (let i = 0; i < count; i++) {
        if (!grains[i]) continue;
        if (!(random() < fraction)) continue;
        if (keep) {
          const x = i % c;
          if (keep(x, (i - x) / c)) continue;
        }
        grains[i]--;
      }
    },

    occupied() {
      let n = 0;
      for (let i = 0; i < count; i++) if (grains[i]) n++;
      return n;
    },

    unstable() {
      // Skip queue entries that settled meanwhile, so an empty queue means a settled pile.
      while (head < queue.length) {
        if (grains[queue[head]] >= 4) return true;
        head++;
      }
      queue = [];
      head = 0;
      return false;
    },
  };
}
