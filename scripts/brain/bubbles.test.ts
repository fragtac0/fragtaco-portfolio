import { describe, expect, it } from "vitest";
import { BUBBLES, BUBBLE_SEED, bubblesAt, defaultBubbles, edgeRadius, emptyField, makeBubbles } from "./bubbles";
import { insideOutline } from "./brain-shape";
import { seededRandom } from "./seeded";

const bubbles = defaultBubbles();
const at = (u: number) => {
  const f = emptyField(bubbles.length);
  bubblesAt(bubbles, u, 0.56, 24, 24, f);
  return f;
};
const close = (a: Float32Array, b: Float32Array, n: number, eps = 1e-3) => {
  for (let i = 0; i < n; i++) expect(Math.abs(a[i] - b[i]), `index ${i}`).toBeLessThan(eps);
};

describe("the bubbles", () => {
  it("are a handful, the same every run, each centred inside the cerebrum and apart from the others", () => {
    expect(bubbles).toHaveLength(BUBBLES);
    expect(defaultBubbles()).toEqual(bubbles);
    expect(makeBubbles(seededRandom(BUBBLE_SEED + 1))).not.toEqual(bubbles);
    for (const b of bubbles) expect(insideOutline(b.x0, b.y0)).toBe(true);
    for (let i = 0; i < bubbles.length; i++) {
      for (let j = i + 1; j < bubbles.length; j++) expect(Math.hypot(bubbles[i].x0 - bubbles[j].x0, bubbles[i].y0 - bubbles[j].y0)).toBeGreaterThanOrEqual(170);
    }
  });

  it("move in whole cycles: every cycle count is a whole number", () => {
    for (const b of bubbles) {
      for (const k of [b.kx, b.ky, b.kr, b.k2, b.k3]) {
        expect(Number.isInteger(k)).toBe(true);
        expect(k).toBeGreaterThanOrEqual(1);
      }
    }
  });
});

describe("the bubble field is periodic (the loop is seamless)", () => {
  it("is the same at u and at u + 1, for every moment of the loop", () => {
    for (let i = 0; i < 24; i++) {
      const u = i / 24;
      const a = at(u);
      const b = at(u + 1);
      close(a.cx, b.cx, a.count);
      close(a.cy, b.cy, a.count);
      close(a.radius, b.radius, a.count);
      // the lobes' angles agree modulo a whole turn: compare the shapes they draw
      for (let k = 0; k < a.count; k++) for (const theta of [0, 1, 2.5, 4]) expect(Math.abs(edgeRadius(a, k, theta) - edgeRadius(b, k, theta))).toBeLessThan(1e-3);
    }
  });

  it("the last frame flows into the first: the step from frame 191 to 0 is no bigger than any other step", () => {
    const frames = 192;
    const step = (i: number, j: number) => {
      const a = at(i / frames);
      const b = at(j / frames);
      let worst = 0;
      for (let k = 0; k < a.count; k++) worst = Math.max(worst, Math.abs(a.cx[k] - b.cx[k]), Math.abs(a.cy[k] - b.cy[k]), Math.abs(a.radius[k] - b.radius[k]));
      return worst;
    };
    let biggest = 0;
    for (let i = 0; i < frames - 1; i++) biggest = Math.max(biggest, step(i, i + 1));
    expect(step(frames - 1, 0)).toBeLessThanOrEqual(biggest * 1.0001);
  });

  it("moves slowly and never jumps: a frame's step is about a pixel at most", () => {
    for (let i = 0; i < 192; i++) {
      const a = at(i / 192);
      const b = at((i + 1) / 192);
      for (let k = 0; k < a.count; k++) {
        expect(Math.hypot(a.cx[k] - b.cx[k], a.cy[k] - b.cy[k])).toBeLessThan(1.5);
        expect(Math.abs(a.radius[k] - b.radius[k])).toBeLessThan(0.8);
      }
    }
  });

  it("morphs: a bubble's outline is not a circle, and changes over the loop", () => {
    const first = at(0);
    const later = at(0.37);
    const spread = (f: ReturnType<typeof at>) => {
      const rs = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5].map((t) => edgeRadius(f, 0, t));
      return Math.max(...rs) - Math.min(...rs);
    };
    expect(spread(first)).toBeGreaterThan(1);
    expect(edgeRadius(first, 0, 1)).not.toBeCloseTo(edgeRadius(later, 0, 1), 2);
  });

  it("keeps every bubble's centre inside the brain's box, so its filaments are made of the brain's own dust", () => {
    for (let i = 0; i < 48; i++) {
      const f = at(i / 48);
      for (let k = 0; k < f.count; k++) {
        expect(f.cx[k]).toBeGreaterThan(24 + 0.56 * 60);
        expect(f.cx[k]).toBeLessThan(24 + 0.56 * 940);
        expect(f.cy[k]).toBeGreaterThan(24 + 0.56 * 60);
        expect(f.cy[k]).toBeLessThan(24 + 0.56 * 600);
      }
    }
  });
});
