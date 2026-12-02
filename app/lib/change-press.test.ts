import { afterEach, describe, expect, it, vi } from "vitest";
import { changePage, finishShowingChange, isChangeShowing, isPageSettled } from "./page-change";
import { CLICK_SLOP_PX, CLICK_WINDOW_MS, GIVE_UP_MS, interactiveAncestor, isFollowingClick, isLostHit, watchPresses, type PressEnv } from "./change-press";
import { fakeEnvironment, tick } from "./page-change-fake";

const ROOT = { name: "html" };
const BODY = { name: "body" };

describe("isLostHit", () => {
  it("is true for the root element, <body> and nothing, and false for a thing of the page", () => {
    expect(isLostHit(ROOT, ROOT, BODY)).toBe(true);
    expect(isLostHit(BODY, ROOT, BODY)).toBe(true);
    expect(isLostHit(null, ROOT, BODY)).toBe(true);
    expect(isLostHit({ name: "a" }, ROOT, BODY)).toBe(false);
  });
});

describe("isFollowingClick", () => {
  const press = { x: 100, y: 200, t: 1000, pointerId: 1 };
  const click = { clientX: 100, clientY: 200, pointerId: 1, detail: 1 };

  it("accepts the click of the same pointer, soon and near", () => {
    expect(isFollowingClick(press, click, 1000 + CLICK_WINDOW_MS)).toBe(true);
    expect(isFollowingClick(press, { ...click, clientX: 100 + CLICK_SLOP_PX }, 1100)).toBe(true);
  });

  it("refuses a late click, a far one, another pointer's, and a keyboard's or script's (detail 0)", () => {
    expect(isFollowingClick(press, click, 1000 + CLICK_WINDOW_MS + 1)).toBe(false);
    expect(isFollowingClick(press, { ...click, clientY: 200 + CLICK_SLOP_PX + 1 }, 1100)).toBe(false);
    expect(isFollowingClick(press, { ...click, pointerId: 2 }, 1100)).toBe(false);
    expect(isFollowingClick(press, { ...click, detail: 0 }, 1100)).toBe(false);
  });

  it("does not need a pointer id on either side (an older browser's click has none)", () => {
    expect(isFollowingClick(press, { ...click, pointerId: undefined }, 1100)).toBe(true);
    expect(isFollowingClick({ ...press, pointerId: undefined }, click, 1100)).toBe(true);
  });
});

describe("interactiveAncestor", () => {
  it("asks for the nearest link, button, role button, input, summary or label, and gives null when there is none", () => {
    const seen: string[] = [];
    const tab = {};
    expect(interactiveAncestor({ closest: (s) => (seen.push(s), tab) })).toBe(tab);
    for (const part of ["a[href]", "button", '[role="button"]', "input", "summary", "label"]) expect(seen[0]).toContain(part);
    expect(interactiveAncestor({ closest: () => null })).toBeNull();
    expect(interactiveAncestor(null)).toBeNull();
    expect(interactiveAncestor({})).toBeNull();
  });
});

describe("watchPresses", () => {
  /** A window that records its capture listeners, a page that answers hit tests from a script, and a clock the test moves. */
  function setup(opts: { showing?: boolean } = {}) {
    const handlers = new Map<string, (e: Event) => void>();
    const target = {
      addEventListener: (name: string, fn: (e: Event) => void) => void handlers.set(name, fn),
      removeEventListener: (name: string) => void handlers.delete(name),
    } as unknown as Window;
    let showing = opts.showing ?? true;
    let finished = () => {};
    const ended = new Promise<void>((resolve) => (finished = resolve));
    const finish = vi.fn(() => {
      if (!showing) return null;
      showing = false;
      return ended;
    });
    const hits: unknown[] = []; // what elementFromPoint answers, one per call (the last repeats)
    const elementAt = vi.fn(() => (hits.length > 1 ? hits.shift() : hits[0]));
    const frames: Array<() => void> = [];
    let now = 1000;
    const env: PressEnv = { root: ROOT, body: BODY, elementAt, nextFrame: (fn) => void frames.push(fn), now: () => now, finish };
    const stop = watchPresses(target, () => env);
    const event = (props: Record<string, unknown>) => ({ preventDefault: vi.fn(), stopPropagation: vi.fn(), stopImmediatePropagation: vi.fn(), ...props }) as unknown as Event & {
      preventDefault: ReturnType<typeof vi.fn>;
      stopImmediatePropagation: ReturnType<typeof vi.fn>;
    };
    const down = (props: Record<string, unknown> = {}) => {
      const e = event({ target: ROOT, clientX: 50, clientY: 600, pointerId: 1, ...props });
      handlers.get("pointerdown")?.(e);
      return e;
    };
    const click = (props: Record<string, unknown> = {}) => {
      const e = event({ target: ROOT, clientX: 50, clientY: 600, pointerId: 1, detail: 1, ...props });
      handlers.get("click")?.(e);
      return e;
    };
    const frame = () => frames.splice(0).forEach((fn) => fn());
    return { handlers, finish, finished: () => finished(), hits, elementAt, frame, advance: (ms: number) => void (now += ms), stop, down, click };
  }

  const tab = () => ({ closest: vi.fn(function (this: unknown) { return button; }) });
  const button = { click: vi.fn() };

  afterEach(() => {
    button.click.mockClear();
  });

  it("listens in the capture phase to the two events, and stops listening", () => {
    const w = setup();
    expect([...w.handlers.keys()].sort()).toEqual(["click", "pointerdown"]);
    w.stop();
    expect(w.handlers.size).toBe(0);
  });

  it("finishes the change on a press that lands on the root, never prevents the press, and clicks the tab found there once the pictures are gone", async () => {
    const w = setup();
    const press = w.down();
    expect(w.finish).toHaveBeenCalledTimes(1);
    expect(press.preventDefault).not.toHaveBeenCalled();
    w.hits.push(ROOT, ROOT, tab()); // the pictures are still there for two looks
    const lost = w.click();
    expect(lost.preventDefault).toHaveBeenCalled(); // the lost click is stopped
    expect(w.elementAt).toHaveBeenCalledWith(50, 600);
    expect(button.click).not.toHaveBeenCalled();
    w.advance(16);
    w.frame(); // the next frame: still ROOT
    expect(button.click).not.toHaveBeenCalled();
    w.advance(16);
    w.frame(); // now the tab
    expect(button.click).toHaveBeenCalledTimes(1);
    w.advance(16);
    w.frame();
    w.finished();
    await tick();
    expect(button.click).toHaveBeenCalledTimes(1); // once
  });

  it("looks again as soon as the transition has finished, without waiting for a frame", async () => {
    const w = setup();
    w.down();
    w.hits.push(ROOT, tab()); // the first look, at the click, still sees the pictures
    w.click();
    expect(button.click).not.toHaveBeenCalled();
    w.finished();
    await tick();
    expect(button.click).toHaveBeenCalledTimes(1);
  });

  it("gives up after about 300 ms when nothing real is found, and then does nothing", () => {
    const w = setup();
    w.down();
    w.hits.push(ROOT);
    w.click();
    for (let i = 0; i < 40; i++) {
      w.advance(16);
      w.frame();
    }
    expect(button.click).not.toHaveBeenCalled();
    expect(w.elementAt.mock.calls.length).toBeLessThanOrEqual(Math.ceil(GIVE_UP_MS / 16) + 3);
  });

  it("does nothing when the thing found has no interactive ancestor", () => {
    const w = setup();
    w.down();
    w.hits.push({ closest: () => null });
    w.click();
    expect(button.click).not.toHaveBeenCalled();
  });

  it("leaves a press that lands on a thing of the page alone: the fade runs on and its click is not touched", () => {
    const w = setup();
    w.down({ target: { name: "a" } });
    expect(w.finish).not.toHaveBeenCalled();
    const c = w.click({ target: { name: "a" } });
    expect(c.preventDefault).not.toHaveBeenCalled();
    expect(w.elementAt).not.toHaveBeenCalled();
  });

  it("does nothing when no change is showing its pictures (the old page is live)", () => {
    const w = setup({ showing: false });
    w.down();
    const c = w.click();
    expect(c.preventDefault).not.toHaveBeenCalled();
    expect(w.elementAt).not.toHaveBeenCalled();
  });

  it("leaves a click whose own target is already a real element alone", () => {
    const w = setup();
    w.down();
    const c = w.click({ target: { name: "main" } });
    expect(c.preventDefault).not.toHaveBeenCalled();
    expect(button.click).not.toHaveBeenCalled();
  });

  it("does not take a click that is not the press's (another place, too late, or a keyboard's)", () => {
    for (const props of [{ clientX: 400 }, { detail: 0 }, { pointerId: 2 }]) {
      const w = setup();
      w.down();
      const c = w.click(props);
      expect(c.preventDefault).not.toHaveBeenCalled();
    }
    const w = setup();
    w.down();
    w.advance(CLICK_WINDOW_MS + 1);
    expect(w.click().preventDefault).not.toHaveBeenCalled();
  });

  it("serves one click for one press", () => {
    const w = setup();
    w.down();
    w.hits.push(tab());
    w.click();
    expect(button.click).toHaveBeenCalledTimes(1);
    const again = w.click();
    expect(again.preventDefault).not.toHaveBeenCalled();
    expect(button.click).toHaveBeenCalledTimes(1);
  });
});

describe("finishShowingChange (the page's side of it)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("is null while the data loads (no pictures yet) and when nothing runs", async () => {
    const env = fakeEnvironment();
    expect(finishShowingChange()).toBeNull();
    const r = env.router("/work");
    const done = changePage(r.navigate, "/work");
    expect(isChangeShowing()).toBe(false);
    expect(finishShowingChange()).toBeNull();
    r.dataArrives();
    await tick();
    env.transitions[0].finish();
    await done;
  });

  it("skips the showing transition to its end once, and the change ends the usual way: settled, nothing marked", async () => {
    const env = fakeEnvironment();
    const r = env.router("/work");
    const done = changePage(r.navigate, "/work");
    r.dataArrives();
    await tick();
    expect(isChangeShowing()).toBe(true);
    const ended = finishShowingChange();
    expect(ended).not.toBeNull();
    expect(env.transitions[0].skipped).toBe(true);
    expect(isChangeShowing()).toBe(false);
    expect(finishShowingChange()).toBeNull(); // a second press cannot finish it again
    await ended;
    await done;
    expect(isPageSettled()).toBe(true);
    expect(env.props.size).toBe(0);
    expect(env.html.dataset).toEqual({});
  });
});
