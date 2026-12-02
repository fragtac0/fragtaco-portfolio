import { describe, expect, it } from "vitest";
import {
  CLOSE_MS,
  MIN_MS,
  OPEN_MS,
  REDUCED_FADE_MS,
  SLIDE_EASE,
  atRest,
  hiddenFromOpacity,
  hiddenFromTranslate,
  layerFrame,
  scrimFrame,
  slideMs,
} from "./slide-math";

describe("the slide's numbers", () => {
  it("opens in 450 ms and closes in 350 ms on the site's ease", () => {
    expect(OPEN_MS).toBe(450);
    expect(CLOSE_MS).toBe(350);
    expect(SLIDE_EASE).toBe("cubic-bezier(0.65, 0, 0.35, 1)");
  });

  it("takes the whole time for the whole way", () => {
    expect(slideMs(1, 0)).toBe(OPEN_MS);
    expect(slideMs(0, 1)).toBe(CLOSE_MS);
  });

  it("takes the same share of the time for a part of the way (a slide turned round)", () => {
    expect(slideMs(0.4, 1)).toBeCloseTo(CLOSE_MS * 0.6, 6); // closing from 40% down
    expect(slideMs(0.4, 0)).toBeCloseTo(OPEN_MS * 0.4, 6); // opening again from 40% down
  });

  it("never takes less than the least, even a hair from its end", () => {
    expect(slideMs(0.999, 1)).toBe(MIN_MS);
    expect(slideMs(0.01, 0)).toBe(MIN_MS);
  });

  it("fades for 120 ms under reduced motion", () => {
    expect(slideMs(1, 0, true)).toBe(REDUCED_FADE_MS);
    expect(REDUCED_FADE_MS).toBe(120);
  });

  it("knows when it is already there", () => {
    expect(atRest(1, 1)).toBe(true);
    expect(atRest(0.9999, 1)).toBe(true);
    expect(atRest(0.5, 1)).toBe(false);
    expect(atRest(0, 0)).toBe(true);
  });
});

describe("the layer's place", () => {
  it("reads 0 shown and 1 down from the transform, whatever the height, clamped", () => {
    expect(hiddenFromTranslate(0, 800)).toBe(0);
    expect(hiddenFromTranslate(400, 800)).toBe(0.5);
    expect(hiddenFromTranslate(800, 800)).toBe(1);
    expect(hiddenFromTranslate(-5, 800)).toBe(0);
    expect(hiddenFromTranslate(900, 800)).toBe(1);
    expect(hiddenFromTranslate(10, 0)).toBe(1);
  });

  it("reads it from the opacity under reduced motion", () => {
    expect(hiddenFromOpacity(1)).toBe(0);
    expect(hiddenFromOpacity(0)).toBe(1);
    expect(hiddenFromOpacity(0.25)).toBe(0.75);
  });

  it("moves the layer by transform alone, or (reduced) fades it; the scrim only ever fades", () => {
    expect(layerFrame(0.25, false)).toEqual({ transform: "translateY(25%)" });
    expect(layerFrame(0.25, true)).toEqual({ opacity: 0.75 });
    expect(scrimFrame(0.25)).toEqual({ opacity: 0.75 });
    expect(Object.keys(layerFrame(0.5, false))).toEqual(["transform"]);
  });
});
