import { describe, expect, it } from "vitest";
import { FLIGHT_EASE, flightBetween, flightTransform, type Rect } from "./work-loader-flip";

const view = { width: 1440, height: 900 };
/** The cover's solid logo: the slot, 820 wide in the middle (a little above it), with the logo's proportions. */
const solid: Rect = { left: 310, top: 280, width: 820, height: 197.6 };

describe("flightBetween", () => {
  it("moves the solid logo's centre onto the page's logo's centre, and scales it to the page's logo's width", () => {
    const page: Rect = { left: 300, top: 120, width: 600, height: 144.6 };
    const f = flightBetween(solid, page, view);
    expect(f).not.toBeNull();
    expect(f?.dx).toBeCloseTo(300 + 300 - (310 + 410), 6);
    expect(f?.dy).toBeCloseTo(120 + 72.3 - (280 + 98.8), 6);
    expect(f?.scale).toBeCloseTo(600 / 820, 6);
  });
  it("lands exactly on the page's logo: the scaled box's edges are the page's logo's, when the proportions agree", () => {
    const page: Rect = { left: 200, top: 100, width: 500, height: (500 * 296) / 1228 };
    const from: Rect = { left: 100, top: 300, width: 820, height: (820 * 296) / 1228 };
    const f = flightBetween(from, page, view);
    if (!f) throw new Error("no flight");
    const w = from.width * f.scale;
    const h = from.height * f.scale;
    const cx = from.left + from.width / 2 + f.dx;
    const cy = from.top + from.height / 2 + f.dy;
    expect(cx - w / 2).toBeCloseTo(page.left, 6);
    expect(cy - h / 2).toBeCloseTo(page.top, 6);
    expect(w).toBeCloseTo(page.width, 6);
    expect(h).toBeCloseTo(page.height, 6);
  });
  it("is no move and no scale for a logo that is already there", () => {
    expect(flightBetween(solid, solid, view)).toEqual({ dx: 0, dy: 0, scale: 1 });
  });
  it("fits inside the page's logo's box, centred, when the proportions differ (never stretched)", () => {
    const page: Rect = { left: 0, top: 0, width: 400, height: 400 };
    expect(flightBetween(solid, page, view)?.scale).toBeCloseTo(400 / 820, 6);
  });
  it.each([
    ["has no width", { left: 300, top: 120, width: 0, height: 100 }],
    ["has no height", { left: 300, top: 120, width: 400, height: 0 }],
    ["is not a number", { left: Number.NaN, top: 120, width: 400, height: 100 }],
    ["is infinite", { left: 300, top: 120, width: Number.POSITIVE_INFINITY, height: 100 }],
    ["has a negative size", { left: 300, top: 120, width: -400, height: 100 }],
  ])("is null when the page's logo %s (not laid out, or display: none)", (_name, page) => {
    expect(flightBetween(solid, page, view)).toBeNull();
  });
  it("is null when the solid logo cannot be measured", () => {
    expect(flightBetween({ left: 0, top: 0, width: 0, height: 0 }, { left: 300, top: 120, width: 600, height: 144 }, view)).toBeNull();
  });
  it("is null when the page's logo is not on screen: the page is scrolled and its logo's centre is above or below the window", () => {
    expect(flightBetween(solid, { left: 300, top: -900, width: 600, height: 144 }, view)).toBeNull();
    expect(flightBetween(solid, { left: 300, top: 950, width: 600, height: 144 }, view)).toBeNull();
    expect(flightBetween(solid, { left: 2000, top: 120, width: 600, height: 144 }, view)).toBeNull();
    expect(flightBetween(solid, { left: -700, top: 120, width: 600, height: 144 }, view)).toBeNull();
  });
  it("is a flight while the centre is on screen, even if an edge is not", () => {
    expect(flightBetween(solid, { left: 300, top: 820, width: 600, height: 144 }, view)).not.toBeNull();
  });
});

describe("flightTransform", () => {
  it("is a translate and a scale, rounded far below a pixel", () => {
    expect(flightTransform({ dx: 12.3456789, dy: -80.12345, scale: 0.7317073 })).toBe("translate(12.346px, -80.123px) scale(0.73171)");
    expect(flightTransform({ dx: 0, dy: 0, scale: 1 })).toBe("translate(0px, 0px) scale(1)");
  });
  it("has no scientific notation or NaN in it for a real flight", () => {
    const f = flightBetween(solid, { left: 300, top: 120, width: 600, height: 144.6 }, view);
    if (!f) throw new Error("no flight");
    expect(flightTransform(f)).toMatch(/^translate\(-?[\d.]+px, -?[\d.]+px\) scale\([\d.]+\)$/);
  });
});

describe("FLIGHT_EASE", () => {
  it("is a gentle in-out drift, not home's fast-out ease", () => {
    expect(FLIGHT_EASE).toBe("cubic-bezier(0.65, 0, 0.35, 1)");
    expect(FLIGHT_EASE).not.toBe("cubic-bezier(0.16, 1, 0.3, 1)");
  });
});
