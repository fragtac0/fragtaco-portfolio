import { beforeEach, describe, expect, it } from "vitest";
import { DOCK_SLIDE_ACROSS_PAGES, SLIDE_EASE, SLIDE_MS, decidePill, easedProgress, inFlight, planPill, positionAt, remainderMs, resetDockSlide, slideKeyframes, type Slide } from "./dock-slide";

const slide: Slide = { from: 0, to: 1, start: 1000, duration: SLIDE_MS };
const base = { lit: 1, lastLit: 0, slide: null as Slide | null, now: 1000, reduced: false, across: true };

describe("easedProgress (the site's ease in and out)", () => {
  it("is 0 at the start, 1 at the end, and half at the middle", () => {
    expect(easedProgress(0)).toBeCloseTo(0, 6);
    expect(easedProgress(1)).toBeCloseTo(1, 6);
    expect(easedProgress(0.5)).toBeCloseTo(0.5, 6);
  });
  it("is slow at both ends and never leaves 0 to 1", () => {
    expect(easedProgress(0.1)).toBeLessThan(0.1);
    expect(easedProgress(0.9)).toBeGreaterThan(0.9);
    expect(easedProgress(-1)).toBeCloseTo(0, 6);
    expect(easedProgress(2)).toBeCloseTo(1, 6);
    let last = 0;
    for (let x = 0; x <= 1; x += 0.05) {
      const v = easedProgress(x);
      expect(v).toBeGreaterThanOrEqual(last - 1e-9);
      last = v;
    }
  });
  it("is the curve the animation is given", () => {
    expect(SLIDE_EASE).toBe("cubic-bezier(0.65, 0, 0.35, 1)");
    expect(SLIDE_MS).toBe(260);
  });
});

describe("the slide's clock", () => {
  it("gives the position at a time: the tab it left at the start, the one it is going to at the end, between them eased", () => {
    expect(positionAt(slide, 1000)).toBeCloseTo(0, 6);
    expect(positionAt(slide, 1000 + SLIDE_MS)).toBeCloseTo(1, 6);
    expect(positionAt(slide, 1000 + SLIDE_MS / 2)).toBeCloseTo(0.5, 6);
    expect(positionAt({ ...slide, from: 1, to: 0 }, 1000 + SLIDE_MS / 2)).toBeCloseTo(0.5, 6);
  });
  it("gives what is left of it", () => {
    expect(remainderMs(slide, 1000)).toBe(SLIDE_MS);
    expect(remainderMs(slide, 1100)).toBe(SLIDE_MS - 100);
    expect(remainderMs(slide, 5000)).toBe(0);
  });
  it("says whether it is in flight: from its start until its length is up, and not when there is none", () => {
    expect(inFlight(slide, 1000)).toBe(true);
    expect(inFlight(slide, 1000 + SLIDE_MS - 1)).toBe(true);
    expect(inFlight(slide, 1000 + SLIDE_MS)).toBe(false);
    expect(inFlight(slide, 999)).toBe(false);
    expect(inFlight(null, 1000)).toBe(false);
  });
});

describe("planPill", () => {
  it("is simply at its tab when nothing moved and nothing is in flight (the document's first page, or a dock that came after the slide ended)", () => {
    expect(planPill({ ...base, lastLit: null })).toEqual({ kind: "place" });
    expect(planPill({ ...base, lastLit: 1 })).toEqual({ kind: "place" });
    expect(planPill({ ...base, lastLit: 1, slide, now: 1000 + SLIDE_MS + 5 })).toEqual({ kind: "place" });
  });

  it("starts a slide from the last tab when the lit tab changes", () => {
    expect(planPill({ ...base })).toEqual({ kind: "slide", slide: { from: 0, to: 1, start: 1000, duration: SLIDE_MS }, elapsed: 0 });
  });

  it("carries a slide in flight to its tab onto the dock that mounts: the same slide, at its elapsed time, so the eye sees one movement", () => {
    const plan = planPill({ ...base, lastLit: 1, slide, now: 1060 });
    expect(plan).toEqual({ kind: "slide", slide, elapsed: 60 });
    if (plan.kind === "slide") expect(positionAt(plan.slide, 1000 + plan.elapsed)).toBeCloseTo(positionAt(slide, 1060), 9);
  });

  it("a second change in the middle of a slide starts from where the pill had got to, not from a tab", () => {
    const plan = planPill({ lit: 0, lastLit: 1, slide, now: 1000 + SLIDE_MS / 2, reduced: false, across: true });
    expect(plan.kind).toBe("slide");
    if (plan.kind === "slide") {
      expect(plan.slide.from).toBeCloseTo(0.5, 6);
      expect(plan.slide.to).toBe(0);
      expect(plan.elapsed).toBe(0);
    }
  });

  it("a Back or Forward onto a new dock slides from the tab that was lit last", () => {
    expect(planPill({ ...base, lit: 0, lastLit: 1 })).toMatchObject({ kind: "slide", slide: { from: 1, to: 0 } });
  });

  it("never animates under reduced motion, or when the slide across pages is off", () => {
    expect(planPill({ ...base, reduced: true })).toEqual({ kind: "place" });
    expect(planPill({ ...base, reduced: true, slide, lastLit: 1, now: 1050 })).toEqual({ kind: "place" });
    expect(planPill({ ...base, across: false })).toEqual({ kind: "place" });
    expect(planPill({ ...base, across: false, slide, lastLit: 1, now: 1050 })).toEqual({ kind: "place" });
  });

  it("the constant is off: Safari, recorded frame by frame on 2 December 2026, drew two or three frames of the slide and then jumped", () => {
    expect(DOCK_SLIDE_ACROSS_PAGES).toBe(false);
  });
});

describe("slideKeyframes", () => {
  it("translates by tab steps, from the tab it leaves to the one it goes to", () => {
    expect(slideKeyframes({ ...slide, from: 0.5, to: 1 }, 100)).toEqual([{ transform: "translateX(50px)" }, { transform: "translateX(100px)" }]);
  });
});

describe("decidePill (the one clock across docks)", () => {
  beforeEach(() => resetDockSlide());

  it("the first dock of the document is placed, and the press then starts a slide that the dock of the next page carries on", () => {
    expect(decidePill(0, false, 0, true)).toEqual({ kind: "place" });
    const press = decidePill(1, false, 1000, true); // the old dock: the pressed tab is lit
    expect(press).toMatchObject({ kind: "slide", elapsed: 0, slide: { from: 0, to: 1, start: 1000 } });
    const arrival = decidePill(1, false, 1055, true); // the new dock, 55 ms later
    expect(arrival).toMatchObject({ kind: "slide", elapsed: 55, slide: { from: 0, to: 1, start: 1000 } });
  });

  it("a dock that mounts after the slide is over is placed with no animation", () => {
    decidePill(0, false, 0, true);
    decidePill(1, false, 1000, true);
    expect(decidePill(1, false, 1000 + SLIDE_MS + 100, true)).toEqual({ kind: "place" });
    expect(decidePill(1, false, 1000 + SLIDE_MS + 200, true)).toEqual({ kind: "place" });
  });

  it("the same dock's effect run twice (development) plays one slide, not two", () => {
    decidePill(0, false, 0, true);
    const first = decidePill(1, false, 1000, true);
    const again = decidePill(1, false, 1002, true);
    expect(first.kind === "slide" && again.kind === "slide" && again.slide === first.slide).toBe(true);
  });

  it("under reduced motion every dock is placed, and the clock holds nothing", () => {
    decidePill(0, true, 0, true);
    expect(decidePill(1, true, 1000, true)).toEqual({ kind: "place" });
    expect(decidePill(1, true, 1010, true)).toEqual({ kind: "place" });
  });

  it("with the slide across pages off the pill is placed at once on each page", () => {
    decidePill(0, false, 0, false);
    expect(decidePill(1, false, 1000, false)).toEqual({ kind: "place" });
  });
});
