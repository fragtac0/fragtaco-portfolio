import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createGlass, OPENING_CLASS } from "./work-glass";
import { WORK_LOADER } from "./work-loader-timeline";

/** A fake WebGL context: every call the opening makes, and the things that can go wrong (the shader not building, the context lost). */
function fakeGl(opts: { compiles?: boolean; links?: boolean } = {}) {
  const calls: string[] = [];
  const state = { lost: false, loseCalls: 0, drawn: [] as { p: number; t: number; w: number; h: number }[] };
  let uniform: Record<string, number | [number, number]> = {};
  const gl = {
    VERTEX_SHADER: 1,
    FRAGMENT_SHADER: 2,
    COMPILE_STATUS: 3,
    LINK_STATUS: 4,
    ARRAY_BUFFER: 5,
    STATIC_DRAW: 6,
    FLOAT: 7,
    TRIANGLE_STRIP: 8,
    createShader: () => ({}),
    shaderSource: (_s: unknown, src: string) => void calls.push(`source:${src.length}`),
    compileShader: () => undefined,
    getShaderParameter: () => opts.compiles ?? true,
    getShaderInfoLog: () => "bad shader",
    deleteShader: () => void calls.push("deleteShader"),
    createProgram: () => ({}),
    createBuffer: () => ({}),
    attachShader: () => undefined,
    linkProgram: () => undefined,
    getProgramParameter: () => opts.links ?? true,
    getProgramInfoLog: () => "bad link",
    deleteProgram: () => void calls.push("deleteProgram"),
    deleteBuffer: () => void calls.push("deleteBuffer"),
    useProgram: () => undefined,
    bindBuffer: () => undefined,
    bufferData: () => undefined,
    getAttribLocation: () => 0,
    enableVertexAttribArray: () => undefined,
    vertexAttribPointer: () => undefined,
    getUniformLocation: (_p: unknown, name: string) => name,
    isContextLost: () => state.lost,
    viewport: () => undefined,
    uniform2f: (n: string, x: number, y: number) => void (uniform[n] = [x, y]),
    uniform1f: (n: string, x: number) => void (uniform[n] = x),
    drawArrays: () => {
      state.drawn.push({ p: uniform.uP as number, t: uniform.uT as number, w: (uniform.uRes as [number, number])[0], h: (uniform.uRes as [number, number])[1] });
      uniform = { ...uniform };
    },
    getExtension: (name: string) => (name === "WEBGL_lose_context" ? { loseContext: () => void state.loseCalls++ } : null),
  };
  return { gl, state, calls };
}

/** A fake canvas that hands out `gl` for either kind of context (or none), remembers its listeners, and says whether it is still in the cover. */
function fakeCanvas(gl: unknown, cover: { children: unknown[] }) {
  const listeners = new Map<string, (e: Event) => void>();
  const canvas = {
    className: "",
    attrs: {} as Record<string, string>,
    width: 300,
    height: 150,
    clientWidth: 1000,
    clientHeight: 600,
    contexts: [] as { type: string; attrs: unknown }[],
    setAttribute(k: string, v: string) {
      this.attrs[k] = v;
    },
    getContext(type: string, attrs: unknown) {
      this.contexts.push({ type, attrs });
      return gl;
    },
    addEventListener: (type: string, fn: (e: Event) => void) => void listeners.set(type, fn),
    removeEventListener: (type: string) => void listeners.delete(type),
    remove() {
      cover.children = cover.children.filter((c) => c !== this);
    },
    fire(type: string) {
      listeners.get(type)?.({ preventDefault: () => undefined } as Event);
    },
    listeners,
  };
  return canvas;
}

function fakeCover() {
  const cover = {
    children: [{ id: "slot" }] as unknown[],
    classes: new Set<string>(),
    get firstChild() {
      return this.children[0] ?? null;
    },
    insertBefore(node: unknown) {
      this.children.unshift(node);
      return node;
    },
    classList: { add: (c: string) => void cover.classes.add(c), contains: (c: string) => cover.classes.has(c) },
  };
  return cover;
}

let clock = 5000;
let queue: ((now: number) => void)[] = [];
let canvasMade: ReturnType<typeof fakeCanvas>[] = [];
let nextGl: ReturnType<typeof fakeGl>;
let cover: ReturnType<typeof fakeCover>;
let size = { w: 1000, h: 600 };

beforeEach(() => {
  clock = 5000;
  size = { w: 1000, h: 600 };
  queue = [];
  canvasMade = [];
  nextGl = fakeGl();
  cover = fakeCover();
  vi.stubGlobal("document", {
    createElement: () => {
      const c = fakeCanvas(nextGl.gl, cover);
      c.clientWidth = size.w;
      c.clientHeight = size.h;
      canvasMade.push(c);
      return c;
    },
  });
  vi.stubGlobal("window", { innerWidth: 1000, innerHeight: 600, devicePixelRatio: 2 });
  vi.stubGlobal("performance", { now: () => clock });
  vi.stubGlobal("requestAnimationFrame", (fn: (now: number) => void) => queue.push(fn));
  vi.stubGlobal("cancelAnimationFrame", () => {
    queue = [];
  });
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** Runs the one pending frame at time `now`. */
const frame = (now: number) => {
  const fn = queue.shift();
  if (!fn) throw new Error("no frame pending");
  clock = now;
  fn(now);
};

describe("createGlass: making the canvas", () => {
  it("makes a premultiplied, transparent canvas, first in the cover, hidden from assistive technology, and draws the whole-black first frame at once", () => {
    const glass = createGlass(cover as unknown as HTMLElement);
    expect(glass).not.toBeNull();
    const canvas = canvasMade[0];
    expect(canvas.className).toBe("glass");
    expect(canvas.attrs["aria-hidden"]).toBe("true");
    expect(cover.children[0]).toBe(canvas);
    expect(cover.children).toHaveLength(2);
    expect(canvas.contexts[0]).toEqual({
      type: "webgl2",
      attrs: { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false },
    });
    expect(nextGl.state.drawn).toEqual([{ p: 0, t: 5, w: 1500, h: 900 }]); // 1000 by 600 at a ratio of 2, capped at 1.5
    expect(canvas.width).toBe(1500);
    expect(glass?.ready()).toBe(true);
    expect(cover.classes.has(OPENING_CLASS)).toBe(false);
  });
  it("is null, and leaves nothing in the cover, where there is no WebGL", () => {
    nextGl = { ...fakeGl(), gl: null as never };
    expect(createGlass(cover as unknown as HTMLElement)).toBeNull();
    expect(cover.children).toHaveLength(1);
  });
  it("is null where the shader does not build or link, gives the context back and leaves nothing in the cover", () => {
    for (const bad of [{ compiles: false }, { links: false }]) {
      nextGl = fakeGl(bad);
      cover = fakeCover();
      expect(createGlass(cover as unknown as HTMLElement)).toBeNull();
      expect(cover.children).toHaveLength(1);
      expect(nextGl.state.loseCalls).toBe(1);
      expect(nextGl.calls).toContain("deleteProgram");
    }
  });
  it("is not ready where there is no size to draw into (the box has none and neither has the window), so the loader takes the plain fade", () => {
    vi.stubGlobal("window", { innerWidth: 0, innerHeight: 0, devicePixelRatio: 1 });
    size = { w: 0, h: 0 };
    const glass = createGlass(cover as unknown as HTMLElement);
    expect(glass).not.toBeNull();
    expect(glass?.ready()).toBe(false);
    expect(nextGl.state.drawn).toEqual([]);
  });
  it("falls back to the window's size when the canvas has not been laid out", () => {
    size = { w: 0, h: 0 };
    const glass = createGlass(cover as unknown as HTMLElement);
    expect(glass?.ready()).toBe(true);
    expect(nextGl.state.drawn[0]).toMatchObject({ w: 1500, h: 900 });
  });
});

describe("createGlass: the opening", () => {
  it("gives the cover's background up in the frame it draws the first opening frame, then moves the front on the home reveal's easing, and ends once with true", () => {
    const glass = createGlass(cover as unknown as HTMLElement);
    const ended: boolean[] = [];
    glass?.start(WORK_LOADER.openMs, (completed) => ended.push(completed));
    expect(cover.classes.has(OPENING_CLASS)).toBe(false);
    frame(5016);
    expect(cover.classes.has(OPENING_CLASS)).toBe(true);
    const drawn = nextGl.state.drawn;
    expect(drawn.at(-1)?.p).toBeCloseTo(1 - Math.pow(1 - 16 / WORK_LOADER.openMs, 2.2), 9);
    frame(5800);
    expect(drawn.at(-1)?.p).toBeCloseTo(1 - Math.pow(0.5, 2.2), 9);
    expect(drawn.at(-1)?.t).toBeCloseTo(5.8, 9);
    expect(ended).toEqual([]);
    frame(5000 + WORK_LOADER.openMs);
    expect(drawn.at(-1)?.p).toBe(1);
    expect(ended).toEqual([true]);
    expect(queue).toHaveLength(0);
  });
  it("has not drawn the opening until its first frame has run (in a hidden tab none does), and has, in the frame that gives the cover's background up", () => {
    const glass = createGlass(cover as unknown as HTMLElement);
    expect(glass?.drew()).toBe(false);
    glass?.start(WORK_LOADER.openMs, () => undefined);
    expect(glass?.drew()).toBe(false);
    expect(cover.classes.has(OPENING_CLASS)).toBe(false);
    frame(5016);
    expect(glass?.drew()).toBe(true);
    expect(cover.classes.has(OPENING_CLASS)).toBe(true);
  });
  it("has not drawn the opening when the first frame found the context lost", () => {
    const glass = createGlass(cover as unknown as HTMLElement);
    glass?.start(WORK_LOADER.openMs, () => undefined);
    canvasMade[0].fire("webglcontextlost");
    frame(5016);
    expect(glass?.drew()).toBe(false);
    expect(cover.classes.has(OPENING_CLASS)).toBe(false);
  });
  it("draws the size of the screen at each frame, so a resize is handled", () => {
    const glass = createGlass(cover as unknown as HTMLElement);
    glass?.start(WORK_LOADER.openMs, () => undefined);
    canvasMade[0].clientWidth = 800;
    canvasMade[0].clientHeight = 500;
    frame(5100);
    expect(nextGl.state.drawn.at(-1)).toMatchObject({ w: 1200, h: 750 });
    expect(canvasMade[0].width).toBe(1200);
  });
  it("ends with false, once, when the context is lost on the way, and draws no more", () => {
    const glass = createGlass(cover as unknown as HTMLElement);
    const ended: boolean[] = [];
    glass?.start(WORK_LOADER.openMs, (completed) => ended.push(completed));
    frame(5100);
    const count = nextGl.state.drawn.length;
    canvasMade[0].fire("webglcontextlost");
    expect(glass?.lost()).toBe(true);
    expect(glass?.ready()).toBe(false);
    frame(5200);
    expect(ended).toEqual([false]);
    expect(nextGl.state.drawn).toHaveLength(count);
    expect(queue).toHaveLength(0);
  });
  it("reports a context that is lost before the cue, and is never ready then", () => {
    const glass = createGlass(cover as unknown as HTMLElement);
    canvasMade[0].fire("webglcontextlost");
    expect(glass?.lost()).toBe(true);
    expect(glass?.ready()).toBe(false);
  });
});

describe("createGlass: giving it back", () => {
  it("removes the canvas, stops the frames, gives the context back and forgets its listener; once, however often it is asked", () => {
    const glass = createGlass(cover as unknown as HTMLElement);
    glass?.start(WORK_LOADER.openMs, () => undefined);
    glass?.dispose();
    glass?.dispose();
    expect(cover.children).toHaveLength(1);
    expect(canvasMade[0].listeners.size).toBe(0);
    expect(nextGl.state.loseCalls).toBe(1);
    expect(queue).toHaveLength(0);
    expect(glass?.ready()).toBe(false);
    // a frame that was already running does nothing
    glass?.start(WORK_LOADER.openMs, () => undefined);
    expect(queue).toHaveLength(0);
    expect(cover.classes.has(OPENING_CLASS)).toBe(false);
  });
  it("does not end a disposed opening: no onEnd after dispose", () => {
    const glass = createGlass(cover as unknown as HTMLElement);
    const ended: boolean[] = [];
    glass?.start(WORK_LOADER.openMs, (c) => ended.push(c));
    const pending = queue[0];
    glass?.dispose();
    pending(6000);
    expect(ended).toEqual([]);
  });
});
