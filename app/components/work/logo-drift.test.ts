import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { EDGE_BAND, FLOW_EASE_MS, LOOSE_LAST, MAX_TAKEN, flowEase } from "./engines/logo-flow";
import { sampleCoverage } from "./engines/logo-chars";
import { ALPHA_STEPS, driftStep, makeDriftGrid, restState, type DriftGrid, type DriftState } from "./logo-drift";
import { holdIndex, logoCells, logoMetrics } from "./logo-frame";

const TICK_MS = 1000 / 12;
const FAR = -1e9; // the band, away
const LOOSE_Q = Math.round(0.34 * ALPHA_STEPS);

/** The real logo's cells at a box width, as the page makes them (the SVG file rasterised by sharp instead of by the canvas). */
async function setup(width: number) {
  const svg = readFileSync(fileURLToPath(new URL("../home/hero/fragtaco-lockup.svg", import.meta.url)));
  const m = logoMetrics(width, Math.round((width * 296) / 1228));
  const pw = m.cols * 6;
  const ph = m.rows * 10;
  const { data } = await sharp(svg).resize(pw, ph, { fit: "fill" }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const cells = logoCells(sampleCoverage(new Uint8ClampedArray(data), pw, ph, m.cols, m.rows), m.cols);
  const grid = makeDriftGrid(m, cells);
  return { m, cells, grid, state: restState(grid), logoN: grid.mask.reduce((n, v) => n + v, 0) };
}

const tickAt = (t: number, band = FAR) => ({ step: Math.floor(t / TICK_MS), band, flowMs: t, ease: flowEase(t) });
const takenShare = (grid: DriftGrid, state: DriftState) => {
  let taken = 0;
  let total = 0;
  for (let k = 0; k < grid.mask.length; k++) {
    if (!grid.mask[k]) continue;
    total++;
    if (state.field[k] > state.th) taken++;
  }
  return taken / total;
};

describe("makeDriftGrid", () => {
  it("is the logo's own grid, with no margin: the canvas is the logo's box", async () => {
    const { m, cells, grid } = await setup(820);
    expect(grid.cols).toBe(m.cols);
    expect(grid.rows).toBe(m.rows);
    expect(Array.from(grid.rest)).toEqual(Array.from(cells.idx));
    expect(grid.mask.reduce((n, v) => n + v, 0)).toBe(cells.idx.filter((x) => x > 0).length);
  });
});

describe("the still frame (reduced motion)", () => {
  it("is the complete settled logo and nothing in the gaps", async () => {
    const { grid, state } = await setup(820);
    for (let k = 0; k < grid.rest.length; k++) {
      expect(state.idx[k]).toBe(grid.rest[k]);
      if (!grid.mask[k]) expect(state.idx[k]).toBe(0);
    }
    expect(state.th).toBe(1);
  });
});

describe("the flow's start", () => {
  it("takes nothing while it has not eased in: only the shimmer changes, and only in the logo", async () => {
    const { grid, state } = await setup(820);
    for (let t = 0; t < 400; t += TICK_MS) {
      const changed = driftStep(grid, state, { step: Math.floor(t / TICK_MS), band: FAR, flowMs: t, ease: 0 });
      for (const k of changed) expect(grid.mask[k]).toBe(1);
      for (let k = 0; k < grid.rest.length; k++) {
        if (!grid.mask[k]) expect(state.idx[k]).toBe(0);
        else expect(Math.abs(state.idx[k] - grid.rest[k])).toBeLessThanOrEqual(1);
      }
    }
  });

  it("brings the loose characters in over about a second, never all at once", async () => {
    const { grid, state, logoN } = await setup(820);
    const taken: number[] = [];
    for (let e = 0; e <= FLOW_EASE_MS + 300; e += TICK_MS) {
      driftStep(grid, state, { step: Math.floor((5400 + e) / TICK_MS), band: FAR, flowMs: 5400 + e, ease: flowEase(e) });
      taken.push(takenShare(grid, state));
    }
    expect(taken[0]).toBe(0);
    for (let n = 1; n < taken.length; n++) expect(taken[n] - taken[n - 1]).toBeLessThan(0.05 + 10 / logoN);
    expect(taken[taken.length - 1]).toBeGreaterThan(taken[2]);
  });
});

describe("the flow over two minutes", () => {
  for (const width of [820, 280]) {
    it(`at ${width} px: a small share of the logo is taken, never above a quarter, above 8% most of the time, and the name is readable at every moment`, async () => {
      const { grid, state, logoN } = await setup(width);
      const shares: number[] = [];
      let minShowing = 1;
      let maxChanged = 0;
      for (let t = 0; t <= 120000; t += TICK_MS) {
        const changed = driftStep(grid, state, tickAt(t));
        maxChanged = Math.max(maxChanged, changed.length);
        // no cell outside the logo is ever drawn
        for (const k of changed) expect(grid.mask[k]).toBe(1);
        if (t < 3000) continue; // after the flow has eased in
        shares.push(takenShare(grid, state));
        let showing = 0;
        for (let k = 0; k < grid.mask.length; k++) if (grid.mask[k] && state.idx[k] > 0 && state.alpha[k] !== LOOSE_Q) showing++;
        minShowing = Math.min(minShowing, showing / logoN);
      }
      shares.sort((a, b) => a - b);
      expect(shares[0]).toBeGreaterThanOrEqual(0.05);
      expect(shares[shares.length - 1]).toBeLessThanOrEqual(MAX_TAKEN + 1 / logoN);
      // above 8% most of the time, and about 8 to 20% as a rule
      expect(shares[Math.floor(shares.length * 0.1)]).toBeGreaterThan(0.08);
      const median = shares[Math.floor(shares.length / 2)];
      expect(median).toBeGreaterThan(0.1);
      expect(median).toBeLessThan(0.2);
      // at least three quarters of the logo shows its own characters
      expect(minShowing).toBeGreaterThanOrEqual(0.7);
      // an ordinary tick draws far fewer cells than the grid has
      expect(maxChanged).toBeLessThan(grid.rest.length * 0.15);
    });
  }

  it("is the same every time it is run (no clock, no random)", async () => {
    const a = await setup(820);
    const b = await setup(820);
    for (let t = 6000; t < 9000; t += TICK_MS) {
      expect(driftStep(a.grid, a.state, tickAt(t))).toEqual(driftStep(b.grid, b.state, tickAt(t)));
    }
    expect(Array.from(a.state.idx)).toEqual(Array.from(b.state.idx));
  });

  it("lists nothing when nothing changed (the same tick again), and only a few cells on an ordinary tick", async () => {
    const { grid, state } = await setup(820);
    const t = 7000;
    driftStep(grid, state, tickAt(t));
    expect(driftStep(grid, state, tickAt(t))).toEqual([]);
    const sizes: number[] = [];
    for (let n = 1; n <= 60; n++) sizes.push(driftStep(grid, state, tickAt(t + n * TICK_MS)).length);
    const mean = sizes.reduce((a, b) => a + b, 0) / sizes.length;
    expect(mean).toBeLessThan(grid.rest.length * 0.08);
    expect(mean).toBeGreaterThan(0);
  });

  it("costs well under a few milliseconds a tick at the largest size (in Node, without drawing)", async () => {
    const { grid, state } = await setup(820);
    const t0 = performance.now();
    const n = 120;
    for (let k = 0; k < n; k++) driftStep(grid, state, tickAt(30000 + k * TICK_MS));
    expect((performance.now() - t0) / n).toBeLessThan(4);
  });
});

describe("what the cells show", () => {
  const T = 20000;

  const warm = (grid: DriftGrid, state: DriftState, until: number) => {
    for (let t = until - 2000; t < until - TICK_MS; t += TICK_MS) driftStep(grid, state, tickAt(t));
    driftStep(grid, state, tickAt(until));
  };

  it("settled where the flow is not, loose where it is (light glyphs, lower alpha, about a third blank), stepping down between", async () => {
    const { grid, state } = await setup(820);
    // sample several moments for enough taken cells
    let taken = 0;
    let blank = 0;
    let settled = 0;
    let settledOk = 0;
    const stepped: Array<{ depth: number; idx: number }> = [];
    for (const until of [T, T + 3000, T + 6000, T + 9000]) {
      warm(grid, state, until);
      const step = Math.floor(until / TICK_MS);
      for (let k = 0; k < grid.rest.length; k++) {
        if (!grid.mask[k]) continue;
        const f = state.field[k];
        const i = k % grid.cols;
        const j = Math.floor(k / grid.cols);
        if (f > state.th) {
          taken++;
          if (state.idx[k] === 0) blank++;
          else {
            expect(state.idx[k]).toBeLessThanOrEqual(LOOSE_LAST);
            expect(state.alpha[k]).toBe(LOOSE_Q);
          }
        } else if (f <= state.th - EDGE_BAND) {
          settled++;
          if (state.idx[k] === holdIndex(grid.rest[k], i, j, step, 0, FAR, false) && state.alpha[k] === grid.restAlpha[k]) settledOk++;
        } else if (grid.rest[k] === 9) stepped.push({ depth: (f - (state.th - EDGE_BAND)) / EDGE_BAND, idx: state.idx[k] });
      }
    }
    expect(taken).toBeGreaterThan(300);
    expect(blank / taken).toBeGreaterThan(0.25);
    expect(blank / taken).toBeLessThan(0.42);
    expect(settledOk).toBe(settled);
    // the edge: the deeper into the patch, the lighter the glyph, never below the middle of the loose ones
    expect(stepped.length).toBeGreaterThan(5);
    const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
    const shallow = stepped.filter((s) => s.depth < 0.5).map((s) => s.idx);
    const deep = stepped.filter((s) => s.depth >= 0.5).map((s) => s.idx);
    expect(shallow.length).toBeGreaterThan(0);
    expect(deep.length).toBeGreaterThan(0);
    expect(mean(shallow)).toBeGreaterThan(mean(deep));
    for (const s of stepped) {
      expect(s.idx).toBeGreaterThanOrEqual(3);
      expect(s.idx).toBeLessThanOrEqual(9);
    }
  });

  it("the edge band is one to two cells wide along a row", async () => {
    const { grid, state } = await setup(820);
    const widths: number[] = [];
    for (const until of [T, T + 3000, T + 6000, T + 9000]) {
      warm(grid, state, until);
      for (let j = 0; j < grid.rows; j++) {
        let run = 0;
        for (let i = 0; i < grid.cols; i++) {
          const f = state.field[j * grid.cols + i];
          if (f <= state.th && f > state.th - EDGE_BAND) run++;
          else if (run > 0) {
            widths.push(run);
            run = 0;
          }
        }
      }
    }
    widths.sort((a, b) => a - b);
    expect(widths.length).toBeGreaterThan(10);
    const median = widths[Math.floor(widths.length / 2)];
    expect(median).toBeGreaterThanOrEqual(1);
    expect(median).toBeLessThanOrEqual(2);
  });

  it("the gaps between the letters and the space round the logo show nothing, at any moment", async () => {
    const { grid, state } = await setup(820);
    for (let t = 0; t <= 60000; t += 5 * TICK_MS) {
      driftStep(grid, state, tickAt(t));
      for (let k = 0; k < grid.rest.length; k++) {
        if (!grid.mask[k]) {
          expect(state.idx[k]).toBe(0);
          expect(state.alpha[k]).toBe(0);
        }
      }
    }
  });

  it("the band of brightness lifts what it crosses, loose or settled, and nothing else", async () => {
    const { grid, state } = await setup(820);
    const other = restState(grid);
    for (let u = T - 2000; u < T; u += TICK_MS) {
      driftStep(grid, state, tickAt(u));
      driftStep(grid, other, tickAt(u));
    }
    const cw = grid.metrics.cw;
    driftStep(grid, other, tickAt(T));
    // the band over the column where the most of the logo is dissolved
    let best = 0;
    let bestCol = 0;
    for (let i = 0; i < grid.cols; i++) {
      let n = 0;
      for (let j = 0; j < grid.rows; j++) if (grid.mask[j * grid.cols + i] && other.field[j * grid.cols + i] > other.th) n++;
      if (n > best) [best, bestCol] = [n, i];
    }
    expect(best).toBeGreaterThan(2);
    const bandAt = grid.metrics.ox + (bestCol + 0.5) * cw;
    driftStep(grid, state, tickAt(T, bandAt));
    let lifted = 0;
    let looseLifted = 0;
    for (let k = 0; k < grid.rest.length; k++) {
      const xc = grid.metrics.ox + ((k % grid.cols) + 0.5) * cw;
      if (Math.abs(xc - bandAt) >= 30) {
        expect(state.idx[k]).toBe(other.idx[k]);
        expect(state.alpha[k]).toBe(other.alpha[k]);
      } else if (other.idx[k] > 0) {
        expect(state.idx[k]).toBeGreaterThanOrEqual(other.idx[k]);
        expect(state.idx[k]).toBeLessThanOrEqual(other.idx[k] + 1);
        if (state.idx[k] > other.idx[k]) lifted++;
        if (other.alpha[k] === LOOSE_Q && state.idx[k] > other.idx[k] && state.alpha[k] > other.alpha[k]) looseLifted++;
      } else expect(state.idx[k]).toBe(0);
    }
    expect(lifted).toBeGreaterThan(20);
    expect(looseLifted).toBeGreaterThan(0);
  });
});
