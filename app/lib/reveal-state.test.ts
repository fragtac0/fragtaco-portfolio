import { describe, expect, it } from "vitest";
import { beginReveal, endReveal, getReveal, skipReveal, startReveal, subscribeReveal } from "./change-state";

describe("the reveal's state (the change's fade: what a page that times its own arrival reads)", () => {
  it("goes wait, run, over for a change that runs its length, and says it was not cut short", () => {
    beginReveal(500);
    expect(getReveal()).toEqual({ phase: "wait", at: null, ms: 500, skipped: false });
    startReveal(1000);
    expect(getReveal()).toEqual({ phase: "run", at: 1000, ms: 500, skipped: false });
    endReveal(1000 + 500);
    expect(getReveal()).toEqual({ phase: "over", at: 1000, ms: 500, skipped: false });
  });

  it("calls a change that ends well before its length cut short, and one that never started the reveal too", () => {
    beginReveal(500);
    startReveal(1000);
    endReveal(1000 + 300);
    expect(getReveal().skipped).toBe(true);
    beginReveal(500);
    endReveal(5000);
    expect(getReveal()).toMatchObject({ phase: "over", at: null, skipped: true });
  });

  it("marks a Back or a newer change that comes first, before or during the reveal", () => {
    beginReveal(500);
    skipReveal();
    expect(getReveal().skipped).toBe(true);
    beginReveal(500);
    startReveal(10);
    skipReveal();
    endReveal(10 + 500);
    expect(getReveal().skipped).toBe(true);
  });

  it("starts the fade only from the wait, and a second begin starts over", () => {
    beginReveal(120);
    startReveal(5);
    startReveal(99);
    expect(getReveal().at).toBe(5);
    beginReveal(500);
    expect(getReveal()).toEqual({ phase: "wait", at: null, ms: 500, skipped: false });
  });

  it("tells its listeners about each phase, and stops when they leave", () => {
    const seen: string[] = [];
    const off = subscribeReveal(() => seen.push(getReveal().phase));

    beginReveal(500);
    startReveal(1);
    endReveal(501);
    off();
    beginReveal(500);
    expect(seen).toEqual(["wait", "run", "over"]);
  });
});
