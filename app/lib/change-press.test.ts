import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { changePage, finishShowingChange, isChangeShowing, isPageSettled } from "./page-change";
import { CLICK_SLOP_PX, CLICK_WINDOW_MS, DOCK, GIVE_UP_MS, dockPageLink, isFollowingClick, isLostHit, pointInRect, watchPresses, type PressEnv } from "./change-press";
import { fakeEnvironment, tick } from "./page-change-fake";

const ROOT = { name: "html" };
const BODY = { name: "body" };
const ORIGIN = "https://example.test";
/** The dock's pill: 300 px wide, 60 px tall, at the foot of a 1440 by 900 screen. */
const DOCK_RECT = { left: 570, top: 820, right: 870, bottom: 880 };

/** An element at the end of a lookup: a link (or a thing inside one) that is in the dock or not. */
function anchor(opts: { href?: string; target?: string; download?: boolean; inDock?: boolean } = {}) {
  const a = {
    href: opts.href ?? `${ORIGIN}/work`,
    target: opts.target ?? "",
    hasAttribute: (name: string) => name === "download" && !!opts.download,
    click: vi.fn(),
    closest: (sel: string): unknown => (sel === "a[href]" ? a : sel === DOCK ? (opts.inDock === false ? null : {}) : null),
  };
  return a;
}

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

describe("pointInRect", () => {
  it("holds the points of the rectangle, edges included, and nothing when there is no rectangle", () => {
    expect(pointInRect(600, 850, DOCK_RECT)).toBe(true);
    expect(pointInRect(570, 820, DOCK_RECT)).toBe(true);
    expect(pointInRect(569, 850, DOCK_RECT)).toBe(false);
    expect(pointInRect(600, 881, DOCK_RECT)).toBe(false);
    expect(pointInRect(600, 850, null)).toBe(false);
  });
});

describe("dockPageLink", () => {
  const link = (a: ReturnType<typeof anchor>) => dockPageLink(a, ORIGIN);

  it("gives a dock link to a page of this site", () => {
    const a = anchor();
    expect(link(a)).toBe(a);
    const inner = { closest: (sel: string) => (sel === "a[href]" ? a : null) }; // a thing inside the link: an icon, a label
    expect(dockPageLink(inner, ORIGIN)).toBe(a);
    expect(link(anchor({ href: "/experience" }))).not.toBeNull(); // a relative address is this site's
    expect(link(anchor({ target: "_self" }))).not.toBeNull();
  });

  it("gives nothing for a link that opens a new tab, goes to another site, or downloads (the dock's social links)", () => {
    expect(link(anchor({ href: "https://www.instagram.com/x", target: "_blank" }))).toBeNull();
    expect(link(anchor({ target: "_blank" }))).toBeNull(); // a new tab on this site too
    expect(link(anchor({ href: "https://www.instagram.com/x" }))).toBeNull(); // another site, in this tab
    expect(link(anchor({ download: true }))).toBeNull();
    expect(link(anchor({ href: "http://[bad" }))).toBeNull();
  });

  it("gives nothing outside the dock, for a thing that is no link, and for nothing", () => {
    expect(link(anchor({ inDock: false }))).toBeNull();
    expect(dockPageLink({ closest: () => null }, ORIGIN)).toBeNull();
    expect(dockPageLink({}, ORIGIN)).toBeNull();
    expect(dockPageLink(null, ORIGIN)).toBeNull();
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
    let dockRect: typeof DOCK_RECT | null = DOCK_RECT;
    const env: PressEnv = { root: ROOT, body: BODY, elementAt, dockRect: () => dockRect, origin: ORIGIN, nextFrame: (fn) => void frames.push(fn), now: () => now, finish };
    const stop = watchPresses(target, () => env);
    const event = (props: Record<string, unknown>) => ({ preventDefault: vi.fn(), stopPropagation: vi.fn(), stopImmediatePropagation: vi.fn(), ...props }) as unknown as Event & {
      preventDefault: ReturnType<typeof vi.fn>;
      stopImmediatePropagation: ReturnType<typeof vi.fn>;
    };
    const down = (props: Record<string, unknown> = {}) => {
      const e = event({ target: ROOT, clientX: 600, clientY: 850, pointerId: 1, ...props });
      handlers.get("pointerdown")?.(e);
      return e;
    };
    const click = (props: Record<string, unknown> = {}) => {
      const e = event({ target: ROOT, clientX: 600, clientY: 850, pointerId: 1, detail: 1, ...props });
      handlers.get("click")?.(e);
      return e;
    };
    const frame = () => frames.splice(0).forEach((fn) => fn());
    return { handlers, setDock: (r: typeof DOCK_RECT | null) => void (dockRect = r), finish, finished: () => finished(), hits, elementAt, frame, advance: (ms: number) => void (now += ms), stop, down, click };
  }

  let button = anchor();
  const tab = () => button;

  beforeEach(() => {
    button = anchor();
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
    expect(w.elementAt).toHaveBeenCalledWith(600, 850);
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

  it("re-delivers only to a dock link to a page of this site: not to a social link that opens a new tab, not to another site, not to anything outside the dock", () => {
    const found = [
      anchor({ href: "https://www.instagram.com/x", target: "_blank" }),
      anchor({ href: "https://www.instagram.com/x" }),
      anchor({ inDock: false }),
    ];
    for (const a of found) {
      const w = setup();
      w.down();
      w.hits.push(a);
      w.click();
      expect(w.elementAt).toHaveBeenCalled();
      expect(a.click).not.toHaveBeenCalled();
    }
    const w = setup();
    w.down();
    w.hits.push({ closest: () => null });
    expect(() => w.click()).not.toThrow();
  });

  it("a press on empty page space or a scrollbar (the root, outside the dock's box) neither cuts the fade short nor is swallowed", () => {
    const w = setup();
    const press = w.down({ clientX: 100, clientY: 300 });
    expect(w.finish).not.toHaveBeenCalled();
    expect(press.preventDefault).not.toHaveBeenCalled();
    const c = w.click({ clientX: 100, clientY: 300 });
    expect(c.preventDefault).not.toHaveBeenCalled();
    expect(w.elementAt).not.toHaveBeenCalled();
  });

  it("a press just outside the dock's box is the page's, and with no dock on the page nothing is a dock press", () => {
    const w = setup();
    w.down({ clientX: 600, clientY: 819 });
    expect(w.finish).not.toHaveBeenCalled();
    w.setDock(null);
    w.down();
    expect(w.finish).not.toHaveBeenCalled();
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
