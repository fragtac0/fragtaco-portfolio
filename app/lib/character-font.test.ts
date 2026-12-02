import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CHARACTER_FONT, CHARACTER_TEXT, FACE_WAIT_MS, awaitCharacterFont, characterFontReady, warmCharacterFont } from "./character-font";

const fonts = (ready: boolean) => ({ check: vi.fn(() => ready), load: vi.fn(() => Promise.resolve([] as FontFace[])) });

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
  it("asks for the face at once: not in an idle moment, not after a timer", () => {
    const f = fonts(false);
    warmCharacterFont(f);
    expect(f.load).toHaveBeenCalledOnce();
    expect(f.load).toHaveBeenCalledWith(CHARACTER_FONT, CHARACTER_TEXT);
  });
  it("does nothing if the face is already loaded or there is no font API", () => {
    const f = fonts(true);
    warmCharacterFont(f);
    warmCharacterFont(undefined);
    expect(f.load).not.toHaveBeenCalled();
  });
  it("swallows a font that will not load", async () => {
    const f = { check: () => false, load: vi.fn(() => Promise.reject(new Error("no"))) };
    warmCharacterFont(f);
    await Promise.resolve();
    expect(f.load).toHaveBeenCalled();
  });
  it("is asked for when the app starts (entry.client.tsx), not from a page's effect", () => {
    const entry = readFileSync(new URL("../entry.client.tsx", import.meta.url), "utf8");
    expect(entry).toMatch(/warmCharacterFontInBrowser\(\);/);
    expect(entry.indexOf("warmCharacterFontInBrowser();")).toBeLessThan(entry.indexOf("hydrateRoot("));
  });
});

describe("awaitCharacterFont", () => {
  afterEach(() => {
    vi.useRealTimers();
  });
  const env = () => ({ setTimeout: (cb: () => void, ms: number) => setTimeout(cb, ms) as unknown as number, clearTimeout: (id: number) => clearTimeout(id) });

  it("resolves true when the face loads and the characters can be drawn", async () => {
    let ready = false;
    const f = { check: vi.fn(() => ready), load: vi.fn(() => Promise.resolve().then(() => void (ready = true)).then(() => [] as FontFace[])) };
    await expect(awaitCharacterFont(f, FACE_WAIT_MS, env())).resolves.toBe(true);
  });
  it("resolves false when it fails, or loads nothing that can draw them", async () => {
    await expect(awaitCharacterFont({ check: () => false, load: () => Promise.reject(new Error("no")) }, FACE_WAIT_MS, env())).resolves.toBe(false);
    await expect(awaitCharacterFont(fonts(false), FACE_WAIT_MS, env())).resolves.toBe(false);
  });
  it("resolves false after the wait when the face has still not come, so the box is never left empty, and ignores it when it comes later", async () => {
    vi.useFakeTimers();
    let come = () => {};
    const f = { check: () => true, load: () => new Promise<FontFace[]>((resolve) => (come = () => resolve([]))) };
    const result = vi.fn();
    void awaitCharacterFont(f, FACE_WAIT_MS, env()).then(result);
    await vi.advanceTimersByTimeAsync(FACE_WAIT_MS - 1);
    expect(result).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(result).toHaveBeenCalledExactlyOnceWith(false);
    come();
    await vi.advanceTimersByTimeAsync(0);
    expect(result).toHaveBeenCalledOnce();
  });
  it("waits about 1.5 s", () => {
    expect(FACE_WAIT_MS).toBe(1500);
  });
});
