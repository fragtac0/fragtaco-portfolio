/**
 * The slide of the reading and watching layer (replaces the old "grows out of its box" move). The layer covers the window and slides up
 * from below in `OPEN_MS`, and down in `CLOSE_MS`, on the site's ease; a dark scrim fades in behind it over the same time. The page
 * behind stays still. Its position is one number, `hidden`: 0 when the layer is fully shown, 1 when it is fully down. A slide turned
 * round part way starts from the number it has and takes only the share of the time the way left needs. Pure: the DOM work is slide-driver.ts.
 */

export const OPEN_MS = 450;
export const CLOSE_MS = 350;
/** Reduced motion: no slide; the layer fades in and out over this long. */
export const REDUCED_FADE_MS = 120;
/** No slide is shorter than this (a turn-round very near its end still moves). */
export const MIN_MS = 80;
/** The site's ease in and out (the cards' too). */
export const SLIDE_EASE = "cubic-bezier(0.65, 0, 0.35, 1)";

export type Hidden = number;

/** How long a slide from `from` to `to` (0 shown, 1 down) takes: the whole way takes the full time, a part of it the same share of it. */
export function slideMs(from: Hidden, to: 0 | 1, reduced = false): number {
  const whole = reduced ? REDUCED_FADE_MS : to === 1 ? CLOSE_MS : OPEN_MS;
  return Math.max(MIN_MS, whole * Math.abs(to - from));
}

/** Whether `from` is already (to within a hair) at `to`, so there is nothing to slide. */
export function atRest(from: Hidden, to: 0 | 1): boolean {
  return Math.abs(to - from) < 0.001;
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** The layer's `hidden` from how far its transform has moved it down (`translateY`, in pixels) and its height. */
export function hiddenFromTranslate(translateY: number, height: number): Hidden {
  return height > 0 ? clamp01(translateY / height) : 1;
}

/** The same from the layer's opacity (reduced motion fades instead of sliding). */
export function hiddenFromOpacity(opacity: number): Hidden {
  return clamp01(1 - opacity);
}

/** The keyframe the layer is at when `hidden`: a `translateY` in percent of its own height, or (reduced) an opacity. */
export function layerFrame(hidden: Hidden, reduced: boolean): Record<string, string | number> {
  return reduced ? { opacity: 1 - hidden } : { transform: `translateY(${hidden * 100}%)` };
}

/** The scrim is as dark as the layer is shown. */
export function scrimFrame(hidden: Hidden): { opacity: number } {
  return { opacity: 1 - hidden };
}
