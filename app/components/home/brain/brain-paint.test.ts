import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ACCENT_RGB, ALPHA, CREAM_RGB, PALETTE, REST_T, paintBrain } from "./brain-paint";
import { BRAIN_SEED, buildParticles, placeParticles } from "./brain-particles";
import { brainPlan } from "./brain-plan";
import { createWaves, type WaveField } from "./brain-waves";
import { seededRandom } from "./seeded";

const tokens = readFileSync(new URL("../../../styles/tokens.css", import.meta.url), "utf8");
const hex = (name: string) => {
  const m = new RegExp(`${name}:\\s*#([0-9a-f]{6})`, "i").exec(tokens)?.[1] ?? "";
  return [0, 2, 4].map((i) => parseInt(m.slice(i, i + 2), 16));
};

const plan = brainPlan(400, 1440, 1)!;
const p = buildParticles(seededRandom(BRAIN_SEED), 3000);
const placed = placeParticles(p, plan.scale, plan.pad, plan.dpr);
const size = { width: plan.width, height: plan.height, dpr: plan.dpr, k: plan.k };
const none: WaveField = { count: 0, cx: new Float32Array(7), cy: new Float32Array(7), radius: new Float32Array(7), strength: new Float32Array(7) };
const lit = (buf: Uint32Array) => buf.reduce((n, v) => n + (v !== 0 ? 1 : 0), 0);
const orange = (buf: Uint32Array) => {
  let n = 0;
  for (const v of buf) if (v !== 0 && (v & 0xff) === ACCENT_RGB[0] && ((v >>> 8) & 0xff) === ACCENT_RGB[1]) n++;
  return n;
};

describe("the palette", () => {
  it("is the site's cream and accent (tokens.css)", () => {
    expect([...CREAM_RGB]).toEqual(hex("--cream"));
    expect([...ACCENT_RGB]).toEqual(hex("--accent"));
  });

  it("has ten brightness steps for each colour, from faint to whole", () => {
    expect(PALETTE).toHaveLength(20);
    expect(ALPHA[0]).toBe(26);
    expect(ALPHA[9]).toBe(255);
    expect(PALETTE[9] & 0xff).toBe(CREAM_RGB[0]);
    expect(PALETTE[19] & 0xff).toBe(ACCENT_RGB[0]);
  });
});

describe("paintBrain", () => {
  it("draws the still picture: something is lit, and every lit pixel is a palette colour", () => {
    const buf = new Uint32Array(plan.width * plan.height);
    paintBrain(buf, size, p, placed, none);
    expect(lit(buf)).toBeGreaterThan(1500);
    const known = new Set(PALETTE);
    for (const v of buf) if (v !== 0) expect(known.has(v)).toBe(true);
  });

  it("is the same picture every time it is drawn at rest (nothing moves without a wave)", () => {
    const a = new Uint32Array(plan.width * plan.height);
    const b = new Uint32Array(plan.width * plan.height);
    paintBrain(a, size, p, placed, none);
    paintBrain(b, size, p, placed, none, REST_T);
    expect(Array.from(a)).toEqual(Array.from(b));
  });

  it("draws nothing outside the buffer: a canvas too small for the brain is only cut, not overrun", () => {
    const small = new Uint32Array(50 * 40);
    paintBrain(small, { ...size, width: 50, height: 40 }, p, placed, none);
    expect(small.length).toBe(2000);
    expect(lit(small)).toBeLessThan(2000);
  });

  it("clears the buffer first", () => {
    const buf = new Uint32Array(plan.width * plan.height).fill(123);
    paintBrain(buf, size, p, placed, none);
    expect(buf.includes(123)).toBe(false);
  });

  it("lights more of the dust where a wave is, and turns some of it orange", () => {
    const rest = new Uint32Array(plan.width * plan.height);
    paintBrain(rest, size, p, placed, none);
    const w = createWaves(seededRandom(1), () => true);
    w.spawn(plan.cssWidth / 2, plan.cssHeight / 2, 0);
    w.step(3, plan.k);
    const wave = new Uint32Array(plan.width * plan.height);
    paintBrain(wave, size, p, placed, w.field);
    expect(Array.from(wave)).not.toEqual(Array.from(rest));
    expect(orange(wave)).toBeGreaterThan(orange(rest));
  });

  it("is the still picture again once the waves are gone", () => {
    const rest = new Uint32Array(plan.width * plan.height);
    paintBrain(rest, size, p, placed, none);
    const w = createWaves(seededRandom(1), () => true);
    w.spawn(200, 150, 0);
    w.step(60, plan.k);
    const after = new Uint32Array(plan.width * plan.height);
    paintBrain(after, size, p, placed, w.field);
    expect(Array.from(after)).toEqual(Array.from(rest));
  });
});
