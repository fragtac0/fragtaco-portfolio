import { afterEach, describe, expect, it, vi } from "vitest";
import { afterSettled, changePage } from "./page-change";
import { fakeEnvironment, sleep, tick } from "./page-change-fake";

describe("afterSettled", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("runs after the quiet time when nothing is changing, and not before", () => {
    vi.useFakeTimers();
    vi.stubGlobal("window", { setTimeout, clearTimeout });
    const fn = vi.fn();
    afterSettled(1500, fn);
    vi.advanceTimersByTime(1499);
    expect(fn).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("can be cancelled", () => {
    vi.useFakeTimers();
    vi.stubGlobal("window", { setTimeout, clearTimeout });
    const fn = vi.fn();
    const cancel = afterSettled(100, fn);
    cancel();
    vi.advanceTimersByTime(500);
    expect(fn).not.toHaveBeenCalled();
  });

  it("starts the quiet time when the change is over, not when it began", async () => {
    const env = fakeEnvironment();
    const r = env.router("/work");
    const done = changePage(r.navigate, "/work");
    const fn = vi.fn();
    afterSettled(40, fn);
    await sleep(80); // longer than the quiet time, but the change is still running
    expect(fn).not.toHaveBeenCalled();
    r.dataArrives();
    await tick();
    env.transitions[0].finish();
    await done;
    expect(fn).not.toHaveBeenCalled();
    await sleep(80);
    expect(fn).toHaveBeenCalledTimes(1);
  });
});
