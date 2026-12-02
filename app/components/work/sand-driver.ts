/**
 * What feeds the sandpile behind the work page: the pointer's grains, the drip that goes on after it stops, the slow
 * wanderer that takes its place, the fading, and the "crowded" rule. The pile itself is `engines/sandpile.ts`; this
 * module owns the rules about when and where grains fall. Pure: the caller gives the clock and the random source and
 * draws, so every rule here is tested without a browser.
 */
import { createSandpile, type Sandpile } from "./engines/sandpile";

/** The side of a cell, in CSS pixels. */
export const CELL = 13;

/** Grains that fall at the pointer's cell, and how often while it moves. */
export const POINTER_GRAINS = 6;
export const POINTER_EVERY_MS = 90;

/** After the pointer stops, a drip: one grain every 120ms for 12 seconds, then one every 400ms for 20 seconds. */
const DRIP_WAIT_MS = 200;
const DRIP_FAST = { every: 120, for: 12000 } as const;
const DRIP_SLOW = { every: 400, for: 20000 } as const;

/** The wanderer drops one grain this often, and has to be refreshed this often or it stops. */
export const WANDER_EVERY_MS = 250;
const WANDER_ALIVE_MS = 1500;
/** The pointer counts as idle after this long, and the wanderer takes over. */
export const IDLE_MS = 4000;

/** Topples allowed in one tick, so an avalanche is seen spreading. */
export const MAX_TOPPLES = 300;

/** A cell that toppled in the last 300ms is drawn orange, if it toppled while the pointer was at work. */
export const HOT_MS = 300;
/** A tick stays "active" for the picture this long after the last topple. */
const SETTLE_MS = 350;

/** Fading: every 2.5 seconds one grain leaves a random 2% of the cells that hold any. */
const FADE_EVERY_MS = 2500;
const FADE_FRACTION = 0.02;
/** Over this share of cells holding grains the pile is crowded: the drip exemption is ignored and more fade. */
export const CROWDED_SHARE = 0.06;
const CROWDED_FRACTION = 0.3;
/** Cells within this many cells of an active drip are never faded. */
export const KEEP_RADIUS = 10;

/** While the pointer was active within this long, a topple counts as the pointer's. */
const POINTER_RECENT_MS = 1500;

interface Drip {
  cx: number;
  cy: number;
  lastMove: number;
  last: number;
  done: boolean;
}

interface Wanderer {
  cx: number;
  cy: number;
  last: number;
  seen: number;
}

/** A block of cells, from (c0, r0) to (c1, r1), both ends included. */
export interface Area {
  c0: number;
  c1: number;
  r0: number;
  r1: number;
}

export interface SandDriver {
  /** The pile now (a resize makes a new one, so read it each time). */
  readonly pile: Sandpile;
  /** The pointer is over cell (cx, cy): its grains fall now and a drip follows when it stops. */
  pointer(cx: number, cy: number, now: number): void;
  /** The wanderer is over cell (cx, cy); it drips for a moment unless refreshed. It only ever drops grains in the visible rows. */
  wander(cx: number, cy: number, now: number): void;
  /** The rows (first and last, both included) the screen shows: the crowded rule counts these, and the wanderer stays in them. */
  setVisible(firstRow: number, lastRow: number): void;
  /** Whether anything still needs ticking: a heap waiting to topple, a flash still fading, or a drip going on. */
  alive(now: number): boolean;
  /** Whether the pointer has moved within the last IDLE_MS (the wanderer waits while it has). */
  pointerBusy(now: number): boolean;
  /** Advance to `now`: drips, topples (at most MAX_TOPPLES) and fading. */
  tick(now: number): void;
  /** Whether the picture must be drawn again: the pile changed, or something toppled just now. */
  needsDraw(now: number): boolean;
  /** Tell the driver the picture was drawn. */
  drawn(): void;
  /** Whether the cell was toppled by the pointer's grains within HOT_MS (drawn orange). */
  isHot(index: number, now: number): boolean;
  /** Make a new pile of this size, keeping the grains of the cells both have. */
  resize(cols: number, rows: number): void;
  /** One sparse settled pile for reduced motion: three heaps dropped inside the given areas (the whole pile when none) and let to settle at once. */
  still(random: () => number, areas?: readonly Area[]): void;
}

/** A driver over a pile of `cols` by `rows` cells; `random` is the only source of chance. */
export function createSandDriver(cols: number, rows: number, random: () => number): SandDriver {
  let pile = createSandpile(cols, rows);
  let drip: Drip | null = null;
  let wanderer: Wanderer | null = null;
  let lastPointerMove = -Infinity;
  let lastBurst = -Infinity;
  let lastFade = 0;
  let lastTopple = -Infinity;
  let dirty = true;
  // the rows the screen shows, until told: all of them
  let firstRow = 0;
  let lastRow = rows - 1;
  // ticks at which the pointer's grains toppled, kept for the last HOT_MS
  let hotTicks: number[] = [];

  const pointerWorking = (now: number): boolean => now - lastPointerMove < POINTER_RECENT_MS || (drip !== null && !drip.done);

  const near = (cx: number, cy: number, d: { cx: number; cy: number }): boolean => (d.cx - cx) ** 2 + (d.cy - cy) ** 2 <= KEEP_RADIUS * KEEP_RADIUS;

  const occupiedIn = (from: number, to: number): number => {
    let n = 0;
    for (let i = from * pile.cols; i < (to + 1) * pile.cols; i++) if (pile.grains[i]) n++;
    return n;
  };

  const drop = (cx: number, cy: number, n: number): void => {
    pile.add(cx, cy, n);
    dirty = true;
  };

  return {
    get pile() {
      return pile;
    },

    pointer(cx, cy, now) {
      lastPointerMove = now;
      drip ??= { cx, cy, lastMove: now, last: now, done: false };
      drip.cx = cx;
      drip.cy = cy;
      drip.lastMove = now;
      drip.done = false;
      if (now - lastBurst < POINTER_EVERY_MS) return;
      lastBurst = now;
      drip.last = now;
      drop(cx, cy, POINTER_GRAINS);
    },

    wander(cx, cy, now) {
      const row = Math.min(lastRow, Math.max(firstRow, cy));
      wanderer ??= { cx, cy: row, last: -Infinity, seen: now };
      wanderer.cx = cx;
      wanderer.cy = row;
      wanderer.seen = now;
    },

    setVisible(first, last) {
      firstRow = Math.max(0, first);
      lastRow = Math.min(pile.rows - 1, Math.max(firstRow, last));
    },

    alive(now) {
      return pile.unstable() || now - lastTopple < SETTLE_MS || (drip !== null && !drip.done);
    },

    pointerBusy(now) {
      return now - lastPointerMove <= IDLE_MS;
    },

    tick(now) {
      // the drip after the pointer: fast, then slow, then it is done
      if (drip && !drip.done && now - drip.lastMove >= DRIP_WAIT_MS) {
        const elapsed = now - (drip.lastMove + DRIP_WAIT_MS);
        const every = elapsed < DRIP_FAST.for ? DRIP_FAST.every : elapsed < DRIP_FAST.for + DRIP_SLOW.for ? DRIP_SLOW.every : 0;
        if (every === 0) drip.done = true;
        else if (now - drip.last >= every) {
          drip.last = now;
          drop(drip.cx, drip.cy, 1);
        }
      }
      // the wanderer: one grain every 250ms while it is being refreshed
      if (wanderer && now - wanderer.seen < WANDER_ALIVE_MS && now - wanderer.last >= WANDER_EVERY_MS && wanderer.cy >= firstRow && wanderer.cy <= lastRow) {
        wanderer.last = now;
        drop(wanderer.cx, wanderer.cy, 1);
      }

      const toppled = pile.step(now, MAX_TOPPLES);
      if (toppled > 0) {
        lastTopple = now;
        if (pointerWorking(now)) hotTicks.push(now);
      }
      if (hotTicks.length > 0 && now - hotTicks[0] >= HOT_MS) hotTicks = hotTicks.filter((t) => now - t < HOT_MS);

      if (now - lastFade >= FADE_EVERY_MS) {
        lastFade = now;
        // crowded is judged on what the screen shows, as in the mockup (whose page was the screen)
        const crowded = occupiedIn(firstRow, lastRow) > (lastRow - firstRow + 1) * pile.cols * CROWDED_SHARE;
        if (crowded) pile.fade(CROWDED_FRACTION, random);
        else {
          // cells near a drip that is still going, or near the wanderer while it is out, are left alone
          const guards: { cx: number; cy: number }[] = [];
          if (drip && !drip.done) guards.push(drip);
          if (wanderer && now - wanderer.seen < WANDER_ALIVE_MS) guards.push(wanderer);
          pile.fade(FADE_FRACTION, random, (cx, cy) => guards.some((g) => near(cx, cy, g)));
        }
        dirty = true;
      }
    },

    needsDraw(now) {
      return dirty || pile.unstable() || now - lastTopple < SETTLE_MS;
    },

    drawn() {
      dirty = false;
    },

    isHot(index, now) {
      const at = pile.toppledAt[index];
      return now - at < HOT_MS && hotTicks.includes(at);
    },

    resize(newCols, newRows) {
      const next = createSandpile(newCols, newRows);
      const w = Math.min(pile.cols, next.cols);
      const h = Math.min(pile.rows, next.rows);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const grains = pile.grains[y * pile.cols + x];
          if (grains) next.add(x, y, grains);
        }
      }
      pile = next;
      firstRow = Math.min(firstRow, Math.max(0, newRows - 1));
      lastRow = Math.min(lastRow, newRows - 1);
      dirty = true;
    },

    still(rand, areas) {
      if (pile.cols * pile.rows === 0) return;
      const whole: Area = { c0: 0, c1: pile.cols - 1, r0: 0, r1: pile.rows - 1 };
      for (let i = 0; i < 3; i++) {
        const area = areas && areas.length > 0 ? areas[i % areas.length] : whole;
        const cx = area.c0 + Math.floor(rand() * (area.c1 - area.c0 + 1));
        const cy = area.r0 + Math.floor(rand() * (area.r1 - area.r0 + 1));
        pile.add(cx, cy, 120);
      }
      // settle it all now: bounded, so a huge pile cannot stall
      for (let guard = 0; guard < 200 && pile.unstable(); guard++) pile.step(0, 5000);
      dirty = true;
    },
  };
}
