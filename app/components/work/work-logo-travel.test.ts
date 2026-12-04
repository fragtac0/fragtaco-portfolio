import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createLogoTravel } from "./work-logo-travel";
import { FLIGHT_EASE } from "./work-loader-flip";

type Rect = { left: number; top: number; width: number; height: number };
type Anim = { keyframes: unknown; options: Record<string, unknown>; cancelled: boolean; onfinish: (() => void) | null; cancel(): void };

/** A fake element with a measured box, inline style and the Web Animations call. */
function el(rect: Rect, canAnimate = true) {
  const animations: Anim[] = [];
  const node = {
    style: { transformOrigin: "", willChange: "", transition: "", opacity: "" },
    getBoundingClientRect: () => ({ ...rect, right: rect.left + rect.width, bottom: rect.top + rect.height }),
    animate: canAnimate
      ? (keyframes: unknown, options: Record<string, unknown>) => {
          const a: Anim = { keyframes, options, cancelled: false, onfinish: null, cancel: () => void (a.cancelled = true) };
          animations.push(a);
          return a;
        }
      : undefined,
  };
  return { node, animations };
}

let found: Record<string, ReturnType<typeof el> | null>;

beforeEach(() => {
  found = {};
  vi.stubGlobal("document", { querySelector: (sel: string) => found[sel]?.node ?? null });
  vi.stubGlobal("window", { innerWidth: 1440, innerHeight: 900 });
});
afterEach(() => vi.unstubAllGlobals());

const SOLID = ".work-loader .logo";
const PAGE = ".work-logo";
const solidRect = { left: 310, top: 280, width: 820, height: 197.6 };
const pageRect = { left: 300, top: 120, width: 600, height: 144.6 };

describe("createLogoTravel: fly", () => {
  it("moves the solid logo over the page's logo with a transform alone, on home's ease, about its centre, with will-change for the flight only", () => {
    found[SOLID] = el(solidRect);
    found[PAGE] = el(pageRect);
    const travel = createLogoTravel();
    expect(travel.fly(900)).toBe(true);
    const [glide] = found[SOLID]?.animations ?? [];
    expect(glide.options).toEqual({ duration: 900, easing: FLIGHT_EASE, fill: "forwards" });
    expect(glide.keyframes).toEqual([{ transform: "none" }, { transform: "translate(-120px, -186.5px) scale(0.73171)" }]);
    expect(found[SOLID]?.node.style.transformOrigin).toBe("50% 50%");
    expect(found[SOLID]?.node.style.willChange).toBe("transform");
    glide.onfinish?.();
    expect(found[SOLID]?.node.style.willChange).toBe("");
  });
  it.each([
    ["the page's logo is not in the document", () => void (found[PAGE] = null)],
    ["the solid logo is not", () => void (found[SOLID] = null)],
    ["the page's logo has no size", () => void (found[PAGE] = el({ ...pageRect, width: 0, height: 0 }))],
    ["the page's logo is not on screen (scrolled)", () => void (found[PAGE] = el({ ...pageRect, top: -1200 }))],
    ["there is no Web Animations API", () => void (found[SOLID] = el(solidRect, false))],
  ])("returns false, having changed nothing, when %s", (_name, change) => {
    found[SOLID] = el(solidRect);
    found[PAGE] = el(pageRect);
    change();
    const travel = createLogoTravel();
    expect(travel.fly(900)).toBe(false);
    expect(found[SOLID]?.animations ?? []).toEqual([]);
    expect(found[SOLID]?.node.style.willChange ?? "").toBe("");
    expect(found[SOLID]?.node.style.transformOrigin ?? "").toBe("");
  });
});

describe("createLogoTravel: fade and reset", () => {
  it("fades the solid logo out and keeps it gone", () => {
    found[SOLID] = el(solidRect);
    createLogoTravel().fade(300);
    expect(found[SOLID]?.animations[0].keyframes).toEqual([{ opacity: 1 }, { opacity: 0 }]);
    expect(found[SOLID]?.animations[0].options).toMatchObject({ duration: 300, fill: "forwards" });
  });
  it("does nothing, quietly, when there is no solid logo", () => {
    found[SOLID] = null;
    expect(() => createLogoTravel().fade(300)).not.toThrow();
  });
  it("fades by a transition where there is no Web Animations API, so the solid logo is never left over the page's own, and reset takes that off", () => {
    found[SOLID] = el(solidRect, false);
    found[PAGE] = el(pageRect);
    const travel = createLogoTravel();
    expect(travel.fly(900)).toBe(false);
    travel.fade(300);
    expect(found[SOLID]?.node.style).toMatchObject({ transition: "opacity 300ms ease", opacity: "0" });
    travel.reset();
    expect(found[SOLID]?.node.style).toMatchObject({ transition: "", opacity: "", willChange: "" });
  });
  it("reset takes the flight and the fade off, and the will-change", () => {
    found[SOLID] = el(solidRect);
    found[PAGE] = el(pageRect);
    const travel = createLogoTravel();
    travel.fly(900);
    travel.fade(300);
    travel.reset();
    expect(found[SOLID]?.animations.map((a) => a.cancelled)).toEqual([true, true]);
    expect(found[SOLID]?.node.style.willChange).toBe("");
    travel.reset();
  });
  it("reset with nothing started is nothing", () => {
    expect(() => createLogoTravel().reset()).not.toThrow();
  });
});
