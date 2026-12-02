import { BRAIN_H, BRAIN_W } from "./brain-box";

/**
 * Whether the wide layout fits a window. It places the items by percentages of a stage that is as tall as the window (less the room the dock
 * keeps), so on a short wide screen (932 by 430, 1024 by 600) the heading under the brain would reach the cat fact and the dock. The stage
 * therefore has a least height, `minStageHeight`, that brain.css states in CSS with the same numbers (a test keeps the two equal); the section
 * is taller than the window when the window is shorter than that, and scrolls. This module is the maths of the layout's rectangles, so the
 * rule is tested without a browser.
 */

/** The brain's width: `clamp(380px, 38vw, 560px)` (brain.css `--brain-w`). */
export const BRAIN_MIN_W = 380;
export const BRAIN_VW = 0.38;
export const BRAIN_MAX_W = 560;
/** Where the items stand, as shares of the stage (brain.css `.n-read` and the others). */
export const SPOTS = {
  read: { x: 0.15, y: 0.5 },
  watch: { x: 0.85, y: 0.5 },
  rank: { x: 0.7, y: 0.14 },
  cat: { x: 0.3, y: 0.86 },
} as const;
/** The heading under the brain: 20 px below it, 18 px tall. A fact is 52 px tall (its icon). A box is 196 px tall. */
export const HEADING_GAP = 20;
export const HEADING_H = 18;
export const FACT_H = 52;
export const BOX_H = 196;
/** A little room kept between the heading and the cat fact, beyond touching. */
export const CUSHION = 4;
/** The widths used for the overlap check: the heading, a fact (its icon, gap and the longest text) and a box (brain.css `.box`). */
export const HEADING_W = 150;
export const FACT_W = 240;

export type Box = { left: number; top: number; width: number; height: number };

const clamp = (lo: number, v: number, hi: number) => Math.min(hi, Math.max(lo, v));

export const brainWidth = (vw: number): number => clamp(BRAIN_MIN_W, vw * BRAIN_VW, BRAIN_MAX_W);
export const brainHeight = (w: number): number => (w * BRAIN_H) / BRAIN_W;
/** A box's width: 240 px between 900 and 999, else `clamp(280px, 24vw, 360px)` (brain.css `.box`). */
export const boxWidth = (vw: number): number => (vw < 1000 ? 240 : clamp(280, vw * 0.24, 360));

/**
 * The least stage height at which the cat fact (centred at `SPOTS.cat.y` of it) clears the heading under the brain (centred in the stage):
 * `SPOTS.cat.y * X - FACT_H / 2 >= (X + H) / 2 + HEADING_GAP + HEADING_H + CUSHION`, solved for X.
 */
export function minStageHeight(vw: number): number {
  const h = brainHeight(brainWidth(vw));
  return (FACT_H / 2 + HEADING_GAP + HEADING_H + CUSHION + h / 2) / (SPOTS.cat.y - 0.5);
}

/** The stage's height in a window `vw` by `vh` with `dock` pixels kept clear at the bottom: the window's, or the least when that is shorter. */
export function stageHeight(vw: number, vh: number, dock: number): number {
  return Math.max(vh, minStageHeight(vw) + dock) - dock;
}

/** The rectangles of the wide layout, in the stage's pixels. */
export function wideLayout(vw: number, vh: number, dock: number): Record<"stage" | "brain" | "heading" | "read" | "watch" | "rank" | "cat", Box> {
  const sh = stageHeight(vw, vh, dock);
  const bw = brainWidth(vw);
  const bh = brainHeight(bw);
  const at = (spot: { x: number; y: number }, w: number, h: number): Box => ({ left: spot.x * vw - w / 2, top: spot.y * sh - h / 2, width: w, height: h });
  const brain: Box = { left: (vw - bw) / 2, top: (sh - bh) / 2, width: bw, height: bh };
  return {
    stage: { left: 0, top: 0, width: vw, height: sh },
    brain,
    heading: { left: vw / 2 - HEADING_W / 2, top: brain.top + bh + HEADING_GAP, width: HEADING_W, height: HEADING_H },
    read: at(SPOTS.read, boxWidth(vw), BOX_H),
    watch: at(SPOTS.watch, boxWidth(vw), BOX_H),
    rank: at(SPOTS.rank, FACT_W, FACT_H),
    cat: at(SPOTS.cat, FACT_W, FACT_H),
  };
}

export const overlaps = (a: Box, b: Box): boolean =>
  a.left < b.left + b.width && b.left < a.left + a.width && a.top < b.top + b.height && b.top < a.top + a.height;
