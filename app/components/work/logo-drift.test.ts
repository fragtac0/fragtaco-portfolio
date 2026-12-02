import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { EDGE_BAND, FLOW_EASE_MS, LOOSE_LAST, MAX_TAKEN, flowEase } from "./engines/logo-flow";
import { sampleCoverage } from "./engines/logo-chars";
import { ALPHA_STEPS, driftStep, makeDriftGrid, restState, spillBox, spillMargin, type DriftGrid, type DriftState } from "./logo-drift";
import { holdIndex, logoCells, logoMetrics } from "./logo-frame";

const TICK_MS = 1000 / 12;
const FAR = -1e9; // the band, away

/** The real logo's cells at a box width, as the page makes them (the SVG file rasterised by sharp instead of by the canvas). */
async function realCells(width: number) {
  const svg = readFileSync(fileURLToPath(new URL("../home/hero/fragtaco-lockup.svg", import.meta.url)));
  const m = logoMetrics(width, Math.round((width * 296) / 1228));
  const pw = m.cols * 6;
  const ph = m.rows * 10;
  const { data } = await sharp(svg).resize(pw, ph, { fit: "fill" }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { m, cells: logoCells(sampleCoverage(new Uint8ClampedArray(data), pw, ph, m.cols, m.rows), m.cols) };
}

const setup = async (width: number) => {
  const { m, cells } = await realCells(width);
  const grid = makeDriftGrid(m, cells, spillMargin(width));
  return { m, cells, grid, state: restState(grid), logoN: grid.mask.reduce((n, v) => n + v, 0) };
};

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

describe("spillMargin and spillBox", () => {
  it("is three rows and six columns on a wide logo, and less on a narrow one", () => {
    expect(spillMargin(820)).toEqual({ cols: 6, rows: 3 });
    expect(spillMargin(560)).toEqual({ cols: 6, rows: 3 });
    expect(spillMargin(480)).toEqual({ cols: 4, rows: 2 });
    expect(spillMargin(230)).toEqual({ cols: 3, rows: 2 });
    // never under two rows: the last two fade out and the logo's own first row must stay whole
    for (const w of [200, 280, 359, 360, 559, 560, 1000]) expect(spillMargin(w).rows).toBeGreaterThanOrEqual(2);
  });

  it("keeps the spill a few cells wide: about 18 pixels on a phone, 28 on the widest logo, inside the page's side gutters", () => {
    for (const w of [230, 280, 480, 560, 820]) {
      const m = logoMetrics(w, Math.round((w * 296) / 1228));
      const box = spillBox(m, spillMargin(w), w, Math.round((w * 296) / 1228));
      expect(-box.left).toBeLessThan(30);
      expect(-box.top).toBeLessThan(26);
      // the gutter at 320 px wide is 45 px each side of the column
      if (w <= 280) expect(-box.left).toBeLessThan(20);
    }
  });

  it("is the box and the margin round it, and the grid fills it exactly", async () => {
    const { m, grid } = await setup(820);
    const box = spillBox(m, spillMargin(820), 820, 198);
    expect(box.width).toBeCloseTo(820 + 2 * 6 * m.cw, 6);
    expect(box.height).toBeCloseTo(198 + 2 * 3 * m.ch, 6);
    // the grid's cells and the offset on each side make exactly the canvas's width: no cell lies outside it
    expect(grid.metrics.cols * m.cw + 2 * m.ox).toBeCloseTo(box.width, 6);
    expect(grid.metrics.rows * m.ch + 2 * m.oy).toBeCloseTo(box.height, 6);
    // the logo's first cell is where it was in the box: the inset and the margin cancel
    expect(box.left + m.ox + grid.mc * m.cw).toBeCloseTo(m.ox, 6);
    expect(box.top + m.oy + grid.mr * m.ch).toBeCloseTo(m.oy, 6);
  });
});

describe("makeDriftGrid", () => {
  it("puts the logo's cells in the middle of a grid with the margin round it, and nothing of the logo in the margin", async () => {
    const { m, cells, grid } = await setup(820);
    expect(grid.cols).toBe(m.cols + 12);
    expect(grid.rows).toBe(m.rows + 6);
    expect(grid.mask.reduce((n, v) => n + v, 0)).toBe(cells.idx.filter((x) => x > 0).length);
    for (let J = 0; J < grid.rows; J++) {
      for (let I = 0; I < grid.cols; I++) {
        const inside = I >= grid.mc && I < grid.mc + m.cols && J >= grid.mr && J < grid.mr + m.rows;
        const k = J * grid.cols + I;
        if (!inside) expect(grid.rest[k]).toBe(0);
        else expect(grid.rest[k]).toBe(cells.idx[(J - grid.mr) * m.cols + (I - grid.mc)]);
      }
    }
  });
});

describe("the still frame (reduced motion)", () => {
  it("is the complete settled logo and nothing round it or in its gaps", async () => {
    const { grid, state } = await setup(820);
    for (let k = 0; k < grid.rest.length; k++) {
      expect(state.idx[k]).toBe(grid.rest[k]);
      if (!grid.mask[k]) expect(state.idx[k]).toBe(0);
    }
    expect(state.th).toBe(1);
  });
});

describe("the flow's start", () => {
  it("takes nothing and draws nothing round the logo while it has not eased in: only the shimmer changes", async () => {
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
    // a moment in the first cycle where a good deal is taken once eased in
    const base = 5400;
    const taken: number[] = [];
    for (let e = 0; e <= FLOW_EASE_MS + 300; e += TICK_MS) {
      driftStep(grid, state, { step: Math.floor((base + e) / TICK_MS), band: FAR, flowMs: base + e, ease: flowEase(e) });
      taken.push(takenShare(grid, state));
    }
    expect(taken[0]).toBe(0);
    for (let n = 1; n < taken.length; n++) expect(taken[n] - taken[n - 1]).toBeLessThan(0.1 + 20 / logoN);
    expect(taken[taken.length - 1]).toBeGreaterThan(taken[2]);
  });
});

describe("the flow over two minutes", () => {
  for (const width of [820, 280]) {
    it(`at ${width} px: more than half of the logo dissolves at the peaks, under a fifth at the calm, never more than 70%, always a third settled`, async () => {
      const { grid, state, logoN } = await setup(width);
      let min = 1;
      let max = 0;
      let minSettled = 1;
      let maxChanged = 0;
      for (let t = 0; t <= 120000; t += TICK_MS) {
        const changed = driftStep(grid, state, tickAt(t));
        maxChanged = Math.max(maxChanged, changed.length);
        if (t < 3000) continue; // after the flow has eased in
        const share = takenShare(grid, state);
        min = Math.min(min, share);
        max = Math.max(max, share);
        let showing = 0;
        for (let k = 0; k < grid.mask.length; k++) if (grid.mask[k] && state.idx[k] > 0 && state.alpha[k] !== Math.round(0.34 * ALPHA_STEPS)) showing++;
        minSettled = Math.min(minSettled, showing / logoN);
      }
      expect(max).toBeGreaterThan(0.5);
      expect(min).toBeLessThan(0.2);
      expect(max).toBeLessThanOrEqual(0.7);
      expect(max).toBeLessThanOrEqual(MAX_TAKEN + 1 / logoN);
      expect(minSettled).toBeGreaterThanOrEqual(1 / 3);
      // an ordinary tick draws far fewer cells than the grid has
      expect(maxChanged).toBeLessThan(grid.rest.length * 0.2);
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
    expect(mean).toBeLessThan(grid.rest.length * 0.12);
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
  // a moment near the peak of the second wave
  const T = 12000 + 6000 + 4 * TICK_MS;

  it("settled where the flow is not, loose where it is (light glyphs, lower alpha, about a third blank), stepping down between", async () => {
    const { grid, state } = await setup(820);
    for (let t = T - 2000; t < T - TICK_MS; t += TICK_MS) driftStep(grid, state, tickAt(t));
    driftStep(grid, state, tickAt(T));
    const step = Math.floor(T / TICK_MS);
    const { th } = state;
    const edge = EDGE_BAND * flowEase(T);
    let taken = 0;
    let blank = 0;
    let settledOk = 0;
    let settled = 0;
    const stepped: Array<{ depth: number; idx: number }> = [];
    for (let k = 0; k < grid.rest.length; k++) {
      if (!grid.mask[k]) continue;
      const f = state.field[k];
      const I = k % grid.cols;
      const J = Math.floor(k / grid.cols);
      if (f > th) {
        taken++;
        if (state.idx[k] === 0) blank++;
        else {
          expect(state.idx[k]).toBeLessThanOrEqual(LOOSE_LAST);
          expect(state.alpha[k]).toBe(Math.round(0.34 * ALPHA_STEPS));
        }
      } else if (f <= th - edge) {
        settled++;
        // exactly what the logo shows at rest: its character (with the shimmer) and its alpha
        const want = holdIndex(grid.rest[k], I - grid.mc, J - grid.mr, step, 0, FAR, false);
        if (state.idx[k] === want && state.alpha[k] === grid.restAlpha[k]) settledOk++;
      } else if (grid.rest[k] === 9) stepped.push({ depth: (f - (th - edge)) / edge, idx: state.idx[k] });
    }
    expect(taken).toBeGreaterThan(300);
    expect(blank / taken).toBeGreaterThan(0.25);
    expect(blank / taken).toBeLessThan(0.42);
    expect(settledOk).toBe(settled);
    // the edge: the heavier the depth, the lighter the glyph, never below the middle of the loose ones
    expect(stepped.length).toBeGreaterThan(5);
    const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
    const shallow = stepped.filter((s) => s.depth < 0.34).map((s) => s.idx);
    const deep = stepped.filter((s) => s.depth > 0.66).map((s) => s.idx);
    expect(shallow.length).toBeGreaterThan(0);
    expect(deep.length).toBeGreaterThan(0);
    expect(mean(shallow)).toBeGreaterThan(mean(deep));
    for (const s of stepped) {
      expect(s.idx).toBeGreaterThanOrEqual(3);
      expect(s.idx).toBeLessThanOrEqual(9);
    }
  });

  it("is a band two or three cells wide where it steps down (the field's rise over the band, in cells)", async () => {
    const { grid, state } = await setup(820);
    for (let t = T - 2000; t < T; t += TICK_MS) driftStep(grid, state, tickAt(t));
    const edge = EDGE_BAND * flowEase(T);
    let rows = 0;
    const widths: number[] = [];
    for (let J = grid.mr; J < grid.mr + grid.logoRows; J++) {
      let run = 0;
      for (let I = 0; I < grid.cols; I++) {
        const f = state.field[J * grid.cols + I];
        if (f <= state.th && f > state.th - edge) run++;
        else if (run > 0) {
          widths.push(run);
          run = 0;
        }
      }
      rows++;
    }
    widths.sort((a, b) => a - b);
    expect(rows).toBeGreaterThan(0);
    const median = widths[Math.floor(widths.length / 2)];
    expect(median).toBeGreaterThanOrEqual(2);
    expect(median).toBeLessThanOrEqual(5);
  });

  it("round the logo: faint, sparse, only where the field is up, fading to nothing at the outer edge, never past the grid", async () => {
    const { grid, state } = await setup(820);
    let outside = 0;
    let up = 0;
    for (let t = 6000; t <= 60000; t += 6 * TICK_MS) {
      driftStep(grid, state, tickAt(t));
      for (let k = 0; k < grid.rest.length; k++) {
        if (grid.mask[k]) continue;
        const I = k % grid.cols;
        const J = Math.floor(k / grid.cols);
        const ring = Math.min(I, J, grid.cols - 1 - I, grid.rows - 1 - J);
        const f = state.field[k];
        if (state.idx[k] > 0) {
          outside++;
          expect(f).toBeGreaterThan(state.th);
          expect(state.idx[k]).toBeLessThanOrEqual(LOOSE_LAST);
          expect(state.alpha[k]).toBeLessThanOrEqual(Math.round(0.22 * ALPHA_STEPS));
          expect(state.alpha[k]).toBeGreaterThan(0);
          if (ring === 1) expect(state.alpha[k]).toBeLessThanOrEqual(Math.round(0.11 * ALPHA_STEPS));
        } else if (f > state.th) up++;
        // the outermost ring is never drawn
        if (ring === 0) expect(state.idx[k]).toBe(0);
        // nothing where the field is low
        if (f <= state.th) expect(state.idx[k]).toBe(0);
      }
    }
    expect(outside).toBeGreaterThan(200);
    // about one cell in three of those the field is up in (the rest are the blank ones and the faded ring)
    const share = outside / (outside + up);
    expect(share).toBeGreaterThan(0.2);
    expect(share).toBeLessThan(0.4);
  });

  it("the band of brightness lifts what it crosses, loose or settled, and nothing else", async () => {
    const { grid, state } = await setup(820);
    const other = restState(grid);
    const t = T;
    for (let u = t - 2000; u < t; u += TICK_MS) {
      driftStep(grid, state, tickAt(u));
      driftStep(grid, other, tickAt(u));
    }
    const cw = grid.metrics.cw;
    driftStep(grid, other, tickAt(t));
    // the band over the column where the most of the logo is dissolved
    let best = 0;
    let bestCol = 0;
    for (let I = 0; I < grid.cols; I++) {
      let n = 0;
      for (let J = 0; J < grid.rows; J++) if (grid.mask[J * grid.cols + I] && other.field[J * grid.cols + I] > other.th) n++;
      if (n > best) [best, bestCol] = [n, I];
    }
    const bandAt = grid.metrics.ox + (bestCol - grid.mc + 0.5) * cw;
    driftStep(grid, state, tickAt(t, bandAt));
    let lifted = 0;
    let looseLifted = 0;
    for (let k = 0; k < grid.rest.length; k++) {
      const I = k % grid.cols;
      const xc = grid.metrics.ox + (I - grid.mc + 0.5) * cw;
      const inBand = Math.abs(xc - bandAt) < 30;
      if (!inBand) {
        expect(state.idx[k]).toBe(other.idx[k]);
        expect(state.alpha[k]).toBe(other.alpha[k]);
      } else if (other.idx[k] > 0) {
        expect(state.idx[k]).toBeGreaterThanOrEqual(other.idx[k]);
        expect(state.idx[k]).toBeLessThanOrEqual(other.idx[k] + 1);
        if (state.idx[k] > other.idx[k]) lifted++;
        if (other.idx[k] <= LOOSE_LAST && state.idx[k] > other.idx[k] && state.alpha[k] > other.alpha[k]) looseLifted++;
      } else expect(state.idx[k]).toBe(0);
    }
    expect(lifted).toBeGreaterThan(20);
    expect(looseLifted).toBeGreaterThan(5);
  });
});
