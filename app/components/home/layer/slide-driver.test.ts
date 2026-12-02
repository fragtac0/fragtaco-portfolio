import { describe, expect, it } from "vitest";
import { createSlideDriver, type Running } from "./slide-driver";
import { CLOSE_MS, OPEN_MS, REDUCED_FADE_MS, SLIDE_EASE } from "./slide-math";

type Run = Running & { keyframes: Array<Record<string, string | number>>; options: { duration: number; easing: string; fill: string }; cancelled: boolean; finish(): void };

/** An element that records its animations and style, and a layer position the test sets by hand. */
function setup(reduced = false) {
  const runs: { which: "layer" | "scrim"; run: Run }[] = [];
  const el = (which: "layer" | "scrim") => {
    const classes = new Set<string>();
    return {
      style: { transform: "", opacity: "" },
      classes,
      classList: { add: (n: string) => void classes.add(n), remove: (n: string) => void classes.delete(n) },
      animate(keyframes: Array<Record<string, string | number>>, options: { duration: number; easing: string; fill: "forwards" }) {
        const run: Run = {
          keyframes,
          options,
          cancelled: false,
          onfinish: null,
          cancel() {
            this.cancelled = true;
          },
          finish() {
            if (!this.cancelled) (this.onfinish as (() => void) | null)?.();
          },
        };
        runs.push({ which, run });
        return run;
      },
    };
  };
  const layer = el("layer");
  const scrim = el("scrim");
  const position = { now: 1 };
  const done: Array<0 | 1> = [];
  const driver = createSlideDriver({ layer, scrim, reduced, read: () => position.now, done: (to) => done.push(to) });
  const last = (which: "layer" | "scrim") => [...runs].reverse().find((r) => r.which === which)!.run;
  return { driver, layer, scrim, runs, last, position, done };
}

describe("the slide driver: opening", () => {
  it("slides the layer up from below in 450 ms on the ease, by transform alone, with the scrim fading in", () => {
    const t = setup();
    t.driver.go(0);
    const layer = t.last("layer");
    expect(layer.keyframes).toEqual([{ transform: "translateY(100%)" }, { transform: "translateY(0%)" }]);
    expect(layer.options).toEqual({ duration: OPEN_MS, easing: SLIDE_EASE, fill: "forwards" });
    expect(t.last("scrim").keyframes).toEqual([{ opacity: 0 }, { opacity: 1 }]);
    expect(t.layer.classes.has("moving")).toBe(true);
  });

  it("when it has arrived: rests shown, drops the animations' hold, and says so once", () => {
    const t = setup();
    t.driver.go(0);
    t.last("layer").finish();
    expect(t.done).toEqual([0]);
    expect(t.layer.style.transform).toBe("none");
    expect(t.scrim.style.opacity).toBe("1");
    expect(t.layer.classes.has("moving")).toBe(false);
    expect(t.last("layer").cancelled).toBe(true);
    expect(t.driver.position()).toBe(0);
  });

  it("with no slide (a deep link): at once, shown, nothing animated", () => {
    const t = setup();
    t.driver.go(0, true);
    expect(t.runs).toHaveLength(0);
    expect(t.done).toEqual([0]);
    expect(t.layer.style.transform).toBe("none");
    expect(t.scrim.style.opacity).toBe("1");
  });
});

describe("the slide driver: closing and turning round", () => {
  function opened() {
    const t = setup();
    t.driver.go(0);
    t.last("layer").finish();
    t.runs.length = 0;
    t.done.length = 0;
    return t;
  }

  it("slides the layer down in 350 ms and, when it is down, says so", () => {
    const t = opened();
    t.driver.go(1);
    expect(t.last("layer").keyframes).toEqual([{ transform: "translateY(0%)" }, { transform: "translateY(100%)" }]);
    expect(t.last("layer").options.duration).toBe(CLOSE_MS);
    t.last("layer").finish();
    expect(t.done).toEqual([1]);
    expect(t.layer.style.transform).toBe("translateY(100%)");
    expect(t.scrim.style.opacity).toBe("0");
  });

  it("closing during an opening turns it round from where it is, for the share of the time that is left", () => {
    const t = setup();
    t.driver.go(0);
    const opening = t.last("layer");
    t.position.now = 0.4; // 60% of the way up
    t.driver.go(1);
    expect(opening.cancelled).toBe(true);
    const closing = t.last("layer");
    expect(closing.keyframes).toEqual([{ transform: "translateY(40%)" }, { transform: "translateY(100%)" }]);
    expect(closing.options.duration).toBeCloseTo(CLOSE_MS * 0.6, 6);
    expect(t.last("scrim").keyframes).toEqual([{ opacity: 0.6 }, { opacity: 0 }]);
  });

  it("opening during a closing turns it round the same way", () => {
    const t = opened();
    t.driver.go(1);
    t.position.now = 0.25;
    t.driver.go(0);
    const again = t.last("layer");
    expect(again.keyframes).toEqual([{ transform: "translateY(25%)" }, { transform: "translateY(0%)" }]);
    expect(again.options.duration).toBeCloseTo(OPEN_MS * 0.25, 6);
  });

  it("never hears the finish of a slide that was turned round (only one end is announced)", () => {
    const t = setup();
    t.driver.go(0);
    const first = t.last("layer");
    t.position.now = 0.5;
    t.driver.go(1);
    first.finish(); // late: it was cancelled and replaced
    expect(t.done).toEqual([]);
    t.last("layer").finish();
    expect(t.done).toEqual([1]);
  });

  it("survives being turned round again and again: the last way is the one that ends", () => {
    const t = setup();
    t.driver.go(0);
    for (const [at, to] of [[0.7, 1], [0.5, 0], [0.45, 1], [0.6, 0]] as const) {
      t.position.now = at;
      t.driver.go(to);
    }
    t.last("layer").finish();
    expect(t.done).toEqual([0]);
    expect(t.runs.filter((r) => r.which === "layer" && !r.run.cancelled)).toHaveLength(0);
  });

  it("closing before the slide has moved at all needs no slide: it is down at once", () => {
    const t = setup();
    t.driver.go(0);
    t.position.now = 1; // not a pixel yet
    t.driver.go(1);
    expect(t.done).toEqual([1]);
    expect(t.layer.style.transform).toBe("translateY(100%)");
  });

  it("stops everything when the layer goes away", () => {
    const t = setup();
    t.driver.go(0);
    const run = t.last("layer");
    t.driver.dispose();
    expect(run.cancelled).toBe(true);
    t.driver.go(1);
    expect(t.runs).toHaveLength(2); // the opening's two, no new ones
  });
});

describe("the slide driver: reduced motion", () => {
  it("fades the layer in 120 ms with no transform and no moving class", () => {
    const t = setup(true);
    t.driver.go(0);
    expect(t.last("layer").keyframes).toEqual([{ opacity: 0 }, { opacity: 1 }]);
    expect(t.last("layer").options.duration).toBe(REDUCED_FADE_MS);
    expect(t.layer.style.transform).toBe("none");
    expect(t.layer.classes.has("moving")).toBe(false);
    t.last("layer").finish();
    expect(t.layer.style.opacity).toBe("1");
    expect(t.done).toEqual([0]);
  });

  it("fades it out and rests clear", () => {
    const t = setup(true);
    t.driver.go(0, true);
    t.driver.go(1);
    t.last("layer").finish();
    expect(t.layer.style.opacity).toBe("0");
    expect(t.done).toEqual([0, 1]);
  });
});
