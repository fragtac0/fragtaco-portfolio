import { BRAIN_H, BRAIN_W, distanceToOutline, insideOutline } from "./brain-shape";
import { LINES_NARROW, LINES_WIDE } from "./brain-particles";

/** Under this window width the section is a column (brain on top, the four items stacked): CSS `max-width: 899px`. */
export const COLUMN_BELOW = 900;
/** The picture is never drawn at more than this many device pixels per CSS pixel. */
export const MAX_DPR = 2;
/** Room round the brain on the canvas, so a wave at the edge is not cut: wide and column layouts. */
export const PAD_WIDE = 24;
export const PAD_COLUMN = 12;
/** A wave may start this many CSS pixels outside the outline. */
export const SPAWN_REACH = 20;

export const isColumn = (windowWidth: number): boolean => windowWidth < COLUMN_BELOW;

export type BrainPlan = {
  /** CSS pixels per drawing unit, and the brain's width over the 560 px design size. */
  scale: number;
  k: number;
  pad: number;
  dpr: number;
  /** The canvas's size in CSS pixels (the brain's box and the room round it) and in device pixels. */
  cssWidth: number;
  cssHeight: number;
  width: number;
  height: number;
  lines: number;
};

/**
 * What the canvas needs for a brain box `boxWidth` CSS pixels wide in a window `windowWidth` wide on a screen of `ratio` device
 * pixels per CSS pixel; null while the box has no width (nothing is drawn). The device pixel ratio is capped at `MAX_DPR`.
 */
export function brainPlan(boxWidth: number, windowWidth: number, ratio: number): BrainPlan | null {
  if (!(boxWidth > 0)) return null;
  const column = isColumn(windowWidth);
  const pad = column ? PAD_COLUMN : PAD_WIDE;
  const dpr = Math.min(ratio > 0 ? ratio : 1, MAX_DPR);
  const cssWidth = boxWidth + 2 * pad;
  const cssHeight = boxWidth * (BRAIN_H / BRAIN_W) + 2 * pad;
  return {
    scale: boxWidth / BRAIN_W,
    k: boxWidth / 560,
    pad,
    dpr,
    cssWidth,
    cssHeight,
    width: Math.round(cssWidth * dpr),
    height: Math.round(cssHeight * dpr),
    lines: column ? LINES_NARROW : LINES_WIDE,
  };
}

/** Whether a point on the canvas (CSS pixels) is where a wave may start: inside the cerebrum or within `SPAWN_REACH` of its outline. */
export function canSpawnAt(plan: BrainPlan, x: number, y: number): boolean {
  const ux = (x - plan.pad) / plan.scale;
  const uy = (y - plan.pad) / plan.scale;
  return insideOutline(ux, uy) || distanceToOutline(ux, uy) * plan.scale <= SPAWN_REACH;
}

/** Whether a point is on the brain's box itself, not in the room round it. */
export function onBrain(plan: BrainPlan, x: number, y: number): boolean {
  return x >= plan.pad && y >= plan.pad && x <= plan.cssWidth - plan.pad && y <= plan.cssHeight - plan.pad;
}
