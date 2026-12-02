import { describe, expect, it } from "vitest";
import { nextDelayMs } from "./painting-cycle";
import { FIRST_SETTLE_MS, preloadLeadMs, preloadWait } from "./preload-timing";

describe("the lead", () => {
  it("is 40% of the cycle: four of the ten seconds", () => {
    expect(nextDelayMs()).toBe(10000);
    expect(preloadLeadMs()).toBe(4000);
    expect(preloadLeadMs(20000)).toBe(8000);
  });
});

describe("preloadWait (the next painting is fetched when it is nearly needed)", () => {
  it("waits until four seconds before the change", () => {
    expect(preloadWait({ untilSwap: 10000, sinceFirstShown: 10000, saveData: false })).toBe(6000);
    expect(preloadWait({ untilSwap: 7200, sinceFirstShown: 20000, saveData: false })).toBe(3200);
  });

  it("is at once when the change is less than the lead away (the painting is late already)", () => {
    expect(preloadWait({ untilSwap: 3000, sinceFirstShown: 40000, saveData: false })).toBe(0);
    expect(preloadWait({ untilSwap: 0, sinceFirstShown: 40000, saveData: false })).toBe(0);
  });

  it("never starts before six seconds have passed since the first painting was shown", () => {
    // a first visit: the first change is 10 s after the loader ends and the first painting was shown 2 s ago
    expect(preloadWait({ untilSwap: 10000, sinceFirstShown: 2000, saveData: false })).toBe(6000);
    // and when the lead alone would be earlier than the settle time, the settle time wins
    expect(preloadWait({ untilSwap: 5000, sinceFirstShown: 1000, saveData: false })).toBe(FIRST_SETTLE_MS - 1000);
    expect(preloadWait({ untilSwap: 5000, sinceFirstShown: 0, saveData: false })).toBe(FIRST_SETTLE_MS);
  });

  it("is not ahead of time on a data-saver connection: null, the picture loads when its turn comes", () => {
    expect(preloadWait({ untilSwap: 10000, sinceFirstShown: 10000, saveData: true })).toBeNull();
  });

  it("is never negative and never later than the change itself plus the settle time", () => {
    for (const untilSwap of [0, 1, 3999, 4000, 4001, 10000]) {
      for (const sinceFirstShown of [0, 3000, 6000, 12000]) {
        const wait = preloadWait({ untilSwap, sinceFirstShown, saveData: false });
        expect(wait).toBeGreaterThanOrEqual(0);
        expect(wait).toBeLessThanOrEqual(Math.max(untilSwap, FIRST_SETTLE_MS));
      }
    }
  });
});
