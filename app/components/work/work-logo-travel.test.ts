import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { GLOW_GONE, createLogoTravel } from "./work-logo-travel";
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
/** What the browser reports as the solid logo's filter. */
let glow = "";
/** What the browser reports as the solid logo's opacity right now (the stylesheet may have hidden it). */
let opacity = "1";
const GLOW = "drop-shadow(rgba(0, 0, 0, 0.55) 0px 6px 26px) drop-shadow(rgba(253, 252, 230, 0.14) 0px 0px 22px)";

beforeEach(() => {
  found = {};
  glow = GLOW;
  opacity = "1";
  vi.stubGlobal("document", { querySelector: (sel: string) => found[sel]?.node ?? null });
  vi.stubGlobal("window", { innerWidth: 1440, innerHeight: 900 });
  vi.stubGlobal("getComputedStyle", () => ({ filter: glow, opacity }));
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
    expect(travel.fly(900, 700)).toBe(true);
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
    expect(travel.fly(900, 700)).toBe(false);
    expect(found[SOLID]?.animations ?? []).toEqual([]);
    expect(found[SOLID]?.node.style.willChange ?? "").toBe("");
    expect(found[SOLID]?.node.style.transformOrigin ?? "").toBe("");
  });
});

describe("createLogoTravel: the glow goes during the flight", () => {
  it("fades the logo's two shadows to nothing over the flight and keeps them gone, so the wipe's mask has no glow to cut", () => {
    found[SOLID] = el(solidRect);
    found[PAGE] = el(pageRect);
    createLogoTravel().fly(1600, 1500);
    const [, fade] = found[SOLID]?.animations ?? [];
    expect(fade.keyframes).toEqual([{ filter: GLOW }, { filter: GLOW_GONE }]);
    expect(fade.options).toMatchObject({ duration: 1500, fill: "forwards" });
  });
  it("leaves the filter alone where the logo has none, or the browser cannot say", () => {
    for (const reported of ["none", ""]) {
      glow = reported;
      found[SOLID] = el(solidRect);
      found[PAGE] = el(pageRect);
      expect(createLogoTravel().fly(1600, 1500)).toBe(true);
      expect(found[SOLID]?.animations).toHaveLength(1);
    }
  });
  it("fades the glow over the time it is given (the wipe's cue), not over the whole flight, and the flight over its own", () => {
    found[SOLID] = el(solidRect);
    found[PAGE] = el(pageRect);
    createLogoTravel().fly(1600, 1500);
    const [glide, fade] = found[SOLID]?.animations ?? [];
    expect(glide.options).toMatchObject({ duration: 1600 });
    expect(fade.options).toMatchObject({ duration: 1500, easing: "ease-in" });
  });
  it("still flies when the browser will not animate the filter: the glow is only a finish", () => {
    const solid = el(solidRect);
    const animate = solid.node.animate;
    solid.node.animate = (keyframes: unknown, options: Record<string, unknown>) => {
      if (JSON.stringify(keyframes).includes("filter")) throw new Error("no filter keyframes");
      return animate?.(keyframes, options) as Anim;
    };
    found[SOLID] = solid;
    found[PAGE] = el(pageRect);
    expect(createLogoTravel().fly(1600, 1500)).toBe(true);
    expect(solid.animations).toHaveLength(1);
    expect(solid.animations[0].keyframes).toEqual([{ transform: "none" }, { transform: "translate(-120px, -186.5px) scale(0.73171)" }]);
  });
  it("ends on the stylesheet's own two shadows with their colours fully transparent (the same list, so the browser can blend one into the other)", () => {
    const css = readFileSync(new URL("./work-loader.css", import.meta.url), "utf8");
    const filter = /\.work-loader \.logo \{[^}]*?filter: ([^;]+);/.exec(css)?.[1] ?? "";
    expect(filter).toContain("drop-shadow");
    const gone = filter.replace(/rgba\(([^)]*?),\s*[\d.]+\)/g, "rgba($1, 0)");
    expect(GLOW_GONE).toBe(gone);
  });
});

describe("createLogoTravel: fade and reset", () => {
  it("fades the solid logo out and keeps it gone", () => {
    found[SOLID] = el(solidRect);
    createLogoTravel().fade(300);
    expect(found[SOLID]?.animations[0].keyframes).toEqual([{ opacity: 1 }, { opacity: 0 }]);
    expect(found[SOLID]?.animations[0].options).toMatchObject({ duration: 300, fill: "forwards" });
  });
  it("starts from the opacity the logo shows now, so a logo the stylesheet has already hidden (the failsafe took html.intro off) is not popped back to full", () => {
    found[SOLID] = el(solidRect);
    opacity = "0";
    createLogoTravel().fade(300);
    expect(found[SOLID]?.animations[0].keyframes).toEqual([{ opacity: 0 }, { opacity: 0 }]);
    opacity = "0.4";
    found[SOLID] = el(solidRect);
    createLogoTravel().fade(300);
    expect(found[SOLID]?.animations[0].keyframes).toEqual([{ opacity: 0.4 }, { opacity: 0 }]);
  });
  it("starts from full when the browser cannot say what it shows (no computed style, or no number)", () => {
    for (const reported of ["", "auto"]) {
      opacity = reported;
      found[SOLID] = el(solidRect);
      createLogoTravel().fade(300);
      expect(found[SOLID]?.animations[0].keyframes).toEqual([{ opacity: 1 }, { opacity: 0 }]);
    }
    vi.stubGlobal("getComputedStyle", undefined);
    found[SOLID] = el(solidRect);
    createLogoTravel().fade(300);
    expect(found[SOLID]?.animations[0].keyframes).toEqual([{ opacity: 1 }, { opacity: 0 }]);
  });
  it("does nothing, quietly, when there is no solid logo", () => {
    found[SOLID] = null;
    expect(() => createLogoTravel().fade(300)).not.toThrow();
  });
  it("fades by a transition where there is no Web Animations API, so the solid logo is never left over the page's own, and reset takes that off", () => {
    found[SOLID] = el(solidRect, false);
    found[PAGE] = el(pageRect);
    const travel = createLogoTravel();
    expect(travel.fly(900, 700)).toBe(false);
    travel.fade(300);
    expect(found[SOLID]?.node.style).toMatchObject({ transition: "opacity 300ms ease", opacity: "0" });
    travel.reset();
    expect(found[SOLID]?.node.style).toMatchObject({ transition: "", opacity: "", willChange: "" });
  });
  it("reset takes the flight and the fade off, and the will-change", () => {
    found[SOLID] = el(solidRect);
    found[PAGE] = el(pageRect);
    const travel = createLogoTravel();
    travel.fly(900, 700);
    travel.fade(300);
    travel.reset();
    expect(found[SOLID]?.animations.map((a) => a.cancelled)).toEqual([true, true, true]);
    expect(found[SOLID]?.node.style.willChange).toBe("");
    expect(found[SOLID]?.node.style.transformOrigin).toBe("");
    travel.reset();
  });
  it("reset with nothing started is nothing", () => {
    expect(() => createLogoTravel().reset()).not.toThrow();
  });
});
