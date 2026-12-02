import { describe, expect, it, vi } from "vitest";
import { CHARACTER_FONT, CHARACTER_TEXT, characterFontReady, warmCharacterFont } from "./character-font";

const fonts = (ready: boolean) => ({ check: vi.fn(() => ready), load: vi.fn(() => Promise.resolve([] as FontFace[])) });
const timers = () => ({ setTimeout: vi.fn(() => 7), clearTimeout: vi.fn() });

describe("characterFontReady", () => {
  it("asks for Space Mono Bold and the ramp's characters", () => {
    const f = fonts(true);
    expect(characterFontReady(f)).toBe(true);
    expect(f.check).toHaveBeenCalledWith(CHARACTER_FONT, CHARACTER_TEXT);
    expect(CHARACTER_FONT).toContain("700");
    expect(CHARACTER_FONT).toContain("Space Mono");
  });
  it("is false while the face is not loaded, and true where the browser has no font API", () => {
    expect(characterFontReady(fonts(false))).toBe(false);
    expect(characterFontReady(undefined)).toBe(true);
  });
  it("is false, not an error, if the check throws", () => {
    expect(characterFontReady({ check: () => { throw new Error("bad font"); } })).toBe(false);
  });
});

describe("warmCharacterFont", () => {
  it("asks for the face in an idle moment, not at once", () => {
    const f = fonts(false);
    const idle = vi.fn((cb: () => void) => { void cb; return 3; });
    warmCharacterFont({ fonts: f, requestIdleCallback: idle, ...timers() });
    expect(idle).toHaveBeenCalledOnce();
    // the callback it was given loads the face
    idle.mock.calls[0][0]();
    expect(f.load).toHaveBeenCalledWith(CHARACTER_FONT, CHARACTER_TEXT);
  });
  it("falls back to a timer where there is no idle callback, and cancels either", () => {
    const f = fonts(false);
    const t = timers();
    const cancel = warmCharacterFont({ fonts: f, ...t });
    expect(t.setTimeout).toHaveBeenCalledOnce();
    cancel();
    expect(t.clearTimeout).toHaveBeenCalledWith(7);
    const cancelIdle = vi.fn();
    warmCharacterFont({ fonts: f, requestIdleCallback: () => 5, cancelIdleCallback: cancelIdle, ...timers() })();
    expect(cancelIdle).toHaveBeenCalledWith(5);
  });
  it("does nothing if the face is already loaded or there is no font API", () => {
    const idle = vi.fn(() => 1);
    warmCharacterFont({ fonts: fonts(true), requestIdleCallback: idle, ...timers() });
    warmCharacterFont({ requestIdleCallback: idle, ...timers() });
    expect(idle).not.toHaveBeenCalled();
  });
  it("swallows a font that will not load", async () => {
    const f = { check: () => false, load: vi.fn(() => Promise.reject(new Error("no"))) };
    const idle = vi.fn((cb: () => void) => { void cb; return 1; });
    warmCharacterFont({ fonts: f, requestIdleCallback: idle, ...timers() });
    idle.mock.calls[0][0]();
    await Promise.resolve();
    expect(f.load).toHaveBeenCalled();
  });
});
