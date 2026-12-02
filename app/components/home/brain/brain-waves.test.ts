import { describe, expect, it } from "vitest";
import { FADE_S, GROW_MIN_S, GROW_SPAN_S, MAX_WAVES, SPAWN_GAP_S, createWaves } from "./brain-waves";
import { seededRandom } from "./seeded";

const anywhere = () => true;
const longest = GROW_MIN_S + GROW_SPAN_S + FADE_S;

describe("a wave", () => {
  it("starts where it may, and not where it may not", () => {
    const w = createWaves(seededRandom(1), (x) => x < 100);
    expect(w.spawn(50, 50, 0)).toBe(true);
    expect(w.spawn(150, 50, 1)).toBe(false);
  });

  it("is spaced: another one waits for the gap", () => {
    const w = createWaves(seededRandom(1), anywhere);
    expect(w.spawn(10, 10, 5)).toBe(true);
    expect(w.spawn(20, 10, 5 + SPAWN_GAP_S - 0.01)).toBe(false);
    expect(w.spawn(20, 10, 5 + SPAWN_GAP_S + 0.001)).toBe(true);
  });

  it("never has more than seven alive at once, and a gone one gives its place back", () => {
    const w = createWaves(seededRandom(1), anywhere);
    let t = 0;
    let made = 0;
    for (let i = 0; i < 12; i++, t += SPAWN_GAP_S) if (w.spawn(i, i, t)) made++;
    expect(made).toBe(MAX_WAVES);
    w.step(t, 1);
    expect(w.field.count).toBe(MAX_WAVES);
    expect(w.spawn(1, 1, t + longest + 1)).toBe(true);
  });

  it("is the same wave for the same random source", () => {
    const run = () => {
      const w = createWaves(seededRandom(5), anywhere);
      w.spawn(30, 40, 2);
      w.step(4, 1);
      return [w.field.radius[0], w.field.strength[0]];
    };
    expect(run()).toEqual(run());
  });
});

describe("the wave field", () => {
  it("grows from nothing, comes in, and is a ring that widens", () => {
    const w = createWaves(seededRandom(2), anywhere);
    w.spawn(100, 80, 10);
    w.step(10, 1);
    expect(w.field.count).toBe(1);
    expect(w.field.radius[0]).toBe(0);
    expect(w.field.strength[0]).toBe(0);
    w.step(11, 1);
    const early = w.field.radius[0];
    w.step(13, 1);
    expect(w.field.radius[0]).toBeGreaterThan(early);
    expect(w.field.strength[0]).toBeGreaterThan(0.9);
    expect(w.field.cx[0]).toBe(100);
    expect(w.field.cy[0]).toBe(80);
  });

  it("scales its radius by the brain's size", () => {
    const w = createWaves(seededRandom(2), anywhere);
    w.spawn(0, 0, 0);
    w.step(2, 1);
    const one = w.field.radius[0];
    w.step(2, 2);
    expect(w.field.radius[0]).toBeCloseTo(one * 2, 5);
  });

  it("fades to nothing at the end of its life and then is gone", () => {
    const w = createWaves(() => 1 - 1e-9, anywhere); // the longest life
    w.spawn(10, 10, 0);
    w.step(longest - 0.05, 1);
    expect(w.field.count).toBe(1);
    expect(w.field.strength[0]).toBeLessThan(0.01);
    expect(w.alive(longest - 0.05)).toBe(true);
    w.step(longest + 0.01, 1);
    expect(w.field.count).toBe(0);
    expect(w.alive(longest + 0.01)).toBe(false);
  });

  it("decays to nothing: with no pointer, every wave is gone within seven seconds", () => {
    const w = createWaves(seededRandom(9), anywhere);
    for (let i = 0; i < 7; i++) w.spawn(i, i, i * SPAWN_GAP_S);
    const last = 6 * SPAWN_GAP_S;
    expect(w.alive(last + 0.1)).toBe(true);
    expect(w.alive(last + 7)).toBe(false);
    w.step(last + 7, 1);
    expect(w.field.count).toBe(0);
  });

  it("is cleared at once by clear (a resize)", () => {
    const w = createWaves(seededRandom(9), anywhere);
    w.spawn(1, 1, 0);
    w.clear();
    expect(w.alive(0.1)).toBe(false);
    expect(w.field.count).toBe(0);
    expect(w.spawn(1, 1, 0.1)).toBe(true);
  });
});
