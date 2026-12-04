import { describe, expect, it } from "vitest";
import { LIFT_POLL_MS, LOADER } from "../home/hero/loader-timeline";
import { revealEase } from "../home/hero/paint-progress";
import { FLIGHT_EASE } from "./work-loader-flip";
import { WORK_GLOW_MS, WORK_LOADER, WORK_LOCK_MS, WORK_SEQUENCE_MS, wipePlan, workCueDue, workLiftPlan, workOpenFits } from "./work-loader-timeline";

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
  it("opens at home's own reveal cue and takes 1.6 s", () => {
    expect(WORK_LOADER.open).toBe(LOADER.reveal);
    expect(WORK_LOADER.open).toBe(2800);
    expect(WORK_LOADER.openMs).toBe(1600);
  });
  it("sets the solid logo off 1500 ms into the opening, for 1600 ms, wipes it into the page's logo from 3000 ms for 800 ms", () => {
    expect(WORK_LOADER.logoAt).toBe(1500);
    expect(WORK_LOADER.logoMs).toBe(1600);
    expect(WORK_LOADER.wipeAt).toBe(3000);
    expect(WORK_LOADER.wipeMs).toBe(800);
    expect(WORK_LOADER.logoFadeMs).toBe(300);
  });
  it("sets the logo off only when the black is open: home's reveal ease is within half a percent of its end by then", () => {
    expect(WORK_LOADER.logoAt).toBeLessThan(WORK_LOADER.openMs);
    expect(revealEase(WORK_LOADER.logoAt / WORK_LOADER.openMs)).toBeGreaterThan(0.995);
  });
  it("starts the wipe in the glide's last 100 ms, where the glide's in-out ease is within half a percent of its end (FLIGHT_EASE, see the flip test)", () => {
    const into = WORK_LOADER.wipeAt - WORK_LOADER.logoAt;
    expect(WORK_LOADER.logoMs - into).toBe(100);
    expect(FLIGHT_EASE).toBe("cubic-bezier(0.65, 0, 0.35, 1)");
    const progress = bezier(0.65, 0, 0.35, 1, into / WORK_LOADER.logoMs);
    expect(progress).toBeGreaterThan(0.995);
    expect(progress).toBeLessThan(1);
  });
  it("has the glow gone as the wipe begins: it fades over the flight's time up to the wipe (1500 ms), not over the whole glide, so the mask has none to cut", () => {
    expect(WORK_GLOW_MS).toBe(1500);
    expect(WORK_LOADER.logoAt + WORK_GLOW_MS).toBe(WORK_LOADER.wipeAt);
    expect(WORK_GLOW_MS).toBeLessThan(WORK_LOADER.logoMs);
  });
  it("starts the logo's glide after its last group has faded in (2560 ms + 0.6 s on the cover's clock, which is 3160 ms), when the opening is not delayed", () => {
    expect(WORK_LOADER.open + WORK_LOADER.logoAt).toBeGreaterThanOrEqual(2560 + 600);
  });
  it("keeps the plain fade's own times: lifts at 3.3 s, fades out over 450 ms", () => {
    expect(WORK_LOADER.lift).toBe(3300);
    expect(WORK_LOADER.fadeMs).toBe(450);
    expect(WORK_LOADER.readyMaxWait).toBe(1500);
  });
  it("takes 3.8 s from the opening's start to its end, and 6.6 s in all when nothing waits", () => {
    expect(WORK_SEQUENCE_MS).toBe(WORK_LOADER.wipeAt + WORK_LOADER.wipeMs);
    expect(WORK_SEQUENCE_MS).toBe(3800);
    expect(WORK_LOADER.open + WORK_SEQUENCE_MS).toBe(6600);
  });
  it("outlasts the black's opening: the cover is transparent and the canvas gone long before the end", () => {
    expect(WORK_SEQUENCE_MS).toBeGreaterThan(WORK_LOADER.openMs);
  });
});

describe("WORK_LOCK_MS", () => {
  it("is the cue, the longest it waits, the whole sequence and a poll and 100 ms more: 8.3 s", () => {
    expect(WORK_LOCK_MS).toBe(WORK_LOADER.open + WORK_LOADER.readyMaxWait + WORK_SEQUENCE_MS + LIFT_POLL_MS + 100);
    expect(WORK_LOCK_MS).toBe(8300);
  });
  it("is after the end of the slowest opening: the first poll at or past the cue's cap starts it, and its whole sequence ends later", () => {
    let t: number = WORK_LOADER.open;
    while (!workCueDue({ now: t, shown: 0, fontsReady: false })) t += LIFT_POLL_MS;
    expect(t + WORK_SEQUENCE_MS).toBeLessThan(WORK_LOCK_MS);
  });
  it("is after the end of the slowest plain fade too (a canvas that never drew, then fonts that never came)", () => {
    // the cue is found at the cap, the canvas is given up there, and then the plain fade lifts at its own cap
    let t: number = WORK_LOADER.open;
    while (!workCueDue({ now: t, shown: 0, fontsReady: false })) t += LIFT_POLL_MS;
    while (workLiftPlan({ now: t, shown: 0, fontsReady: false }) === "wait") t += LIFT_POLL_MS;
    expect(t).toBeLessThan(WORK_LOCK_MS);
  });
});

describe("workCueDue", () => {
  it("is not due before the cover's animations reach 2.8 s, fonts or not", () => {
    expect(workCueDue({ now: 0, shown: null, fontsReady: true })).toBe(false);
    expect(workCueDue({ now: WORK_LOADER.open - 1, shown: null, fontsReady: true })).toBe(false);
    expect(workCueDue({ now: WORK_LOADER.open + 400, shown: WORK_LOADER.open - 1, fontsReady: true })).toBe(false);
  });
  it("is due at 2.8 s when the fonts are ready", () => {
    expect(workCueDue({ now: WORK_LOADER.open, shown: null, fontsReady: true })).toBe(true);
    expect(workCueDue({ now: WORK_LOADER.open + 400, shown: WORK_LOADER.open, fontsReady: true })).toBe(true);
  });
  it("waits for the fonts, then is due regardless 1.5 s after the cue on the head script's clock, whatever the cover has played", () => {
    expect(workCueDue({ now: WORK_LOADER.open, shown: null, fontsReady: false })).toBe(false);
    expect(workCueDue({ now: WORK_LOADER.open + WORK_LOADER.readyMaxWait - 1, shown: null, fontsReady: false })).toBe(false);
    expect(workCueDue({ now: WORK_LOADER.open + WORK_LOADER.readyMaxWait, shown: null, fontsReady: false })).toBe(true);
    expect(workCueDue({ now: WORK_LOADER.open + WORK_LOADER.readyMaxWait, shown: 0, fontsReady: false })).toBe(true);
  });
  it("never reads a clock that runs ahead of the head script's as the cue", () => {
    expect(workCueDue({ now: WORK_LOADER.open - 1, shown: WORK_LOADER.open + 500, fontsReady: true })).toBe(false);
  });
});

describe("workOpenFits", () => {
  it("fits at the cue and at the cue's cap, and a poll past the cap, which is the latest a cue is found", () => {
    expect(workOpenFits(WORK_LOADER.open)).toBe(true);
    expect(workOpenFits(WORK_LOADER.open + WORK_LOADER.readyMaxWait)).toBe(true);
    expect(workOpenFits(WORK_LOADER.open + WORK_LOADER.readyMaxWait + LIFT_POLL_MS)).toBe(true);
  });
  it("does not fit a millisecond later: the sequence would still be running when the head script's failsafe unlocks the page", () => {
    expect(workOpenFits(WORK_LOADER.open + WORK_LOADER.readyMaxWait + LIFT_POLL_MS + 1)).toBe(false);
    expect(workOpenFits(5000)).toBe(false);
  });
  it("counts the whole sequence, not the black's opening alone: a start that the opening would fit in, but the wipe would not, is refused", () => {
    const start = WORK_LOCK_MS - 100 - WORK_LOADER.openMs;
    expect(start + WORK_LOADER.openMs + 100).toBeLessThanOrEqual(WORK_LOCK_MS);
    expect(workOpenFits(start)).toBe(false);
  });
  it("leaves 100 ms between the end of the latest sequence and the lock bound: the latest start is WORK_LOCK_MS - 100 - 3800", () => {
    let latest = 0;
    for (let t = 0; t <= WORK_LOCK_MS; t++) if (workOpenFits(t)) latest = t;
    expect(latest).toBe(WORK_LOCK_MS - 100 - WORK_SEQUENCE_MS);
    expect(WORK_LOCK_MS - (latest + WORK_SEQUENCE_MS)).toBe(100);
  });
});

describe("wipePlan", () => {
  it("when the logo flies: the CSS takes the solid logo away (no fade by script), the wipe starts as the glide all but ends, and the sequence ends with it", () => {
    const p = wipePlan(true);
    expect(p).toEqual({ fadeAt: null, landAt: 3000, endAt: 3800 });
    expect(p.landAt).toBe(WORK_LOADER.logoAt + WORK_LOADER.logoMs - 100);
    expect(p.endAt).toBe(p.landAt + WORK_LOADER.wipeMs);
    expect(p.endAt).toBe(WORK_SEQUENCE_MS);
  });
  it("when it does not: the solid logo fades at its own cue, the page's logo is wiped in when that is done (so never both), and the sequence ends with that wipe, earlier", () => {
    const p = wipePlan(false);
    expect(p.fadeAt).toBe(WORK_LOADER.logoAt);
    expect(p.landAt).toBe(p.fadeAt === null ? -1 : p.fadeAt + WORK_LOADER.logoFadeMs);
    expect(p).toEqual({ fadeAt: 1500, landAt: 1800, endAt: 2600 });
    expect(p.endAt).toBe(p.landAt + WORK_LOADER.wipeMs);
    expect(p.endAt).toBeLessThan(WORK_SEQUENCE_MS);
  });
  it("always lets the page's logo in at or after the moment the solid logo is told to go, never before", () => {
    for (const travels of [true, false]) {
      const p = wipePlan(travels);
      expect(p.landAt).toBeGreaterThanOrEqual(p.fadeAt ?? 0);
    }
  });
});

describe("workLiftPlan (the plain fade)", () => {
  it("never lifts before the nominal time, fonts or not", () => {
    expect(workLiftPlan({ now: 0, shown: null, fontsReady: true })).toBe("wait");
    expect(workLiftPlan({ now: WORK_LOADER.lift - 1, shown: null, fontsReady: true })).toBe("wait");
  });
  it("lifts at the nominal time when the fonts are ready", () => {
    expect(workLiftPlan({ now: WORK_LOADER.lift, shown: null, fontsReady: true })).toBe("lift");
    expect(workLiftPlan({ now: WORK_LOADER.lift + 400, shown: null, fontsReady: true })).toBe("lift");
  });
  it("waits for the fonts after the nominal time", () => {
    expect(workLiftPlan({ now: WORK_LOADER.lift, shown: null, fontsReady: false })).toBe("wait");
    expect(workLiftPlan({ now: WORK_LOADER.lift + WORK_LOADER.readyMaxWait - 1, shown: null, fontsReady: false })).toBe("wait");
  });
  it("lifts regardless 1.5 s after the nominal time", () => {
    expect(workLiftPlan({ now: WORK_LOADER.lift + WORK_LOADER.readyMaxWait, shown: null, fontsReady: false })).toBe("lift");
    expect(workLiftPlan({ now: 20000, shown: null, fontsReady: false })).toBe("lift");
  });
  it("always lifts before the head script's failsafe could: the last poll after the cap is under WORK_LOCK_MS", () => {
    // the poll runs every LIFT_POLL_MS from the nominal time; the first one at or past the cap lifts
    let t: number = WORK_LOADER.lift;
    while (workLiftPlan({ now: t, shown: null, fontsReady: false }) === "wait") t += LIFT_POLL_MS;
    expect(t).toBeLessThan(WORK_LOCK_MS);
  });
});

describe("workLiftPlan and the cover's own clock", () => {
  // On a cold visit the animations start with the first style pass, later than the head script. The lift follows the animations.
  it("waits while the animations have not reached the nominal time, though the head script's clock has", () => {
    expect(workLiftPlan({ now: WORK_LOADER.lift, shown: WORK_LOADER.lift - 400, fontsReady: true })).toBe("wait");
    expect(workLiftPlan({ now: WORK_LOADER.lift + 399, shown: WORK_LOADER.lift - 1, fontsReady: true })).toBe("wait");
  });
  it("lifts when the animations reach it", () => {
    expect(workLiftPlan({ now: WORK_LOADER.lift + 400, shown: WORK_LOADER.lift, fontsReady: true })).toBe("lift");
  });
  it("still waits for the fonts then", () => {
    expect(workLiftPlan({ now: WORK_LOADER.lift + 400, shown: WORK_LOADER.lift, fontsReady: false })).toBe("wait");
  });
  it("lifts at the cap on the head script's clock however little has played (styles that never came, a tab in the background)", () => {
    expect(workLiftPlan({ now: WORK_LOADER.lift + WORK_LOADER.readyMaxWait, shown: 0, fontsReady: true })).toBe("lift");
  });
  it("never lifts early on a clock that reads ahead of the head script's", () => {
    expect(workLiftPlan({ now: WORK_LOADER.lift - 1, shown: WORK_LOADER.lift + 500, fontsReady: true })).toBe("wait");
  });
});
