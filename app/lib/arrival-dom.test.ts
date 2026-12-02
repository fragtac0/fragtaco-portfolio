import { describe, expect, it, vi } from "vitest";
import { fadeInWhenReady, fadeLate, LATE_FADE_MS } from "./arrival-dom";

/** A picture that has not loaded (a plain object: the test environment has no DOM); `land` loads it (complete, decodable) and fires its load event. */
function picture() {
  const listeners: Record<string, Array<() => void>> = {};
  const veil = { pause: vi.fn(), play: vi.fn(), cancel: vi.fn(), onfinish: null as null | (() => void) };
  const animate = vi.fn((..._args: unknown[]) => veil);
  const img = {
    complete: false,
    naturalWidth: 100,
    animate,
    decode: () => Promise.resolve(),
    addEventListener: (type: string, fn: () => void) => void (listeners[type] ??= []).push(fn),
  };
  const land = () => {
    img.complete = true;
    listeners.load?.forEach((fn) => fn());
  };
  return { img: img as unknown as HTMLImageElement, animate, veil, land };
}
const flush = () => new Promise<void>((r) => setTimeout(r, 0));

describe("fadeInWhenReady", () => {
  it("veils a picture that is still on its way at opacity 0 (paused, fill both), so it is never painted whole before its fade", () => {
    const p = picture();
    fadeInWhenReady([p.img]);
    expect(p.animate).toHaveBeenCalledTimes(1);
    expect(p.animate).toHaveBeenCalledWith([{ opacity: 0 }, { opacity: 1 }], { duration: LATE_FADE_MS, easing: "ease-out", fill: "both" });
    expect(p.veil.pause).toHaveBeenCalledTimes(1);
    expect(p.veil.play).not.toHaveBeenCalled();
  });

  it("plays the veil once the picture is in, however long after: one fade over LATE_FADE_MS, and the veil is taken off when it ends", async () => {
    const p = picture();
    fadeInWhenReady([p.img]);
    await flush();
    expect(p.veil.play).not.toHaveBeenCalled(); // still held at 0
    expect(p.veil.cancel).not.toHaveBeenCalled();
    p.land();
    await flush();
    expect(p.veil.play).toHaveBeenCalledTimes(1);
    expect(p.animate).toHaveBeenCalledTimes(1); // the veil is the one animation
    p.veil.onfinish?.(); // when it ends the picture is at its own opacity again
    expect(p.veil.cancel).toHaveBeenCalledTimes(1);
  });

  it("leaves a picture that is already in alone: it is simply there", async () => {
    const p = picture();
    p.land();
    fadeInWhenReady([p.img]);
    await flush();
    expect(p.animate).not.toHaveBeenCalled();
  });

  it("fades only the pictures that are still on their way, when some are in and some are not", async () => {
    const quick = picture();
    const slow = picture();
    quick.land();
    fadeInWhenReady([quick.img, slow.img]);
    slow.land();
    await flush();
    expect(quick.animate).not.toHaveBeenCalled();
    expect(slow.veil.play).toHaveBeenCalledTimes(1);
  });
});

describe("fadeLate", () => {
  it("without a veil (an element made after the page was up, like the hero's sharp painting) animates opacity only, once", () => {
    const p = picture();
    fadeLate(p.img);
    expect(p.animate).toHaveBeenCalledTimes(1);
    expect(p.animate).toHaveBeenCalledWith([{ opacity: 0 }, { opacity: 1 }], { duration: LATE_FADE_MS, easing: "ease-out" });
  });
});
