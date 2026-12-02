import { describe, expect, it } from "vitest";
import { createBrainLoop } from "./brain-loop";

/** A clock, a frame queue and a wave that lives until `waveEnds`, all turned by hand. */
function setup(over: { reduced?: boolean; ready?: boolean } = {}) {
  const s = { allowed: true, t: 0, waveEnds: 0, painted: [] as number[], ready: over.ready ?? true };
  const queue = new Map<number, (ts: number) => void>();
  let next = 1;
  const loop = createBrainLoop({
    allowed: () => s.allowed,
    ready: () => s.ready,
    alive: (t) => t < s.waveEnds,
    paint: (t) => void s.painted.push(t),
    now: () => s.t,
    frame: { request: (cb) => (queue.set(next, cb), next++), cancel: (id) => void queue.delete(id) },
    reduced: over.reduced ?? false,
  });
  /** Runs the next queued frame at `ts` milliseconds. */
  const tick = (ts: number) => {
    const [id, cb] = [...queue][0] ?? [];
    if (id === undefined) return false;
    queue.delete(id);
    cb(ts);
    return true;
  };
  return { s, loop, tick, queued: () => queue.size };
}

describe("the brain's loop", () => {
  it("draws the still picture once when it may, and starts no loop with no wave", () => {
    const t = setup();
    t.loop.apply();
    expect(t.s.painted).toHaveLength(1);
    expect(t.queued()).toBe(0);
    t.loop.apply();
    expect(t.s.painted).toHaveLength(1); // nothing changed: nothing is drawn
  });

  it("runs frames only while a wave is alive, and ends on a frame with the wave gone", () => {
    const t = setup();
    t.loop.apply();
    t.s.waveEnds = 5;
    t.loop.kick();
    t.s.t = 1;
    t.tick(100);
    t.s.t = 4.9;
    t.tick(200);
    expect(t.queued()).toBe(1);
    t.s.t = 5.1;
    t.tick(210); // the wave has gone: the rest picture is drawn at once, even inside the frame gap
    expect(t.queued()).toBe(0);
    expect(t.s.painted.at(-1)).toBe(5.1);
  });

  it("is not drawn again when nothing changed after a wave", () => {
    const t = setup();
    t.loop.apply();
    t.s.waveEnds = 1;
    t.loop.kick();
    t.s.t = 2;
    t.tick(100);
    const drawn = t.s.painted.length;
    t.loop.apply();
    expect(t.s.painted).toHaveLength(drawn);
  });

  it("when the gate closes in the middle of a wave and opens after the wave has died, draws the rest picture again", () => {
    const t = setup();
    t.loop.apply();
    t.s.waveEnds = 5;
    t.loop.kick();
    t.s.t = 2;
    t.tick(100); // a wave frame is on the canvas
    t.s.allowed = false; // scrolled off, a hidden tab, a layer over it, a page change
    t.loop.apply();
    expect(t.queued()).toBe(0);
    const before = t.s.painted.length;
    t.s.t = 20; // the wave died while it was away
    t.s.allowed = true;
    t.loop.apply();
    expect(t.s.painted).toHaveLength(before + 1);
    expect(t.s.painted.at(-1)).toBe(20);
    expect(t.queued()).toBe(0);
  });

  it("does the same when the gate closes inside a frame (the frame finds it shut)", () => {
    const t = setup();
    t.loop.apply();
    t.s.waveEnds = 5;
    t.loop.kick();
    t.s.t = 1;
    t.tick(100);
    t.s.allowed = false;
    t.tick(200); // the queued frame runs and finds the gate shut
    t.s.t = 30;
    t.s.allowed = true;
    t.loop.apply();
    expect(t.s.painted.at(-1)).toBe(30);
  });

  it("picks the wave up again where it is if the gate reopens while it is still alive", () => {
    const t = setup();
    t.loop.apply();
    t.s.waveEnds = 50;
    t.loop.kick();
    t.s.t = 2;
    t.tick(100);
    t.s.allowed = false;
    t.loop.apply();
    t.s.t = 3;
    t.s.allowed = true;
    t.loop.apply();
    expect(t.queued()).toBe(1);
  });

  it("a gate closed with nothing running leaves the picture alone", () => {
    const t = setup();
    t.loop.apply();
    t.s.allowed = false;
    t.loop.apply();
    t.s.allowed = true;
    t.loop.apply();
    expect(t.s.painted).toHaveLength(1);
  });

  it("draws a new picture after the size changed (marked stale), and waits while it cannot be placed", () => {
    const t = setup({ ready: false });
    t.loop.apply();
    expect(t.s.painted).toHaveLength(0);
    t.s.ready = true;
    t.loop.apply();
    expect(t.s.painted).toHaveLength(1);
    t.loop.markStale();
    t.loop.apply();
    expect(t.s.painted).toHaveLength(2);
  });

  it("under reduced motion never runs a loop", () => {
    const t = setup({ reduced: true });
    t.s.waveEnds = 99;
    t.loop.apply();
    t.loop.kick();
    expect(t.queued()).toBe(0);
    expect(t.s.painted).toHaveLength(1);
  });

  it("stops at once when disposed", () => {
    const t = setup();
    t.loop.apply();
    t.s.waveEnds = 9;
    t.loop.kick();
    t.loop.dispose();
    expect(t.queued()).toBe(0);
    t.loop.apply();
    t.loop.kick();
    expect(t.queued()).toBe(0);
  });
});
