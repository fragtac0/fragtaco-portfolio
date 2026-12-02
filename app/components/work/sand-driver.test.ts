import { describe, expect, it } from "vitest";
import {
  CROWDED_SHARE,
  HOT_MS,
  IDLE_MS,
  KEEP_RADIUS,
  MAX_TOPPLES,
  POINTER_EVERY_MS,
  POINTER_GRAINS,
  WANDER_EVERY_MS,
  createSandDriver,
  type SandDriver,
} from "./sand-driver";

/** Never fades anything (a grain only leaves a cell when `random() < fraction`). */
const never = () => 1;
/** Always fades whatever is allowed to fade. */
const always = () => 0;

const total = (d: SandDriver): number => d.pile.grains.reduce((sum, g) => sum + g, 0);
const at = (d: SandDriver, x: number, y: number): number => d.pile.grains[y * d.pile.cols + x];

/** Run ticks every `step` ms from `from` (exclusive) to `to` (inclusive). */
function run(d: SandDriver, from: number, to: number, step = 10): void {
  for (let t = from + step; t <= to; t += step) d.tick(t);
}

describe("the pointer", () => {
  it("drops 6 grains at its cell, which topple on the next tick", () => {
    const d = createSandDriver(21, 21, never);
    d.pointer(10, 10, 1000);
    expect(at(d, 10, 10)).toBe(POINTER_GRAINS);
    d.tick(1000);
    expect(at(d, 10, 10)).toBe(2);
    for (const [x, y] of [[9, 10], [11, 10], [10, 9], [10, 11]]) expect(at(d, x, y)).toBe(1);
  });

  it("drops again only after 90ms", () => {
    const d = createSandDriver(21, 21, never);
    d.pointer(10, 10, 1000);
    d.tick(1000);
    const before = total(d);
    d.pointer(10, 10, 1000 + POINTER_EVERY_MS - 1);
    expect(total(d)).toBe(before);
    d.pointer(10, 10, 1000 + POINTER_EVERY_MS);
    expect(total(d)).toBe(before + POINTER_GRAINS);
  });

  it("says it is busy for four seconds after the last move", () => {
    const d = createSandDriver(21, 21, never);
    expect(d.pointerBusy(0)).toBe(false);
    d.pointer(1, 1, 5000);
    expect(d.pointerBusy(5000 + IDLE_MS)).toBe(true);
    expect(d.pointerBusy(5000 + IDLE_MS + 1)).toBe(false);
  });
});

describe("the drip after the pointer stops", () => {
  it("waits 200ms, then one grain every 120ms for 12 seconds, then one every 400ms for 20 seconds, then stops", () => {
    const d = createSandDriver(61, 61, never);
    d.pointer(30, 30, 0);
    d.tick(0);
    const base = total(d);
    expect(base).toBe(POINTER_GRAINS);

    run(d, 0, 199);
    expect(total(d)).toBe(base);

    run(d, 199, 200 + 12000);
    const fast = total(d) - base;
    expect(fast).toBeGreaterThanOrEqual(99);
    expect(fast).toBeLessThanOrEqual(101);

    const mid = total(d);
    run(d, 200 + 12000, 200 + 32000);
    const slow = total(d) - mid;
    expect(slow).toBeGreaterThanOrEqual(49);
    expect(slow).toBeLessThanOrEqual(51);

    const end = total(d);
    run(d, 200 + 32000, 200 + 40000);
    expect(total(d)).toBe(end);
  });

  it("starts again where the pointer is when it moves again", () => {
    const d = createSandDriver(61, 61, never);
    d.pointer(10, 10, 0);
    run(d, 0, 40000);
    const settled = total(d);
    d.pointer(40, 40, 50000);
    expect(total(d)).toBe(settled + POINTER_GRAINS);
    run(d, 50000, 51000);
    expect(total(d)).toBeGreaterThan(settled + POINTER_GRAINS);
  });
});

describe("the wanderer", () => {
  it("drops one grain every 250ms while it is refreshed", () => {
    const d = createSandDriver(41, 41, never);
    let grains = 0;
    for (let t = 0; t <= 2000; t += 10) {
      if (t % 90 === 0) d.wander(20, 20, t);
      d.tick(t);
      grains = total(d);
    }
    // t = 0, 250, 500, ... 2000 gives nine drops (the ticks land on the spacing, give or take one)
    expect(grains).toBeGreaterThanOrEqual(8);
    expect(grains).toBeLessThanOrEqual(10);
    expect(WANDER_EVERY_MS).toBe(250);
  });

  it("stops by itself when nobody refreshes it", () => {
    const d = createSandDriver(41, 41, never);
    d.wander(20, 20, 0);
    run(d, 0, 5000);
    const seen = total(d);
    run(d, 5000, 9000);
    expect(total(d)).toBe(seen);
  });
});

describe("the topple limit", () => {
  it("leaves a big heap unstable after one tick and spreads it over several, so an avalanche is seen", () => {
    const d = createSandDriver(101, 101, never);
    for (const [x, y] of [[50, 50], [52, 50], [50, 52], [52, 52]]) d.pile.add(x, y, 255);
    d.tick(10);
    expect(d.pile.unstable()).toBe(true);
    let now = 10;
    let ticks = 1;
    while (d.pile.unstable() && ticks < 5000) {
      now += 10;
      ticks++;
      d.tick(now);
    }
    expect(d.pile.unstable()).toBe(false);
    expect(ticks).toBeGreaterThan(3);
    expect(MAX_TOPPLES).toBe(300);
  });
});

describe("fading", () => {
  it("takes a grain from the occupied cells every 2.5 seconds, never within 10 cells of an active drip", () => {
    const d = createSandDriver(61, 61, always);
    d.pile.add(5, 5, 1);
    d.pile.add(54, 54, 1);
    d.pile.add(5 + KEEP_RADIUS + 1, 5, 1); // just outside the radius of a drip at (5, 5)
    d.wander(5, 5, 2500); // refreshed, so it drips at (5, 5) in this tick
    d.tick(2500);
    expect(at(d, 5, 5)).toBe(2); // its grain and the wanderer's, both kept
    expect(at(d, 54, 54)).toBe(0);
    expect(at(d, 5 + KEEP_RADIUS + 1, 5)).toBe(0);
  });

  it("keeps cells within the radius of an active drip", () => {
    const d = createSandDriver(61, 61, always);
    d.pile.add(5 + KEEP_RADIUS, 5, 1);
    d.pile.add(5, 5 + 3, 1);
    d.wander(5, 5, 2500);
    d.tick(2500);
    expect(at(d, 5 + KEEP_RADIUS, 5)).toBe(1);
    expect(at(d, 5, 8)).toBe(1);
  });

  it("does not fade before 2.5 seconds have gone by", () => {
    const d = createSandDriver(61, 61, always);
    d.pile.add(30, 30, 1);
    d.tick(2499);
    expect(at(d, 30, 30)).toBe(1);
    d.tick(2500);
    expect(at(d, 30, 30)).toBe(0);
  });

  it("with more than 6% of the cells holding grains ignores the drip's exemption", () => {
    const d = createSandDriver(10, 10, always);
    for (let y = 0; y < 10; y++) for (let x = 0; x < 10; x++) d.pile.add(x, y, 1);
    expect(d.pile.occupied()).toBeGreaterThan(100 * CROWDED_SHARE);
    d.wander(3, 3, 2500); // drops one more grain at (3, 3) first
    d.tick(2500);
    // every neighbour is within 10 cells of the drip, and all of them faded anyway
    expect(at(d, 4, 3)).toBe(0);
    expect(at(d, 0, 0)).toBe(0);
    expect(at(d, 3, 3)).toBe(1);
  });

  it("leaves a crowded pile's cells alone when the chance says no", () => {
    const d = createSandDriver(10, 10, never);
    for (let y = 0; y < 10; y++) for (let x = 0; x < 10; x++) d.pile.add(x, y, 1);
    d.tick(2500);
    expect(total(d)).toBe(100);
  });
});

describe("the crowded rule counts what the screen shows", () => {
  const filled = () => {
    const d = createSandDriver(10, 40, () => 0.1); // 0.1 fades a cell only in a crowded pile (0.3), not in a normal one (0.02)
    for (let y = 0; y < 10; y++) for (let x = 0; x < 10; x++) d.pile.add(x, y, 1);
    return d;
  };
  it("is not crowded when the grains are on rows the screen does not show, however many the page holds", () => {
    const d = filled();
    d.setVisible(20, 29);
    d.tick(2500);
    expect(total(d)).toBe(100);
  });
  it("is crowded when more than 6% of the visible cells hold grains", () => {
    const d = filled();
    d.setVisible(0, 9);
    d.tick(2500);
    expect(total(d)).toBe(0);
  });
  it("is judged on the visible rows by their own share, not the page's", () => {
    // 7 occupied cells of 100 visible is over 6%; 5 is not
    const over = createSandDriver(10, 40, () => 0.1);
    const under = createSandDriver(10, 40, () => 0.1);
    for (let x = 0; x < 7; x++) over.pile.add(x, 3, 1);
    for (let x = 0; x < 5; x++) under.pile.add(x, 3, 1);
    over.setVisible(0, 9);
    under.setVisible(0, 9);
    over.tick(2500);
    under.tick(2500);
    expect(total(over)).toBe(0);
    expect(total(under)).toBe(5);
  });
});

describe("the wanderer stays in the visible rows", () => {
  it("is brought into them", () => {
    const d = createSandDriver(21, 61, never);
    d.setVisible(10, 20);
    d.wander(5, 50, 0);
    d.tick(0);
    expect(at(d, 5, 20)).toBe(1);
    expect(total(d)).toBe(1);
  });
  it("drops nothing once the screen has scrolled away from it", () => {
    const d = createSandDriver(21, 61, never);
    d.setVisible(10, 20);
    d.wander(5, 15, 0);
    d.setVisible(40, 50);
    d.tick(0);
    expect(total(d)).toBe(0);
  });
});

describe("alive", () => {
  it("is false when nothing waits, flashes or drips, and true while any of them does", () => {
    const d = createSandDriver(61, 61, never);
    expect(d.alive(0)).toBe(false);
    d.pointer(30, 30, 0);
    expect(d.alive(0)).toBe(true); // a drip is going and a heap waits
    run(d, 0, 40000);
    expect(d.alive(40000)).toBe(false);
    d.pile.add(10, 10, 4);
    expect(d.alive(40010)).toBe(true); // a heap waits to topple
    d.tick(40010);
    expect(d.alive(40100)).toBe(true); // it has just toppled: the flash is fading
    expect(d.alive(40400)).toBe(false);
  });
});

describe("what is orange", () => {
  it("is a cell the pointer's grains toppled in the last 300ms", () => {
    const d = createSandDriver(21, 21, never);
    d.pointer(10, 10, 1000);
    d.tick(1000);
    const i = 10 * 21 + 10;
    expect(d.isHot(i, 1000 + HOT_MS - 1)).toBe(true);
    expect(d.isHot(i, 1000 + HOT_MS)).toBe(false);
  });

  it("is not a cell that toppled on its own, long after the pointer", () => {
    const d = createSandDriver(21, 21, never);
    d.pointer(1, 1, 0);
    run(d, 0, 100000);
    d.pile.add(10, 10, 4);
    d.tick(100010);
    expect(d.isHot(10 * 21 + 10, 100020)).toBe(false);
  });
});

describe("when the picture must be drawn", () => {
  it("is drawn at first, then not while nothing changes, and again after a change and while the colour fades", () => {
    const d = createSandDriver(21, 21, never);
    expect(d.needsDraw(0)).toBe(true);
    d.drawn();
    expect(d.needsDraw(10)).toBe(false);
    d.pointer(10, 10, 1000);
    expect(d.needsDraw(1000)).toBe(true);
    d.tick(1000);
    d.drawn();
    expect(d.needsDraw(1100)).toBe(true); // it toppled a moment ago
    expect(d.needsDraw(1400)).toBe(false);
  });
});

describe("resize", () => {
  it("keeps the grains of the cells both sizes have and drops the rest", () => {
    const d = createSandDriver(10, 10, never);
    d.pile.add(2, 2, 3);
    d.pile.add(8, 8, 2);
    d.resize(6, 12);
    expect(d.pile.cols).toBe(6);
    expect(d.pile.rows).toBe(12);
    expect(at(d, 2, 2)).toBe(3);
    expect(total(d)).toBe(3);
    d.resize(20, 20);
    expect(at(d, 2, 2)).toBe(3);
  });

  it("keeps the drip going on the new pile", () => {
    const d = createSandDriver(30, 30, never);
    d.pointer(5, 5, 0);
    d.resize(30, 60);
    const before = total(d);
    run(d, 0, 1000);
    expect(total(d)).toBeGreaterThan(before);
  });
});

describe("the still picture", () => {
  it("is a settled pile with some grains in it", () => {
    let seed = 7;
    const random = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    const d = createSandDriver(60, 40, random);
    d.still(random);
    expect(d.pile.unstable()).toBe(false);
    expect(Math.max(...d.pile.grains)).toBeLessThanOrEqual(3);
    expect(d.pile.occupied()).toBeGreaterThan(20);
  });

  it("puts the heaps inside the areas it is given, so they can be seen", () => {
    const d = createSandDriver(100, 60, () => 0.5);
    const areas = [{ c0: 3, c1: 6, r0: 8, r1: 12 }, { c0: 90, c1: 93, r0: 8, r1: 12 }];
    d.still(() => 0.5, areas);
    expect(d.pile.unstable()).toBe(false);
    const cols = d.pile.cols;
    let near = 0;
    for (let i = 0; i < d.pile.grains.length; i++) {
      if (!d.pile.grains[i]) continue;
      const x = i % cols;
      const y = (i - x) / cols;
      // a heap of 120 grains spreads about six cells
      const inA = areas.some((a) => x >= a.c0 - 12 && x <= a.c1 + 12 && y >= a.r0 - 12 && y <= a.r1 + 12);
      expect(inA).toBe(true);
      near++;
    }
    expect(near).toBeGreaterThan(20);
  });

  it("does nothing on an empty pile", () => {
    const d = createSandDriver(0, 0, never);
    expect(() => d.still(never)).not.toThrow();
  });
});
