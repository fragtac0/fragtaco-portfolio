import { describe, expect, it } from "vitest";
import { LIFT_POLL_MS } from "../home/hero/loader-timeline";
import { FLIGHT_EASE } from "./work-loader-flip";
import { WORK_LOADER, WORK_LOCK_MS, WORK_SEQUENCE_MS, wipePlan, workCueDue, workOpenFits } from "./work-loader-timeline";

/** y of a CSS cubic-bezier(x1, y1, x2, y2) at time x (by bisection on x), to check a curve's progress. */
function bezier(x1: number, y1: number, x2: number, y2: number, x: number): number {
  const at = (t: number, a: number, b: number) => 3 * (1 - t) * (1 - t) * t * a + 3 * (1 - t) * t * t * b + t * t * t;
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (at(mid, x1, x2) < x) lo = mid;
    else hi = mid;
  }
  return at((lo + hi) / 2, y1, y2);
}

describe("WORK_LOADER", () => {
  it("has one cue, at 3.3 s on the cover's clock", () => {
    expect(WORK_LOADER.cue).toBe(3300);
    expect(Object.keys(WORK_LOADER).sort()).toEqual(["cue", "fadeMs", "logoMs", "readyMaxWait", "wipeAt", "wipeMs", "wipeSpare"]);
  });
  it("glides the solid logo for 1000 ms and wipes the page for 900 ms, starting the wipe 900 ms after the cue", () => {
    expect(WORK_LOADER.logoMs).toBe(1000);
    expect(WORK_LOADER.wipeAt).toBe(900);
    expect(WORK_LOADER.wipeMs).toBe(900);
  });
  it("gives the wipe's last frame 50 ms to be drawn before the loader ends", () => {
    expect(WORK_LOADER.wipeSpare).toBe(50);
  });
  it("starts the wipe in the glide's last 100 ms, where the glide's in-out ease is within 1% of its end (FLIGHT_EASE, see the flip test)", () => {
    expect(WORK_LOADER.logoMs - WORK_LOADER.wipeAt).toBe(100);
    expect(FLIGHT_EASE).toBe("cubic-bezier(0.65, 0, 0.35, 1)");
    const progress = bezier(0.65, 0, 0.35, 1, WORK_LOADER.wipeAt / WORK_LOADER.logoMs);
    expect(progress).toBeGreaterThan(0.99);
    expect(progress).toBeLessThan(1);
  });
  it("sends the logo off after its last group has risen and faded in (2560 ms + 0.6 s on the cover's clock, which is 3160 ms)", () => {
    expect(WORK_LOADER.cue).toBeGreaterThanOrEqual(2560 + 600);
  });
  it("keeps the plain fade's own time: the black fades out over 450 ms; the head script waits at most 1.5 s for the cue", () => {
    expect(WORK_LOADER.fadeMs).toBe(450);
    expect(WORK_LOADER.readyMaxWait).toBe(1500);
  });
  it("takes 1.85 s from the cue to the end (the landing, the wipe and its spare), and 5.15 s in all when nothing waits", () => {
    expect(WORK_SEQUENCE_MS).toBe(WORK_LOADER.wipeAt + WORK_LOADER.wipeMs + WORK_LOADER.wipeSpare);
    expect(WORK_SEQUENCE_MS).toBe(1850);
    expect(WORK_LOADER.cue + WORK_SEQUENCE_MS).toBe(5150);
  });
  it("outlasts the glide: the wipe runs past its end", () => {
    expect(WORK_SEQUENCE_MS).toBeGreaterThan(WORK_LOADER.logoMs);
  });
});

describe("WORK_LOCK_MS", () => {
  it("is the cue, the longest it waits, the whole sequence and a poll and 100 ms more: 6.85 s", () => {
    expect(WORK_LOCK_MS).toBe(WORK_LOADER.cue + WORK_LOADER.readyMaxWait + WORK_SEQUENCE_MS + LIFT_POLL_MS + 100);
    expect(WORK_LOCK_MS).toBe(6850);
  });
  it("is after the end of the slowest sequence: the first poll at or past the cue's cap starts it, and its whole sequence ends later", () => {
    let t: number = WORK_LOADER.cue;
    while (!workCueDue({ now: t, shown: 0, fontsReady: false })) t += LIFT_POLL_MS;
    expect(t + WORK_SEQUENCE_MS).toBeLessThan(WORK_LOCK_MS);
  });
});

describe("workCueDue", () => {
  it("is not due before the cover's animations reach 3.3 s, fonts or not", () => {
    expect(workCueDue({ now: 0, shown: null, fontsReady: true })).toBe(false);
    expect(workCueDue({ now: WORK_LOADER.cue - 1, shown: null, fontsReady: true })).toBe(false);
    expect(workCueDue({ now: WORK_LOADER.cue + 400, shown: WORK_LOADER.cue - 1, fontsReady: true })).toBe(false);
  });
  it("is due at 3.3 s when the fonts are ready", () => {
    expect(workCueDue({ now: WORK_LOADER.cue, shown: null, fontsReady: true })).toBe(true);
    expect(workCueDue({ now: WORK_LOADER.cue + 400, shown: WORK_LOADER.cue, fontsReady: true })).toBe(true);
  });
  it("waits for the fonts, then is due regardless 1.5 s after the cue on the head script's clock, whatever the cover has played", () => {
    expect(workCueDue({ now: WORK_LOADER.cue, shown: null, fontsReady: false })).toBe(false);
    expect(workCueDue({ now: WORK_LOADER.cue + WORK_LOADER.readyMaxWait - 1, shown: null, fontsReady: false })).toBe(false);
    expect(workCueDue({ now: WORK_LOADER.cue + WORK_LOADER.readyMaxWait, shown: null, fontsReady: false })).toBe(true);
    expect(workCueDue({ now: WORK_LOADER.cue + WORK_LOADER.readyMaxWait, shown: 0, fontsReady: false })).toBe(true);
  });
  it("never reads a clock that runs ahead of the head script's as the cue", () => {
    expect(workCueDue({ now: WORK_LOADER.cue - 1, shown: WORK_LOADER.cue + 500, fontsReady: true })).toBe(false);
  });
  it("waits for the cover's animations to have run to the cue when the head script's clock is ahead of them (a cold visit)", () => {
    expect(workCueDue({ now: WORK_LOADER.cue + 399, shown: WORK_LOADER.cue - 1, fontsReady: true })).toBe(false);
    expect(workCueDue({ now: WORK_LOADER.cue + 400, shown: WORK_LOADER.cue, fontsReady: true })).toBe(true);
  });
});

describe("workOpenFits", () => {
  it("fits at the cue and at the cue's cap, and a poll past the cap, which is the latest a cue is found", () => {
    expect(workOpenFits(WORK_LOADER.cue)).toBe(true);
    expect(workOpenFits(WORK_LOADER.cue + WORK_LOADER.readyMaxWait)).toBe(true);
    expect(workOpenFits(WORK_LOADER.cue + WORK_LOADER.readyMaxWait + LIFT_POLL_MS)).toBe(true);
  });
  it("does not fit a millisecond later: the sequence would still be running when the head script's failsafe unlocks the page", () => {
    expect(workOpenFits(WORK_LOADER.cue + WORK_LOADER.readyMaxWait + LIFT_POLL_MS + 1)).toBe(false);
    expect(workOpenFits(5000)).toBe(false);
  });
  it("counts the whole sequence, not the glide alone: a start that the glide would fit in, but the wipe would not, is refused", () => {
    const start = WORK_LOCK_MS - 100 - WORK_LOADER.logoMs;
    expect(start + WORK_LOADER.logoMs + 100).toBeLessThanOrEqual(WORK_LOCK_MS);
    expect(workOpenFits(start)).toBe(false);
  });
  it("leaves 100 ms between the end of the latest sequence and the lock bound: the latest start is WORK_LOCK_MS - 100 - 1850", () => {
    let latest = 0;
    for (let t = 0; t <= WORK_LOCK_MS; t++) if (workOpenFits(t)) latest = t;
    expect(latest).toBe(WORK_LOCK_MS - 100 - WORK_SEQUENCE_MS);
    expect(latest).toBe(4900);
    expect(WORK_LOCK_MS - (latest + WORK_SEQUENCE_MS)).toBe(100);
  });
});

describe("wipePlan", () => {
  it("when the logo glides: the wipe starts as the glide all but ends, 100 ms before it", () => {
    const p = wipePlan(true);
    expect(p).toEqual({ landAt: 900 });
    expect(p.landAt).toBe(WORK_LOADER.logoMs - 100);
  });
  it("when it does not: the wipe starts at once, and takes the logo away in the centre", () => {
    expect(wipePlan(false)).toEqual({ landAt: 0 });
  });
  it("has no end: the run times it from the landing, wipeMs + wipeSpare after it, so a late landing cannot cut the wipe short", () => {
    for (const travels of [true, false]) expect(wipePlan(travels)).not.toHaveProperty("endAt");
    expect(wipePlan(true).landAt + WORK_LOADER.wipeMs + WORK_LOADER.wipeSpare).toBe(WORK_SEQUENCE_MS);
  });
});
