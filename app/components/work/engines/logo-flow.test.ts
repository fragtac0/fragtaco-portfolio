import { describe, expect, it } from "vitest";
import { RAMP } from "./logo-chars";
import {
  EDGE_BAND,
  FLOW_CYCLE_MS,
  FLOW_EASE_MS,
  FLOW_SEED,
  LOOSE_FIRST,
  LOOSE_LAST,
  MAX_TAKEN,
  cappedThreshold,
  edgeFade,
  fillField,
  flowAt,
  flowEase,
  flowPatches,
  flowThreshold,
  looseAround,
  looseBlank,
  looseGlyph,
} from "./logo-flow";

const COLS = 176;
const ROWS = 23;

describe("flowAt", () => {
  it("is 0 to 1 everywhere, in the logo and in the margin round it", () => {
    for (let t = 0; t < 120000; t += 7300) {
      for (let j = -3; j < ROWS + 3; j += 2) {
        for (let i = -6; i < COLS + 6; i += 7) {
          const v = flowAt(i, j, t, COLS, ROWS);
          expect(v).toBeGreaterThanOrEqual(0);
          expect(v).toBeLessThanOrEqual(1);
        }
      }
    }
  });

  it("is the same for the same seed and time, and another seed makes another field", () => {
    expect(flowAt(40, 10, 5000, COLS, ROWS)).toBe(flowAt(40, 10, 5000, COLS, ROWS));
    expect(flowAt(40, 10, 5000, COLS, ROWS, FLOW_SEED)).toBe(flowAt(40, 10, 5000, COLS, ROWS));
    let differ = 0;
    for (let i = 0; i < COLS; i += 5) if (flowAt(i, 10, 5000, COLS, ROWS, 99) !== flowAt(i, 10, 5000, COLS, ROWS)) differ++;
    expect(differ).toBeGreaterThan(10);
  });

  it("is continuous in time: a small step changes no cell by much", () => {
    let worst = 0;
    for (let t = 0; t < 60000; t += 997) {
      for (let j = 0; j < ROWS; j += 3) {
        for (let i = 0; i < COLS; i += 5) worst = Math.max(worst, Math.abs(flowAt(i, j, t + 10, COLS, ROWS) - flowAt(i, j, t, COLS, ROWS)));
      }
    }
    expect(worst).toBeLessThan(0.007); // at most about half a cell of an edge in a tick
  });

  it("is continuous in space: neighbouring cells differ by little", () => {
    let worst = 0;
    for (let t = 0; t < 60000; t += 4999) {
      for (let j = 0; j < ROWS; j++) {
        for (let i = 0; i < COLS - 1; i++) worst = Math.max(worst, Math.abs(flowAt(i + 1, j, t, COLS, ROWS) - flowAt(i, j, t, COLS, ROWS)));
      }
    }
    expect(worst).toBeLessThan(0.1);
  });

  it("drifts slowly: an edge crosses a cell in roughly 150 to 250 ms where it is steep", () => {
    // the contour of the field at the threshold, followed over 100 ms: how many cells it moves (the threshold's own breathing counts)
    const moved: number[] = [];
    for (let t = 4000; t < 120000; t += 523) {
      const th = flowThreshold(t);
      const th2 = flowThreshold(t + 100);
      for (let j = 0; j < ROWS; j += 2) {
        for (let i = 0; i < COLS - 1; i++) {
          const a = flowAt(i, j, t, COLS, ROWS);
          const slope = Math.abs(flowAt(i + 1, j, t, COLS, ROWS) - a);
          if (Math.abs(a - th) > 0.03 || slope < 0.02) continue;
          moved.push(Math.abs(flowAt(i, j, t + 100, COLS, ROWS) - th2 - (a - th)) / slope);
        }
      }
    }
    moved.sort((x, y) => x - y);
    expect(moved.length).toBeGreaterThan(1000);
    const median = moved[Math.floor(moved.length / 2)];
    // 0.4 to 0.67 cells in 100 ms is a cell in 150 to 250 ms; allow a little either way
    expect(median).toBeGreaterThan(0.3);
    expect(median).toBeLessThan(0.7);
    expect(moved[Math.floor(moved.length * 0.99)]).toBeLessThan(2.5);
  });

  it("is made of five patches, each large: a quarter to a third of the logo's width where taken", () => {
    expect(flowPatches()).toHaveLength(5);
    for (const p of flowPatches()) {
      expect(p.sx).toBeGreaterThanOrEqual(0.08);
      expect(p.sx).toBeLessThanOrEqual(0.11);
    }
  });

  it("fillField gives what flowAt gives, cell by cell", () => {
    const mc = 6;
    const mr = 3;
    const cols = COLS + 2 * mc;
    const rows = ROWS + 2 * mr;
    const out = new Float32Array(cols * rows);
    fillField(out, flowPatches(), 12345, cols, rows, mc, mr, COLS, ROWS);
    for (const [I, J] of [[0, 0], [10, 5], [100, 14], [cols - 1, rows - 1], [60, 3]]) {
      expect(out[J * cols + I]).toBeCloseTo(flowAt(I - mc, J - mr, 12345, COLS, ROWS), 5);
    }
  });
});

describe("flowThreshold", () => {
  it("swings over a cycle of about 12 seconds between a high calm threshold and a lower peak", () => {
    expect(FLOW_CYCLE_MS).toBe(12000);
    let lo = 1;
    let hi = 0;
    for (let t = 0; t < 2 * FLOW_CYCLE_MS; t += 100) {
      const th = flowThreshold(t);
      lo = Math.min(lo, th);
      hi = Math.max(hi, th);
    }
    expect(hi).toBeCloseTo(0.78, 2);
    expect(lo).toBeGreaterThan(0.5);
    expect(lo).toBeLessThan(0.62);
    // calm at the start of the cycle, the peak half way through
    expect(flowThreshold(0)).toBeGreaterThan(flowThreshold(FLOW_CYCLE_MS / 2));
  });

  it("is continuous in time", () => {
    let worst = 0;
    for (let t = 0; t < 90000; t += 10) worst = Math.max(worst, Math.abs(flowThreshold(t + 10) - flowThreshold(t)));
    expect(worst).toBeLessThan(0.002);
  });

  it("is 1 (nothing taken) with no ease, and eases in over about a second", () => {
    expect(flowThreshold(6000, 0)).toBe(1);
    expect(flowEase(0)).toBe(0);
    expect(flowEase(FLOW_EASE_MS)).toBe(1);
    expect(flowEase(FLOW_EASE_MS * 5)).toBe(1);
    expect(FLOW_EASE_MS).toBeGreaterThanOrEqual(900);
    expect(FLOW_EASE_MS).toBeLessThanOrEqual(1300);
    let last = 0;
    for (let t = 0; t <= FLOW_EASE_MS; t += 20) {
      const e = flowEase(t);
      expect(e).toBeGreaterThanOrEqual(last);
      last = e;
    }
    // while it eases in, the threshold comes down smoothly from 1
    expect(flowThreshold(6000, 0.5)).toBeCloseTo(1 - (1 - flowThreshold(6000)) * 0.5, 10);
  });
});

describe("cappedThreshold", () => {
  const field = Float32Array.from({ length: 1000 }, (_, k) => k / 1000);
  const all = new Uint8Array(1000).fill(1);

  it("leaves the threshold alone when no more than the cap is over it", () => {
    expect(cappedThreshold(field, all, 0.5, 0.64)).toBe(0.5);
    expect(cappedThreshold(field, all, 0.36, 0.64)).toBe(0.36);
  });

  it("raises it so that no more than the cap is over it", () => {
    for (const th of [0.3, 0.1, 0]) {
      const capped = cappedThreshold(field, all, th, 0.64);
      const over = field.filter((v) => v > capped).length;
      expect(over / 1000).toBeLessThanOrEqual(0.64);
      expect(over / 1000).toBeGreaterThan(0.6);
    }
  });

  it("counts only the cells of the mask", () => {
    const half = new Uint8Array(1000);
    for (let k = 0; k < 500; k++) half[k] = 1; // the cells whose field is below 0.5
    expect(cappedThreshold(field, half, 0.1, 0.64)).toBeGreaterThan(0.1);
    expect(cappedThreshold(field, half, 0.45, 0.64)).toBe(0.45);
    expect(MAX_TAKEN).toBeLessThanOrEqual(0.66);
  });
});

describe("the loose characters", () => {
  it("are from the light end of the ramp only: . : - = +", () => {
    expect(RAMP.slice(LOOSE_FIRST, LOOSE_LAST + 1)).toBe(".:-=+");
    for (let step = 0; step < 400; step++) {
      for (let k = 0; k < 40; k++) {
        const g = looseGlyph(k, k * 3 + 1, step);
        expect(g).toBeGreaterThanOrEqual(LOOSE_FIRST);
        expect(g).toBeLessThanOrEqual(LOOSE_LAST);
      }
    }
  });

  it("are chosen the same way every time", () => {
    for (let step = 0; step < 50; step++) expect(looseGlyph(7, 9, step)).toBe(looseGlyph(7, 9, step));
  });

  it("hold a glyph for three or four ticks at a time, and use all five over time", () => {
    const seen = new Set<number>();
    for (let k = 0; k < 30; k++) {
      let run = 1;
      let last = looseGlyph(k, 5, 0);
      const runs: number[] = [];
      for (let step = 1; step < 300; step++) {
        const g = looseGlyph(k, 5, step);
        seen.add(g);
        if (g === last) run++;
        else {
          runs.push(run);
          run = 1;
          last = g;
        }
      }
      // a run may be longer when the next glyph chosen is the same; the first one is cut short by the start
      for (const r of runs.slice(1)) expect(r).toBeGreaterThanOrEqual(3);
    }
    expect(seen.size).toBe(5);
  });

  it("are staggered: the cells do not all change on the same tick", () => {
    const changing = (step: number) => {
      let n = 0;
      for (let k = 0; k < 200; k++) if (looseGlyph(k, 2, step) !== looseGlyph(k, 2, step - 1)) n++;
      return n;
    };
    for (let step = 10; step < 30; step++) expect(changing(step)).toBeLessThan(120);
  });

  it("leave about a third of the taken cells of the logo blank, and about a third of the cells round it", () => {
    let blank = 0;
    let around = 0;
    const n = 6000;
    for (let k = 0; k < n; k++) {
      if (looseBlank(k % 100, Math.floor(k / 100))) blank++;
      if (looseAround(k % 100, Math.floor(k / 100))) around++;
    }
    expect(blank / n).toBeGreaterThan(0.28);
    expect(blank / n).toBeLessThan(0.39);
    expect(around / n).toBeGreaterThan(0.28);
    expect(around / n).toBeLessThan(0.39);
  });
});

describe("edgeFade", () => {
  it("is 0 at the outer edge, half a cell in, and 1 from two cells in, from every side", () => {
    const cols = 30;
    const rows = 12;
    expect(edgeFade(0, 5, cols, rows)).toBe(0);
    expect(edgeFade(cols - 1, 5, cols, rows)).toBe(0);
    expect(edgeFade(5, 0, cols, rows)).toBe(0);
    expect(edgeFade(5, rows - 1, cols, rows)).toBe(0);
    expect(edgeFade(1, 5, cols, rows)).toBe(0.5);
    expect(edgeFade(5, rows - 2, cols, rows)).toBe(0.5);
    expect(edgeFade(2, 5, cols, rows)).toBe(1);
    expect(edgeFade(15, 6, cols, rows)).toBe(1);
  });
});

describe("the edge band", () => {
  it("is two or three cells wide where a patch is steep", () => {
    // at the threshold's calm and peak, the field's rise over EDGE_BAND takes 1.5 to 4 cells where it crosses
    const widths: number[] = [];
    for (let t = 6000; t < 60000; t += 3000) {
      for (let i = 0; i < COLS - 1; i++) {
        const a = flowAt(i, 10, t, COLS, ROWS);
        const b = flowAt(i + 1, 10, t, COLS, ROWS);
        const slope = b - a;
        if (Math.abs(slope) > 0.015 && a > 0.3 && a < 0.8) widths.push(EDGE_BAND / Math.abs(slope));
      }
    }
    widths.sort((x, y) => x - y);
    const median = widths[Math.floor(widths.length / 2)];
    expect(median).toBeGreaterThan(1.5);
    expect(median).toBeLessThan(4.5);
  });
});
