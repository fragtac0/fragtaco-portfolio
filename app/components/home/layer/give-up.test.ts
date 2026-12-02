import { describe, expect, it } from "vitest";
import { SCENE_GIVE_UP_COLD_MS, SCENE_GIVE_UP_MS, giveUpMs, givingUp, isGaveUp } from "./give-up";

describe("givingUp (the timer that falls back to the plain grid)", () => {
  it("runs only on an open layer whose scene has not drawn and has not gone plain", () => {
    expect(givingUp({ phase: "open", drawn: false, plain: false })).toBe(true);
    expect(givingUp({ phase: "open", drawn: true, plain: false })).toBe(false);
    expect(givingUp({ phase: "open", drawn: false, plain: true })).toBe(false);
  });

  it("does not run while the layer is still sliding in, closing or closed", () => {
    for (const phase of ["opening", "closing", "closed"] as const) {
      expect(givingUp({ phase, drawn: false, plain: false })).toBe(false);
    }
  });

  it("waits one and a half seconds for a warm opening", () => {
    expect(SCENE_GIVE_UP_MS).toBe(1500);
  });

  it("waits three seconds for a cold one (the scene's first opening this visit, which loads its 3D) and 1.5 s for a warm one", () => {
    expect(SCENE_GIVE_UP_COLD_MS).toBe(3000);
    expect(giveUpMs(true)).toBe(3000);
    expect(giveUpMs(false)).toBe(1500);
    expect(giveUpMs(true)).toBeGreaterThan(giveUpMs(false));
  });
});

describe("isGaveUp", () => {
  it("is true for the kind that gave up while its layer is not closed", () => {
    expect(isGaveUp("reading", "reading", "reading", "opening")).toBe(true);
    expect(isGaveUp("reading", "reading", "reading", "open")).toBe(true);
    expect(isGaveUp("reading", "reading", "reading", "closing")).toBe(true);
  });

  it("is over once the layer is closed: the next opening tries the scene again", () => {
    expect(isGaveUp("reading", "reading", "reading", "closed")).toBe(false);
    expect(isGaveUp("reading", "reading", null, "closed")).toBe(false);
  });

  it("is about one kind only", () => {
    expect(isGaveUp("reading", "watching", "watching", "open")).toBe(false);
    expect(isGaveUp(null, "reading", "reading", "open")).toBe(false);
  });
});
