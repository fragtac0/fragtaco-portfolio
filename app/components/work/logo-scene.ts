import type { ReactNode } from "react";
import { RAMP, sampleCoverage } from "./engines/logo-chars";
import { flowEase } from "./engines/logo-flow";
import { ALPHA_STEPS, driftStep, makeDriftGrid, restState, spillBox, spillMargin, type DriftGrid, type DriftState } from "./logo-drift";
import { bandX, logoCells, logoMetrics, type LogoMetrics } from "./logo-frame";
import { logoAlpha } from "./logo-raster";

/** The characters are checked 12 times a second (and drawn only where they changed). */
export const HOLD_FRAME_MS = 1000 / 12;
/** The cell's coverage is read from the drawing at this many pixels a cell. */
const SAMPLE_W = 6;
const SAMPLE_H = 10;
const CREAM = "#fdfce6"; // --cream in app/styles/tokens.css

/**
 * The logo's characters on one canvas: made once for a box, built (and rebuilt at a new size), and ticked while the flow drifts
 * over it. The canvas is larger than the logo's box (a margin of cells all round, logo-drift.ts `spillMargin`) so that loose
 * characters flow through the space round the logo too; it is placed with a negative inset and takes no part in the layout.
 */
export interface LogoScene {
  /** True once the characters have been drawn. */
  readonly ready: boolean;
  /** The size (CSS pixels) of the logo's box the characters were last drawn for; 0 before the first draw. */
  readonly width: number;
  readonly height: number;
  /**
   * Draws the whole logo, settled, at the box's size, at once. False (and what was drawn stays) if the box has no size, the
   * canvas could not be had, or nothing came out. Throws if the browser will not let the picture be read.
   */
  build(): boolean;
  /**
   * One tick of the flow, the shimmer and the band: only the cells that changed are drawn again. The first tick begins the flow,
   * which eases in over about a second.
   */
  tick(now: number): void;
  /** The complete settled logo again, and the flow starts over (it eases in again at the next tick). */
  settle(): void;
}

export function createScene(host: HTMLElement, art: HTMLCanvasElement, ctx: CanvasRenderingContext2D, nodes: ReactNode[]): LogoScene {
  let width = 0;
  let height = 0;
  let ratio = 1;
  // the grid of cells (margin included), what each shows on the canvas now, and when the flow began
  let grid: DriftGrid | null = null;
  let shown: DriftState | null = null;
  let flowStart: number | null = null;
  // the ten glyphs, drawn once
  let atlas: HTMLCanvasElement | null = null;
  let glyphW = 1;
  let glyphH = 1;
  let ready = false;

  /** One cell's glyph, from the atlas, at its place on the canvas. */
  const put = (m: LogoMetrics, i: number, j: number, idx: number, alpha: number) => {
    if (!atlas || idx <= 0) return;
    ctx.globalAlpha = alpha;
    ctx.drawImage(atlas, idx * glyphW, 0, glyphW, glyphH, m.ox + i * m.cw, m.oy + j * m.ch, m.cw, m.ch);
  };

  /** The ten glyphs of the ramp, drawn once at the cells' size. Null if there is no canvas to draw them on. */
  const makeAtlas = (m: LogoMetrics, scale: number): HTMLCanvasElement | null => {
    glyphW = Math.max(1, Math.ceil(m.cw * scale));
    glyphH = Math.max(1, Math.ceil(m.ch * scale));
    const sheet = document.createElement("canvas");
    sheet.width = glyphW * RAMP.length;
    sheet.height = glyphH;
    const sctx = sheet.getContext("2d");
    if (!sctx) return null;
    sctx.font = `700 ${(m.fontSize * scale).toFixed(2)}px "Space Mono", monospace`;
    sctx.textAlign = "center";
    sctx.textBaseline = "middle";
    sctx.fillStyle = CREAM;
    for (let idx = 1; idx < RAMP.length; idx++) sctx.fillText(RAMP.charAt(idx), idx * glyphW + glyphW / 2, glyphH / 2 + 0.5 * scale);
    return sheet;
  };

  /** The whole canvas, settled: the logo complete and nothing round it. The flow starts over. */
  const drawSettled = () => {
    if (!grid || width === 0) return;
    shown = restState(grid);
    flowStart = null;
    const { metrics } = grid;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, art.width / ratio, art.height / ratio);
    for (let k = 0; k < shown.idx.length; k++) {
      if (shown.idx[k] > 0) put(metrics, k % metrics.cols, Math.floor(k / metrics.cols), shown.idx[k], shown.alpha[k] / ALPHA_STEPS);
    }
    ctx.globalAlpha = 1;
  };

  return {
    get ready() {
      return ready;
    },
    get width() {
      return width;
    },
    get height() {
      return height;
    },
    build() {
      // layout size, which a transform on the page (the page change) does not change
      const w = Math.round(host.offsetWidth);
      const h = Math.round(host.offsetHeight);
      if (w === 0 || h === 0) return false;
      const scale = Math.min(window.devicePixelRatio || 1, 2);
      const m = logoMetrics(w, h);
      const pw = m.cols * SAMPLE_W;
      const ph = m.rows * SAMPLE_H;
      if (pw === 0 || ph === 0) return false;
      // everything is made before the canvas is touched, so a failure leaves the last drawing as it was
      const alpha = logoAlpha(nodes, pw, ph);
      if (!alpha) return false;
      const cells = logoCells(sampleCoverage(alpha, pw, ph, m.cols, m.rows), m.cols);
      if (!cells.idx.some((idx) => idx > 0)) return false;
      const spill = makeDriftGrid(m, cells, spillMargin(w));
      const sheet = makeAtlas(m, scale);
      if (!sheet) return false;
      width = w;
      height = h;
      ratio = scale;
      grid = spill;
      atlas = sheet;
      // the canvas is the logo's box and the margin round it, placed by a negative inset
      const box = spillBox(m, spillMargin(w), w, h);
      art.style.left = `${box.left}px`;
      art.style.top = `${box.top}px`;
      art.style.width = `${box.width}px`;
      art.style.height = `${box.height}px`;
      art.width = Math.round(box.width * ratio);
      art.height = Math.round(box.height * ratio);
      drawSettled();
      ready = true;
      return true;
    },
    tick(now) {
      if (!ready || !grid || !shown || width === 0) return;
      if (flowStart === null) flowStart = now;
      const flowMs = now - flowStart;
      const changed = driftStep(grid, shown, { step: Math.floor(now / HOLD_FRAME_MS), band: bandX(now, width), flowMs, ease: flowEase(flowMs) });
      if (changed.length === 0) return;
      const { metrics } = grid;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      for (const k of changed) {
        const i = k % metrics.cols;
        const j = Math.floor(k / metrics.cols);
        ctx.clearRect(metrics.ox + i * metrics.cw, metrics.oy + j * metrics.ch, metrics.cw, metrics.ch);
        put(metrics, i, j, shown.idx[k], shown.alpha[k] / ALPHA_STEPS);
      }
      ctx.globalAlpha = 1;
    },
    settle() {
      if (ready) drawSettled();
    },
  };
}
