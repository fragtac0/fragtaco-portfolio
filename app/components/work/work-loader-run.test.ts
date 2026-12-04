import { describe, expect, it } from "vitest";
import { INTRO_KEY } from "../../lib/intro-session";
import { LIFT_POLL_MS } from "../home/hero/loader-timeline";
import { startWorkLoader, type WorkLoaderEnv } from "./work-loader-run";
import { WORK_LOADER, WORK_LOCK_MS } from "./work-loader-timeline";

/** A fake browser: a clock, timers that run when the clock is moved, <html>'s classes, sessionStorage and the fonts. */
function fake(opts: {
  classes?: string[];
  t0?: number;
  now?: number;
  stored?: boolean;
  reduced?: boolean;
  hash?: string;
  throwStorage?: boolean;
  fonts?: "none" | "ready" | "pending" | "failed";
}) {
  let now = opts.now ?? 0;
  const present = new Set(opts.classes ?? []);
  const removed: string[] = [];
  const store = new Map<string, string>(opts.stored ? [[INTRO_KEY, "1"]] : []);
  const writes: string[] = [];
  const timers = new Map<number, { at: number; fn: () => void }>();
  let nextId = 1;
  const win: { __introT0?: number } = {};
  if (opts.t0 !== undefined) win.__introT0 = opts.t0;
  let resolveFonts: () => void = () => undefined;
  let rejectFonts: () => void = () => undefined;
  const kind = opts.fonts ?? "ready";
  const fonts =
    kind === "none"
      ? undefined
      : {
          ready:
            kind === "ready"
              ? Promise.resolve()
              : new Promise<void>((resolve, reject) => {
                  resolveFonts = resolve;
                  rejectFonts = () => reject(new Error("no font"));
                }),
        };
  const env: WorkLoaderEnv = {
    classes: {
      contains: (c) => present.has(c),
      remove: (...names) => {
        for (const c of names) {
          if (present.delete(c)) removed.push(c);
        }
      },
    },
    storage: () => {
      if (opts.throwStorage) throw new Error("blocked");
      return {
        getItem: (k) => store.get(k) ?? null,
        setItem: (k, v) => {
          writes.push(k);
          store.set(k, v);
        },
      };
    },
    reducedMotion: !!opts.reduced,
    hash: opts.hash ?? "",
    win,
    now: () => now,
    setTimeout: (fn, ms) => {
      timers.set(nextId, { at: now + ms, fn });
      return nextId++;
    },
    clearTimeout: (id) => void timers.delete(id),
    fonts,
  };
  /** Moves the clock forward in small steps, firing the timers that come due in order. */
  const advance = async (ms: number) => {
    const end = now + ms;
    for (;;) {
      await Promise.resolve();
      const due = [...timers.entries()].filter(([, t]) => t.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
      if (!due) break;
      timers.delete(due[0]);
      now = Math.max(now, due[1].at);
      due[1].fn();
    }
    now = end;
    await Promise.resolve();
  };
  return {
    env,
    present,
    removed,
    store,
    writes,
    win,
    timers,
    advance,
    resolveFonts: () => resolveFonts(),
    rejectFonts: () => rejectFonts(),
  };
}

const playing = { classes: ["intro"], t0: 100, now: 150 };

describe("startWorkLoader: join (the head script ran and the page is locked)", () => {
  it("schedules one lift at WORK_LOADER.done on the head script's clock, and does nothing before it", async () => {
    const f = fake(playing);
    startWorkLoader(f.env);
    expect([...f.timers.values()].map((t) => t.at)).toEqual([100 + WORK_LOADER.done]);
    await f.advance(WORK_LOADER.done - 51);
    expect(f.present.has("intro")).toBe(true);
    expect(f.store.size).toBe(0);
    expect(f.win.__introT0).toBe(100);
  });
  it("lifts at the nominal time with the fonts ready: classes off, flag set, clock forgotten", async () => {
    const f = fake({ ...playing, classes: ["intro"] });
    startWorkLoader(f.env);
    await f.advance(WORK_LOADER.done - 50);
    expect(f.removed).toEqual(["intro"]);
    expect(f.store.get(INTRO_KEY)).toBe("1");
    expect(f.win.__introT0).toBeUndefined();
    expect(f.timers.size).toBe(0);
  });
  it("lifts once, whatever the clock does after", async () => {
    const f = fake(playing);
    startWorkLoader(f.env);
    await f.advance(10000);
    expect(f.writes).toEqual([INTRO_KEY]);
    expect(f.removed).toEqual(["intro"]);
  });
  it("waits for the fonts past the nominal time, polling, and lifts the moment they are ready", async () => {
    const f = fake({ ...playing, fonts: "pending" });
    startWorkLoader(f.env);
    await f.advance(WORK_LOADER.done - 50 + 300);
    expect(f.present.has("intro")).toBe(true);
    expect([...f.timers.values()]).toHaveLength(1);
    f.resolveFonts();
    await f.advance(LIFT_POLL_MS);
    expect(f.present.has("intro")).toBe(false);
    expect(f.store.get(INTRO_KEY)).toBe("1");
  });
  it("lifts regardless 1.5 s past the nominal time when the fonts never come, and before the head script's failsafe (4.9 s)", async () => {
    const f = fake({ ...playing, fonts: "pending" });
    startWorkLoader(f.env);
    await f.advance(WORK_LOADER.done - 50 + WORK_LOADER.readyMaxWait - 1);
    expect(f.present.has("intro")).toBe(true);
    await f.advance(LIFT_POLL_MS);
    expect(f.present.has("intro")).toBe(false);
    expect(f.timers.size).toBe(0);
    expect(WORK_LOADER.done + WORK_LOADER.readyMaxWait + LIFT_POLL_MS).toBe(WORK_LOCK_MS);
  });
  it("does not wait for fonts that failed to load", async () => {
    const f = fake({ ...playing, fonts: "pending" });
    startWorkLoader(f.env);
    f.rejectFonts();
    await f.advance(WORK_LOADER.done - 50);
    expect(f.present.has("intro")).toBe(false);
  });
  it("does not wait where there is no font API", async () => {
    const f = fake({ ...playing, fonts: "none" });
    startWorkLoader(f.env);
    await f.advance(WORK_LOADER.done - 50);
    expect(f.present.has("intro")).toBe(false);
  });
  it("a bundle that joins late in the loader (the page clock well on) lifts at once, never before the nominal time", async () => {
    const f = fake({ classes: ["intro"], t0: 0, now: 3600 });
    startWorkLoader(f.env);
    await f.advance(0);
    expect(f.present.has("intro")).toBe(false);
  });
  it("blocked storage still lifts (the loader would play again next visit)", async () => {
    const f = fake({ ...playing, throwStorage: true });
    startWorkLoader(f.env);
    await f.advance(WORK_LOADER.done);
    expect(f.present.has("intro")).toBe(false);
  });
  it("stop clears the timer", () => {
    const f = fake(playing);
    const run = startWorkLoader(f.env);
    expect(f.timers.size).toBe(1);
    run.stop();
    expect(f.timers.size).toBe(0);
  });
  it("stop while polling clears the poll", async () => {
    const f = fake({ ...playing, fonts: "pending" });
    const run = startWorkLoader(f.env);
    await f.advance(WORK_LOADER.done - 50 + 100);
    expect(f.timers.size).toBe(1);
    run.stop();
    expect(f.timers.size).toBe(0);
  });
});

describe("startWorkLoader: late", () => {
  it("is late when the failsafe already took the class off: nothing is scheduled, the loader is marked seen", () => {
    const f = fake({ classes: ["intro-timeout"], t0: 0, now: WORK_LOCK_MS + 50 });
    startWorkLoader(f.env);
    expect(f.timers.size).toBe(0);
    expect(f.present.has("intro-timeout")).toBe(false);
    expect(f.store.get(INTRO_KEY)).toBe("1");
  });
  it("is late when the lock bound has passed even if the class is still there", () => {
    const f = fake({ classes: ["intro"], t0: 0, now: WORK_LOCK_MS });
    startWorkLoader(f.env);
    expect(f.timers.size).toBe(0);
    expect(f.present.size).toBe(0);
    expect(f.store.get(INTRO_KEY)).toBe("1");
  });
  it("is still a join just inside the bound, which is the work page's (a join at home's bound would be wrong here)", () => {
    const f = fake({ classes: ["intro"], t0: 0, now: WORK_LOCK_MS - 1 });
    startWorkLoader(f.env);
    expect(f.timers.size).toBe(1);
  });
  it("is late for a client-side arrival (the head script never ran): classes gone, marked seen, nothing plays", () => {
    const f = fake({});
    startWorkLoader(f.env);
    expect(f.timers.size).toBe(0);
    expect(f.store.get(INTRO_KEY)).toBe("1");
  });
});

describe("startWorkLoader: skip", () => {
  it.each([
    ["seen", { stored: true }],
    ["reduced motion", { reduced: true }],
    ["a deep link", { hash: "#reading" }],
  ])("when %s: the classes are gone, nothing is scheduled and nothing is written", (_name, opts) => {
    const f = fake({ classes: ["intro", "intro-timeout"], t0: 100, now: 150, ...opts });
    startWorkLoader(f.env);
    expect(f.present.size).toBe(0);
    expect(f.timers.size).toBe(0);
    expect(f.writes).toEqual([]);
  });
});

describe("startWorkLoader: leaving the page", () => {
  it("mid-loader: the classes come off, the loader is marked seen (so home takes its skipped form) and the clock is forgotten", async () => {
    const f = fake(playing);
    const run = startWorkLoader(f.env);
    await f.advance(1000);
    run.stop();
    run.leave();
    expect(f.present.size).toBe(0);
    expect(f.store.get(INTRO_KEY)).toBe("1");
    expect(f.win.__introT0).toBeUndefined();
    await f.advance(10000);
    expect(f.writes).toEqual([INTRO_KEY]);
  });
  it("after the lift: nothing more is written", async () => {
    const f = fake(playing);
    const run = startWorkLoader(f.env);
    await f.advance(WORK_LOADER.done);
    run.stop();
    run.leave();
    expect(f.writes).toEqual([INTRO_KEY]);
  });
  it("when the page was skipped: the classes are gone and nothing is marked", () => {
    const f = fake({ classes: ["intro"], t0: 100, now: 150, reduced: true });
    const run = startWorkLoader(f.env);
    run.stop();
    run.leave();
    expect(f.writes).toEqual([]);
  });
  it("StrictMode's immediate re-run: only stop runs for the first start, and the second start joins with the same clock", async () => {
    const f = fake(playing);
    const first = startWorkLoader(f.env);
    first.stop(); // the cleanup; leave is not called because a new run followed at once
    const second = startWorkLoader(f.env);
    expect(f.present.has("intro")).toBe(true);
    expect(f.win.__introT0).toBe(100);
    expect(f.timers.size).toBe(1);
    await f.advance(WORK_LOADER.done - 50);
    expect(f.present.has("intro")).toBe(false);
    second.stop();
  });
});

describe("startWorkLoader: the lift follows the cover's own animations", () => {
  // The animations start with the first style pass, which on a cold visit is later than the head script. `shown` is how far they have run.
  it("holds the lift while the animations are behind the head script's clock, and lifts when they reach the nominal time", async () => {
    const f = fake(playing);
    const lag = 400;
    startWorkLoader({ ...f.env, shown: () => f.env.now() - 100 - lag });
    await f.advance(WORK_LOADER.done - 50 + lag - LIFT_POLL_MS);
    expect(f.present.has("intro")).toBe(true);
    await f.advance(LIFT_POLL_MS);
    expect(f.present.has("intro")).toBe(false);
    expect(f.store.get(INTRO_KEY)).toBe("1");
  });
  it("lifts at the cap when the animations never start, before the head script's failsafe", async () => {
    const f = fake(playing);
    startWorkLoader({ ...f.env, shown: () => 0 });
    await f.advance(WORK_LOADER.done - 50 + WORK_LOADER.readyMaxWait - 1);
    expect(f.present.has("intro")).toBe(true);
    await f.advance(LIFT_POLL_MS);
    expect(f.present.has("intro")).toBe(false);
    expect(f.env.now() - 100).toBeLessThan(WORK_LOCK_MS);
  });
  it("uses the head script's clock when the browser cannot say how far they have run", async () => {
    const f = fake(playing);
    startWorkLoader({ ...f.env, shown: () => null });
    await f.advance(WORK_LOADER.done - 50);
    expect(f.present.has("intro")).toBe(false);
  });
});

describe("startWorkLoader: the Tab key is held while the cover is up", () => {
  const held = () => {
    const log: string[] = [];
    return { log, holdTab: () => (log.push("hold"), () => void log.push("release")) };
  };
  it("holds it on a join and lets it go at the lift", async () => {
    const f = fake(playing);
    const h = held();
    startWorkLoader({ ...f.env, holdTab: h.holdTab });
    expect(h.log).toEqual(["hold"]);
    await f.advance(WORK_LOADER.done - 50);
    expect(h.log).toEqual(["hold", "release"]);
  });
  it("lets it go once when the visitor leaves mid-loader", () => {
    const f = fake(playing);
    const h = held();
    const run = startWorkLoader({ ...f.env, holdTab: h.holdTab });
    run.stop();
    run.leave();
    run.leave();
    expect(h.log).toEqual(["hold", "release"]);
  });
  it("lets it go when a run is stopped, so StrictMode's first run does not hold it for good", async () => {
    const f = fake(playing);
    const h = held();
    startWorkLoader({ ...f.env, holdTab: h.holdTab }).stop();
    expect(h.log).toEqual(["hold", "release"]);
    startWorkLoader({ ...f.env, holdTab: h.holdTab });
    await f.advance(WORK_LOADER.done - 50);
    expect(h.log).toEqual(["hold", "release", "hold", "release"]);
  });
  it("never holds it when nothing plays (seen, or a client-side arrival)", () => {
    for (const opts of [{ ...playing, stored: true }, { classes: [], now: 150 }]) {
      const f = fake(opts);
      const h = held();
      startWorkLoader({ ...f.env, holdTab: h.holdTab });
      expect(h.log).toEqual([]);
    }
  });
});
