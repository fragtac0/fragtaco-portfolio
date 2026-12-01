import { describe, expect, it } from "vitest";
import { createSandpile, type Sandpile } from "./sandpile";

/** The grid as rows of numbers, easier to read in a failing test. */
const rows = (s: Sandpile): number[][] => {
  const out: number[][] = [];
  for (let y = 0; y < s.rows; y++) out.push(Array.from(s.grains.slice(y * s.cols, (y + 1) * s.cols)));
  return out;
};
const total = (s: Sandpile): number => s.grains.reduce((a, b) => a + b, 0);
/** A seeded generator, so a test never depends on Math.random. */
const seeded = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};

describe("the sandpile", () => {
  it("starts empty with a grain and a topple clock for every cell", () => {
    const s = createSandpile(4, 3);
    expect(s.cols).toBe(4);
    expect(s.rows).toBe(3);
    expect(s.grains).toBeInstanceOf(Uint8Array);
    expect(s.toppledAt).toBeInstanceOf(Float64Array);
    expect(s.grains.length).toBe(12);
    expect(s.toppledAt.length).toBe(12);
    expect(s.occupied()).toBe(0);
    expect(s.unstable()).toBe(false);
  });

  it("adds grains without toppling until step runs", () => {
    const s = createSandpile(3, 3);
    s.add(1, 1, 4);
    expect(s.grains[4]).toBe(4);
    expect(s.unstable()).toBe(true);
    expect(s.occupied()).toBe(1);
  });

  it("ignores grains added outside the grid or a count of nothing", () => {
    const s = createSandpile(3, 3);
    s.add(-1, 0, 5);
    s.add(0, 3, 5);
    s.add(3, 0, 5);
    s.add(1, 1, 0);
    s.add(1, 1, -2);
    expect(total(s)).toBe(0);
    expect(s.unstable()).toBe(false);
  });

  it("topples 4 grains on one cell into 1 on each neighbour", () => {
    const s = createSandpile(3, 3);
    s.add(1, 1, 4);
    expect(s.step(100, 300)).toBe(1);
    expect(rows(s)).toEqual([
      [0, 1, 0],
      [1, 0, 1],
      [0, 1, 0],
    ]);
    expect(s.unstable()).toBe(false);
  });

  it("records when a cell toppled and leaves the others at 0", () => {
    const s = createSandpile(3, 3);
    s.add(1, 1, 4);
    s.step(123.5, 300);
    expect(s.toppledAt[4]).toBe(123.5);
    expect(s.toppledAt[0]).toBe(0);
    expect(s.toppledAt[1]).toBe(0);
  });

  it("settles 16 grains in the middle of a 5 by 5 grid to the known pattern", () => {
    const s = createSandpile(5, 5);
    s.add(2, 2, 16);
    s.step(1, 10000);
    expect(rows(s)).toEqual([
      [0, 0, 1, 0, 0],
      [0, 2, 1, 2, 0],
      [1, 1, 0, 1, 1],
      [0, 2, 1, 2, 0],
      [0, 0, 1, 0, 0],
    ]);
    expect(total(s)).toBe(16);
  });

  it("settles to the same pattern whether it is stepped in small bites or one", () => {
    const a = createSandpile(9, 9);
    const b = createSandpile(9, 9);
    a.add(4, 4, 40);
    b.add(4, 4, 40);
    a.step(1, 100000);
    let guard = 0;
    while (b.unstable() && guard++ < 10000) b.step(1, 3);
    expect(Array.from(b.grains)).toEqual(Array.from(a.grains));
  });

  it("loses grains that leave the grid at an edge or a corner", () => {
    const edge = createSandpile(3, 3);
    edge.add(1, 0, 4);
    edge.step(1, 300);
    expect(total(edge)).toBe(3);
    const corner = createSandpile(3, 3);
    corner.add(0, 0, 4);
    corner.step(1, 300);
    expect(rows(corner)).toEqual([
      [0, 1, 0],
      [1, 0, 0],
      [0, 0, 0],
    ]);
    expect(total(corner)).toBe(2);
  });

  it("keeps the total when the avalanche stays away from the edges", () => {
    const s = createSandpile(11, 11);
    s.add(5, 5, 30);
    s.step(1, 100000);
    expect(total(s)).toBe(30);
    for (const v of s.grains) expect(v).toBeLessThanOrEqual(3);
  });

  it("never does more than maxTopples in one step and carries the rest to the next", () => {
    const s = createSandpile(11, 11);
    s.add(5, 5, 60);
    let steps = 0;
    let done = 0;
    while (s.unstable() && steps++ < 1000) {
      const n = s.step(steps, 5);
      expect(n).toBeLessThanOrEqual(5);
      done += n;
    }
    expect(done).toBeGreaterThan(5);
    expect(s.unstable()).toBe(false);
    expect(total(s)).toBe(60);
  });

  it("does nothing when maxTopples is 0 and reports 0 on a settled pile", () => {
    const s = createSandpile(3, 3);
    s.add(1, 1, 4);
    expect(s.step(1, 0)).toBe(0);
    expect(s.unstable()).toBe(true);
    s.step(2, 10);
    expect(s.step(3, 10)).toBe(0);
  });

  it("counts the cells that hold any grain", () => {
    const s = createSandpile(4, 4);
    s.add(0, 0, 1);
    s.add(3, 3, 2);
    s.add(3, 3, 1);
    expect(s.occupied()).toBe(2);
  });

  it("does not wrap a cell's grain count past 255", () => {
    const s = createSandpile(3, 3);
    s.add(1, 1, 200);
    s.add(1, 1, 200);
    expect(s.grains[4]).toBe(255);
  });

  describe("fade", () => {
    const filled = () => {
      const s = createSandpile(4, 4);
      for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) s.add(x, y, 2);
      return s;
    };

    it("takes one grain from the cells the generator picks and none from empty cells", () => {
      const s = createSandpile(4, 4);
      s.add(0, 0, 3);
      s.fade(1, () => 0);
      expect(s.grains[0]).toBe(2);
      expect(s.grains[1]).toBe(0);
      expect(s.occupied()).toBe(1);
    });

    it("takes nothing when the fraction is 0", () => {
      const s = filled();
      s.fade(0, () => 0);
      expect(total(s)).toBe(32);
    });

    it("leaves the cells that keep names alone", () => {
      const s = filled();
      s.fade(1, () => 0, (cx, cy) => cx < 2 && cy < 2);
      for (let y = 0; y < 4; y++)
        for (let x = 0; x < 4; x++) expect(s.grains[y * 4 + x]).toBe(x < 2 && y < 2 ? 2 : 1);
    });

    it("passes the column first and the row second to keep", () => {
      const s = createSandpile(4, 2);
      s.add(3, 1, 2);
      const seen: [number, number][] = [];
      s.fade(1, () => 0, (cx, cy) => {
        seen.push([cx, cy]);
        return false;
      });
      expect(seen).toEqual([[3, 1]]);
    });

    it("takes about the fraction of the cells over many cells", () => {
      const s = createSandpile(100, 100);
      for (let i = 0; i < s.grains.length; i++) s.grains[i] = 2;
      s.fade(0.02, seeded(7));
      const lost = 2 * 10000 - total(s);
      expect(lost).toBeGreaterThan(120);
      expect(lost).toBeLessThan(280);
    });
  });
});
