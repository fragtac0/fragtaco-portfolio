import { describe, expect, it } from "vitest";
import { INTRO_KEY } from "../../lib/intro-session";
import { LIFT_POLL_MS } from "../home/hero/loader-timeline";
import { startWorkLoader, type Cover, type LogoTravel, type WorkLoaderEnv } from "./work-loader-run";
import { WORK_LOADER, WORK_LOCK_MS, WORK_SEQUENCE_MS } from "./work-loader-timeline";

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
/** The head script's clock at an env time (t0 is 100). */
const onHead = (at: number) => at - 100;
/** The env time of the cue when nothing waits: the head script's clock at WORK_LOADER.cue. */
const CUE_AT = 100 + WORK_LOADER.cue;

/** A fake logo glide: whether the page's logo can be found is `canFly`; every call is logged with the clock. */
function fakeLogo(f: ReturnType<typeof fake>, canFly = true, flyThrows = false) {
  const log: { at: number; call: string; ms?: number }[] = [];
  const logo: LogoTravel = {
    fly: (ms) => {
      log.push({ at: f.env.now(), call: "fly", ms });
      if (flyThrows) throw new Error("no flight");
      return canFly;
    },
    reset: () => void log.push({ at: f.env.now(), call: "reset" }),
  };
  return { log, logo };
}

/** A fake cover: every `wiped` is logged with the clock and whether intro-landed was already on <html> (it must not be: the cover is marked first). */
function fakeCover(f: ReturnType<typeof fake>) {
  const log: { at: number; landedYet: boolean }[] = [];
  const cover: Cover = { wiped: () => void log.push({ at: f.env.now(), landedYet: f.present.has("intro-landed") }) };
  return { log, cover };
}

/** The loader joined with a logo and a cover. Head script's clock = env clock - 100 (t0 is 100). */
function sequence(over: Parameters<typeof fake>[0] = {}, canFly = true, flyThrows = false) {
  const f = fake({ ...playing, ...over });
  const l = fakeLogo(f, canFly, flyThrows);
  const c = fakeCover(f);
  const held: string[] = [];
  const run = startWorkLoader({ ...f.env, logo: l.logo, cover: c.cover, holdTab: () => (held.push("hold"), () => void held.push("release")) });
  return { f, l, c, run, held };
}

describe("startWorkLoader: join (the head script ran and the page is locked)", () => {
  it("schedules one step at the cue on the head script's clock, and does nothing before it", async () => {
    const f = fake(playing);
    startWorkLoader(f.env);
    expect([...f.timers.values()].map((t) => t.at)).toEqual([CUE_AT]);
    await f.advance(WORK_LOADER.cue - 51);
    expect(f.present.has("intro")).toBe(true);
    expect(f.added).toEqual([]);
    expect(f.store.size).toBe(0);
    expect(f.win.__introT0).toBe(100);
  });
  it("with no logo and no cover to hand, lands at the cue and ends a wipe and its spare after: classes off, flag set, clock forgotten", async () => {
    const f = fake({ ...playing, classes: ["intro", "intro-timeout"] });
    startWorkLoader(f.env);
    await f.advance(WORK_LOADER.cue - 50);
    expect(f.added).toEqual(["intro-landed"]);
    await f.advance(WORK_LOADER.wipeMs + WORK_LOADER.wipeSpare - 1);
    expect(f.present.has("intro")).toBe(true);
    await f.advance(1);
    expect([...f.removed].sort()).toEqual(["intro", "intro-landed", "intro-timeout"]);
    expect(f.store.get(INTRO_KEY)).toBe("1");
    expect(f.win.__introT0).toBeUndefined();
    expect(f.timers.size).toBe(0);
  });
  it("ends once, whatever the clock does after", async () => {
    const f = fake(playing);
    startWorkLoader(f.env);
    await f.advance(10000);
    expect(f.writes).toEqual([INTRO_KEY]);
    expect(f.removed).toEqual(["intro", "intro-landed"]);
  });
  it("waits for the fonts past the cue, polling, and starts the moment they are ready", async () => {
    const f = fake({ ...playing, fonts: "pending" });
    startWorkLoader(f.env);
    await f.advance(WORK_LOADER.cue - 50 + 300);
    expect(f.present.has("intro")).toBe(true);
    expect(f.added).toEqual([]);
    expect([...f.timers.values()]).toHaveLength(1);
    f.resolveFonts();
    await f.advance(LIFT_POLL_MS);
    expect(f.added).toEqual(["intro-landed"]);
  });
  it("starts regardless 1.5 s past the cue when the fonts never come, and ends before the head script's failsafe", async () => {
    const f = fake({ ...playing, fonts: "pending" });
    startWorkLoader(f.env);
    await f.advance(WORK_LOADER.cue - 50 + WORK_LOADER.readyMaxWait - 1);
    expect(f.added).toEqual([]);
    await f.advance(LIFT_POLL_MS);
    expect(f.added).toEqual(["intro-landed"]);
    await f.advance(WORK_SEQUENCE_MS);
    expect(f.present.has("intro")).toBe(false);
    expect(onHead(f.env.now())).toBeLessThan(WORK_LOCK_MS);
  });
  it("does not wait for fonts that failed to load", async () => {
    const f = fake({ ...playing, fonts: "pending" });
    startWorkLoader(f.env);
    f.rejectFonts();
    await f.advance(WORK_LOADER.cue - 50);
    expect(f.added).toEqual(["intro-landed"]);
  });
  it("does not wait where there is no font API", async () => {
    const f = fake({ ...playing, fonts: "none" });
    startWorkLoader(f.env);
    await f.advance(WORK_LOADER.cue - 50);
    expect(f.added).toEqual(["intro-landed"]);
  });
  it("a bundle that joins late in the loader (the page clock well on, but a sequence still fits) starts at once, never before the cue", async () => {
    const f = fake({ classes: ["intro"], t0: 0, now: 3600 });
    startWorkLoader(f.env);
    await f.advance(0);
    expect(f.added).toEqual(["intro-landed"]);
    expect(f.present.has("intro")).toBe(true);
  });
  it("blocked storage still plays and ends (the loader would play again next visit)", async () => {
    const f = fake({ ...playing, throwStorage: true });
    startWorkLoader(f.env);
    await f.advance(WORK_LOADER.cue + WORK_SEQUENCE_MS);
    expect(f.present.has("intro")).toBe(false);
    expect(f.writes).toEqual([]);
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
    await f.advance(WORK_LOADER.cue - 50 + 100);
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

describe("startWorkLoader: the cue follows the cover's own animations", () => {
  // The animations start with the first style pass, which on a cold visit is later than the head script. `shown` is how far they have run.
  it("holds the cue while the animations are behind the head script's clock, and starts when they reach it", async () => {
    const f = fake(playing);
    const lag = 400;
    startWorkLoader({ ...f.env, shown: () => f.env.now() - 100 - lag });
    await f.advance(WORK_LOADER.cue - 50 + lag - LIFT_POLL_MS);
    expect(f.added).toEqual([]);
    await f.advance(LIFT_POLL_MS);
    expect(f.added).toEqual(["intro-landed"]);
  });
  it("starts at the cap when the animations never start, before the head script's failsafe", async () => {
    const f = fake(playing);
    startWorkLoader({ ...f.env, shown: () => 0 });
    await f.advance(WORK_LOADER.cue - 50 + WORK_LOADER.readyMaxWait - 1);
    expect(f.added).toEqual([]);
    await f.advance(LIFT_POLL_MS);
    expect(f.added).toEqual(["intro-landed"]);
    expect(f.env.now() - 100).toBeLessThan(WORK_LOCK_MS);
  });
  it("uses the head script's clock when the browser cannot say how far they have run", async () => {
    const f = fake(playing);
    startWorkLoader({ ...f.env, shown: () => null });
    await f.advance(WORK_LOADER.cue - 50);
    expect(f.added).toEqual(["intro-landed"]);
  });
});

describe("startWorkLoader: the Tab key is held while the cover is up", () => {
  const held = () => {
    const log: string[] = [];
    return { log, holdTab: () => (log.push("hold"), () => void log.push("release")) };
  };
  it("holds it on a join and lets it go at the end", async () => {
    const f = fake(playing);
    const h = held();
    startWorkLoader({ ...f.env, holdTab: h.holdTab });
    expect(h.log).toEqual(["hold"]);
    await f.advance(WORK_LOADER.cue - 50 + WORK_LOADER.wipeMs + WORK_LOADER.wipeSpare - 1);
    expect(h.log).toEqual(["hold"]);
    await f.advance(1);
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
    await f.advance(WORK_LOADER.cue - 50 + WORK_LOADER.wipeMs + WORK_LOADER.wipeSpare);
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

describe("startWorkLoader: the sequence, with the logo gliding", () => {
  it("sets the logo off at the cue for WORK_LOADER.logoMs, with the page still locked, the Tab key held and nothing else started", async () => {
    const o = sequence();
    await o.f.advance(WORK_LOADER.cue - 50 - 1);
    expect(o.l.log).toEqual([]);
    await o.f.advance(1);
    expect(o.l.log).toEqual([{ at: CUE_AT, call: "fly", ms: WORK_LOADER.logoMs }]);
    expect(o.f.present.has("intro")).toBe(true);
    expect(o.f.added).toEqual([]);
    expect(o.c.log).toEqual([]);
    expect(o.held).toEqual(["hold"]);
    expect(o.f.store.size).toBe(0);
  });
  it("lands at 900 ms after the cue, 100 ms before the glide's end, and not before: the cover is marked first, then intro-landed is added", async () => {
    const o = sequence();
    await o.f.advance(WORK_LOADER.cue - 50 + WORK_LOADER.wipeAt - 1);
    expect(o.f.added).toEqual([]);
    expect(o.c.log).toEqual([]);
    await o.f.advance(1);
    expect(o.f.added).toEqual(["intro-landed"]);
    expect(o.c.log).toEqual([{ at: CUE_AT + WORK_LOADER.wipeAt, landedYet: false }]);
    expect(o.f.env.now()).toBe(CUE_AT + WORK_LOADER.logoMs - 100);
    expect(o.f.present.has("intro")).toBe(true);
  });
  it("ends 1.85 s after the cue, 5.15 s on the head script's clock: intro, intro-timeout and intro-landed come off, marked seen, Tab let go, clock forgotten, nothing left", async () => {
    const o = sequence({ classes: ["intro", "intro-timeout"] });
    await o.f.advance(WORK_LOADER.cue - 50 + WORK_SEQUENCE_MS - 1);
    expect(o.f.present.has("intro")).toBe(true);
    expect(o.f.present.has("intro-landed")).toBe(true);
    expect(o.held).toEqual(["hold"]);
    expect(o.f.store.size).toBe(0);
    await o.f.advance(1);
    expect(onHead(o.f.env.now())).toBe(5150);
    expect(o.f.present.size).toBe(0);
    expect([...o.f.removed].sort()).toEqual(["intro", "intro-landed", "intro-timeout"]);
    expect(o.f.store.get(INTRO_KEY)).toBe("1");
    expect(o.f.win.__introT0).toBeUndefined();
    expect(o.held).toEqual(["hold", "release"]);
    expect(o.f.timers.size).toBe(0);
    expect(o.l.log.map((e) => e.call)).toEqual(["fly"]);
    expect(o.c.log).toHaveLength(1);
  });
  it("never touches the logo again: no fade, no reset, however long it runs (the cover takes it away)", async () => {
    const o = sequence();
    await o.f.advance(WORK_LOADER.cue + 10000);
    expect(o.l.log.map((e) => e.call)).toEqual(["fly"]);
    expect(o.f.writes).toEqual([INTRO_KEY]);
  });
  it("removes intro-landed whenever it removes intro", async () => {
    const o = sequence({ classes: ["intro", "intro-timeout"] });
    await o.f.advance(WORK_LOADER.cue - 50 + WORK_SEQUENCE_MS);
    expect(o.f.added).toEqual(["intro-landed"]);
    expect([...o.f.removed].sort()).toEqual(["intro", "intro-landed", "intro-timeout"]);
    expect(o.f.present.size).toBe(0);
  });
  it("waits for the fonts at the cue, and the whole sequence moves with it", async () => {
    const o = sequence({ fonts: "pending" });
    await o.f.advance(WORK_LOADER.cue - 50 + 300);
    expect(o.l.log).toEqual([]);
    o.f.resolveFonts();
    await o.f.advance(LIFT_POLL_MS);
    expect(o.l.log).toHaveLength(1);
    const start = o.l.log[0].at;
    await o.f.advance(WORK_SEQUENCE_MS);
    expect(o.c.log.map((e) => e.at - start)).toEqual([WORK_LOADER.wipeAt]);
    expect(o.f.present.has("intro")).toBe(false);
    expect(o.f.env.now() - start).toBe(WORK_SEQUENCE_MS);
  });
  it("in the worst case (fonts never, animations never start) every path ends before the head script's failsafe", async () => {
    const f = fake({ ...playing, fonts: "pending" });
    startWorkLoader({ ...f.env, logo: fakeLogo(f).logo, cover: fakeCover(f).cover, shown: () => 0 });
    await f.advance(WORK_LOCK_MS - 100 - 1 - 50);
    expect(f.present.has("intro")).toBe(false);
    expect(onHead(f.env.now())).toBeLessThan(WORK_LOCK_MS - 100);
  });
  it("one late timer does not push the next: the landing is timed from the cue, not from where the poll found it", async () => {
    const f = fake(playing);
    const l = fakeLogo(f);
    const c = fakeCover(f);
    startWorkLoader({ ...f.env, logo: l.logo, cover: c.cover });
    // the cue's own timer comes 60 ms late, so the cue is found at +60; everything after is measured from there
    const [id, tick] = [...f.timers.entries()][0];
    tick.at += 60;
    f.timers.set(id, tick);
    await f.advance(WORK_LOADER.cue - 50 + 60);
    const start = f.env.now();
    expect(l.log).toEqual([{ at: start, call: "fly", ms: WORK_LOADER.logoMs }]);
    await f.advance(WORK_LOADER.wipeAt - 1);
    expect(f.added).toEqual([]);
    await f.advance(1);
    expect(f.added).toEqual(["intro-landed"]);
    await f.advance(WORK_LOADER.wipeMs + WORK_LOADER.wipeSpare);
    expect(f.present.has("intro")).toBe(false);
    expect(f.env.now() - start).toBe(WORK_SEQUENCE_MS);
  });
  it("times the end from the landing, not from the cue: a landing whose timer fires 150 ms late ends wipeMs + wipeSpare after it, never earlier", async () => {
    const f = fake(playing);
    const c = fakeCover(f);
    startWorkLoader({ ...f.env, logo: fakeLogo(f).logo, cover: c.cover });
    await f.advance(WORK_LOADER.cue - 50);
    // the landing's timer (the only one pending) comes 150 ms late
    const [id, landing] = [...f.timers.entries()][0];
    expect(landing.at).toBe(CUE_AT + WORK_LOADER.wipeAt);
    landing.at += 150;
    f.timers.set(id, landing);
    await f.advance(WORK_LOADER.wipeAt + 150);
    const landed = f.env.now();
    expect(landed).toBe(CUE_AT + WORK_LOADER.wipeAt + 150);
    expect(f.added).toEqual(["intro-landed"]);
    expect(c.log).toEqual([{ at: landed, landedYet: false }]);
    // the end that the cue would have timed (cue + 1.85 s) comes and goes with the wipe still running
    await f.advance(CUE_AT + WORK_SEQUENCE_MS - landed);
    expect(f.present.has("intro")).toBe(true);
    expect(f.present.has("intro-landed")).toBe(true);
    await f.advance(WORK_LOADER.wipeMs + WORK_LOADER.wipeSpare - (CUE_AT + WORK_SEQUENCE_MS - landed) - 1);
    expect(f.present.has("intro")).toBe(true);
    await f.advance(1);
    expect(f.env.now() - landed).toBe(WORK_LOADER.wipeMs + WORK_LOADER.wipeSpare);
    expect(f.present.size).toBe(0);
    expect(f.timers.size).toBe(0);
  });
});

describe("startWorkLoader: the sequence, with no glide", () => {
  const start = CUE_AT;
  it("lands in the cue's own step when the page's logo cannot be found: the cover is marked, intro-landed added, no timer for it", async () => {
    const o = sequence({}, false);
    await o.f.advance(WORK_LOADER.cue - 50);
    expect(o.l.log).toEqual([{ at: start, call: "fly", ms: WORK_LOADER.logoMs }]);
    expect(o.c.log).toEqual([{ at: start, landedYet: false }]);
    expect(o.f.added).toEqual(["intro-landed"]);
    expect([...o.f.timers.values()].map((t) => t.at)).toEqual([start + WORK_LOADER.wipeMs + WORK_LOADER.wipeSpare]);
  });
  it("ends a wipe and its spare after the cue, 950 ms, earlier than a glide's sequence", async () => {
    const o = sequence({}, false);
    await o.f.advance(WORK_LOADER.cue - 50 + WORK_LOADER.wipeMs + WORK_LOADER.wipeSpare - 1);
    expect(o.f.present.has("intro")).toBe(true);
    await o.f.advance(1);
    expect(o.f.env.now() - start).toBe(WORK_LOADER.wipeMs + WORK_LOADER.wipeSpare);
    expect(o.f.env.now() - start).toBeLessThan(WORK_SEQUENCE_MS);
    expect(o.f.present.size).toBe(0);
    expect(o.f.store.get(INTRO_KEY)).toBe("1");
    expect(o.held).toEqual(["hold", "release"]);
    expect(o.f.timers.size).toBe(0);
    expect(o.l.log.map((e) => e.call)).toEqual(["fly"]);
  });
  it("counts a glide that throws as one that could not be had: the same, nothing more", async () => {
    const o = sequence({}, true, true);
    await o.f.advance(WORK_LOADER.cue - 50);
    expect(o.c.log).toEqual([{ at: start, landedYet: false }]);
    expect(o.f.added).toEqual(["intro-landed"]);
    await o.f.advance(WORK_LOADER.wipeMs + WORK_LOADER.wipeSpare);
    expect(o.f.env.now() - start).toBe(WORK_LOADER.wipeMs + WORK_LOADER.wipeSpare);
    expect(o.f.present.has("intro")).toBe(false);
    expect(o.f.store.get(INTRO_KEY)).toBe("1");
    expect(o.f.timers.size).toBe(0);
  });
  it("lands without a cover to mark too (the class is what starts the wipe)", async () => {
    const f = fake(playing);
    startWorkLoader({ ...f.env, logo: fakeLogo(f, false).logo });
    await f.advance(WORK_LOADER.cue - 50);
    expect(f.added).toEqual(["intro-landed"]);
  });
});

describe("startWorkLoader: a cue that comes while the tab is hidden", () => {
  it("takes the plain fade at once: no glide, no `wiped` mark, no intro-landed; the classes come off, marked seen, Tab let go", async () => {
    const f = fake(playing);
    const l = fakeLogo(f);
    const c = fakeCover(f);
    const held: string[] = [];
    startWorkLoader({ ...f.env, hidden: () => true, logo: l.logo, cover: c.cover, holdTab: () => (held.push("hold"), () => void held.push("release")) });
    await f.advance(WORK_LOADER.cue - 50 - 1);
    expect(f.present.has("intro")).toBe(true);
    await f.advance(1);
    expect(f.env.now()).toBe(CUE_AT);
    expect(f.present.size).toBe(0);
    expect(l.log).toEqual([]);
    expect(c.log).toEqual([]);
    expect(f.added).toEqual([]);
    expect(held).toEqual(["hold", "release"]);
    expect(f.store.get(INTRO_KEY)).toBe("1");
    expect(f.win.__introT0).toBeUndefined();
    expect(f.timers.size).toBe(0);
  });
  it("asks at the cue, not before: a tab that is hidden only while the page loads still plays when it is shown again by then", async () => {
    let hidden = true;
    const f = fake(playing);
    const l = fakeLogo(f);
    startWorkLoader({ ...f.env, hidden: () => hidden, logo: l.logo });
    await f.advance(1000);
    hidden = false;
    await f.advance(WORK_LOADER.cue - 50 - 1000);
    expect(l.log).toEqual([{ at: CUE_AT, call: "fly", ms: WORK_LOADER.logoMs }]);
    expect(f.present.has("intro")).toBe(true);
  });
  it("is asked after the cue is due: a hidden tab with the fonts still pending waits for them like any other, then takes the fade", async () => {
    const f = fake({ ...playing, fonts: "pending" });
    const l = fakeLogo(f);
    startWorkLoader({ ...f.env, hidden: () => true, logo: l.logo });
    await f.advance(WORK_LOADER.cue - 50 + 300);
    expect(f.present.has("intro")).toBe(true);
    f.resolveFonts();
    await f.advance(LIFT_POLL_MS);
    expect(f.present.size).toBe(0);
    expect(l.log).toEqual([]);
  });
  it("is left out when the env has no way to say (the tab counts as shown)", async () => {
    const o = sequence();
    await o.f.advance(WORK_LOADER.cue - 50);
    expect(o.l.log).toHaveLength(1);
  });
});

describe("startWorkLoader: the head script's failsafe gets there first", () => {
  /** What the failsafe does (lib/intro-session.ts): intro off, intro-timeout on. */
  const failsafe = (f: ReturnType<typeof fake>) => {
    f.present.delete("intro");
    f.present.add("intro-timeout");
  };
  it("while the cue is still waited for: the next poll ends the run, and nothing starts", async () => {
    const o = sequence({ fonts: "pending" });
    await o.f.advance(WORK_LOADER.cue - 50 + 250);
    failsafe(o.f);
    await o.f.advance(LIFT_POLL_MS);
    expect(o.held).toEqual(["hold", "release"]);
    expect(o.f.present.size).toBe(0);
    expect(o.f.timers.size).toBe(0);
    expect(o.l.log).toEqual([]);
    expect(o.c.log).toEqual([]);
    expect(o.f.added).toEqual([]);
    expect(o.f.store.get(INTRO_KEY)).toBe("1");
  });
  it("before the cue's timer: the run ends at the cue, and the logo does not set off for a page that is already unlocked", async () => {
    const o = sequence();
    await o.f.advance(500);
    failsafe(o.f);
    await o.f.advance(WORK_LOADER.cue - 500 - 50);
    expect(o.f.env.now()).toBe(CUE_AT);
    expect(o.held).toEqual(["hold", "release"]);
    expect(o.l.log).toEqual([]);
    expect(o.c.log).toEqual([]);
    expect(o.f.added).toEqual([]);
    expect(o.f.present.size).toBe(0);
    expect(o.f.timers.size).toBe(0);
    expect(o.f.store.get(INTRO_KEY)).toBe("1");
  });
  it("mid-glide: the run ends at the landing's step instead of starting the wipe, the cover is not marked and intro-landed is never added without intro", async () => {
    const o = sequence();
    await o.f.advance(WORK_LOADER.cue - 50 + 500);
    failsafe(o.f);
    await o.f.advance(WORK_LOADER.wipeAt - 500);
    expect(o.f.env.now()).toBe(CUE_AT + WORK_LOADER.wipeAt);
    expect(o.held).toEqual(["hold", "release"]);
    expect(o.f.added).toEqual([]);
    expect(o.c.log).toEqual([]);
    expect(o.f.present.size).toBe(0);
    expect(o.f.timers.size).toBe(0);
    expect(o.f.store.get(INTRO_KEY)).toBe("1");
    expect(o.l.log.map((e) => e.call)).toEqual(["fly"]);
    await o.f.advance(5000);
    expect(o.f.added).toEqual([]);
  });
  it("during the wipe: the run ends at its own end, and the logo is left to the cover", async () => {
    const o = sequence();
    await o.f.advance(WORK_LOADER.cue - 50 + WORK_LOADER.wipeAt + 200);
    expect(o.f.added).toEqual(["intro-landed"]);
    failsafe(o.f);
    await o.f.advance(WORK_SEQUENCE_MS - WORK_LOADER.wipeAt - 200);
    expect(o.f.env.now()).toBe(CUE_AT + WORK_SEQUENCE_MS);
    expect(o.held).toEqual(["hold", "release"]);
    expect(o.f.present.size).toBe(0);
    expect(o.l.log.map((e) => e.call)).toEqual(["fly"]);
    expect(o.f.store.get(INTRO_KEY)).toBe("1");
  });
  it("during a wipe with no glide: the same, at its own, earlier end", async () => {
    const o = sequence({}, false);
    await o.f.advance(WORK_LOADER.cue - 50 + 200);
    failsafe(o.f);
    await o.f.advance(WORK_LOADER.wipeMs + WORK_LOADER.wipeSpare - 200);
    expect(o.f.env.now()).toBe(CUE_AT + WORK_LOADER.wipeMs + WORK_LOADER.wipeSpare);
    expect(o.f.present.size).toBe(0);
    expect(o.held).toEqual(["hold", "release"]);
  });
});

describe("startWorkLoader: a bundle that comes late in the loader", () => {
  /** Joined at `at` on the head script's clock (t0 is 0). */
  const joinAt = (at: number, over: Parameters<typeof fake>[0] = {}) => {
    const f = fake({ classes: ["intro"], t0: 0, now: at, ...over });
    const l = fakeLogo(f);
    const c = fakeCover(f);
    const held: string[] = [];
    startWorkLoader({ ...f.env, logo: l.logo, cover: c.cover, holdTab: () => (held.push("hold"), () => void held.push("release")) });
    return { f, l, c, held };
  };
  it("at 5 s: no sequence is started, and the plain fade takes the classes off at once, long before the lock bound", async () => {
    const j = joinAt(5000);
    await j.f.advance(0);
    expect(j.f.present.has("intro")).toBe(false);
    expect(j.held).toEqual(["hold", "release"]);
    expect(j.l.log).toEqual([]);
    expect(j.c.log).toEqual([]);
    expect(j.f.added).toEqual([]);
    expect(j.f.store.get(INTRO_KEY)).toBe("1");
    expect(j.f.env.now()).toBeLessThan(WORK_LOCK_MS);
  });
  it.each([5000, 5500, 6000, WORK_LOCK_MS - 1])("joined at %i ms it is over before the lock bound, with no glide, no wipe and no `wiped` mark", async (at) => {
    const j = joinAt(at, { fonts: "pending" });
    await j.f.advance(WORK_LOCK_MS - at - 1);
    expect(j.f.present.has("intro")).toBe(false);
    expect(j.l.log).toEqual([]);
    expect(j.c.log).toEqual([]);
    expect(j.held).toEqual(["hold", "release"]);
    expect(j.f.added).toEqual([]);
  });
  it("at the latest moment a sequence still fits (a poll past the cue's cap, WORK_LOCK_MS - 100 - 1850) it starts at once and ends 100 ms inside the lock bound", async () => {
    const latest = WORK_LOADER.cue + WORK_LOADER.readyMaxWait + LIFT_POLL_MS;
    expect(latest).toBe(WORK_LOCK_MS - 100 - WORK_SEQUENCE_MS);
    const j = joinAt(latest);
    await j.f.advance(0);
    expect(j.l.log).toEqual([{ at: latest, call: "fly", ms: WORK_LOADER.logoMs }]);
    await j.f.advance(WORK_SEQUENCE_MS - 1);
    expect(j.f.present.has("intro")).toBe(true);
    await j.f.advance(1);
    expect(j.f.present.has("intro")).toBe(false);
    expect(j.f.env.now()).toBe(WORK_LOCK_MS - 100);
    expect(j.c.log).toHaveLength(1);
  });
  it("a millisecond after that the plain fade is taken: no glide at all", async () => {
    const j = joinAt(WORK_LOADER.cue + WORK_LOADER.readyMaxWait + LIFT_POLL_MS + 1);
    await j.f.advance(0);
    expect(j.l.log).toEqual([]);
    expect(j.f.present.has("intro")).toBe(false);
    expect(j.f.added).toEqual([]);
  });
  it("a cue found too late (timers running slow, fonts never) takes the plain fade, inside the lock bound, with no glide, no `wiped` mark and no intro-landed", async () => {
    const f = fake({ ...playing, fonts: "pending" });
    const l = fakeLogo(f);
    const c = fakeCover(f);
    // every timer fires 90 ms late: the polls drift until the cue's cap is found more than a poll past it
    startWorkLoader({ ...f.env, setTimeout: (fn, ms) => f.env.setTimeout(fn, ms + 90), logo: l.logo, cover: c.cover });
    await f.advance(WORK_LOCK_MS - 50 - 1);
    expect(f.present.has("intro")).toBe(false);
    expect(l.log).toEqual([]);
    expect(c.log).toEqual([]);
    expect(f.added).toEqual([]);
    expect(f.store.get(INTRO_KEY)).toBe("1");
  });
});

describe("startWorkLoader: leaving or restarting", () => {
  it("leaving mid-glide stops every timer, lets Tab go, takes the logo's animations off and unlocks the page", async () => {
    const o = sequence({ classes: ["intro"] });
    await o.f.advance(WORK_LOADER.cue - 50 + 500);
    o.run.stop();
    expect(o.f.timers.size).toBe(0);
    expect(o.held).toEqual(["hold", "release"]);
    expect(o.l.log.at(-1)?.call).toBe("reset");
    o.run.leave();
    expect(o.f.present.size).toBe(0);
    expect(o.f.store.get(INTRO_KEY)).toBe("1");
    expect(o.f.win.__introT0).toBeUndefined();
    await o.f.advance(10000);
    expect(o.f.writes).toEqual([INTRO_KEY]);
    expect(o.l.log.map((e) => e.call)).toEqual(["fly", "reset"]);
    expect(o.c.log).toEqual([]);
  });
  it("leaving mid-wipe takes intro-landed off with intro", async () => {
    const o = sequence({ classes: ["intro"] });
    await o.f.advance(WORK_LOADER.cue - 50 + WORK_LOADER.wipeAt + 200);
    expect(o.f.present.has("intro-landed")).toBe(true);
    o.run.stop();
    o.run.leave();
    expect(o.f.present.size).toBe(0);
    expect(o.f.timers.size).toBe(0);
  });
  it("leaving before the cue is nothing to give back, and unlocks the page", () => {
    const o = sequence();
    o.run.stop();
    o.run.leave();
    expect(o.f.present.size).toBe(0);
    expect(o.held).toEqual(["hold", "release"]);
  });
  it("stopping after the end does not touch the logo (the cover is hidden over it)", async () => {
    const o = sequence();
    await o.f.advance(WORK_LOADER.cue - 50 + WORK_SEQUENCE_MS);
    o.run.stop();
    o.run.leave();
    expect(o.l.log.some((e) => e.call === "reset")).toBe(false);
    expect(o.f.writes).toEqual([INTRO_KEY]);
  });
  it("after the end: nothing more is written", async () => {
    const f = fake(playing);
    const run = startWorkLoader(f.env);
    await f.advance(WORK_LOADER.cue + WORK_SEQUENCE_MS);
    run.stop();
    run.leave();
    expect(f.writes).toEqual([INTRO_KEY]);
  });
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
  it("when the page was skipped: the classes are gone and nothing is marked", () => {
    const f = fake({ classes: ["intro"], t0: 100, now: 150, reduced: true });
    const run = startWorkLoader(f.env);
    run.stop();
    run.leave();
    expect(f.writes).toEqual([]);
  });
  it("StrictMode's immediate re-run: only stop runs for the first start, and the second start joins with the same clock, playing once", async () => {
    const f = fake(playing);
    const l = fakeLogo(f);
    const c = fakeCover(f);
    const held: string[] = [];
    const env: WorkLoaderEnv = { ...f.env, logo: l.logo, cover: c.cover, holdTab: () => (held.push("hold"), () => void held.push("release")) };
    const first = startWorkLoader(env);
    first.stop(); // the cleanup; leave is not called because a new run followed at once
    expect(l.log).toEqual([{ at: 150, call: "reset" }]);
    const second = startWorkLoader(env);
    expect(f.present.has("intro")).toBe(true);
    expect(f.win.__introT0).toBe(100);
    expect(f.timers.size).toBe(1);
    expect(held).toEqual(["hold", "release", "hold"]);
    await f.advance(WORK_LOADER.cue - 50 + WORK_SEQUENCE_MS);
    expect(f.present.has("intro")).toBe(false);
    expect(held).toEqual(["hold", "release", "hold", "release"]);
    expect(l.log.filter((e) => e.call === "fly")).toHaveLength(1);
    expect(c.log).toHaveLength(1);
    second.stop();
  });
});

describe("startWorkLoader: nothing is touched when nothing plays", () => {
  it.each([
    ["seen", { stored: true }],
    ["reduced motion", { reduced: true }],
    ["a deep link", { hash: "#reading" }],
    ["a late arrival", { classes: [] as string[] }],
  ])("when %s: the logo and the cover are left alone", (_name, opts) => {
    const f = fake({ ...playing, ...opts });
    const l = fakeLogo(f);
    const c = fakeCover(f);
    const run = startWorkLoader({ ...f.env, logo: l.logo, cover: c.cover });
    run.stop();
    run.leave();
    expect(l.log.filter((e) => e.call !== "reset")).toEqual([]);
    expect(c.log).toEqual([]);
    expect(f.present.size).toBe(0);
  });
});
