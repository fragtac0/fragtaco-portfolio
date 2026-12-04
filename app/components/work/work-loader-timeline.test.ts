import { describe, expect, it } from "vitest";
import { LIFT_POLL_MS } from "../home/hero/loader-timeline";
import { LOADER } from "../home/hero/loader-timeline";
import { WORK_LOADER, WORK_LOCK_MS, dissolvePlan, workCueDue, workLiftPlan, workOpenFits } from "./work-loader-timeline";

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
  it("sets the solid logo off 500 ms into the opening, for 900 ms, and dissolves it for 300 ms, ending with the opening", () => {
    expect(WORK_LOADER.logoAt).toBe(500);
    expect(WORK_LOADER.logoMs).toBe(900);
    expect(WORK_LOADER.dissolveMs).toBe(300);
    expect(WORK_LOADER.dissolveAt + WORK_LOADER.dissolveMs).toBe(WORK_LOADER.openMs);
  });
  it("starts the dissolve in the glide's last 100 ms, where home's ease is within 1% of the end (the glide's ease is home's, see the css test)", () => {
    const into = WORK_LOADER.dissolveAt - WORK_LOADER.logoAt;
    expect(WORK_LOADER.logoMs - into).toBe(100);
    expect(bezier(0.16, 1, 0.3, 1, into / WORK_LOADER.logoMs)).toBeGreaterThan(0.99);
  });
  it("starts the logo's glide after its last group has faded in (2560 ms + 0.6 s on the cover's clock, which is 3160 ms), when the opening is not delayed", () => {
    expect(WORK_LOADER.open + WORK_LOADER.logoAt).toBeGreaterThanOrEqual(2560 + 600);
  });
  it("keeps the plain fade's own times: lifts at 3.3 s, fades out over 450 ms", () => {
    expect(WORK_LOADER.lift).toBe(3300);
    expect(WORK_LOADER.fadeMs).toBe(450);
    expect(WORK_LOADER.readyMaxWait).toBe(1500);
  });
  it("takes 4.4 s in all when nothing waits", () => {
    expect(WORK_LOADER.open + WORK_LOADER.openMs).toBe(4400);
  });
});

describe("WORK_LOCK_MS", () => {
  it("is the cue, the longest it waits, the opening and a poll and 100 ms more: 6.1 s", () => {
    expect(WORK_LOCK_MS).toBe(WORK_LOADER.open + WORK_LOADER.readyMaxWait + WORK_LOADER.openMs + LIFT_POLL_MS + 100);
    expect(WORK_LOCK_MS).toBe(6100);
  });
  it("is after the end of the slowest opening: the first poll at or past the cue's cap starts it, and it ends openMs later", () => {
    let t: number = WORK_LOADER.open;
    while (!workCueDue({ now: t, shown: 0, fontsReady: false })) t += LIFT_POLL_MS;
    expect(t + WORK_LOADER.openMs).toBeLessThan(WORK_LOCK_MS);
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
  it("does not fit a millisecond later: the opening would still be running when the head script's failsafe unlocks the page", () => {
    expect(workOpenFits(WORK_LOADER.open + WORK_LOADER.readyMaxWait + LIFT_POLL_MS + 1)).toBe(false);
    expect(workOpenFits(5000)).toBe(false);
  });
  it("leaves 100 ms between the end of the latest opening and the lock bound", () => {
    let latest = 0;
    for (let t = 0; t <= WORK_LOCK_MS; t++) if (workOpenFits(t)) latest = t;
    expect(WORK_LOCK_MS - (latest + WORK_LOADER.openMs)).toBe(100);
  });
});

describe("dissolvePlan", () => {
  it("when the logo flies: the dissolve and the page's logo come together, 300 ms before the opening ends", () => {
    const p = dissolvePlan(true);
    expect(p).toEqual({ fadeAt: 1300, landAt: 1300 });
    expect(p.landAt + WORK_LOADER.dissolveMs).toBe(WORK_LOADER.openMs);
  });
  it("when it does not: the solid logo fades at its own cue and the page's logo comes in when that is over, so never both", () => {
    const p = dissolvePlan(false);
    expect(p.fadeAt).toBe(WORK_LOADER.logoAt);
    expect(p.landAt).toBe(p.fadeAt + WORK_LOADER.dissolveMs);
    expect(p.landAt + WORK_LOADER.dissolveMs).toBeLessThanOrEqual(WORK_LOADER.openMs);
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
