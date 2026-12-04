/**
 * The maths of the loader's logo flight (FLIP: measure where the solid logo is and where the page's logo is, then move the first onto
 * the second with a transform alone). Pure, so it can be tested without a browser; work-logo-travel.ts does the measuring and the moving.
 */

/** A box in viewport pixels, as getBoundingClientRect gives it. */
export type Rect = { left: number; top: number; width: number; height: number };

/** What to apply to the solid logo, with its transform-origin at its centre: first the shift of its centre, then the scale about it. */
export type Flight = { dx: number; dy: number; scale: number };

/** The curve of the flight: a gentle in-out drift (slow to set off, slow to arrive), not home's fast-out ease. The cover's `--ease` (home's, for the name and the logo's rise) is another curve. */
export const FLIGHT_EASE = "cubic-bezier(0.65, 0, 0.35, 1)";

const usable = (r: Rect) => [r.left, r.top, r.width, r.height].every(Number.isFinite) && r.width > 0 && r.height > 0;

/**
 * The flight that puts `from` exactly over `to`, or null when there is none to make: either box has no size (not laid out, or hidden by
 * `display: none`), or the page's logo is not on screen (the centre of `to` is outside the viewport: the page is not at the top, and a
 * logo that glides off to a place nobody can see would only look like it left). The scale is the one that fits `from` inside `to`; the
 * two have the same proportions on this page, so it is exact, and if they ever do not it is centred rather than stretched.
 */
export function flightBetween(from: Rect, to: Rect, viewport: { width: number; height: number }): Flight | null {
  if (!usable(from) || !usable(to)) return null;
  const cx = to.left + to.width / 2;
  const cy = to.top + to.height / 2;
  if (!(cx >= 0 && cx <= viewport.width && cy >= 0 && cy <= viewport.height)) return null;
  return {
    dx: cx - (from.left + from.width / 2),
    dy: cy - (from.top + from.height / 2),
    scale: Math.min(to.width / from.width, to.height / from.height),
  };
}

const round = (n: number, places: number) => Math.round(n * 10 ** places) / 10 ** places;

/** The CSS transform of a flight, for an element whose transform-origin is its centre. The shift is rounded to a thousandth of a pixel and the scale to a hundred-thousandth (a logo up to 820 px wide is then within a hundredth of a pixel). */
export function flightTransform(f: Flight): string {
  return `translate(${round(f.dx, 3)}px, ${round(f.dy, 3)}px) scale(${round(f.scale, 5)})`;
}
