import { describe, expect, it } from "vitest";
import {
  FLOW_EASE_MS,
  FLOW_SEED,
  FLOW_THRESHOLD,
  MAX_TAKEN,
  PATCH_COUNT,
  cappedThreshold,
  fillField,
  flowAt,
  flowEase,
  flowPatches,
  flowThreshold,
  flicker,
  patchesAt,
} from "./logo-flow";

const COLS = 176;
const ROWS = 23;
const ASPECT = 296 / 1228;
const TWO_MINUTES = 120000;

describe("the patches", () => {
  it("are ten, and seven to ten are on the logo at every moment (a patch fades out now and then, in turn)", () => {
    const patches = flowPatches();
    expect(patches).toHaveLength(PATCH_COUNT);
    expect(PATCH_COUNT).toBe(10);
    const counts = new Set<number>();
    for (let t = 0; t <= TWO_MINUTES; t += 83) {
      const visible = patchesAt(patches, t).filter((p) => p.diameter >= 0.03).length;
      expect(visible).toBeGreaterThanOrEqual(7);
      expect(visible).toBeLessThanOrEqual(10);
      counts.add(visible);
    }
    // all of them at some moments, and one faded out at others
    expect(counts.has(10)).toBe(true);
    expect(counts.has(9)).toBe(true);
  });

  it("are small: 4.5 to 7.5% of the logo's width at full strength, and never wider, or taller than the logo", () => {
    const patches = flowPatches();
    let widest = 0;
    let tallest = 0;
    let full = 0;
    for (let t = 0; t <= TWO_MINUTES; t += 97) {
      for (const p of patchesAt(patches, t)) {
        widest = Math.max(widest, p.diameter);
        const dy = p.amp > FLOW_THRESHOLD ? 2 * p.sy * Math.sqrt(2 * Math.log(p.amp / FLOW_THRESHOLD)) : 0;
        tallest = Math.max(tallest, dy);
        if (p.amp > 0.999) {
          full++;
          expect(p.diameter).toBeGreaterThanOrEqual(0.045);
          expect(p.diameter).toBeLessThanOrEqual(0.075);
        }
      }
    }
    expect(full).toBeGreaterThan(5000);
    expect(widest).toBeLessThanOrEqual(0.075);
    expect(tallest).toBeLessThan(ASPECT);
  });

  it("are spread over the whole logo, not bunched", () => {
    const patches = flowPatches();
    const columns = new Set<number>();
    const rows = new Set<number>();
    for (let t = 0; t <= TWO_MINUTES; t += 1000) {
      for (const p of patchesAt(patches, t)) {
        if (p.amp < 0.9) continue;
        columns.add(Math.floor(p.cx * 10));
        rows.add(Math.floor((p.cy / ASPECT) * 4));
      }
    }
    expect(columns.size).toBeGreaterThanOrEqual(9);
    expect(rows.size).toBeGreaterThanOrEqual(4);
  });

  it("merge where they meet: two patches that come together are one connected area with no seam", () => {
    const patches = flowPatches();
    let pairs = 0;
    for (let t = 0; t <= 10 * TWO_MINUTES && pairs < 40; t += 1000) {
      const now = patchesAt(patches, t);
      for (let a = 0; a < now.length; a++) {
        for (let b = a + 1; b < now.length; b++) {
          const p = now[a];
          const q = now[b];
          if (p.amp < 0.99 || q.amp < 0.99) continue;
          const sx = (p.sx + q.sx) / 2;
          const sy = (p.sy + q.sy) / 2;
          const near = Math.hypot((p.cx - q.cx) / sx, (p.cy - q.cy) / sy);
          if (near > 2 || near < 0.5) continue;
          pairs++;
          // the field along the line between the two centres never falls below the threshold: one area, not two with a seam
          for (let n = 0; n <= 20; n++) {
            const x = p.cx + ((q.cx - p.cx) * n) / 20;
            const y = p.cy + ((q.cy - p.cy) * n) / 20;
            const col = Math.min(COLS - 1, Math.max(0, Math.floor(x * COLS)));
            const row = Math.min(ROWS - 1, Math.max(0, Math.floor((y / ASPECT) * ROWS)));
            expect(flowAt(col, row, t, COLS, ROWS)).toBeGreaterThan(FLOW_THRESHOLD - 0.06);
          }
        }
      }
    }
    expect(pairs).toBeGreaterThan(5);
  });

  it("stay on the logo and drift slowly across it, changing shape a little", () => {
    const patches = flowPatches();
    let minX = 1;
    let maxX = 0;
    let fastest = 0;
    const widths = new Set<number>();
    for (let t = 0; t <= TWO_MINUTES; t += 100) {
      const now = patchesAt(patches, t);
      const next = patchesAt(patches, t + 100);
      now.forEach((p, k) => {
        if (p.amp > 0.5) {
          minX = Math.min(minX, p.cx);
          maxX = Math.max(maxX, p.cx);
          if (next[k].amp > 0.5) fastest = Math.max(fastest, Math.abs(next[k].cx - p.cx));
        }
        if (k === 0) widths.add(Math.round(p.sx * 1e4));
      });
    }
    expect(minX).toBeGreaterThan(0);
    expect(maxX).toBeLessThan(1);
    // a cell is 1/176 of the width: a patch crosses one in about a quarter of a second or slower
    expect(fastest).toBeLessThan(0.0057 * 0.8);
    expect(widths.size).toBeGreaterThan(20);
  });

  it("move to a new place only while they cannot be seen", () => {
    const patches = flowPatches();
    for (let t = 0; t <= TWO_MINUTES; t += 50) {
      const a = patchesAt(patches, t);
      const b = patchesAt(patches, t + 50);
      a.forEach((p, k) => {
        if (Math.hypot(b[k].cx - p.cx, b[k].cy - p.cy) > 0.02) {
          // a jump: both ends are faded right out
          expect(p.amp).toBeLessThan(0.05);
          expect(b[k].amp).toBeLessThan(0.05);
        }
      });
    }
  });
});

describe("flowAt", () => {
  it("is 0 to 1 over the logo's grid", () => {
    for (let t = 0; t < TWO_MINUTES; t += 7300) {
      for (let j = 0; j < ROWS; j += 2) {
        for (let i = 0; i < COLS; i += 7) {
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
    for (let i = 0; i < COLS; i += 3) if (flowAt(i, 10, 5000, COLS, ROWS, 99) !== flowAt(i, 10, 5000, COLS, ROWS)) differ++;
    expect(differ).toBeGreaterThan(5);
  });

  it("is continuous in time: a small step changes no cell by much", () => {
    let worst = 0;
    for (let t = 0; t < TWO_MINUTES; t += 997) {
      for (let j = 0; j < ROWS; j += 3) {
        for (let i = 0; i < COLS; i += 3) worst = Math.max(worst, Math.abs(flowAt(i, j, t + 10, COLS, ROWS) - flowAt(i, j, t, COLS, ROWS)));
      }
    }
    expect(worst).toBeLessThan(0.01);
  });

  it("is continuous in space: neighbouring cells differ by little", () => {
    let worst = 0;
    for (let t = 0; t < 60000; t += 4999) {
      for (let j = 0; j < ROWS; j++) {
        for (let i = 0; i < COLS - 1; i++) worst = Math.max(worst, Math.abs(flowAt(i + 1, j, t, COLS, ROWS) - flowAt(i, j, t, COLS, ROWS)));
      }
    }
    expect(worst).toBeLessThan(0.2);
  });

  it("fillField gives what flowAt gives, cell by cell", () => {
    const out = new Float32Array(COLS * ROWS);
    fillField(out, flowPatches(), 12345, COLS, ROWS);
    for (const [i, j] of [[0, 0], [10, 5], [100, 14], [COLS - 1, ROWS - 1], [60, 3]]) {
      expect(out[j * COLS + i]).toBeCloseTo(flowAt(i, j, 12345, COLS, ROWS), 5);
    }
  });
});

describe("flowThreshold", () => {
  it("is the same at every moment (no cycle) once eased in, and 1, where nothing is taken, before", () => {
    expect(flowThreshold()).toBe(FLOW_THRESHOLD);
    expect(flowThreshold(1)).toBe(FLOW_THRESHOLD);
    expect(flowThreshold(0)).toBe(1);
  });

  it("eases in over about a second, smoothly", () => {
    expect(flowEase(0)).toBe(0);
    expect(flowEase(FLOW_EASE_MS)).toBe(1);
    expect(flowEase(FLOW_EASE_MS * 5)).toBe(1);
    expect(FLOW_EASE_MS).toBeGreaterThanOrEqual(900);
    expect(FLOW_EASE_MS).toBeLessThanOrEqual(1300);
    let last = 0;
    for (let t = 0; t <= FLOW_EASE_MS; t += 20) {
      const e = flowEase(t);
      expect(e).toBeGreaterThanOrEqual(last);
      expect(e - last).toBeLessThan(0.08);
      last = e;
    }
    expect(flowThreshold(0.5)).toBeCloseTo(1 - (1 - FLOW_THRESHOLD) * 0.5, 10);
  });
});

describe("cappedThreshold", () => {
  const field = Float32Array.from({ length: 1000 }, (_, k) => k / 1000);
  const all = new Uint8Array(1000).fill(1);

  it("keeps 30% as the cap", () => {
    expect(MAX_TAKEN).toBe(0.3);
  });

  it("leaves the threshold alone when no more than the cap is over it", () => {
    expect(cappedThreshold(field, all, 0.8)).toBe(0.8);
    expect(cappedThreshold(field, all, 0.7)).toBe(0.7);
  });

  it("raises it so that no more than the cap is over it", () => {
    for (const th of [0.5, 0.1, 0]) {
      const capped = cappedThreshold(field, all, th);
      const over = field.filter((v) => v > capped).length;
      expect(over / 1000).toBeLessThanOrEqual(MAX_TAKEN);
      expect(over / 1000).toBeGreaterThan(0.25);
    }
  });

  it("counts only the cells of the mask", () => {
    const half = new Uint8Array(1000);
    for (let k = 0; k < 500; k++) half[k] = 1; // the cells whose field is below 0.5
    expect(cappedThreshold(field, half, 0.3)).toBeGreaterThan(0.3);
    expect(cappedThreshold(field, half, 0.4)).toBe(0.4);
  });
});

describe("flicker", () => {
  it("moves about one orange cell in eight a step along the ramp at any time, and never off it", () => {
    let moved = 0;
    let total = 0;
    for (let step = 0; step < 200; step++) {
      for (let k = 0; k < 200; k++) {
        const idx = 1 + (k % 9);
        const d = flicker(k, k * 3 + 1, step, idx);
        total++;
        if (d !== 0) {
          moved++;
          expect(Math.abs(d)).toBe(1);
          expect(idx + d).toBeGreaterThanOrEqual(1);
          expect(idx + d).toBeLessThanOrEqual(9);
        }
      }
    }
    expect(moved / total).toBeGreaterThan(0.09);
    expect(moved / total).toBeLessThan(0.16);
  });

  it("is the same every time, holds for one or two ticks, and is staggered across the cells", () => {
    let one = 0;
    let two = 0;
    let short = 0;
    let runs = 0;
    for (let k = 0; k < 400; k++) {
      let run = 0;
      for (let step = 0; step < 300; step++) {
        expect(flicker(k, 2, step, 5)).toBe(flicker(k, 2, step, 5));
        if (flicker(k, 2, step, 5) !== 0) run++;
        else if (run) {
          if (run === 1) one++;
          if (run === 2) two++;
          expect(run).toBeLessThanOrEqual(10); // two flickers in a row now and then
          if (run <= 2) short++;
          runs++;
          run = 0;
        }
      }
    }
    expect(one).toBeGreaterThan(0);
    expect(two).toBeGreaterThan(0);
    expect(short / runs).toBeGreaterThan(0.8);
    const changing = (step: number) => {
      let n = 0;
      for (let k = 0; k < 400; k++) if (flicker(k, 2, step, 5) !== flicker(k, 2, step - 1, 5)) n++;
      return n;
    };
    for (let step = 10; step < 30; step++) expect(changing(step)).toBeLessThan(150);
  });
});
