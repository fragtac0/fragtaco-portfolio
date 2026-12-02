import { describe, expect, it } from "vitest";
import {
  escTarget,
  layerFromHash,
  layerReducer,
  type LayerAction,
  type LayerState,
} from "./layer-state";

const closed: LayerState = { kind: null, phase: "closed" };
const opening: LayerState = { kind: "reading", phase: "opening" };
const open: LayerState = { kind: "reading", phase: "open" };
const closing: LayerState = { kind: "reading", phase: "closing" };

describe("layerFromHash", () => {
  it("reads #reading and #watching", () => {
    expect(layerFromHash("#reading")).toBe("reading");
    expect(layerFromHash("#watching")).toBe("watching");
  });
  it("returns null for anything else", () => {
    expect(layerFromHash("#x")).toBeNull();
    expect(layerFromHash("")).toBeNull();
    expect(layerFromHash("#about")).toBeNull();
    expect(layerFromHash("reading")).toBeNull();
  });
});

describe("layerReducer", () => {
  it("opens from closed, into opening", () => {
    expect(layerReducer(closed, { type: "open", kind: "watching" })).toEqual({
      kind: "watching",
      phase: "opening",
    });
  });
  it("ignores open while opening or open", () => {
    for (const s of [opening, open]) {
      expect(layerReducer(s, { type: "open", kind: "watching" })).toBe(s);
      expect(layerReducer(s, { type: "open", kind: "reading" })).toBe(s);
    }
  });
  it("a click on the block that is closing turns the move round into opening", () => {
    expect(layerReducer(closing, { type: "open", kind: "reading" })).toEqual({
      kind: "reading",
      phase: "opening",
    });
  });
  it("a click on the other block while one is closing does nothing", () => {
    expect(layerReducer(closing, { type: "open", kind: "watching" })).toBe(closing);
  });
  it("opened moves opening to open, and nothing else", () => {
    expect(layerReducer(opening, { type: "opened" })).toEqual({
      kind: "reading",
      phase: "open",
    });
    for (const s of [closed, open, closing]) {
      expect(layerReducer(s, { type: "opened" })).toBe(s);
    }
  });
  it("close from opening or open keeps the kind and closes", () => {
    expect(layerReducer(opening, { type: "close" })).toEqual({
      kind: "reading",
      phase: "closing",
    });
    expect(layerReducer(open, { type: "close" })).toEqual({
      kind: "reading",
      phase: "closing",
    });
  });
  it("ignores close while closed or closing", () => {
    expect(layerReducer(closed, { type: "close" })).toBe(closed);
    expect(layerReducer(closing, { type: "close" })).toBe(closing);
  });
  it("closed closes only from closing", () => {
    expect(layerReducer(closing, { type: "closed" })).toEqual(closed);
    for (const s of [closed, opening, open]) {
      expect(layerReducer(s, { type: "closed" })).toBe(s);
    }
  });
});

describe("escTarget", () => {
  it("closes an open book first, then a video, then the layer", () => {
    expect(escTarget({ bookOpen: true, videoOpen: false, layer: open })).toBe("book");
    expect(escTarget({ bookOpen: false, videoOpen: true, layer: open })).toBe("video");
    expect(escTarget({ bookOpen: false, videoOpen: false, layer: open })).toBe("layer");
  });
  it("closes the video before the book when both are somehow open", () => {
    expect(escTarget({ bookOpen: true, videoOpen: true, layer: open })).toBe("video");
  });
  it("closes the layer while it is opening too", () => {
    expect(escTarget({ bookOpen: false, videoOpen: false, layer: opening })).toBe("layer");
  });
  it("is null when the layer is closed or already closing", () => {
    expect(escTarget({ bookOpen: true, videoOpen: true, layer: closed })).toBeNull();
    expect(escTarget({ bookOpen: false, videoOpen: false, layer: closing })).toBeNull();
  });
});

describe("every order of open, close and turn", () => {
  const actions: LayerAction[] = [
    { type: "open", kind: "reading" },
    { type: "open", kind: "watching" },
    { type: "opened" },
    { type: "close" },
    { type: "closed" },
  ];
  const valid = (s: LayerState) =>
    (s.phase === "closed") === (s.kind === null) &&
    ["closed", "opening", "open", "closing"].includes(s.phase);

  it("never leaves a state that is not a state, for every sequence of up to six actions", () => {
    let seen = 0;
    const walk = (s: LayerState, depth: number) => {
      expect(valid(s)).toBe(true);
      seen++;
      if (depth === 0) return;
      for (const a of actions) {
        const next = layerReducer(s, a);
        // a no-op is the same object, so React skips the render
        if (next !== s) expect(next).not.toEqual(s);
        walk(next, depth - 1);
      }
    };
    walk(closed, 6);
    expect(seen).toBeGreaterThan(10000);
  });

  it("opens, turns round and closes again in any interleaving, keeping the kind", () => {
    let s = layerReducer(closed, { type: "open", kind: "watching" });
    s = layerReducer(s, { type: "close" }); // Close during the opening
    expect(s).toEqual({ kind: "watching", phase: "closing" });
    s = layerReducer(s, { type: "open", kind: "watching" }); // a click during the closing
    expect(s).toEqual({ kind: "watching", phase: "opening" });
    s = layerReducer(s, { type: "close" });
    s = layerReducer(s, { type: "open", kind: "watching" });
    s = layerReducer(s, { type: "opened" });
    expect(s).toEqual({ kind: "watching", phase: "open" });
    s = layerReducer(s, { type: "close" });
    s = layerReducer(s, { type: "closed" });
    expect(s).toEqual(closed);
  });

  it("a late opened or closed after a turn changes nothing", () => {
    const turned = layerReducer(closing, { type: "open", kind: "reading" });
    expect(layerReducer(turned, { type: "closed" })).toBe(turned);
    const back = layerReducer(opening, { type: "close" });
    expect(layerReducer(back, { type: "opened" })).toBe(back);
  });

  it("two quick clicks on two different boxes leave one layer, never two", () => {
    let s = layerReducer(closed, { type: "open", kind: "reading" });
    s = layerReducer(s, { type: "open", kind: "watching" }); // the second click is not heard
    expect(s).toEqual({ kind: "reading", phase: "opening" });
    s = layerReducer(s, { type: "opened" });
    s = layerReducer(s, { type: "open", kind: "watching" }); // nor is one on an open layer
    expect(s).toEqual({ kind: "reading", phase: "open" });
  });

  it("a click on the other box during a closing is not heard, and one on the same box turns it round", () => {
    let s = layerReducer(open, { type: "close" });
    expect(layerReducer(s, { type: "open", kind: "watching" })).toBe(s);
    s = layerReducer(s, { type: "open", kind: "reading" });
    expect(s).toEqual({ kind: "reading", phase: "opening" });
  });

  it("Esc during the slide up closes it (it turns the opening round); during the closing it is not heard", () => {
    expect(escTarget({ bookOpen: false, videoOpen: false, layer: opening })).toBe("layer");
    expect(escTarget({ bookOpen: false, videoOpen: false, layer: closing })).toBeNull();
  });

  it("after a layer has closed, the other box opens normally", () => {
    let s = layerReducer(layerReducer(open, { type: "close" }), { type: "closed" });
    expect(s).toEqual(closed);
    s = layerReducer(s, { type: "open", kind: "watching" });
    expect(s).toEqual({ kind: "watching", phase: "opening" });
  });
});
