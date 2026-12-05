import { describe, expect, it } from "vitest";
import {
  DEEP_LINKS,
  INTRO_HEAD_SCRIPT,
  INTRO_KEY,
  WORK_INTRO_HEAD_SCRIPT,
  introHeadScript,
  introMode,
  introScriptFor,
  joinLoader,
  keepIntroScript,
} from "./intro-session";
import { INTRO_LOCK_MS, LIFT_POLL_MS } from "../components/home/hero/loader-timeline";
import { WORK_LOADER, WORK_LOCK_MS, WORK_SEQUENCE_MS } from "../components/work/work-loader-timeline";

const base = { seen: false, hash: "", reducedMotion: false };

describe("introMode", () => {
  it("plays on a first visit", () => {
    expect(introMode(base)).toBe("play");
  });
  it("skips when already seen this session", () => {
    expect(introMode({ ...base, seen: true })).toBe("skip");
  });
  it("skips under reduced motion", () => {
    expect(introMode({ ...base, reducedMotion: true })).toBe("skip");
  });
  it.each(["#about", "#reading", "#watching"])("skips for deep link %s", (hash) => {
    expect(introMode({ ...base, hash })).toBe("skip");
  });
  it("plays for an unrelated hash", () => {
    expect(introMode({ ...base, hash: "#other" })).toBe("play");
  });
  it("exposes the storage key and deep links", () => {
    expect(INTRO_KEY).toBe("ft:intro-seen");
    expect(DEEP_LINKS).toEqual(["#about", "#reading", "#watching"]);
  });
});

function run(
  opts: {
    stored?: string | null;
    hash?: string;
    reduced?: boolean;
    throwStorage?: boolean;
  },
  script: string = INTRO_HEAD_SCRIPT,
) {
  const added: string[] = [];
  const removed: string[] = [];
  const keysRead: string[] = [];
  const timers: { fn: () => void; ms: number }[] = [];
  const win: { __introT0?: number } = {};
  const performance = { now: () => 123.5 };
  const present = new Set<string>();
  const document = {
    documentElement: {
      classList: {
        add: (c: string) => {
          added.push(c);
          present.add(c);
        },
        remove: (c: string) => {
          removed.push(c);
          present.delete(c);
        },
        contains: (c: string) => present.has(c),
      },
    },
  };
  const setTimeout = (fn: () => void, ms: number) => timers.push({ fn, ms });
  const sessionStorage = {
    getItem: (k: string) => {
      keysRead.push(k);
      if (opts.throwStorage) throw new Error("blocked");
      return opts.stored ?? null;
    },
  };
  const location = { hash: opts.hash ?? "" };
  const queries: string[] = [];
  const matchMedia = (q: string) => {
    queries.push(q);
    return { matches: !!opts.reduced };
  };
  // The head script is a string that runs with these seven injected globals, so it must be evaluated.
  // eslint-disable-next-line @typescript-eslint/no-implied-eval, @typescript-eslint/no-unsafe-call
  new Function(
    "document",
    "sessionStorage",
    "location",
    "matchMedia",
    "setTimeout",
    "performance",
    "window",
    script,
  )(document, sessionStorage, location, matchMedia, setTimeout, performance, win);
  return { added, removed, keysRead, timers, win, present, queries };
}

describe("INTRO_HEAD_SCRIPT", () => {
  it("asks for exactly the reduced-motion media query", () => {
    expect(run({}).queries).toEqual(["(prefers-reduced-motion: reduce)"]);
  });
  it("is plain ES5: no arrow functions, let, const, template strings, spread or optional chaining", () => {
    expect(INTRO_HEAD_SCRIPT).not.toMatch(/=>|\blet\b|\bconst\b|`|\.\.\.|\?\.|\?\?/);
  });
  it("never closes the <script> element it sits in", () => {
    expect(INTRO_HEAD_SCRIPT).not.toMatch(/<\/?script/i);
  });
  it("agrees with introMode for every combination of seen, reduced motion and hash", () => {
    for (const seen of [false, true]) {
      for (const reduced of [false, true]) {
        for (const hash of ["", "#about", "#reading", "#watching", "#other"]) {
          const played = run({ stored: seen ? "1" : null, reduced, hash }).added.includes("intro");
          const mode = introMode({ seen, hash, reducedMotion: reduced });
          expect(played, `seen=${seen} reduced=${reduced} hash=${hash}`).toBe(mode === "play");
        }
      }
    }
  });
  it("adds the intro class when the loader will play", () => {
    const { added, keysRead } = run({});
    expect(added).toEqual(["intro"]);
    expect(keysRead).toEqual(["ft:intro-seen"]);
  });
  it("does not add it once seen", () => {
    expect(run({ stored: "1" }).added).toEqual([]);
  });
  it("does not add it under reduced motion", () => {
    expect(run({ reduced: true }).added).toEqual([]);
  });
  it.each(["#about", "#reading", "#watching"])("does not add it for %s", (hash) => {
    expect(run({ hash }).added).toEqual([]);
  });
  it("adds it for an unrelated hash", () => {
    expect(run({ hash: "#other" }).added).toEqual(["intro"]);
  });
  it("records the start time for the loader when it will play", () => {
    expect(run({}).win.__introT0).toBe(123.5);
    expect(run({ hash: "#other" }).win.__introT0).toBe(123.5);
    expect(run({ throwStorage: true }).win.__introT0).toBe(123.5);
  });
  it.each([
    ["seen", { stored: "1" }],
    ["reduced motion", { reduced: true }],
    ["a deep link", { hash: "#reading" }],
  ])("records no start time when %s", (_name, opts) => {
    expect(run(opts).win.__introT0).toBeUndefined();
  });
  it("schedules a failsafe at 7.9 s (done, the longest reveal wait, the longest ready wait and a poll) that removes the class again", () => {
    const { timers, removed, added } = run({});
    expect(INTRO_LOCK_MS).toBe(7900);
    expect(timers.map((t) => t.ms)).toEqual([INTRO_LOCK_MS]);
    expect(removed).toEqual([]);
    timers[0].fn();
    expect(removed).toEqual(["intro"]);
    expect(added).toEqual(["intro", "intro-timeout"]);
  });
  it("the failsafe does nothing once the hero has already removed the class", () => {
    const { timers, removed, added, present } = run({});
    present.delete("intro"); // the hero's `done` took the class off before the timer fired
    timers[0].fn();
    expect(removed).toEqual([]);
    expect(added).toEqual(["intro"]);
  });
  it.each([
    ["seen", { stored: "1" }],
    ["reduced motion", { reduced: true }],
    ["a deep link", { hash: "#reading" }],
  ])("schedules no failsafe when %s", (_name, opts) => {
    expect(run(opts).timers).toEqual([]);
  });
  it("adds it when storage throws", () => {
    expect(run({ throwStorage: true }).added).toEqual(["intro"]);
  });
});

describe("the head script for each page", () => {
  const variants = [
    ["home", INTRO_HEAD_SCRIPT, INTRO_LOCK_MS],
    ["work", WORK_INTRO_HEAD_SCRIPT, WORK_LOCK_MS],
  ] as const;

  it("has the two bounds the pages need: home's 7.9 s and the work page's, which the work timeline derives (6.85 s)", () => {
    expect(INTRO_LOCK_MS).toBe(7900);
    expect(WORK_LOCK_MS).toBe(WORK_LOADER.cue + WORK_LOADER.readyMaxWait + WORK_SEQUENCE_MS + LIFT_POLL_MS + 100);
    expect(WORK_LOCK_MS).toBe(6850);
  });
  it("gives the work page's script its own derived bound, and home's the home bound", () => {
    expect(WORK_INTRO_HEAD_SCRIPT).toContain(`},${WORK_LOCK_MS});`);
    expect(INTRO_HEAD_SCRIPT).toContain(`},${INTRO_LOCK_MS});`);
  });
  it.each(variants)("the %s script is plain ES5, never closes its <script> element and asks for the one media query", (_page, script) => {
    expect(script).not.toMatch(/=>|\blet\b|\bconst\b|`|\.\.\.|\?\.|\?\?/);
    expect(script).not.toMatch(/<\/?script/i);
    expect(run({}, script).queries).toEqual(["(prefers-reduced-motion: reduce)"]);
  });
  it.each(variants)("the %s script agrees with introMode for every combination of seen, reduced motion and hash", (_page, script) => {
    for (const seen of [false, true]) {
      for (const reduced of [false, true]) {
        for (const hash of ["", "#about", "#reading", "#watching", "#other"]) {
          const played = run({ stored: seen ? "1" : null, reduced, hash }, script).added.includes("intro");
          const mode = introMode({ seen, hash, reducedMotion: reduced });
          expect(played, `seen=${seen} reduced=${reduced} hash=${hash}`).toBe(mode === "play");
        }
      }
    }
  });
  it.each(variants)("the %s script adds the class, records the start time and reads the one shared flag", (_page, script) => {
    const { added, win, keysRead } = run({}, script);
    expect(added).toEqual(["intro"]);
    expect(win.__introT0).toBe(123.5);
    expect(keysRead).toEqual(["ft:intro-seen"]);
  });
  it.each(variants)("the %s script sets nothing once the flag is set (either page's loader sets it)", (_page, script) => {
    const { added, timers, win } = run({ stored: "1" }, script);
    expect(added).toEqual([]);
    expect(timers).toEqual([]);
    expect(win.__introT0).toBeUndefined();
  });
  it.each(variants)("the %s script's failsafe fires at its own bound and swaps the class", (_page, script, lockMs) => {
    const { timers, removed, added } = run({}, script);
    expect(timers.map((t) => t.ms)).toEqual([lockMs]);
    timers[0].fn();
    expect(removed).toEqual(["intro"]);
    expect(added).toEqual(["intro", "intro-timeout"]);
  });
  it.each(variants)("the %s script's failsafe does nothing once the page's script has taken the class off", (_page, script) => {
    const { timers, removed, present } = run({}, script);
    present.delete("intro");
    timers[0].fn();
    expect(removed).toEqual([]);
  });
  it("the two scripts differ in the bound alone", () => {
    expect(INTRO_HEAD_SCRIPT.split(String(INTRO_LOCK_MS)).join("N")).toBe(WORK_INTRO_HEAD_SCRIPT.split(String(WORK_LOCK_MS)).join("N"));
  });
  it("is made from a whole number of ms and nothing else", () => {
    expect(introHeadScript(1234)).toContain(",1234);");
    for (const bad of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) expect(() => introHeadScript(bad)).toThrow();
  });
});

describe("introScriptFor", () => {
  it("gives home and the work page their own script, and every other page none", () => {
    expect(introScriptFor("/")).toBe(INTRO_HEAD_SCRIPT);
    expect(introScriptFor("/work")).toBe(WORK_INTRO_HEAD_SCRIPT);
    for (const path of ["/experience", "/work/long-form", "/work/long-form/", "/Work", "/timeline", "", "/toString", "/__proto__"]) {
      expect(introScriptFor(path), path).toBeNull();
    }
  });
  it("treats a trailing slash as the same page, as the router does: /work/ plays the work loader", () => {
    expect(introScriptFor("/work/")).toBe(WORK_INTRO_HEAD_SCRIPT);
    expect(introScriptFor("/work//")).toBe(WORK_INTRO_HEAD_SCRIPT);
    expect(introScriptFor("//")).toBeNull();
    // the Layout keeps the script while the visitor stays on the address the document was loaded on, slash and all
    expect(keepIntroScript("/work/", "/work/")).toBe("/work/");
    expect(keepIntroScript("/work/", "/")).toBeNull();
  });
});

describe("joinLoader", () => {
  const base = { mode: "play" as const, t0: 100, now: 2500, locked: true };

  it("joins the timeline in progress when the head script ran and the page is still locked", () => {
    expect(joinLoader(base)).toBe("join");
    expect(joinLoader({ ...base, now: 100 + INTRO_LOCK_MS - 1 })).toBe("join");
  });
  it("skips when the intro is skipped", () => {
    expect(joinLoader({ ...base, mode: "skip" })).toBe("skip");
    expect(joinLoader({ ...base, mode: "skip", t0: undefined, locked: false })).toBe("skip");
  });
  it("is late for a client navigation (the head script never ran): the painting shows, the loader never rises from black", () => {
    expect(joinLoader({ ...base, t0: undefined, locked: false })).toBe("late");
    expect(joinLoader({ ...base, t0: undefined })).toBe("late");
  });
  it("is late once the lock bound has passed: the final state, never a locked replay", () => {
    expect(joinLoader({ ...base, now: 100 + INTRO_LOCK_MS })).toBe("late");
    expect(joinLoader({ ...base, now: 16000 })).toBe("late");
  });
  it("is late when the failsafe already removed the class, whatever the clock says", () => {
    expect(joinLoader({ ...base, locked: false })).toBe("late");
  });
  it("takes the lock bound as an argument, home's by default (the work page's is the shorter one)", () => {
    expect(WORK_LOCK_MS).toBeLessThan(INTRO_LOCK_MS);
    expect(joinLoader({ ...base, now: 100 + WORK_LOCK_MS - 1 })).toBe("join");
    expect(joinLoader({ ...base, now: 100 + WORK_LOCK_MS })).toBe("join");
    expect(joinLoader({ ...base, now: 100 + INTRO_LOCK_MS - 1 })).toBe("join");
    expect(joinLoader({ ...base, now: 100 + INTRO_LOCK_MS })).toBe("late");
    expect(joinLoader({ ...base, now: 100 + WORK_LOCK_MS - 1 }, WORK_LOCK_MS)).toBe("join");
    expect(joinLoader({ ...base, now: 100 + WORK_LOCK_MS }, WORK_LOCK_MS)).toBe("late");
    expect(joinLoader({ ...base, now: 100 + INTRO_LOCK_MS }, WORK_LOCK_MS)).toBe("late");
  });
  it("with the work bound: skip stays skip, a missing clock stays late", () => {
    expect(joinLoader({ ...base, mode: "skip" }, WORK_LOCK_MS)).toBe("skip");
    expect(joinLoader({ ...base, t0: undefined }, WORK_LOCK_MS)).toBe("late");
    expect(joinLoader({ ...base, locked: false }, WORK_LOCK_MS)).toBe("late");
  });
});

describe("keepIntroScript", () => {
  it.each(["/", "/work"])("keeps the server's script element while the visitor stays on %s", (path) => {
    expect(keepIntroScript(path, path)).toBe(path);
  });
  it("drops it when the visitor leaves the path the document was loaded on, including to the other page with a loader", () => {
    expect(keepIntroScript("/", "/work")).toBeNull();
    expect(keepIntroScript("/work", "/")).toBeNull();
    expect(keepIntroScript("/", "/experience")).toBeNull();
    expect(keepIntroScript("/work", "/experience")).toBeNull();
  });
  it("never brings it back on a return (a script element React makes in the browser is inert, and writing its text is what Trusted Types refuses)", () => {
    for (const first of ["/", "/work"]) {
      let kept: string | null = first;
      for (const path of ["/experience", first, "/experience", first]) kept = keepIntroScript(kept, path);
      expect(kept).toBeNull();
    }
    expect(keepIntroScript(null, "/")).toBeNull();
    expect(keepIntroScript(null, "/work")).toBeNull();
  });
  it("starts from nothing on a first load of a page with no loader: the server sent no script, so the browser makes none", () => {
    let kept: string | null = introScriptFor("/experience") === null ? null : "/experience"; // the Layout's initial state
    for (const path of ["/", "/work", "/experience", "/"]) kept = keepIntroScript(kept, path);
    expect(kept).toBeNull();
  });
});
