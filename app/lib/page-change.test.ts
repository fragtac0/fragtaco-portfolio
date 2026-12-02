import type { NavigateFunction } from "@remix-run/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { endChange, FADE_MS, FADE_REDUCED_MS, getReveal, isChangeRunning, isPageSettled, pageCommitted, planChange, subscribeSettled, changePage } from "./page-change";
import { fakeEnvironment, tick } from "./page-change-fake";

const scr = { supported: true, reduced: false };

describe("planChange", () => {
  it("gives none without View Transitions support", () => {
    expect(planChange({ ...scr, supported: false })).toEqual({ kind: "none", ms: 0 });
  });

  it("is a plain fade of 500 ms", () => {
    expect(planChange(scr)).toEqual({ kind: "fade", ms: 500 });
    expect(FADE_MS).toBe(500);
  });

  it("is the 120 ms fade under reduced motion", () => {
    expect(planChange({ ...scr, reduced: true })).toEqual({ kind: "fade", ms: 120 });
    expect(FADE_REDUCED_MS).toBe(120);
  });

  it("is only a kind and a length: no origin, no radius, no other kinds", () => {
    expect(Object.keys(planChange(scr)).sort()).toEqual(["kind", "ms"]);
  });
});

describe("changePage", () => {
  beforeEach(() => {
    vi.useRealTimers();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("asks the router for the view transition, and leaves the old page live while the data loads", async () => {
    const env = fakeEnvironment();
    const r = env.router("/work");
    const original = env.doc.startViewTransition;
    void changePage(r.navigate, "/work");
    await tick();
    expect(r.calls).toEqual([["/work", { viewTransition: true }]]);
    // nothing has started a transition yet: rendering is not held while the data loads
    expect(env.transitions).toHaveLength(0);
    expect(isPageSettled()).toBe(false);
    // the router's own call is let through, and the document is put back as it was
    r.dataArrives();
    expect(env.transitions).toHaveLength(1);
    expect(env.doc.startViewTransition).toBe(original);
    env.transitions[0].finish();
    await tick();
    expect(isPageSettled()).toBe(true);
  });

  it("puts only the fade's length on the page while the change runs, clears it when it is over, and is unsettled in between", async () => {
    const env = fakeEnvironment();
    const r = env.router("/work");
    const seen: boolean[] = [];
    const off = subscribeSettled(() => seen.push(isPageSettled()));
    const done = changePage(r.navigate, "/work");
    expect([...env.props.keys()]).toEqual(["--change-ms"]);
    expect(env.props.get("--change-ms")).toBe("500ms");
    expect(env.html.dataset).toEqual({}); // nothing else is marked on <html>
    expect(isPageSettled()).toBe(false);
    r.dataArrives();
    await tick();
    env.transitions[0].finish();
    await done;
    off();
    expect(env.props.size).toBe(0);
    expect(env.html.dataset).toEqual({});
    expect(isPageSettled()).toBe(true);
    expect(seen).toEqual([false, true]);
  });

  it("writes the 120 ms fade under reduced motion", async () => {
    const env = fakeEnvironment();
    vi.stubGlobal("window", { ...(globalThis as { window: object }).window, matchMedia: () => ({ matches: true }) });
    const r = env.router("/work");
    const done = changePage(r.navigate, "/work");
    expect(env.props.get("--change-ms")).toBe("120ms");
    r.dataArrives();
    await tick();
    env.transitions[0].finish();
    await done;
    expect(env.props.size).toBe(0);
  });

  it("begins the fade as soon as the pictures are up: nothing waits for the arriving page", async () => {
    const env = fakeEnvironment();
    const r = env.router("/work");
    const done = changePage(r.navigate, "/work");
    expect(getReveal()).toMatchObject({ phase: "wait", at: null, ms: 500 });
    r.dataArrives();
    await tick(); // the transition is ready
    expect(getReveal()).toMatchObject({ phase: "run", ms: 500, skipped: false });
    expect(getReveal().at).not.toBeNull();
    env.transitions[0].finish();
    await done;
    expect(getReveal().phase).toBe("over");
  });

  it("still resolves, and settles, when the transition is rejected", async () => {
    const env = fakeEnvironment({ finishedRejects: true });
    const r = env.router("/work");
    const done = changePage(r.navigate, "/work");
    r.dataArrives();
    await tick();
    env.transitions[0].finish();
    await expect(done).resolves.toBeUndefined();
    expect(isPageSettled()).toBe(true);
    expect(env.props.size).toBe(0);
  });

  it("ends the change when the router commits without a transition", async () => {
    const env = fakeEnvironment();
    const r = env.router("/work");
    const done = changePage(r.navigate, "/work");
    pageCommitted("/work"); // a redirect or the same place: no transition was started
    await done;
    expect(isPageSettled()).toBe(true);
    expect(env.props.size).toBe(0);
  });

  it("skips the first change when a second starts, and both resolve", async () => {
    const env = fakeEnvironment();
    const r1 = env.router("/work");
    const first = changePage(r1.navigate, "/work");
    r1.dataArrives();
    await tick();
    const r2 = env.router("/timeline");
    const second = changePage(r2.navigate, "/timeline");
    expect(env.transitions[0].skipped).toBe(true);
    await first;
    // the second change still holds the marks and the busy state
    expect(env.props.get("--change-ms")).toBe("500ms");
    expect(isPageSettled()).toBe(false);
    r2.dataArrives();
    await tick();
    env.transitions[1].finish();
    await second;
    expect(isPageSettled()).toBe(true);
    expect(env.props.size).toBe(0);
  });

  it("frees the first change even if its transition never started", async () => {
    const env = fakeEnvironment();
    const original = env.doc.startViewTransition;
    const first = changePage(env.router("/work").navigate, "/work"); // its data never arrives
    const r2 = env.router("/timeline");
    const second = changePage(r2.navigate, "/timeline");
    await first;
    r2.dataArrives();
    expect(env.transitions).toHaveLength(1); // only the second one's transition
    env.transitions[0].finish();
    await second;
    expect(env.doc.startViewTransition).toBe(original);
    expect(isPageSettled()).toBe(true);
  });

  it("ends the change when the navigation is rejected", async () => {
    const env = fakeEnvironment();
    const navigate = vi.fn(() => Promise.reject(new Error("no"))) as unknown as NavigateFunction;
    await changePage(navigate, "/work");
    expect(isPageSettled()).toBe(true);
    expect(env.props.size).toBe(0);
  });

  it("just navigates, and resolves, where View Transitions are not supported", async () => {
    const env = fakeEnvironment({ supported: false });
    const navigate = vi.fn() as unknown as NavigateFunction;
    await changePage(navigate, "/work");
    expect(navigate).toHaveBeenCalledWith("/work", { viewTransition: false });
    expect(env.props.size).toBe(0);
    expect(isPageSettled()).toBe(true);
  });
});

describe("a press during a change", () => {
  beforeEach(() => {
    vi.useRealTimers();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("is never swallowed: a second changePage while the first fades skips it, starts the next at once, and the page ends settled once", async () => {
    const env = fakeEnvironment();
    const seen: boolean[] = [];
    const off = subscribeSettled(() => seen.push(isPageSettled()));
    const r1 = env.router("/work");
    const first = changePage(r1.navigate, "/work");
    r1.dataArrives();
    await tick(); // the first change is showing its fade
    expect(isChangeRunning()).toBe(true);
    // a click on the dock under the fading pictures
    const r2 = env.router("/experience");
    const second = changePage(r2.navigate, "/experience");
    expect(r2.calls).toEqual([["/experience", { viewTransition: true }]]); // the navigation starts at once
    expect(env.transitions[0].skipped).toBe(true);
    await first;
    expect(isPageSettled()).toBe(false); // the second change has taken over
    expect(env.props.get("--change-ms")).toBe("500ms");
    expect(getReveal()).toMatchObject({ phase: "wait", at: null, skipped: false }); // its own fade, not the first one's
    r2.dataArrives();
    await tick();
    expect(env.transitions).toHaveLength(2);
    expect(env.transitions[1].skipped).toBe(false);
    env.transitions[1].finish();
    await second;
    off();
    expect(isPageSettled()).toBe(true);
    expect(env.props.size).toBe(0);
    expect(env.html.dataset).toEqual({});
    expect(seen).toEqual([false, true]); // unsettled once, settled once
  });

  it("a third click in a row does the same: only the last change ends settled", async () => {
    const env = fakeEnvironment();
    const r1 = env.router("/work");
    const first = changePage(r1.navigate, "/work");
    r1.dataArrives();
    await tick();
    const r2 = env.router("/");
    const second = changePage(r2.navigate, "/");
    r2.dataArrives();
    await tick();
    const r3 = env.router("/work");
    const third = changePage(r3.navigate, "/work");
    expect(env.transitions.map((t) => t.skipped)).toEqual([true, true]);
    r3.dataArrives();
    await tick();
    env.transitions[2].finish();
    await Promise.all([first, second, third]);
    expect(isPageSettled()).toBe(true);
    expect(env.props.size).toBe(0);
  });
});

describe("a commit that is not the change's own", () => {
  beforeEach(() => {
    vi.useRealTimers();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("does not end a newer change: the skipped first transition still commits its page, and the router's transition for the second is adopted", async () => {
    const env = fakeEnvironment();
    const r1 = env.router("/work");
    const first = changePage(r1.navigate, "/work");
    r1.dataArrives(); // the router has started the first transition; its update has not committed yet
    const r2 = env.router("/experience");
    const second = changePage(r2.navigate, "/experience"); // the click on the other page: the first transition is skipped
    expect(env.transitions[0].skipped).toBe(true);
    await first; // (the skipped transition's update callback commits "/work" meanwhile)
    await tick();
    expect(isPageSettled()).toBe(false); // that commit is not the second change's: it does not end it
    expect(env.props.get("--change-ms")).toBe("500ms");
    r2.dataArrives(); // the router's transition for the second
    await tick();
    expect(env.transitions).toHaveLength(2);
    expect(isPageSettled()).toBe(false); // adopted: it is settled when that transition finishes, not before
    expect(getReveal()).toMatchObject({ phase: "run" });
    pageCommitted("/experience");
    expect(isPageSettled()).toBe(false);
    env.transitions[1].finish();
    await second;
    expect(isPageSettled()).toBe(true);
    expect(env.props.size).toBe(0);
  });

  it("ends the change on a commit of its own page when the router made no transition (the same place, a failed load)", async () => {
    const env = fakeEnvironment();
    const done = changePage(env.router("/work").navigate, "/work?tab=1#top");
    pageCommitted("/work");
    await done;
    expect(isPageSettled()).toBe(true);
  });
});

describe("endChange", () => {
  beforeEach(() => {
    vi.useRealTimers();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("does nothing, and says so, when no change is running", () => {
    fakeEnvironment();
    expect(isChangeRunning()).toBe(false);
    expect(endChange()).toBe(false);
  });

  it("ends a change that is still loading its data: marks off, settled", async () => {
    const env = fakeEnvironment();
    const r = env.router("/work");
    const done = changePage(r.navigate, "/work");
    expect(isChangeRunning()).toBe(true);
    expect(endChange()).toBe(true);
    await done;
    expect(isChangeRunning()).toBe(false);
    expect(isPageSettled()).toBe(true);
    expect(env.props.size).toBe(0);
    expect(env.props.size).toBe(0);
  });

  it("ends a change that is showing its pictures: the transition is skipped, marks off, settled", async () => {
    const env = fakeEnvironment();
    const r = env.router("/work");
    const done = changePage(r.navigate, "/work");
    r.dataArrives();
    await tick();
    expect(endChange()).toBe(true);
    expect(env.transitions[0].skipped).toBe(true);
    await done;
    expect(isPageSettled()).toBe(true);
    expect(env.props.size).toBe(0);
    expect(env.props.size).toBe(0);
  });
});
