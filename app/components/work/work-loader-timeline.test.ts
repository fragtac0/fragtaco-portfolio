import { describe, expect, it } from "vitest";
import { LIFT_POLL_MS } from "../home/hero/loader-timeline";
import { WORK_LOADER, WORK_LOCK_MS, workLiftPlan } from "./work-loader-timeline";

describe("WORK_LOADER", () => {
  it("lifts at 3.3 s, when the logo's last group has faded in (about 3.2 s), and fades out over 450 ms", () => {
    expect(WORK_LOADER.done).toBe(3300);
    expect(WORK_LOADER.fadeMs).toBe(450);
    expect(WORK_LOADER.readyMaxWait).toBe(1500);
  });
  it("locks the page for at most the lift's longest length and a poll: 4.9 s", () => {
    expect(WORK_LOCK_MS).toBe(WORK_LOADER.done + WORK_LOADER.readyMaxWait + LIFT_POLL_MS);
    expect(WORK_LOCK_MS).toBe(4900);
  });
});

describe("workLiftPlan", () => {
  it("never lifts before the nominal time, fonts or not", () => {
    expect(workLiftPlan({ now: 0, shown: null, fontsReady: true })).toBe("wait");
    expect(workLiftPlan({ now: WORK_LOADER.done - 1, shown: null, fontsReady: true })).toBe("wait");
  });
  it("lifts at the nominal time when the fonts are ready", () => {
    expect(workLiftPlan({ now: WORK_LOADER.done, shown: null, fontsReady: true })).toBe("lift");
    expect(workLiftPlan({ now: WORK_LOADER.done + 400, shown: null, fontsReady: true })).toBe("lift");
  });
  it("waits for the fonts after the nominal time", () => {
    expect(workLiftPlan({ now: WORK_LOADER.done, shown: null, fontsReady: false })).toBe("wait");
    expect(workLiftPlan({ now: WORK_LOADER.done + WORK_LOADER.readyMaxWait - 1, shown: null, fontsReady: false })).toBe("wait");
  });
  it("lifts regardless 1.5 s after the nominal time", () => {
    expect(workLiftPlan({ now: WORK_LOADER.done + WORK_LOADER.readyMaxWait, shown: null, fontsReady: false })).toBe("lift");
    expect(workLiftPlan({ now: 20000, shown: null, fontsReady: false })).toBe("lift");
  });
  it("always lifts before the head script's failsafe could: the last poll after the cap is under WORK_LOCK_MS", () => {
    // the poll runs every LIFT_POLL_MS from the nominal time; the first one at or past the cap lifts
    let t: number = WORK_LOADER.done;
    while (workLiftPlan({ now: t, shown: null, fontsReady: false }) === "wait") t += LIFT_POLL_MS;
    expect(t).toBeLessThan(WORK_LOCK_MS);
  });
});

describe("workLiftPlan and the cover's own clock", () => {
  // On a cold visit the animations start with the first style pass, later than the head script. The lift follows the animations.
  it("waits while the animations have not reached the nominal time, though the head script's clock has", () => {
    expect(workLiftPlan({ now: WORK_LOADER.done, shown: WORK_LOADER.done - 400, fontsReady: true })).toBe("wait");
    expect(workLiftPlan({ now: WORK_LOADER.done + 399, shown: WORK_LOADER.done - 1, fontsReady: true })).toBe("wait");
  });
  it("lifts when the animations reach it", () => {
    expect(workLiftPlan({ now: WORK_LOADER.done + 400, shown: WORK_LOADER.done, fontsReady: true })).toBe("lift");
  });
  it("still waits for the fonts then", () => {
    expect(workLiftPlan({ now: WORK_LOADER.done + 400, shown: WORK_LOADER.done, fontsReady: false })).toBe("wait");
  });
  it("lifts at the cap on the head script's clock however little has played (styles that never came, a tab in the background)", () => {
    expect(workLiftPlan({ now: WORK_LOADER.done + WORK_LOADER.readyMaxWait, shown: 0, fontsReady: true })).toBe("lift");
  });
  it("never lifts early on a clock that reads ahead of the head script's", () => {
    expect(workLiftPlan({ now: WORK_LOADER.done - 1, shown: WORK_LOADER.done + 500, fontsReady: true })).toBe("wait");
  });
});
