import { describe, expect, it } from "vitest";
import { RAMP } from "./engines/logo-chars";
import { REVEAL_WIDTH, bandX, hash, holdIndex, logoCells, logoMetrics, revealFront, revealGlyph, updateHold } from "./logo-frame";

describe("logoMetrics", () => {
  it("makes cells about 5 by 9 pixels at the widest logo", () => {
    const m = logoMetrics(820, 198);
    expect(m.cw).toBeCloseTo(4.66, 1);
    expect(m.ch).toBeCloseTo(8.39, 1);
    expect(m.cols).toBe(176);
    expect(m.rows).toBe(23);
  });
  it("never makes a cell narrower than 3 pixels", () => {
    const m = logoMetrics(280, 67);
    expect(m.cw).toBe(3);
    expect(m.cols).toBe(93);
  });
  it("centres the grid in the canvas", () => {
    const m = logoMetrics(280, 67);
    expect(m.ox).toBeCloseTo((280 - m.cols * m.cw) / 2, 6);
    expect(m.oy).toBeCloseTo((67 - m.rows * m.ch) / 2, 6);
  });
  it("copes with no size", () => {
    const m = logoMetrics(0, 0);
    expect(m.cols).toBe(0);
    expect(m.rows).toBe(0);
  });
});

describe("hash", () => {
  it("is the same for the same cell and step, and varies", () => {
    expect(hash(3, 4, 5)).toBe(hash(3, 4, 5));
    expect(hash(3, 4, 5)).not.toBe(hash(4, 3, 5));
    expect(hash(3, 4, 5)).toBeGreaterThanOrEqual(0);
  });
});

describe("logoCells", () => {
  const cols = 10;
  const coverage = new Float32Array(cols * 2);
  coverage[0] = 0.07; // faint, in the left share
  coverage[9] = 0.07; // faint, in the right part
  coverage[5] = 1;
  const { idx, alpha } = logoCells(coverage, cols);

  it("puts an empty cell at 0 and a full one at the heaviest mark", () => {
    expect(idx[1]).toBe(0);
    expect(alpha[1]).toBe(0);
    expect(RAMP.charAt(idx[5])).toBe("@");
    expect(alpha[5]).toBeGreaterThan(0.9);
  });
  it("lifts the faint cells of the left 42% to 0.7 and not the others", () => {
    expect(alpha[0]).toBeCloseTo(0.7, 5);
    expect(alpha[9]).toBeLessThan(0.7);
    expect(alpha[9]).toBeGreaterThan(0);
  });
  it("lifts the second row's left cells the same way", () => {
    const more = new Float32Array(cols * 2);
    more[cols + 1] = 0.07;
    expect(logoCells(more, cols).alpha[cols + 1]).toBeCloseTo(0.7, 5);
  });
});

describe("bandX", () => {
  it("crosses the logo in the first 1.5 seconds of every 9 and is away the rest", () => {
    expect(bandX(0, 800)).toBe(-60);
    expect(bandX(1500, 800)).toBe(860);
    expect(bandX(750, 800)).toBe(400);
    expect(bandX(1501, 800)).toBe(-1e9);
    expect(bandX(8999, 800)).toBe(-1e9);
    expect(bandX(9000, 800)).toBe(-60);
  });
});

describe("holdIndex", () => {
  it("leaves a blank cell blank", () => {
    expect(holdIndex(0, 1, 1, 7, 10, 10, false)).toBe(0);
  });
  it("is the rest position under reduced motion, whatever the band and the step", () => {
    for (let step = 0; step < 300; step++) expect(holdIndex(5, 2, 3, step, 10, 10, true)).toBe(5);
  });
  it("stays on the ramp and within one step of rest, two with the band", () => {
    for (let step = 0; step < 500; step++) {
      for (const rest of [1, 5, 9]) {
        const idx = holdIndex(rest, 4, 6, step, 100, 100, false);
        expect(idx).toBeGreaterThanOrEqual(1);
        expect(idx).toBeLessThanOrEqual(9);
        expect(Math.abs(idx - rest)).toBeLessThanOrEqual(2);
      }
    }
  });
  it("brightens one step in the band and not outside it", () => {
    // find a step where the cell does not shimmer on its own
    let step = 0;
    while (hash(4, 6, step) % 100 === 0) step++;
    expect(holdIndex(5, 4, 6, step, 100, 120, false)).toBe(6);
    expect(holdIndex(5, 4, 6, step, 100, 131, false)).toBe(5);
  });
  it("shimmers about one cell in a hundred", () => {
    let moved = 0;
    const n = 20000;
    for (let k = 0; k < n; k++) if (holdIndex(5, k % 100, (k / 100) | 0, 3, 10, -1e9, false) !== 5) moved++;
    expect(moved / n).toBeGreaterThan(0.005);
    expect(moved / n).toBeLessThan(0.02);
  });
});

describe("revealFront", () => {
  it("starts off the left edge and ends past the right", () => {
    expect(revealFront(0, 800)).toBe(0);
    expect(revealFront(1, 800)).toBe(800 + REVEAL_WIDTH);
  });
});

describe("revealGlyph", () => {
  it("shows nothing for a logo cell the front has not reached", () => {
    expect(revealGlyph(1, 9, 0.95, 4, 4, 100, 100)).toBeNull();
    expect(revealGlyph(1, 9, 0.95, 4, 4, 100, 50)).toBeNull();
  });
  it("climbs the ramp as the front crosses a logo cell, ending at its own character", () => {
    const idxAt = (front: number) => {
      const g = revealGlyph(1, 9, 0.95, 4, 4, 100, front);
      return g ? RAMP.indexOf(g.ch) : 0;
    };
    let last = 0;
    for (let f = 100; f <= 100 + REVEAL_WIDTH; f += 5) {
      const now = idxAt(f);
      expect(now).toBeGreaterThanOrEqual(last);
      last = now;
    }
    expect(RAMP.charAt(last)).toBe("@");
  });
  it("keeps the logo cell's own brightness", () => {
    const g = revealGlyph(1, 9, 0.95, 4, 4, 100, 100 + REVEAL_WIDTH);
    expect(g?.alpha).toBe(0.95);
  });
  it("flashes a faint dot just behind the front on cells outside the logo", () => {
    const g = revealGlyph(0, 0, 0, 4, 4, 100, 120);
    expect(g).not.toBeNull();
    expect([".", ":"]).toContain(g?.ch);
    expect(g?.alpha).toBe(0.14);
    expect(revealGlyph(0, 0, 0, 4, 4, 100, 99)).toBeNull();
    expect(revealGlyph(0, 0, 0, 4, 4, 100, 141)).toBeNull();
  });
});

describe("updateHold", () => {
  const cols = 6;
  const rows = 4;
  const coverage = new Float32Array(cols * rows).fill(0.6);
  coverage[0] = 0; // one blank cell
  const cells = logoCells(coverage, cols);
  const cw = 10;
  const rest = () => Uint8Array.from(cells.idx);
  // a step on which none of these cells shimmers on its own
  let quiet = 0;
  const shimmers = (step: number) => cells.idx.some((_, k) => hash(k % cols, Math.floor(k / cols), step) % 100 === 0);
  while (shimmers(quiet)) quiet++;

  it("lists nothing, so nothing is drawn, when the band is away and no cell shimmers", () => {
    const shown = rest();
    expect(updateHold(cells, shown, cols, cw, 0, quiet, -1e9, false)).toEqual([]);
    expect(Array.from(shown)).toEqual(Array.from(cells.idx));
  });

  it("lists nothing under reduced motion at any step", () => {
    const shown = rest();
    for (let step = 0; step < 300; step++) expect(updateHold(cells, shown, cols, cw, 0, step, 30, true)).toEqual([]);
  });

  it("lists only the cells in the band, one step brighter, and never the blank cell", () => {
    const shown = rest();
    // the band over x = 25: cells whose centre (5, 15, 25, 35, 45, 55) is within 30
    const changed = updateHold(cells, shown, cols, cw, 0, quiet, 25, false);
    expect(changed.length).toBeGreaterThan(0);
    expect(changed).not.toContain(0);
    for (const k of changed) {
      const i = k % cols;
      expect(Math.abs((i + 0.5) * cw - 25)).toBeLessThan(30);
      expect(shown[k]).toBe(cells.idx[k] + 1);
    }
    // the cells at x = 55 are outside
    expect(changed.every((k) => k % cols < 5)).toBe(true);
  });

  it("brings the cells back to rest, and lists them, once the band has gone", () => {
    const shown = rest();
    const inBand = updateHold(cells, shown, cols, cw, 0, quiet, 25, false);
    const back = updateHold(cells, shown, cols, cw, 0, quiet, -1e9, false);
    expect(back.sort()).toEqual([...inBand].sort());
    expect(Array.from(shown)).toEqual(Array.from(cells.idx));
  });

  it("does not list a cell twice in a row for the same band", () => {
    const shown = rest();
    updateHold(cells, shown, cols, cw, 0, quiet, 25, false);
    expect(updateHold(cells, shown, cols, cw, 0, quiet, 25, false)).toEqual([]);
  });

  it("copes with no columns", () => {
    expect(updateHold(cells, rest(), 0, cw, 0, 0, 0, false)).toEqual([]);
  });
});
