import { revealDuration, revealEase, runProgress } from "../home/hero/paint-progress";

/** The most device pixels the opening's canvas draws per CSS pixel: the home painting's cap too. The front is a soft edge, so more would only cost. */
export const GLASS_DPR_CAP = 1.5;

/**
 * How far the opening has come, 0..1, at the frame time `now` for a run that started at `t0` and takes `ms`: the home reveal's own progress
 * (its length rule, and its easing, 1 - (1 - k)^2.2), so the front moves as home's does. A run of no length is over at once.
 */
export function glassProgress(now: number, t0: number, ms: number): number {
  return revealEase(runProgress(now, t0, revealDuration(ms, false)));
}

/** The canvas's size in device pixels for a box of `cssWidth` by `cssHeight` CSS pixels: at the device's ratio up to GLASS_DPR_CAP, at least one pixel each way, and 0 by 0 for a box with no size (nothing can be drawn into it). */
export function glassSize(cssWidth: number, cssHeight: number, dpr: number): { width: number; height: number } {
  if (!(cssWidth > 0) || !(cssHeight > 0)) return { width: 0, height: 0 };
  const scale = Math.min(Number.isFinite(dpr) && dpr > 0 ? dpr : 1, GLASS_DPR_CAP);
  return { width: Math.max(1, Math.round(cssWidth * scale)), height: Math.max(1, Math.round(cssHeight * scale)) };
}
