import { describe, expect, it } from "vitest";
import { BRAIN_SEED, LINES_NARROW, LINES_WIDE, buildParticles, lineCountFor, placeParticles } from "./brain-particles";
import { BRAIN_H, BRAIN_W, insideOutline } from "./brain-shape";
import { seededRandom } from "./seeded";

const sum = (a: ArrayLike<number>) => Array.from(a).reduce((s, v) => s + v, 0);

describe("seededRandom", () => {
  it("gives the same run for the same seed, and a different one for another", () => {
    const a = seededRandom(7);
    const b = seededRandom(7);
    const c = seededRandom(8);
    const first = [a(), a(), a()];
    expect([b(), b(), b()]).toEqual(first);
    expect([c(), c(), c()]).not.toEqual(first);
    for (const v of first) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});

describe("buildParticles", () => {
  const small = buildParticles(seededRandom(BRAIN_SEED), 3000);

  it("is the same brain every time", () => {
    const again = buildParticles(seededRandom(BRAIN_SEED), 3000);
    expect(sum(again.ux)).toBe(sum(small.ux));
    expect(sum(again.spread)).toBe(sum(small.spread));
    expect(Array.from(again.orange)).toEqual(Array.from(small.orange));
    expect(sum(buildParticles(seededRandom(BRAIN_SEED + 1), 3000).ux)).not.toBe(sum(small.ux));
  });

  it("has the lines it was asked for and the fill that goes with them", () => {
    expect(small.lines).toBe(3000);
    expect(small.count).toBe(3000 + 2000);
    expect(buildParticles(seededRandom(1), 13000).count).toBe(13000 + 4000);
  });

  it("keeps every particle inside the drawing's space, spread included", () => {
    for (let i = 0; i < small.count; i++) {
      const x = small.ux[i] + small.nx[i] * small.spread[i];
      const y = small.uy[i] + small.ny[i] * small.spread[i];
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(BRAIN_W);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(BRAIN_H);
    }
  });

  it("puts every fill particle inside the cerebrum's outline", () => {
    for (let i = small.lines; i < small.count; i++) expect(insideOutline(small.ux[i], small.uy[i])).toBe(true);
  });

  it("makes about one line particle in five orange", () => {
    let orange = 0;
    for (let i = 0; i < small.lines; i++) orange += small.orange[i];
    expect(orange / small.lines).toBeGreaterThan(0.17);
    expect(orange / small.lines).toBeLessThan(0.23);
  });

  it("gives every particle a size of 1 or 1.5 and a brightness between 0 and 1", () => {
    for (let i = 0; i < small.count; i++) {
      expect([1, 1.5]).toContain(small.size[i]);
      expect(small.base[i]).toBeGreaterThan(0);
      expect(small.base[i]).toBeLessThanOrEqual(1);
    }
  });

  it("is about 19,000 lines on a wide screen and half that on a narrow one", () => {
    expect(lineCountFor(false)).toBe(LINES_WIDE);
    expect(lineCountFor(true)).toBe(LINES_NARROW);
    expect(buildParticles(seededRandom(BRAIN_SEED), LINES_WIDE).count).toBe(23000);
  });
});

describe("placeParticles", () => {
  const p = buildParticles(seededRandom(BRAIN_SEED), 3000);

  it("places each particle by the brain's scale and the canvas's padding", () => {
    const placed = placeParticles(p, 0.5, 24, 1);
    expect(placed.x[0]).toBeCloseTo(p.ux[0] * 0.5 + p.nx[0] * p.spread[0] + 24, 4);
    expect(placed.y[0]).toBeCloseTo(p.uy[0] * 0.5 + p.ny[0] * p.spread[0] + 24, 4);
  });

  it("draws a particle as a square of at least one device pixel, larger at a higher pixel ratio", () => {
    const one = placeParticles(p, 0.5, 24, 1);
    const two = placeParticles(p, 0.5, 24, 2);
    for (let i = 0; i < p.count; i++) {
      expect(one.side[i]).toBeGreaterThanOrEqual(1);
      expect(two.side[i]).toBeGreaterThanOrEqual(one.side[i]);
    }
    expect(Math.max(...two.side)).toBe(3);
  });
});
