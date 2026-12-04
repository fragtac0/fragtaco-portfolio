import { describe, expect, it } from "vitest";
import { INTRO_KEY } from "../../lib/intro-session";
import { LIFT_POLL_MS } from "../home/hero/loader-timeline";
import { startWorkLoader, type Glass, type LogoTravel, type WorkLoaderEnv } from "./work-loader-run";
import { WORK_GLOW_MS, WORK_LOADER, WORK_LOCK_MS, WORK_SEQUENCE_MS } from "./work-loader-timeline";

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
  const added: string[] = [];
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
      add: (c) => {
        present.add(c);
        added.push(c);
      },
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
    added,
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
  it("schedules one lift at WORK_LOADER.lift on the head script's clock, and does nothing before it", async () => {
    const f = fake(playing);
    startWorkLoader(f.env);
    expect([...f.timers.values()].map((t) => t.at)).toEqual([100 + WORK_LOADER.lift]);
    await f.advance(WORK_LOADER.lift - 51);
    expect(f.present.has("intro")).toBe(true);
    expect(f.store.size).toBe(0);
    expect(f.win.__introT0).toBe(100);
  });
  it("lifts at the nominal time with the fonts ready: classes off, flag set, clock forgotten", async () => {
    const f = fake({ ...playing, classes: ["intro"] });
    startWorkLoader(f.env);
    await f.advance(WORK_LOADER.lift - 50);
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
    await f.advance(WORK_LOADER.lift - 50 + 300);
    expect(f.present.has("intro")).toBe(true);
    expect([...f.timers.values()]).toHaveLength(1);
    f.resolveFonts();
    await f.advance(LIFT_POLL_MS);
    expect(f.present.has("intro")).toBe(false);
    expect(f.store.get(INTRO_KEY)).toBe("1");
  });
  it("lifts regardless 1.5 s past the nominal time when the fonts never come, and before the head script's failsafe (8.3 s)", async () => {
    const f = fake({ ...playing, fonts: "pending" });
    startWorkLoader(f.env);
    await f.advance(WORK_LOADER.lift - 50 + WORK_LOADER.readyMaxWait - 1);
    expect(f.present.has("intro")).toBe(true);
    await f.advance(LIFT_POLL_MS);
    expect(f.present.has("intro")).toBe(false);
    expect(f.timers.size).toBe(0);
    expect(WORK_LOADER.lift + WORK_LOADER.readyMaxWait + LIFT_POLL_MS).toBeLessThan(WORK_LOCK_MS);
  });
  it("does not wait for fonts that failed to load", async () => {
    const f = fake({ ...playing, fonts: "pending" });
    startWorkLoader(f.env);
    f.rejectFonts();
    await f.advance(WORK_LOADER.lift - 50);
    expect(f.present.has("intro")).toBe(false);
  });
  it("does not wait where there is no font API", async () => {
    const f = fake({ ...playing, fonts: "none" });
    startWorkLoader(f.env);
    await f.advance(WORK_LOADER.lift - 50);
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
    await f.advance(WORK_LOADER.lift);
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
    await f.advance(WORK_LOADER.lift - 50 + 100);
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
    await f.advance(WORK_LOADER.lift);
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
    await f.advance(WORK_LOADER.lift - 50);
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
    await f.advance(WORK_LOADER.lift - 50 + lag - LIFT_POLL_MS);
    expect(f.present.has("intro")).toBe(true);
    await f.advance(LIFT_POLL_MS);
    expect(f.present.has("intro")).toBe(false);
    expect(f.store.get(INTRO_KEY)).toBe("1");
  });
  it("lifts at the cap when the animations never start, before the head script's failsafe", async () => {
    const f = fake(playing);
    startWorkLoader({ ...f.env, shown: () => 0 });
    await f.advance(WORK_LOADER.lift - 50 + WORK_LOADER.readyMaxWait - 1);
    expect(f.present.has("intro")).toBe(true);
    await f.advance(LIFT_POLL_MS);
    expect(f.present.has("intro")).toBe(false);
    expect(f.env.now() - 100).toBeLessThan(WORK_LOCK_MS);
  });
  it("uses the head script's clock when the browser cannot say how far they have run", async () => {
    const f = fake(playing);
    startWorkLoader({ ...f.env, shown: () => null });
    await f.advance(WORK_LOADER.lift - 50);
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
    await f.advance(WORK_LOADER.lift - 50);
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
    await f.advance(WORK_LOADER.lift - 50);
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

/** A fake opening canvas: what the run asks of it is logged, with the head script's clock at the time. */
function fakeGlass(f: ReturnType<typeof fake>, opts: { ready?: boolean; throwOnStart?: boolean; drew?: boolean } = {}) {
  const state = {
    ready: opts.ready ?? true,
    lost: false,
    /** The opening has drawn its first frame (false: a hidden tab, where no animation frame runs). */
    drew: opts.drew ?? true,
    started: [] as { at: number; ms: number }[],
    disposed: 0,
    onEnd: undefined as ((completed: boolean) => void) | undefined,
  };
  const glass: Glass = {
    ready: () => state.ready && !state.lost,
    lost: () => state.lost,
    drew: () => state.drew,
    start: (ms, onEnd) => {
      if (opts.throwOnStart) throw new Error("no start");
      state.started.push({ at: f.env.now(), ms });
      state.onEnd = onEnd;
    },
    dispose: () => {
      state.disposed++;
    },
  };
  return { state, glass };
}

/** A fake logo flight: whether the page's logo can be found is `canFly`; every call is logged with the clock. */
function fakeLogo(f: ReturnType<typeof fake>, canFly = true, flyThrows = false) {
  const log: { at: number; call: string; ms?: number }[] = [];
  /** The glow time each flight was asked for. */
  const glows: number[] = [];
  const logo: LogoTravel = {
    fly: (ms, glowMs) => {
      log.push({ at: f.env.now(), call: "fly", ms });
      glows.push(glowMs);
      if (flyThrows) throw new Error("no flight");
      return canFly;
    },
    fade: (ms) => void log.push({ at: f.env.now(), call: "fade", ms }),
    reset: () => void log.push({ at: f.env.now(), call: "reset" }),
  };
  return { log, logo, glows };
}

/** The loader joined with an opening canvas and a logo. Head script's clock = env clock - 100 (t0 is 100). */
function opening(over: Parameters<typeof fake>[0] = {}, glassOpts: Parameters<typeof fakeGlass>[1] = {}, canFly = true, flyThrows = false) {
  const f = fake({ ...playing, ...over });
  const g = fakeGlass(f, glassOpts);
  const l = fakeLogo(f, canFly, flyThrows);
  let made = 0;
  const held: string[] = [];
  const run = startWorkLoader({
    ...f.env,
    glass: () => (made++, g.glass),
    logo: l.logo,
    holdTab: () => (held.push("hold"), () => void held.push("release")),
  });
  return { f, g, l, run, held, made: () => made };
}
/** The head script's clock at an env time. */
const onHead = (at: number) => at - 100;

describe("startWorkLoader: the glass opening", () => {
  it("makes the canvas as soon as the loader is joined, during the name, and starts nothing yet", () => {
    const o = opening();
    expect(o.made()).toBe(1);
    expect(o.g.state.started).toEqual([]);
    expect(o.f.present.has("intro")).toBe(true);
    expect([...o.f.timers.values()].map((t) => t.at)).toEqual([100 + WORK_LOADER.open]);
  });
  it("opens at the cue when the canvas is ready: for the opening's length, with the page still locked and the Tab key held", async () => {
    const o = opening();
    await o.f.advance(WORK_LOADER.open - 50);
    expect(o.g.state.started).toEqual([{ at: 100 + WORK_LOADER.open, ms: WORK_LOADER.openMs }]);
    expect(o.f.present.has("intro")).toBe(true);
    expect(o.held).toEqual(["hold"]);
    expect(o.f.store.size).toBe(0);
  });
  it("sends the logo off 1500 ms into the opening, once the black is open, and not before; it is never faded by script when it flies", async () => {
    const o = opening();
    const start = 100 + WORK_LOADER.open;
    await o.f.advance(start - 150 + WORK_LOADER.logoAt - 1);
    expect(o.l.log).toEqual([]);
    await o.f.advance(1);
    expect(o.l.log).toEqual([{ at: start + WORK_LOADER.logoAt, call: "fly", ms: WORK_LOADER.logoMs }]);
    await o.f.advance(WORK_SEQUENCE_MS);
    expect(o.l.log.map((e) => e.call)).toEqual(["fly"]);
  });
  it("lets the page's logo in (which starts both wipes in CSS) at 3000 ms, 100 ms before the glide's end, and not before", async () => {
    const o = opening();
    const start = 100 + WORK_LOADER.open;
    await o.f.advance(start - 150 + WORK_LOADER.wipeAt - 1);
    expect(o.f.added).toEqual([]);
    expect(o.f.present.has("intro-landed")).toBe(false);
    await o.f.advance(1);
    expect(o.f.added).toEqual(["intro-landed"]);
    expect(o.f.env.now()).toBe(start + WORK_LOADER.logoAt + WORK_LOADER.logoMs - 100);
    expect(o.f.present.has("intro")).toBe(true);
  });
  it("ends 3.8 s after the opening starts, 6.6 s on the head script's clock: intro, intro-timeout and intro-landed come off, marked seen, Tab let go, clock forgotten, nothing left", async () => {
    const o = opening({ classes: ["intro", "intro-timeout"] });
    await o.f.advance(WORK_LOADER.open - 50 + WORK_SEQUENCE_MS - 1);
    expect(o.f.present.has("intro")).toBe(true);
    expect(o.f.present.has("intro-landed")).toBe(true);
    expect(o.held).toEqual(["hold"]);
    expect(o.f.store.size).toBe(0);
    await o.f.advance(1);
    expect(onHead(o.f.env.now())).toBe(6600);
    expect(o.f.present.size).toBe(0);
    expect([...o.f.removed].sort()).toEqual(["intro", "intro-landed", "intro-timeout"]);
    expect(o.f.store.get(INTRO_KEY)).toBe("1");
    expect(o.f.win.__introT0).toBeUndefined();
    expect(o.held).toEqual(["hold", "release"]);
    expect(o.f.timers.size).toBe(0);
    expect(o.l.log.map((e) => e.call)).toEqual(["fly"]);
  });
  it("does not end when the black has finished opening: the canvas is only given back (the cover stays transparent), and the logo's drift and the wipe go on", async () => {
    const o = opening();
    await o.f.advance(WORK_LOADER.open - 50 + 1000);
    o.g.state.onEnd?.(true);
    expect(o.g.state.disposed).toBe(1);
    expect(o.f.present.has("intro")).toBe(true);
    expect(o.held).toEqual(["hold"]);
    expect(o.f.store.size).toBe(0);
    expect(o.f.timers.size).toBeGreaterThan(0);
    await o.f.advance(WORK_SEQUENCE_MS - 1000 - 1);
    expect(o.f.present.has("intro")).toBe(true);
    expect(o.l.log.map((e) => e.call)).toEqual(["fly"]);
    expect(o.f.added).toEqual(["intro-landed"]);
    await o.f.advance(1);
    expect(o.f.present.has("intro")).toBe(false);
    expect(o.g.state.disposed).toBe(1);
    expect(o.f.writes).toEqual([INTRO_KEY]);
  });
  it("gives the canvas back anyway when its time is up and it has said nothing (it stopped drawing in a hidden tab), without ending the loader", async () => {
    const o = opening();
    await o.f.advance(WORK_LOADER.open - 50 + WORK_LOADER.openMs - 1);
    expect(o.g.state.disposed).toBe(0);
    await o.f.advance(1);
    expect(o.g.state.disposed).toBe(1);
    expect(o.f.present.has("intro")).toBe(true);
    await o.f.advance(WORK_SEQUENCE_MS - WORK_LOADER.openMs);
    expect(o.f.present.has("intro")).toBe(false);
    expect(o.g.state.disposed).toBe(1);
  });
  it("whichever comes first gives the canvas back: its own report, then the timer does not give it back again", async () => {
    const o = opening();
    await o.f.advance(WORK_LOADER.open - 50 + WORK_LOADER.openMs - 20);
    o.g.state.onEnd?.(true);
    await o.f.advance(100);
    expect(o.g.state.disposed).toBe(1);
  });
  it("removes intro-landed whenever it removes intro", async () => {
    const o = opening({ classes: ["intro", "intro-timeout"] });
    await o.f.advance(WORK_LOADER.open - 50 + WORK_SEQUENCE_MS);
    expect(o.f.added).toEqual(["intro-landed"]);
    expect([...o.f.removed].sort()).toEqual(["intro", "intro-landed", "intro-timeout"]);
    expect(o.f.present.size).toBe(0);
  });
  it("does not fly the logo when the page's logo cannot be found: the solid one fades at its own cue (300 ms), the page's logo is wiped in when that is done, and the loader ends when that wipe does, earlier", async () => {
    const o = opening({}, {}, false);
    const start = 100 + WORK_LOADER.open;
    await o.f.advance(start - 150 + WORK_LOADER.logoAt);
    expect(o.l.log).toEqual([
      { at: start + WORK_LOADER.logoAt, call: "fly", ms: WORK_LOADER.logoMs },
      { at: start + WORK_LOADER.logoAt, call: "fade", ms: WORK_LOADER.logoFadeMs },
    ]);
    expect(o.f.added).toEqual([]);
    await o.f.advance(WORK_LOADER.logoFadeMs - 1);
    expect(o.f.added).toEqual([]);
    await o.f.advance(1);
    expect(o.f.added).toEqual(["intro-landed"]);
    const landed = o.f.env.now() - start;
    expect(landed).toBe(WORK_LOADER.logoAt + WORK_LOADER.logoFadeMs);
    await o.f.advance(WORK_LOADER.wipeMs - 1);
    expect(o.f.present.has("intro")).toBe(true);
    await o.f.advance(1);
    expect(o.f.present.has("intro")).toBe(false);
    expect(o.f.env.now() - start).toBe(landed + WORK_LOADER.wipeMs);
    expect(o.f.env.now() - start).toBeLessThan(WORK_SEQUENCE_MS);
    expect(o.f.timers.size).toBe(0);
    expect(o.l.log.filter((e) => e.call === "fade")).toHaveLength(1);
    await o.f.advance(WORK_SEQUENCE_MS);
    expect(o.l.log.filter((e) => e.call === "fade")).toHaveLength(1);
    expect(o.f.writes).toEqual([INTRO_KEY]);
  });
  it("gives up at the cue on a canvas that has no first frame (it is drawn as the canvas is made, or never): the canvas is given back at once and the plain fade lifts at 3.3 s", async () => {
    const o = opening({}, { ready: false });
    await o.f.advance(WORK_LOADER.open - 50 - 1);
    expect(o.g.state.disposed).toBe(0);
    await o.f.advance(1);
    expect(o.g.state.disposed).toBe(1);
    expect(o.g.state.started).toEqual([]);
    expect(o.f.present.has("intro")).toBe(true);
    await o.f.advance(WORK_LOADER.lift - WORK_LOADER.open - 1);
    expect(o.f.present.has("intro")).toBe(true);
    await o.f.advance(1);
    expect(o.f.env.now() - 100).toBe(WORK_LOADER.lift);
    expect(o.f.present.has("intro")).toBe(false);
    expect(o.l.log).toEqual([]);
    expect(o.f.added).toEqual([]);
    expect(o.f.store.get(INTRO_KEY)).toBe("1");
  });
  it("falls back at once when the context is lost before the cue", async () => {
    const o = opening();
    await o.f.advance(1000);
    o.g.state.lost = true;
    await o.f.advance(WORK_LOADER.open - 1050);
    expect(o.g.state.started).toEqual([]);
    expect(o.g.state.disposed).toBe(1);
    await o.f.advance(WORK_LOADER.lift - WORK_LOADER.open);
    expect(o.f.present.has("intro")).toBe(false);
    expect(o.f.env.now() - 100).toBe(WORK_LOADER.lift);
  });
  it("is the plain fade from the start where there is no canvas (no WebGL, or the shader does not build)", async () => {
    const f = fake(playing);
    const l = fakeLogo(f);
    startWorkLoader({ ...f.env, glass: () => null, logo: l.logo });
    expect([...f.timers.values()].map((t) => t.at)).toEqual([100 + WORK_LOADER.lift]);
    await f.advance(WORK_LOADER.lift - 50);
    expect(f.present.has("intro")).toBe(false);
    expect(l.log).toEqual([]);
  });
  it("falls back when the canvas would not start", async () => {
    const o = opening({}, { throwOnStart: true });
    await o.f.advance(WORK_LOADER.open - 50);
    expect(o.g.state.disposed).toBe(1);
    expect(o.f.present.has("intro")).toBe(true);
    await o.f.advance(WORK_LOADER.lift - WORK_LOADER.open);
    expect(o.f.present.has("intro")).toBe(false);
    expect(o.l.log).toEqual([]);
  });
  it("waits for the fonts at the cue, and the whole opening, the logo's flight included, moves with it", async () => {
    const o = opening({ fonts: "pending" });
    await o.f.advance(WORK_LOADER.open - 50 + 300);
    expect(o.g.state.started).toEqual([]);
    o.f.resolveFonts();
    await o.f.advance(LIFT_POLL_MS);
    expect(o.g.state.started).toHaveLength(1);
    const start = o.g.state.started[0].at;
    await o.f.advance(WORK_SEQUENCE_MS);
    expect(o.l.log.map((e) => e.at - start)).toEqual([WORK_LOADER.logoAt]);
    expect(o.f.present.has("intro")).toBe(false);
    expect(o.f.env.now() - start).toBe(WORK_SEQUENCE_MS);
  });
  it("opens regardless 1.5 s past the cue when the fonts never come, and ends before the head script's failsafe", async () => {
    const o = opening({ fonts: "pending" });
    await o.f.advance(WORK_LOADER.open - 50 + WORK_LOADER.readyMaxWait - 1);
    expect(o.g.state.started).toEqual([]);
    await o.f.advance(LIFT_POLL_MS);
    expect(o.g.state.started).toHaveLength(1);
    await o.f.advance(WORK_SEQUENCE_MS);
    expect(o.f.present.has("intro")).toBe(false);
    expect(onHead(o.f.env.now())).toBeLessThan(WORK_LOCK_MS);
  });
  it("follows the cover's own animations: it does not open while they are behind the head script's clock", async () => {
    const f = fake(playing);
    const g = fakeGlass(f);
    const lag = 400;
    startWorkLoader({ ...f.env, glass: () => g.glass, shown: () => f.env.now() - 100 - lag });
    await f.advance(WORK_LOADER.open - 50 + lag - LIFT_POLL_MS);
    expect(g.state.started).toEqual([]);
    await f.advance(LIFT_POLL_MS);
    expect(g.state.started).toHaveLength(1);
  });
  it("in the worst case (fonts never, animations never start, canvas slow) every path ends before the head script's failsafe", async () => {
    for (const glassOpts of [{}, { ready: false }]) {
      const f = fake({ ...playing, fonts: "pending" });
      const g = fakeGlass(f, glassOpts);
      startWorkLoader({ ...f.env, glass: () => g.glass, logo: fakeLogo(f).logo, shown: () => 0 });
      await f.advance(WORK_LOCK_MS - 100 - 1 - 50);
      expect(f.present.has("intro"), JSON.stringify(glassOpts)).toBe(false);
      expect(onHead(f.env.now()), JSON.stringify(glassOpts)).toBeLessThan(WORK_LOCK_MS - 100);
    }
  });
  it("ends at once when the canvas is lost on the way: nothing is left locked or on the screen", async () => {
    const o = opening();
    await o.f.advance(WORK_LOADER.open - 50 + 700);
    o.g.state.onEnd?.(false);
    expect(o.f.present.has("intro")).toBe(false);
    expect(o.f.store.get(INTRO_KEY)).toBe("1");
    expect(o.held).toEqual(["hold", "release"]);
    expect(o.g.state.disposed).toBe(1);
    expect(o.f.timers.size).toBe(0);
    await o.f.advance(10000);
    expect(o.l.log.map((e) => e.call)).toEqual(["fade"]);
    expect(o.f.added).toEqual([]);
  });
});

describe("startWorkLoader: an opening cut short", () => {
  const start = 100 + WORK_LOADER.open;
  it("fades the solid logo out, mid-flight, when the canvas is lost on the way (the page's own logo shows from that moment)", async () => {
    const o = opening();
    await o.f.advance(start - 150 + 2000);
    o.g.state.onEnd?.(false);
    expect(o.l.log).toEqual([
      { at: start + WORK_LOADER.logoAt, call: "fly", ms: WORK_LOADER.logoMs },
      { at: start + 2000, call: "fade", ms: WORK_LOADER.logoFadeMs },
    ]);
    expect(o.f.added).toEqual([]);
  });
  it("fades it out too when the canvas is lost before the logo has set off", async () => {
    const o = opening();
    await o.f.advance(start - 150 + 200);
    o.g.state.onEnd?.(false);
    expect(o.l.log).toEqual([{ at: start + 200, call: "fade", ms: WORK_LOADER.logoFadeMs }]);
  });
  it("leaves it to the CSS once the wipe has begun (intro-landed is on): no fade by script, the classes come off at once", async () => {
    const o = opening();
    await o.f.advance(start - 150 + WORK_LOADER.wipeAt + 200);
    expect(o.f.added).toEqual(["intro-landed"]);
    o.g.state.onEnd?.(false);
    expect(o.l.log.map((e) => e.call)).toEqual(["fly"]);
    expect(o.f.present.size).toBe(0);
    await o.f.advance(5000);
    expect(o.l.log.map((e) => e.call)).toEqual(["fly"]);
  });
  it("does not fade it a second time when it has already been told to (it could not fly, and faded at its own cue)", async () => {
    const o = opening({}, {}, false);
    await o.f.advance(start - 150 + WORK_LOADER.logoAt + 100);
    o.g.state.onEnd?.(false);
    expect(o.l.log.filter((e) => e.call === "fade")).toHaveLength(1);
    await o.f.advance(5000);
    expect(o.l.log.filter((e) => e.call === "fade")).toHaveLength(1);
  });
  it("a canvas that reports its end inside start ends the loader there and schedules nothing", async () => {
    const f = fake(playing);
    const l = fakeLogo(f);
    let disposed = 0;
    const glass: Glass = { ready: () => true, lost: () => false, drew: () => true, start: (_ms, onEnd) => onEnd(false), dispose: () => void disposed++ };
    startWorkLoader({ ...f.env, glass: () => glass, logo: l.logo });
    await f.advance(WORK_LOADER.open - 50);
    expect(f.present.has("intro")).toBe(false);
    expect(f.timers.size).toBe(0);
    expect(disposed).toBe(1);
  });
  it("the plain fade leaves the solid logo alone: it goes with the cover", async () => {
    const o = opening({}, { ready: false });
    await o.f.advance(WORK_LOADER.lift);
    expect(o.f.present.has("intro")).toBe(false);
    expect(o.l.log).toEqual([]);
  });
});

describe("startWorkLoader: a canvas that never draws (a hidden tab runs no animation frames)", () => {
  const start = 100 + WORK_LOADER.open;
  it("takes the plain fade at the logo's cue: no flight, no fade by script, intro-landed never added, the logo's animations taken off, the canvas given back, marked seen", async () => {
    const o = opening({}, { drew: false });
    await o.f.advance(start - 150 + WORK_LOADER.logoAt - 1);
    expect(o.g.state.started).toHaveLength(1);
    expect(o.f.present.has("intro")).toBe(true);
    await o.f.advance(1);
    expect(o.f.env.now()).toBe(start + WORK_LOADER.logoAt);
    expect(o.l.log).toEqual([{ at: start + WORK_LOADER.logoAt, call: "reset" }]);
    expect(o.f.present.size).toBe(0);
    expect(o.f.added).toEqual([]);
    expect(o.f.store.get(INTRO_KEY)).toBe("1");
    expect(o.g.state.disposed).toBe(1);
    expect(o.held).toEqual(["hold", "release"]);
    expect(o.f.timers.size).toBe(0);
    await o.f.advance(WORK_SEQUENCE_MS);
    expect(o.l.log.map((e) => e.call)).toEqual(["reset"]);
    expect(o.f.added).toEqual([]);
    expect(o.f.writes).toEqual([INTRO_KEY]);
  });
  it("takes it at the time the canvas is given back too, when that comes before the logo's cue (the check is on the give-back, not only on the cue)", async () => {
    // the real times put the logo's cue first, so the canvas starts out as having drawn and stops having done so after the flight set off
    const o = opening();
    await o.f.advance(start - 150 + WORK_LOADER.logoAt);
    expect(o.l.log.map((e) => e.call)).toEqual(["fly"]);
    o.g.state.drew = false;
    await o.f.advance(WORK_LOADER.openMs - WORK_LOADER.logoAt - 1);
    expect(o.f.present.has("intro")).toBe(true);
    expect(o.g.state.disposed).toBe(0);
    await o.f.advance(1);
    expect(o.f.env.now()).toBe(start + WORK_LOADER.openMs);
    expect(o.l.log.map((e) => e.call)).toEqual(["fly", "reset"]);
    expect(o.f.present.size).toBe(0);
    expect(o.f.added).toEqual([]);
    expect(o.f.store.get(INTRO_KEY)).toBe("1");
    expect(o.g.state.disposed).toBe(1);
    expect(o.f.timers.size).toBe(0);
    await o.f.advance(WORK_SEQUENCE_MS);
    expect(o.l.log.map((e) => e.call)).toEqual(["fly", "reset"]);
    expect(o.f.added).toEqual([]);
  });
  it("gives a canvas that drew nothing no fade of the logo by script, whenever the loader ends: it goes with the cover, as in the plain fade", async () => {
    const o = opening({}, { drew: false });
    await o.f.advance(start - 150 + 200);
    o.run.stop();
    expect(o.l.log.map((e) => e.call)).toEqual(["reset"]);
  });
  it("leaves a canvas that has finished (it is gone by the give-back) alone: it drew, so the opening goes on", async () => {
    const o = opening({}, { drew: false });
    await o.f.advance(start - 150 + 100);
    o.g.state.onEnd?.(true);
    expect(o.g.state.disposed).toBe(1);
    await o.f.advance(WORK_SEQUENCE_MS);
    expect(o.l.log.map((e) => e.call)).toEqual(["fly"]);
    expect(o.f.added).toEqual(["intro-landed"]);
  });
});

describe("startWorkLoader: the flight", () => {
  const start = 100 + WORK_LOADER.open;
  it("is told the time of the glow too: until the wipe begins", async () => {
    const o = opening();
    await o.f.advance(start - 150 + WORK_LOADER.logoAt);
    expect(o.l.glows).toEqual([WORK_GLOW_MS]);
    expect(WORK_GLOW_MS).toBe(WORK_LOADER.wipeAt - WORK_LOADER.logoAt);
  });
  it("counts a flight that throws as one that could not be had: the solid logo fades at its cue, the page's logo is wiped in after it, and the loader ends then", async () => {
    const o = opening({}, {}, true, true);
    await o.f.advance(start - 150 + WORK_LOADER.logoAt);
    expect(o.l.log).toEqual([
      { at: start + WORK_LOADER.logoAt, call: "fly", ms: WORK_LOADER.logoMs },
      { at: start + WORK_LOADER.logoAt, call: "fade", ms: WORK_LOADER.logoFadeMs },
    ]);
    expect(o.f.added).toEqual([]);
    await o.f.advance(WORK_LOADER.logoFadeMs);
    expect(o.f.added).toEqual(["intro-landed"]);
    await o.f.advance(WORK_LOADER.wipeMs);
    expect(o.f.env.now() - start).toBe(WORK_LOADER.logoAt + WORK_LOADER.logoFadeMs + WORK_LOADER.wipeMs);
    expect(o.f.present.has("intro")).toBe(false);
    expect(o.f.store.get(INTRO_KEY)).toBe("1");
    expect(o.f.timers.size).toBe(0);
    expect(o.l.log.filter((e) => e.call === "fade")).toHaveLength(1);
  });
});

describe("startWorkLoader: the head script's failsafe gets there first", () => {
  /** What the failsafe does (lib/intro-session.ts): intro off, intro-timeout on. */
  const failsafe = (f: ReturnType<typeof fake>) => {
    f.present.delete("intro");
    f.present.add("intro-timeout");
  };
  it("before the logo's cue: the run ends at the cue, Tab is let go, the canvas goes, the solid logo fades and intro-landed is never added without intro", async () => {
    const o = opening();
    const start = 100 + WORK_LOADER.open;
    await o.f.advance(start - 150 + 700);
    failsafe(o.f);
    await o.f.advance(WORK_LOADER.logoAt - 700);
    expect(o.f.env.now()).toBe(start + WORK_LOADER.logoAt);
    expect(o.held).toEqual(["hold", "release"]);
    expect(o.g.state.disposed).toBe(1);
    expect(o.f.added).toEqual([]);
    expect(o.f.present.size).toBe(0);
    expect(o.f.timers.size).toBe(0);
    expect(o.f.store.get(INTRO_KEY)).toBe("1");
    expect(o.l.log.map((e) => e.call)).toEqual(["fade"]);
    await o.f.advance(5000);
    expect(o.f.added).toEqual([]);
  });
  it("mid-flight: the run ends at the wipe's step instead of starting it, and the solid logo is faded out where it is", async () => {
    const o = opening();
    const start = 100 + WORK_LOADER.open;
    await o.f.advance(start - 150 + 2000);
    failsafe(o.f);
    await o.f.advance(WORK_LOADER.wipeAt - 2000);
    expect(o.f.env.now()).toBe(start + WORK_LOADER.wipeAt);
    expect(o.held).toEqual(["hold", "release"]);
    expect(o.f.added).toEqual([]);
    expect(o.f.present.size).toBe(0);
    expect(o.f.timers.size).toBe(0);
    expect(o.l.log.map((e) => e.call)).toEqual(["fly", "fade"]);
  });
  it("during the wipe: the run ends at its own end, with no fade by script (the CSS owns the solid logo then)", async () => {
    const o = opening();
    const start = 100 + WORK_LOADER.open;
    await o.f.advance(start - 150 + WORK_LOADER.wipeAt + 200);
    failsafe(o.f);
    await o.f.advance(WORK_SEQUENCE_MS - WORK_LOADER.wipeAt - 200);
    expect(o.f.env.now()).toBe(start + WORK_SEQUENCE_MS);
    expect(o.held).toEqual(["hold", "release"]);
    expect(o.f.present.size).toBe(0);
    expect(o.l.log.map((e) => e.call)).toEqual(["fly"]);
    expect(o.f.store.get(INTRO_KEY)).toBe("1");
  });
  it("before the logo's cue: the logo does not set off for a page that is already unlocked", async () => {
    const o = opening();
    await o.f.advance(WORK_LOADER.open - 50 + 100);
    failsafe(o.f);
    await o.f.advance(WORK_LOADER.logoAt - 100);
    expect(o.l.log.map((e) => e.call)).toEqual(["fade"]);
    expect(o.held).toEqual(["hold", "release"]);
    expect(o.f.present.size).toBe(0);
  });
  it("while the cue is still waited for: the next poll ends the run, and nothing opens", async () => {
    const o = opening({ fonts: "pending" });
    await o.f.advance(WORK_LOADER.open - 50 + 250);
    failsafe(o.f);
    await o.f.advance(LIFT_POLL_MS);
    expect(o.g.state.started).toEqual([]);
    expect(o.g.state.disposed).toBe(1);
    expect(o.held).toEqual(["hold", "release"]);
    expect(o.f.present.size).toBe(0);
    expect(o.f.timers.size).toBe(0);
    expect(o.l.log).toEqual([]);
  });
});

describe("startWorkLoader: a bundle that comes late in the loader", () => {
  /** Joined at `at` on the head script's clock (t0 is 0), with a ready canvas on offer. */
  const joinAt = (at: number, over: Parameters<typeof fake>[0] = {}) => {
    const f = fake({ classes: ["intro"], t0: 0, now: at, ...over });
    const g = fakeGlass(f);
    const l = fakeLogo(f);
    let made = 0;
    const held: string[] = [];
    startWorkLoader({ ...f.env, glass: () => (made++, g.glass), logo: l.logo, holdTab: () => (held.push("hold"), () => void held.push("release")) });
    return { f, g, l, held, made: () => made };
  };
  it("at 5 s: no canvas is made, nothing opens, and the plain fade lifts at once, long before the lock bound", async () => {
    const j = joinAt(5000);
    expect(j.made()).toBe(0);
    await j.f.advance(0);
    expect(j.f.present.has("intro")).toBe(false);
    expect(j.held).toEqual(["hold", "release"]);
    expect(j.l.log).toEqual([]);
    expect(j.f.env.now()).toBeLessThan(WORK_LOCK_MS);
  });
  it.each([5000, 5500, 6000, WORK_LOCK_MS - 1])("joined at %i ms it is over before the lock bound, with no opening under way at it", async (at) => {
    const j = joinAt(at, { fonts: "pending" });
    await j.f.advance(WORK_LOCK_MS - at - 1);
    expect(j.f.present.has("intro")).toBe(false);
    expect(j.g.state.started).toEqual([]);
    expect(j.held).toEqual(["hold", "release"]);
    expect(j.f.added).toEqual([]);
  });
  it("at the latest moment an opening still fits (a poll past the cue's cap, WORK_LOCK_MS - 100 - 3800) it opens at once and ends 100 ms inside the lock bound", async () => {
    const latest = WORK_LOADER.open + WORK_LOADER.readyMaxWait + LIFT_POLL_MS;
    expect(latest).toBe(WORK_LOCK_MS - 100 - WORK_SEQUENCE_MS);
    const j = joinAt(latest);
    expect(j.made()).toBe(1);
    await j.f.advance(0);
    expect(j.g.state.started).toEqual([{ at: latest, ms: WORK_LOADER.openMs }]);
    await j.f.advance(WORK_SEQUENCE_MS - 1);
    expect(j.f.present.has("intro")).toBe(true);
    await j.f.advance(1);
    expect(j.f.present.has("intro")).toBe(false);
    expect(j.f.env.now()).toBe(WORK_LOCK_MS - 100);
    expect(j.l.log.map((e) => e.call)).toEqual(["fly"]);
  });
  it("an opening that would end inside the lock bound but whose wipe would not is refused: no canvas, the plain fade", () => {
    const tooLate = WORK_LOCK_MS - 100 - WORK_LOADER.openMs; // fits the black's opening alone
    expect(joinAt(tooLate).made()).toBe(0);
  });
  it("a millisecond after that it makes no canvas", () => {
    expect(joinAt(WORK_LOADER.open + WORK_LOADER.readyMaxWait + LIFT_POLL_MS + 1).made()).toBe(0);
  });
  it("a cue found too late (timers running slow, fonts never) gives the canvas up and takes the plain fade, inside the lock bound", async () => {
    const f = fake({ ...playing, fonts: "pending" });
    const g = fakeGlass(f);
    const l = fakeLogo(f);
    // every timer fires 90 ms late: the polls drift until the cue's cap is found more than a poll past it
    startWorkLoader({ ...f.env, setTimeout: (fn, ms) => f.env.setTimeout(fn, ms + 90), glass: () => g.glass, logo: l.logo });
    await f.advance(WORK_LOCK_MS - 50 - 1);
    expect(g.state.started).toEqual([]);
    expect(g.state.disposed).toBe(1);
    expect(f.present.has("intro")).toBe(false);
    expect(l.log).toEqual([]);
  });
  it("one late timer does not push the next: the wipe is timed from the opening's start, not from the logo's cue", async () => {
    const f = fake(playing);
    const g = fakeGlass(f);
    const l = fakeLogo(f);
    let late = 0;
    startWorkLoader({ ...f.env, setTimeout: (fn, ms) => f.env.setTimeout(fn, ms + late), glass: () => g.glass, logo: l.logo });
    await f.advance(WORK_LOADER.open - 50);
    const start = g.state.started[0].at;
    late = 0;
    // the logo's cue itself comes 60 ms late (it was scheduled before `late` could be set, so move the clock past it by hand)
    const cue = [...f.timers.entries()].find(([, t]) => t.at === start + WORK_LOADER.logoAt);
    if (!cue) throw new Error("no logo cue");
    cue[1].at += 60;
    await f.advance(WORK_LOADER.wipeAt - 1);
    expect(l.log.map((e) => [e.call, e.at - start])).toEqual([["fly", WORK_LOADER.logoAt + 60]]);
    expect(f.added).toEqual([]);
    await f.advance(1);
    expect(f.added).toEqual(["intro-landed"]);
    await f.advance(WORK_LOADER.wipeMs);
    expect(f.present.has("intro")).toBe(false);
    expect(f.env.now() - start).toBe(WORK_SEQUENCE_MS);
  });
});

describe("startWorkLoader: leaving or restarting during the opening", () => {
  it("leaving mid-opening gives back the canvas, stops every timer, lets Tab go, takes the logo's animations off and unlocks the page", async () => {
    const o = opening({ classes: ["intro"] });
    await o.f.advance(WORK_LOADER.open - 50 + 2000);
    o.f.present.add("intro-landed");
    o.run.stop();
    expect(o.f.timers.size).toBe(0);
    expect(o.g.state.disposed).toBe(1);
    expect(o.held).toEqual(["hold", "release"]);
    expect(o.l.log.at(-1)?.call).toBe("reset");
    o.run.leave();
    expect(o.f.present.size).toBe(0);
    expect(o.f.store.get(INTRO_KEY)).toBe("1");
    expect(o.f.win.__introT0).toBeUndefined();
    await o.f.advance(10000);
    expect(o.f.writes).toEqual([INTRO_KEY]);
    expect(o.l.log.map((e) => e.call)).toEqual(["fly", "reset"]);
  });
  it("leaving before the cue gives the canvas back too", () => {
    const o = opening();
    o.run.stop();
    o.run.leave();
    expect(o.g.state.disposed).toBe(1);
    expect(o.f.present.size).toBe(0);
  });
  it("stopping after the end does not touch the logo (the cover is fading out over it) or give the canvas back twice", async () => {
    const o = opening();
    await o.f.advance(WORK_LOADER.open - 50 + WORK_SEQUENCE_MS);
    o.run.stop();
    o.run.leave();
    expect(o.l.log.some((e) => e.call === "reset")).toBe(false);
    expect(o.g.state.disposed).toBe(1);
    expect(o.f.writes).toEqual([INTRO_KEY]);
  });
  it("StrictMode's immediate re-run: the first canvas is given back, the second is the only live one, and the opening starts once, from the same clock", async () => {
    const f = fake(playing);
    const canvases: ReturnType<typeof fakeGlass>[] = [];
    const l = fakeLogo(f);
    const held: string[] = [];
    const env: WorkLoaderEnv = {
      ...f.env,
      glass: () => {
        const c = fakeGlass(f);
        canvases.push(c);
        return c.glass;
      },
      logo: l.logo,
      holdTab: () => (held.push("hold"), () => void held.push("release")),
    };
    const first = startWorkLoader(env);
    first.stop();
    const second = startWorkLoader(env);
    expect(canvases).toHaveLength(2);
    expect(canvases.map((c) => c.state.disposed)).toEqual([1, 0]);
    expect(held).toEqual(["hold", "release", "hold"]);
    expect(f.win.__introT0).toBe(100);
    expect(f.timers.size).toBe(1);
    await f.advance(WORK_LOADER.open - 50);
    expect(canvases.map((c) => c.state.started.length)).toEqual([0, 1]);
    await f.advance(WORK_SEQUENCE_MS);
    expect(f.present.has("intro")).toBe(false);
    expect(held).toEqual(["hold", "release", "hold", "release"]);
    expect(canvases.map((c) => c.state.disposed)).toEqual([1, 1]);
    expect(l.log.filter((e) => e.call === "fly")).toHaveLength(1);
    second.stop();
  });
});

describe("startWorkLoader: nothing is made when nothing plays", () => {
  it.each([
    ["seen", { stored: true }],
    ["reduced motion", { reduced: true }],
    ["a deep link", { hash: "#reading" }],
    ["a late arrival", { classes: [] as string[] }],
  ])("when %s: no canvas is made and the logo is left alone", (_name, opts) => {
    const f = fake({ ...playing, ...opts });
    const g = fakeGlass(f);
    const l = fakeLogo(f);
    let made = 0;
    const run = startWorkLoader({ ...f.env, glass: () => (made++, g.glass), logo: l.logo });
    run.stop();
    run.leave();
    expect(made).toBe(0);
    expect(l.log.filter((e) => e.call !== "reset")).toEqual([]);
    expect(f.present.size).toBe(0);
  });
});
