import { describe, expect, it } from "vitest";
import { cardPose } from "./card-pose";
import { modeOf } from "./card-shell";
import { NO_HOT, placeAllSettled, type Els } from "./use-card-poses";

/** A card with what `measure` and `place` read, recording the order of what is done to it. */
function fakeCard(log: string[], name: string) {
  const style = {
    transform: "",
    setProperty: (k: string, v: string) => void log.push(`${name} ${k}=${v}`),
  };
  let marked = false;
  const el = {
    dataset: {} as Record<string, string | undefined>,
    style,
    parentElement: { clientWidth: 1200 },
    querySelector: () => ({ offsetWidth: 56 }),
    get offsetWidth() {
      log.push(`${name} flush, arrive mark ${"arrive" in el.dataset ? "on" : "off"}`);
      return 400;
    },
  };
  Object.defineProperty(style, "transform", {
    get: () => "",
    set: (v: string) => {
      marked = "arrive" in el.dataset;
      log.push(`${name} transform ${v} (arrive mark ${marked ? "on" : "off"})`);
    },
  });
  return el as unknown as HTMLElement & { dataset: Record<string, string | undefined> };
}

describe("placeAllSettled (a home page that arrives by a page change)", () => {
  it("writes both cards at their resting place with the transitions switched off, flushes the style, and takes the mark off again", () => {
    const log: string[] = [];
    const els: Els = { left: fakeCard(log, "left"), right: fakeCard(log, "right") };
    placeAllSettled(els, "hero", NO_HOT);
    const rest = (side: "left" | "right") => cardPose({ side, mode: modeOf("hero", side), vw: 1200, width: 400, rail: 56, hot: false });
    expect(log.filter((l) => l.includes("transform"))).toEqual([
      `left transform translate3d(${rest("left").x}px, -50%, 0) scale(${rest("left").s}) (arrive mark on)`,
      `right transform translate3d(${rest("right").x}px, -50%, 0) scale(${rest("right").s}) (arrive mark on)`,
    ]);
    // the style is flushed (the width is read) while the mark is still on, and the mark is gone at the end
    const reads = log.filter((l) => l.includes("flush"));
    expect(reads.length).toBeGreaterThanOrEqual(4); // each card's measure, then the flush of each
    expect(reads.every((l) => l.endsWith("arrive mark on"))).toBe(true);
    expect(log.lastIndexOf("left flush, arrive mark on")).toBeGreaterThan(log.findIndex((l) => l.startsWith("right transform")));
    expect("arrive" in els.left.dataset).toBe(false);
    expect("arrive" in els.right.dataset).toBe(false);
  });

  it("marks the cards at rest and not sliding, so no 700 ms slide is asked for", () => {
    const log: string[] = [];
    const els: Els = { left: fakeCard(log, "left"), right: fakeCard(log, "right") };
    placeAllSettled(els, "hero", NO_HOT);
    expect(els.left.dataset.pose).toBe("rest");
    expect(els.right.dataset.pose).toBe("rest");
    expect("slide" in els.left.dataset).toBe(false);
    expect("slide" in els.right.dataset).toBe(false);
  });
});
