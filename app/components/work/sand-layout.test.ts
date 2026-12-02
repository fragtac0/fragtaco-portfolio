import { describe, expect, it } from "vitest";
import { revealEase } from "./reveal-ease";
import { CELL } from "./sand-driver";
import { DRAW_MARGIN, MAX_PIXELS, MAX_RESOLUTION, canvasScale, cellBlocked, cellCovered, cellOf, gridSize, grow, rowRange, stillAreas, wanderShare } from "./sand-layout";

describe("gridSize", () => {
  it("covers the page with 13px cells, rounding up", () => {
    expect(CELL).toBe(13);
    expect(gridSize(1440, 3000)).toEqual({ cols: 111, rows: 231 });
    expect(gridSize(13, 13)).toEqual({ cols: 1, rows: 1 });
    expect(gridSize(14, 1)).toEqual({ cols: 2, rows: 1 });
    expect(gridSize(0, 0)).toEqual({ cols: 0, rows: 0 });
  });
});

describe("canvasScale", () => {
  it("is the pixel ratio, at most 1.5, on a page that fits", () => {
    expect(MAX_RESOLUTION).toBe(1.5);
    expect(canvasScale(1440, 2000, 1)).toBe(1);
    expect(canvasScale(1440, 1000, 2)).toBe(1.5);
    expect(canvasScale(1440, 1000, 3)).toBe(1.5);
    expect(canvasScale(1440, 1000, 0)).toBe(1);
  });
  it("lowers the resolution so the canvas has at most about 8 million pixels, whatever the page", () => {
    for (const [w, h, r] of [[1440, 4200, 2], [1920, 6000, 2], [390, 12000, 3], [1440, 30000, 2]] as const) {
      const s = canvasScale(w, h, r);
      expect(s).toBeLessThanOrEqual(1.5);
      expect(Math.round(w * s) * Math.round(h * s)).toBeLessThanOrEqual(MAX_PIXELS * 1.001);
    }
  });
  it("never asks for less than a tiny positive resolution on a huge page", () => {
    expect(canvasScale(1440, 1_000_000, 2)).toBeGreaterThan(0);
  });
});

describe("cellOf", () => {
  it("finds the cell of a point and keeps it inside the grid", () => {
    expect(cellOf(0, 0, 10, 10)).toEqual({ cx: 0, cy: 0 });
    expect(cellOf(26, 39, 10, 10)).toEqual({ cx: 2, cy: 3 });
    expect(cellOf(-50, 9999, 10, 10)).toEqual({ cx: 0, cy: 9 });
    expect(cellOf(9999, -3, 10, 10)).toEqual({ cx: 9, cy: 0 });
  });
});

describe("cellBlocked", () => {
  const logo = grow({ l: 100, t: 50, r: 300, b: 120 }, 8);
  it("blocks the cells that touch the logo's box and its margin", () => {
    expect(cellBlocked(10, 5, [logo])).toBe(true);
    expect(cellBlocked(7, 4, [logo])).toBe(true); // x 91..104 reaches 92, the box's left edge with margin
  });
  it("leaves the cells outside it", () => {
    expect(cellBlocked(0, 0, [logo])).toBe(false);
    expect(cellBlocked(30, 5, [logo])).toBe(false);
    expect(cellBlocked(10, 20, [logo])).toBe(false);
  });
  it("blocks nothing with no boxes", () => {
    expect(cellBlocked(10, 5, [])).toBe(false);
  });
});

describe("rowRange", () => {
  it("covers the band and the margin, inside the grid", () => {
    expect(rowRange(1000, 900, 0, 500)).toEqual({ first: 76, last: 146 });
    expect(rowRange(1000, 900, DRAW_MARGIN, 500)).toEqual({ first: 56, last: 166 });
  });
  it("is kept inside the grid at the top and at the bottom", () => {
    expect(rowRange(0, 900, DRAW_MARGIN, 500).first).toBe(0);
    expect(rowRange(5000, 900, DRAW_MARGIN, 100)).toEqual({ first: 99, last: 99 });
  });
  it("is empty for no rows", () => {
    expect(rowRange(0, 900, 0, 0).last).toBeLessThan(rowRange(0, 900, 0, 0).first);
  });
});

describe("cellCovered", () => {
  const column = [{ l: 200, t: 100, r: 700, b: 900 }];
  it("is true for a cell wholly inside an opaque box", () => {
    expect(cellCovered(20, 10, column)).toBe(true); // x 260..273, y 130..143
  });
  it("is false for a cell that sticks out of it, even by a little", () => {
    expect(cellCovered(15, 10, column)).toBe(false); // x 195
    expect(cellCovered(53, 10, column)).toBe(false); // x 689..702
    expect(cellCovered(20, 7, column)).toBe(false); // y 91
  });
  it("is false with no boxes", () => {
    expect(cellCovered(20, 10, [])).toBe(false);
  });
});

describe("stillAreas", () => {
  it("puts the heaps in the side gutters, inside the first screen", () => {
    const [left, right] = stillAreas(220, 1220, 1440, 900, 111, 200);
    expect(left.c0).toBeGreaterThanOrEqual(1);
    expect(left.c1 * 13 + 13).toBeLessThanOrEqual(220);
    expect(right.c0 * 13).toBeGreaterThanOrEqual(1220);
    expect(right.c1).toBeLessThanOrEqual(109);
    expect(left.r1 * 13).toBeLessThan(900);
    expect(left.r0).toBeGreaterThan(0);
  });
  it("falls back to the first screen when the gutters hold no cell", () => {
    const areas = stillAreas(16, 374, 390, 844, 30, 250);
    expect(areas).toHaveLength(1);
    expect(areas[0].c0).toBe(0);
    expect(areas[0].c1).toBe(29);
  });
});

describe("wanderShare", () => {
  it("stays inside the middle of the visible page", () => {
    for (let now = 0; now < 600000; now += 997) {
      const { x, y } = wanderShare(now);
      expect(x).toBeGreaterThanOrEqual(0.1);
      expect(x).toBeLessThanOrEqual(0.9);
      expect(y).toBeGreaterThanOrEqual(0.12);
      expect(y).toBeLessThanOrEqual(0.88);
    }
  });
});

describe("revealEase", () => {
  it("runs from 0 to 1 and is steady between", () => {
    expect(revealEase(0)).toBe(0);
    expect(revealEase(1)).toBe(1);
    expect(revealEase(-1)).toBe(0);
    expect(revealEase(2)).toBe(1);
    expect(revealEase(0.5)).toBeCloseTo(0.5, 3);
    let last = 0;
    for (let t = 0; t <= 1; t += 0.02) {
      const e = revealEase(t);
      expect(e).toBeGreaterThanOrEqual(last - 1e-9);
      last = e;
    }
  });
  it("is slow at the ends", () => {
    expect(revealEase(0.1)).toBeLessThan(0.1);
    expect(revealEase(0.9)).toBeGreaterThan(0.9);
  });
});
