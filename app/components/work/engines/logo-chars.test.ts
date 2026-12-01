import { describe, expect, it } from "vitest";
import { RAMP, alphaFor, charAt, coverageToChar, sampleCoverage } from "./logo-chars";

describe("the character ramp", () => {
  it("runs from a blank to the heaviest mark in ten steps", () => {
    expect(RAMP).toBe(" .:-=+*#%@");
    expect(RAMP.length).toBe(10);
  });
});

describe("coverageToChar", () => {
  it("is blank for nothing and the heaviest mark for a full cell", () => {
    expect(coverageToChar(0)).toBe(" ");
    expect(coverageToChar(1)).toBe("@");
  });

  it("leaves cells with almost nothing in them blank", () => {
    expect(coverageToChar(0.05)).toBe(" ");
  });

  it("never goes lighter as the coverage grows", () => {
    let last = 0;
    for (let i = 0; i <= 200; i++) {
      const idx = RAMP.indexOf(coverageToChar(i / 200));
      expect(idx).toBeGreaterThanOrEqual(last);
      last = idx;
    }
  });

  it("gives any visible cell at least the lightest mark and clamps outside 0 to 1", () => {
    expect(coverageToChar(0.06)).toBe(".");
    expect(coverageToChar(-3)).toBe(" ");
    expect(coverageToChar(7)).toBe("@");
  });
});

describe("sampleCoverage", () => {
  const plane = (w: number, h: number, f: (x: number, y: number) => number) => {
    const a = new Uint8ClampedArray(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) a[y * w + x] = f(x, y);
    return a;
  };

  it("averages the alpha of the pixels under each cell, as 0 to 1", () => {
    const a = plane(4, 2, (x) => (x < 2 ? 255 : 0));
    const c = sampleCoverage(a, 4, 2, 2, 1);
    expect(c).toBeInstanceOf(Float32Array);
    expect(Array.from(c)).toEqual([1, 0]);
  });

  it("returns cols times rows values in row order", () => {
    const a = plane(6, 4, (_x, y) => (y < 2 ? 255 : 0));
    const c = sampleCoverage(a, 6, 4, 3, 2);
    expect(c.length).toBe(6);
    expect(Array.from(c)).toEqual([1, 1, 1, 0, 0, 0]);
  });

  it("reads the alpha byte when it is given RGBA pixels", () => {
    const rgba = new Uint8ClampedArray(4 * 2 * 4);
    for (let i = 0; i < 8; i++) {
      rgba[i * 4] = 200;
      rgba[i * 4 + 3] = i % 4 < 2 ? 255 : 0;
    }
    expect(Array.from(sampleCoverage(rgba, 4, 2, 2, 1))).toEqual([1, 0]);
  });

  it("keeps a thin stroke visible: an average between 0.03 and 0.3 is raised to half the cell's brightest pixel", () => {
    // a cell of 10 by 10 with a single column of full alpha: average 0.1, max 1, so 0.5
    const a = plane(10, 10, (x) => (x === 4 ? 255 : 0));
    const c = sampleCoverage(a, 10, 10, 1, 1);
    expect(c[0]).toBeCloseTo(0.5, 5);
  });

  it("does not raise an average above 0.3 or below 0.03", () => {
    const heavy = plane(10, 10, (x) => (x < 4 ? 255 : 0));
    expect(sampleCoverage(heavy, 10, 10, 1, 1)[0]).toBeCloseTo(0.4, 5);
    const faint = plane(100, 100, (x, y) => (x === 0 && y === 0 ? 255 : 0));
    expect(sampleCoverage(faint, 100, 100, 1, 1)[0]).toBeCloseTo(1 / 10000, 6);
  });

  it("only raises, never lowers: a thin stroke of faint alpha keeps its average when that is higher", () => {
    const a = plane(10, 10, (x) => (x === 4 ? 30 : 0));
    // average 30/255/10 is about 0.0118, below 0.03, so it stays
    expect(sampleCoverage(a, 10, 10, 1, 1)[0]).toBeCloseTo(30 / 255 / 10, 5);
  });

  it("handles a cell size that is not a whole number of pixels without leaving gaps", () => {
    const a = plane(7, 7, () => 255);
    const c = sampleCoverage(a, 7, 7, 3, 3);
    expect(Array.from(c)).toEqual([1, 1, 1, 1, 1, 1, 1, 1, 1]);
  });

  it("returns nothing for an empty grid", () => {
    expect(sampleCoverage(new Uint8ClampedArray(0), 0, 0, 0, 0).length).toBe(0);
  });
});

describe("charAt", () => {
  it("shows the settled character at the end of the climb", () => {
    for (const c of [0, 0.05, 0.1, 0.5, 0.9, 1]) expect(charAt(c, 1)).toBe(coverageToChar(c));
  });

  it("is blank for an empty cell at any point of the climb", () => {
    for (const p of [0, 0.3, 0.7, 1]) expect(charAt(0, p)).toBe(" ");
  });

  it("is blank before the climb has started", () => {
    expect(charAt(1, 0)).toBe(" ");
    expect(charAt(1, -0.5)).toBe(" ");
  });

  it("climbs the ramp in steps, never getting lighter on the way", () => {
    let last = 0;
    for (let i = 0; i <= 100; i++) {
      const idx = RAMP.indexOf(charAt(1, i / 100));
      expect(idx).toBeGreaterThanOrEqual(last);
      last = idx;
    }
    expect(last).toBe(9);
  });

  it("takes six steps up, as the mockup does", () => {
    const seen = new Set<string>();
    for (let i = 0; i <= 600; i++) seen.add(charAt(1, i / 600));
    // blank for the first sixth, then six marks
    expect(seen.size).toBeLessThanOrEqual(7);
    expect(seen.has("@")).toBe(true);
  });

  it("keeps a lighter cell below a heavier one at the same progress", () => {
    for (const p of [0.2, 0.5, 0.8, 1]) {
      expect(RAMP.indexOf(charAt(0.3, p))).toBeLessThanOrEqual(RAMP.indexOf(charAt(0.9, p)));
    }
  });
});

describe("alphaFor", () => {
  it("is 0 for a cell with nothing to draw", () => {
    expect(alphaFor(0)).toBe(0);
    expect(alphaFor(0.05)).toBe(0);
  });

  it("is nearly opaque above half coverage and fainter below", () => {
    expect(alphaFor(0.51)).toBeCloseTo(0.95, 5);
    expect(alphaFor(1)).toBeCloseTo(0.95, 5);
    expect(alphaFor(0.06)).toBeCloseTo(0.45, 5);
    expect(alphaFor(0.25)).toBeGreaterThan(alphaFor(0.1));
    expect(alphaFor(0.25)).toBeLessThan(0.95);
  });

  it("never gets fainter as the coverage grows", () => {
    let last = 0;
    for (let i = 0; i <= 100; i++) {
      const a = alphaFor(i / 100);
      expect(a).toBeGreaterThanOrEqual(last);
      last = a;
    }
  });

  it("can be lifted to a floor, as the mockup does for the left of the logo", () => {
    expect(alphaFor(0.1, 0.7)).toBe(0.7);
    expect(alphaFor(1, 0.7)).toBeCloseTo(0.95, 5);
    expect(alphaFor(0, 0.7)).toBe(0);
  });
});
