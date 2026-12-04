import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createLogoTravel } from "./work-logo-travel";
import { FLIGHT_EASE } from "./work-loader-flip";

type Rect = { left: number; top: number; width: number; height: number };
type Anim = { keyframes: unknown; options: Record<string, unknown>; cancelled: boolean; onfinish: (() => void) | null; cancel(): void };

/** A fake element with a measured box, inline style and the Web Animations call. */
function el(rect: Rect, canAnimate = true) {
  const animations: Anim[] = [];
  const node = {
    style: { transformOrigin: "", willChange: "" },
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
  it("moves the solid logo over the page's logo with a transform alone, on the gentle in-out ease, about its centre, with will-change for the flight only", () => {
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

describe("createLogoTravel: only the transform moves", () => {
  it("starts one animation and no other: the glow is not faded, the wipe takes it away with the cover", () => {
    found[SOLID] = el(solidRect);
    found[PAGE] = el(pageRect);
    createLogoTravel().fly(1000);
    expect(found[SOLID]?.animations).toHaveLength(1);
    expect(JSON.stringify(found[SOLID]?.animations[0].keyframes)).not.toMatch(/filter|opacity/);
  });
  it("takes the length of the glide from its argument", () => {
    found[SOLID] = el(solidRect);
    found[PAGE] = el(pageRect);
    createLogoTravel().fly(1000);
    expect(found[SOLID]?.animations[0].options).toMatchObject({ duration: 1000, easing: FLIGHT_EASE, fill: "forwards" });
  });
  it("has no fade and no glow any more (the cover is opaque behind the logo until the wipe)", () => {
    const travel = createLogoTravel() as Record<string, unknown>;
    expect(Object.keys(travel).sort()).toEqual(["fly", "reset"]);
  });
});

describe("createLogoTravel: reset", () => {
  it("takes the flight off, and the will-change and the transform origin", () => {
    found[SOLID] = el(solidRect);
    found[PAGE] = el(pageRect);
    const travel = createLogoTravel();
    travel.fly(1000);
    travel.reset();
    expect(found[SOLID]?.animations.map((a) => a.cancelled)).toEqual([true]);
    expect(found[SOLID]?.node.style.willChange).toBe("");
    expect(found[SOLID]?.node.style.transformOrigin).toBe("");
    travel.reset();
  });
  it("reset with nothing started is nothing", () => {
    expect(() => createLogoTravel().reset()).not.toThrow();
  });
});
