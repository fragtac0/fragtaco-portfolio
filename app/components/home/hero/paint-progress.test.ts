import { describe, expect, it } from "vitest";
import { REDUCED_REVEAL_MS, revealDuration, revealEase, runProgress } from "./paint-progress";

describe("runProgress", () => {
  it("runs from 0 to 1 over its length and holds at the ends", () => {
    expect(runProgress(1000, 1000, 500)).toBe(0);
    expect(runProgress(1250, 1000, 500)).toBe(0.5);
    expect(runProgress(1500, 1000, 500)).toBe(1);
    expect(runProgress(9000, 1000, 500)).toBe(1);
  });
  it("is over at once for a run of no length, whatever the clocks say (never the bare first frame)", () => {
    expect(runProgress(1000, 1000, 0)).toBe(1);
    expect(runProgress(990, 1000, 0)).toBe(1); // the frame time is earlier than the time the run was started
    expect(runProgress(1010, 1000, 0)).toBe(1);
    expect(runProgress(1000, 1000, Number.NaN)).toBe(1);
  });
  it("is 0 for a run that has not started yet", () => {
    expect(runProgress(990, 1000, 500)).toBe(0);
  });
});

describe("revealDuration", () => {
  it("keeps a reveal of 0 ms at once, under reduced motion too", () => {
    expect(revealDuration(0, false)).toBe(0);
    expect(revealDuration(0, true)).toBe(0);
  });
  it("turns an animated reveal into the 400 ms fade under reduced motion only", () => {
    expect(revealDuration(1500, false)).toBe(1500);
    expect(revealDuration(1500, true)).toBe(REDUCED_REVEAL_MS);
  });
});

describe("revealEase", () => {
  it("is the curve the first reveal has always had: 1 - (1 - k)^2.2, from 0 to 1", () => {
    expect(revealEase(0)).toBe(0);
    expect(revealEase(1)).toBe(1);
    for (const k of [0.05, 0.25, 0.5, 0.75, 0.95]) expect(revealEase(k)).toBe(1 - Math.pow(1 - k, 2.2));
  });
  it("only ever rises, and is ahead of a straight line (it starts fast)", () => {
    let last = -1;
    for (let i = 0; i <= 20; i++) {
      const v = revealEase(i / 20);
      expect(v).toBeGreaterThanOrEqual(last);
      if (i > 0 && i < 20) expect(v).toBeGreaterThan(i / 20);
      last = v;
    }
  });
});
