import { SLIDE_EASE, atRest, hiddenFromOpacity, hiddenFromTranslate, layerFrame, scrimFrame, slideMs, type Hidden } from "./slide-math";

/**
 * Runs the layer's slide (slide-math.ts has the numbers) with the Web Animations API: the layer's `transform` (reduced motion: its
 * `opacity`) and the scrim's `opacity`, so the browser's compositor moves them and a busy main thread (a scene starting) cannot stall
 * the slide. One driver serves one open layer. `go(0)` slides the layer into the window, `go(1)` takes it down; a call while a slide runs turns it round from where
 * it is (the animations are cancelled and new ones start at the position the layer has), and the first slide's finish is never heard once
 * it has been replaced.
 */

/** What the driver needs of the elements and the window (so a test can hand it fakes). */
export type SlideParts = {
  layer: Animatable & Styled;
  scrim: Animatable & Styled;
  /** Reduced motion: the layer fades instead of sliding. */
  reduced: boolean;
  /** The layer's `hidden` now (0 shown, 1 down), whatever it is doing. Default: read from its computed style. */
  read?: () => Hidden;
  /** A slide has reached its end: 0 the layer is shown, 1 it is down. */
  done: (to: 0 | 1) => void;
};

export type Animatable = {
  animate(
    keyframes: Array<Record<string, string | number>>,
    options: { duration: number; easing: string; fill: "forwards" },
  ): Running;
};
export type Running = { cancel(): void; onfinish: ((ev: never) => unknown) | null };
export type Styled = {
  style: { transform: string; opacity: string };
  classList: { add(name: string): void; remove(name: string): void };
};

export type SlideDriver = {
  /** Goes to shown (0) or down (1): a fresh slide, or the running one turned round. `instant`: no slide, at once. */
  go(to: 0 | 1, instant?: boolean): void;
  /** Where the layer is now, 0 shown to 1 down. */
  position(): Hidden;
  /** Stops any slide (the layer goes away). */
  dispose(): void;
};

/** The layer's place read from the browser: its computed transform (or opacity, reduced) against the window's height. */
export function readFromStyle(layer: HTMLElement, reduced: boolean): Hidden {
  const style = getComputedStyle(layer);
  if (reduced) return hiddenFromOpacity(Number.parseFloat(style.opacity));
  if (!style.transform || style.transform === "none") return 0;
  return hiddenFromTranslate(new DOMMatrix(style.transform).m42, layer.getBoundingClientRect().height || window.innerHeight);
}

export function createSlideDriver(parts: SlideParts): SlideDriver {
  const { layer, scrim, reduced } = parts;
  const read = parts.read ?? (() => readFromStyle(layer as unknown as HTMLElement, reduced));
  let running: { layer: Running; scrim: Running } | null = null;
  /** Where the layer stands when nothing runs: down, until the first `go`. */
  let rest: Hidden = 1;
  let disposed = false;

  function cancel() {
    if (!running) return;
    running.layer.onfinish = null;
    running.scrim.onfinish = null;
    running.layer.cancel();
    running.scrim.cancel();
    running = null;
  }

  /** The layer is whole at `to`: what the animations held is written as style and the animations are let go. */
  function settle(to: 0 | 1) {
    cancel();
    rest = to;
    if (reduced) {
      layer.style.transform = "none";
      layer.style.opacity = String(1 - to);
    } else {
      layer.style.transform = to === 1 ? "translateY(100%)" : "none";
      layer.style.opacity = "";
    }
    scrim.style.opacity = String(1 - to);
    layer.classList.remove("moving");
  }

  return {
    go(to, instant = false) {
      if (disposed) return;
      const from = running ? read() : rest;
      cancel();
      if (instant || atRest(from, to)) {
        settle(to);
        parts.done(to);
        return;
      }
      // the animations start where the layer stands: written first, so nothing jumps while they are made
      const first = layerFrame(from, reduced);
      layer.style.transform = reduced ? "none" : String(first.transform);
      if (reduced) layer.style.opacity = String(first.opacity);
      scrim.style.opacity = String(scrimFrame(from).opacity);
      if (!reduced) layer.classList.add("moving");
      const options = { duration: slideMs(from, to, reduced), easing: SLIDE_EASE, fill: "forwards" as const };
      const mine = {
        layer: layer.animate([first, layerFrame(to, reduced)], options),
        scrim: scrim.animate([scrimFrame(from), scrimFrame(to)], options),
      };
      running = mine;
      mine.layer.onfinish = () => {
        if (running !== mine) return;
        settle(to);
        parts.done(to);
      };
    },
    position: () => (running ? read() : rest),
    dispose() {
      disposed = true;
      cancel();
    },
  };
}
