import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ACCENT_RGB, ALPHA, CREAM_RGB, GROUND_RGB, LEVELS, PALETTE, flatten, paintBrain } from "./brain-paint";
import { BRAIN_SEED, LINES, buildParticles, placeParticles } from "./brain-particles";
import { BOX_W, FRAMES, frameSize, uOf } from "./loop-plan";
import { bubblesAt, defaultBubbles, emptyField } from "./bubbles";
import { seededRandom } from "./seeded";

const tokens = readFileSync(new URL("../../app/styles/tokens.css", import.meta.url), "utf8");
const hex = (name: string) => {
  const m = new RegExp(`${name}:\\s*#([0-9a-f]{6})`, "i").exec(tokens)?.[1] ?? "";
  return [0, 2, 4].map((i) => parseInt(m.slice(i, i + 2), 16));
};

const size = frameSize();
const particles = buildParticles(seededRandom(BRAIN_SEED), LINES);
const placed = placeParticles(particles, BOX_W / 1000, size.padX, size.padY, size.dpr);
const bubbles = defaultBubbles();
const field = emptyField(bubbles.length);
const buf = new Uint32Array(size.width * size.height);
const rgb = new Uint8Array(size.width * size.height * 3);
const frame = (i: number) => {
  bubblesAt(bubbles, uOf(i), BOX_W / 1000, size.padX, size.padY, field);
  paintBrain(buf, size, particles, placed, field, uOf(i));
  return Uint32Array.from(buf);
};
const lit = (b: Uint32Array) => b.reduce((n, v) => n + (v !== 0 ? 1 : 0), 0);

describe("the palette", () => {
  it("is the site's cream, accent and ground (tokens.css)", () => {
    expect([...CREAM_RGB]).toEqual(hex("--cream"));
    expect([...ACCENT_RGB]).toEqual(hex("--accent"));
    expect([...GROUND_RGB]).toEqual(hex("--ground"));
  });

  it("has fine brightness steps for each colour, from faint to whole", () => {
    expect(PALETTE).toHaveLength(2 * LEVELS);
    expect(ALPHA[LEVELS - 1]).toBe(255);
    expect(PALETTE[LEVELS - 1] & 0xff).toBe(CREAM_RGB[0]);
    expect(PALETTE[2 * LEVELS - 1] & 0xff).toBe(ACCENT_RGB[0]);
  });
});

describe("a frame of the loop", () => {
  const f0 = frame(0);

  it("has the brain's density: the dust is a small share of the pixels, and every lit pixel is a palette colour", () => {
    const share = lit(f0) / f0.length;
    expect(share).toBeGreaterThan(0.02);
    expect(share).toBeLessThan(0.12);
    const known = new Set(PALETTE);
    for (const v of f0) if (v !== 0) expect(known.has(v)).toBe(true);
  });

  it("keeps the particles well clear of the frame's edges (40 device pixels), in every frame, so the edges are only ground", () => {
    const margin = 40;
    const { width, height } = size;
    for (const i of [0, 48, 96, 144, FRAMES - 1]) {
      const f = frame(i);
      let strays = 0;
      for (let y = 0; y < height; y++) {
        const edgeRow = y < margin || y >= height - margin;
        if (edgeRow) {
          for (let x = 0; x < width; x++) strays += f[y * width + x] !== 0 ? 1 : 0;
        } else {
          for (let x = 0; x < margin; x++) strays += f[y * width + x] !== 0 || f[y * width + width - 1 - x] !== 0 ? 1 : 0;
        }
      }
      expect(strays, `frame ${i}`).toBe(0);
    }
  });

  it("is a pure function of the frame: the same frame is drawn the same twice", () => {
    expect(Array.from(frame(17))).toEqual(Array.from(frame(17)));
  });

  it("moves: neighbouring frames differ, a little", () => {
    const a = frame(40);
    const b = frame(41);
    let diff = 0;
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) diff++;
    expect(diff).toBeGreaterThan(1000);
    expect(diff / lit(a)).toBeLessThan(1.5);
  });

  it("flows from the last frame into the first as it does between any two: the seam is no bigger than a normal step", () => {
    const changed = (a: Uint32Array, b: Uint32Array) => a.reduce((n, v, i) => n + (v !== b[i] ? 1 : 0), 0);
    const steps = [0, 30, 60, 90, 120, 150].map((i) => changed(frame(i), frame(i + 1)));
    const seam = changed(frame(FRAMES - 1), frame(0));
    expect(seam).toBeLessThan(Math.max(...steps) * 1.25);
  });

  it("gathers the dust along the bubbles' edges: the brightest pixels are far more numerous than with no bubbles", () => {
    const withBubbles = frame(0);
    const none = emptyField(0);
    none.count = 0;
    paintBrain(buf, size, particles, placed, none, 0);
    const bare = Uint32Array.from(buf);
    const bright = (b: Uint32Array) => b.reduce((n, v) => n + (v >>> 24 >= 230 ? 1 : 0), 0);
    expect(bright(withBubbles)).toBeGreaterThan(bright(bare) * 1.5);
  });

  it("keeps about one particle in five orange", () => {
    let orange = 0;
    for (let i = 0; i < particles.lines; i++) orange += particles.orange[i];
    expect(orange / particles.lines).toBeGreaterThan(0.17);
    expect(orange / particles.lines).toBeLessThan(0.23);
  });
});

describe("flatten", () => {
  it("is exactly the page's ground where there is no particle, and the particle's colour over the ground where there is", () => {
    const px = new Uint32Array([0, PALETTE[LEVELS - 1], PALETTE[2 * LEVELS - 1]]);
    const out = new Uint8Array(9);
    flatten(px, out);
    expect([...out.slice(0, 3)]).toEqual([...GROUND_RGB]);
    expect([...out.slice(3, 6)]).toEqual([...CREAM_RGB]);
    expect([...out.slice(6, 9)]).toEqual([...ACCENT_RGB]);
  });

  it("blends a faint particle toward the ground", () => {
    const out = new Uint8Array(3);
    flatten(new Uint32Array([PALETTE[0]]), out);
    expect(out[0]).toBeGreaterThan(GROUND_RGB[0]);
    expect(out[0]).toBeLessThan(CREAM_RGB[0] / 2);
  });

  it("makes a whole frame whose every pixel is ground or brighter than it", () => {
    flatten(frame(5), rgb);
    let darker = 0;
    for (let i = 0; i < rgb.length; i += 3) darker += rgb[i] < GROUND_RGB[0] ? 1 : 0;
    expect(darker).toBe(0);
    expect(rgb.slice(0, 3)).toEqual(Uint8Array.from(GROUND_RGB));
  });
});
