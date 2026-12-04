import { describe, expect, it } from "vitest";
import { revealEase } from "../home/hero/paint-progress";
import { GLASS_DPR_CAP, glassProgress, glassSize } from "./work-glass-math";

describe("glassProgress", () => {
  it("is home's reveal: the same easing of the same straight run", () => {
    expect(glassProgress(1000, 1000, 1600)).toBe(0);
    expect(glassProgress(1800, 1000, 1600)).toBe(revealEase(0.5));
    expect(glassProgress(2600, 1000, 1600)).toBe(1);
    expect(glassProgress(9999, 1000, 1600)).toBe(1);
  });
  it("is 0 for a frame earlier than the start (a frame's time can be before the performance.now() read at the start), never negative", () => {
    expect(glassProgress(990, 1000, 1600)).toBe(0);
  });
  it("is over at once for a run of no length", () => {
    expect(glassProgress(1000, 1000, 0)).toBe(1);
  });
});

describe("glassSize", () => {
  it("is the box at the device's pixel ratio, rounded", () => {
    expect(glassSize(1440, 900, 1)).toEqual({ width: 1440, height: 900 });
    expect(glassSize(1440.4, 900.4, 1)).toEqual({ width: 1440, height: 900 });
    expect(glassSize(1000, 800, 1.25)).toEqual({ width: 1250, height: 1000 });
  });
  it("caps the ratio at 1.5", () => {
    expect(GLASS_DPR_CAP).toBe(1.5);
    expect(glassSize(1440, 900, 2)).toEqual({ width: 2160, height: 1350 });
    expect(glassSize(1440, 900, 3)).toEqual({ width: 2160, height: 1350 });
  });
  it("takes a ratio that is not a number, or not positive, as 1", () => {
    expect(glassSize(100, 100, Number.NaN)).toEqual({ width: 100, height: 100 });
    expect(glassSize(100, 100, 0)).toEqual({ width: 100, height: 100 });
  });
  it("is 0 by 0 for a box with no size, so nothing is drawn into it", () => {
    expect(glassSize(0, 900, 1)).toEqual({ width: 0, height: 0 });
    expect(glassSize(1440, 0, 1)).toEqual({ width: 0, height: 0 });
    expect(glassSize(Number.NaN, 900, 1)).toEqual({ width: 0, height: 0 });
  });
});
