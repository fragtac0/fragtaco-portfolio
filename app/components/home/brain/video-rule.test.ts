import { describe, expect, it } from "vitest";
import { videoPlan, type VideoGate } from "./video-rule";

const ready: VideoGate = { near: true, onScreen: true, tab: true, settled: true, covered: false, reduced: false, failed: false, saveData: false };

describe("videoPlan", () => {
  it("loads and plays when the section is on screen and nothing hides or busies the page", () => {
    expect(videoPlan(ready)).toEqual({ load: true, play: true });
  });

  it("loads nothing until the section is near the screen", () => {
    expect(videoPlan({ ...ready, near: false, onScreen: false })).toEqual({ load: false, play: false });
  });

  it("loads when near but plays only while it is on screen", () => {
    expect(videoPlan({ ...ready, onScreen: false })).toEqual({ load: true, play: false });
  });

  it("pauses (and keeps what it loaded) in a hidden tab, under a layer and during a page change", () => {
    for (const part of [{ tab: false }, { covered: true }, { settled: false }]) {
      expect(videoPlan({ ...ready, ...part })).toEqual({ load: true, play: false });
    }
  });

  it("under reduced motion loads and plays nothing: the poster stays as a still picture", () => {
    expect(videoPlan({ ...ready, reduced: true })).toEqual({ load: false, play: false });
  });

  it("after a failure or a refused play the poster stays, and nothing more is loaded or played", () => {
    expect(videoPlan({ ...ready, failed: true })).toEqual({ load: false, play: false });
  });

  it("with Save-Data on loads and plays nothing: the still picture stays", () => {
    expect(videoPlan({ ...ready, saveData: true })).toEqual({ load: false, play: false });
  });

  it("never plays what it has not loaded", () => {
    for (let n = 0; n < 256; n++) {
      const g: VideoGate = { near: !!(n & 1), onScreen: !!(n & 2), tab: !!(n & 4), settled: !!(n & 8), covered: !!(n & 16), reduced: !!(n & 32), failed: !!(n & 64), saveData: !!(n & 128) };
      const plan = videoPlan(g);
      if (plan.play) expect(plan.load).toBe(true);
    }
  });
});
