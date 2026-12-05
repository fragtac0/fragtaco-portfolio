import { BRAIN_H, BRAIN_W } from "./brain-box";

/**
 * Whether the wide layout fits a window. It places the items by percentages of a stage that is as tall as the window (less the room the dock
 * keeps), so on a short wide screen (932 by 430, 1024 by 600) the heading under the brain would reach the two bottom facts (the cat and the team) and the dock. The stage
 * therefore has a least height, `minStageHeight`, that brain.css states in CSS with the same numbers (a test keeps the two equal); the section
 * is taller than the window when the window is shorter than that, and scrolls. This module is the maths of the layout's rectangles, so the
 * rule is tested without a browser.
 */

/** The brain's width: `clamp(380px, 38vw, 560px)` (brain.css `--brain-w`). */
export const BRAIN_MIN_W = 380;
export const BRAIN_VW = 0.38;
export const BRAIN_MAX_W = 560;
/**
 * Where the items stand, as shares of the stage (brain.css `.n-read` and the others), and `dy`, the pixels added to the vertical share (brain.css writes it as
 * `calc(14% - 12px)`). A fact's glass box adds 12 px above and 12 px below its 52 px picture, and the edge that faces the brain stays where the bare picture's was,
 * so the top facts sit 12 px higher and the bottom facts 12 px lower: the extra 24 px goes outward, and the stage needs no more height for it.
 */
export const SPOTS = {
  read: { x: 0.15, y: 0.5, dy: 0 },
  watch: { x: 0.85, y: 0.5, dy: 0 },
  rank: { x: 0.7, y: 0.14, dy: -12 },
  chess: { x: 0.3, y: 0.14, dy: -12 },
  cat: { x: 0.3, y: 0.86, dy: 12 },
  team: { x: 0.7, y: 0.86, dy: 12 },
} as const;
/** The bottom facts are the ones the heading under the brain can reach: the least height is set by the higher of the two (the top facts have nothing above them to meet). */
const BOTTOM_FACT_Y = Math.min(SPOTS.cat.y, SPOTS.team.y);
/** The heading under the brain: 20 px below it, 18 px tall. A fact is 76 px tall (its 52 px picture and 12 px of padding above and below, in its glass box). A box is 196 px tall. */
export const HEADING_GAP = 20;
export const HEADING_H = 18;
export const PICTURE_H = 52;
export const FACT_H = 76;
export const BOX_H = 196;
/** A little room kept between the heading and a bottom fact (the cat, the team), beyond touching. */
export const CUSHION = 4;
/**
 * The widths used for the overlap check: the heading, a fact (its glass box) and a box (brain.css `.box`). The widest fact text is "Still hanging my
 * queen" at 12 px Space Mono (about 160 px); with the 52 px icon, the 12 px gap and the box's 12 px and 20 px of side padding that is about
 * 160 + 52 + 12 + 32 = 256 px, so 264 holds it.
 */
export const HEADING_W = 150;
export const FACT_W = 264;

export type Box = { left: number; top: number; width: number; height: number };

const clamp = (lo: number, v: number, hi: number) => Math.min(hi, Math.max(lo, v));

export const brainWidth = (vw: number): number => clamp(BRAIN_MIN_W, vw * BRAIN_VW, BRAIN_MAX_W);
export const brainHeight = (w: number): number => (w * BRAIN_H) / BRAIN_W;
/** A box's width: 240 px between 900 and 999, else `clamp(280px, 24vw, 360px)` (brain.css `.box`). */
export const boxWidth = (vw: number): number => (vw < 1000 ? 240 : clamp(280, vw * 0.24, 360));

/**
 * The least stage height at which the bottom facts (the cat and the team, both centred at `SPOTS.cat.y` and `SPOTS.team.y` of it; the higher of the
 * two counts) clear the heading under the brain (centred in the stage):
 * `y * X - PICTURE_H / 2 >= (X + H) / 2 + HEADING_GAP + HEADING_H + CUSHION`, solved for X. The glass box is 12 px taller than the picture on each side, but it is shifted
 * outward by `dy`, so its edge facing the brain is where the bare picture's was and the picture's half height is what counts.
 */
export function minStageHeight(vw: number): number {
  const h = brainHeight(brainWidth(vw));
  return (PICTURE_H / 2 + HEADING_GAP + HEADING_H + CUSHION + h / 2) / (BOTTOM_FACT_Y - 0.5);
}

/** The stage's height in a window `vw` by `vh` with `dock` pixels kept clear at the bottom: the window's, or the least when that is shorter. */
export function stageHeight(vw: number, vh: number, dock: number): number {
  return Math.max(vh, minStageHeight(vw) + dock) - dock;
}

/** The rectangles of the wide layout, in the stage's pixels. */
export function wideLayout(vw: number, vh: number, dock: number): Record<"stage" | "brain" | "heading" | "read" | "watch" | "rank" | "chess" | "cat" | "team", Box> {
  const sh = stageHeight(vw, vh, dock);
  const bw = brainWidth(vw);
  const bh = brainHeight(bw);
  const at = (spot: { x: number; y: number; dy: number }, w: number, h: number): Box => ({ left: spot.x * vw - w / 2, top: spot.y * sh + spot.dy - h / 2, width: w, height: h });
  const brain: Box = { left: (vw - bw) / 2, top: (sh - bh) / 2, width: bw, height: bh };
  return {
    stage: { left: 0, top: 0, width: vw, height: sh },
    brain,
    heading: { left: vw / 2 - HEADING_W / 2, top: brain.top + bh + HEADING_GAP, width: HEADING_W, height: HEADING_H },
    read: at(SPOTS.read, boxWidth(vw), BOX_H),
    watch: at(SPOTS.watch, boxWidth(vw), BOX_H),
    rank: at(SPOTS.rank, FACT_W, FACT_H),
    chess: at(SPOTS.chess, FACT_W, FACT_H),
    cat: at(SPOTS.cat, FACT_W, FACT_H),
    team: at(SPOTS.team, FACT_W, FACT_H),
  };
}

export const overlaps = (a: Box, b: Box): boolean =>
  a.left < b.left + b.width && b.left < a.left + a.width && a.top < b.top + b.height && b.top < a.top + a.height;
