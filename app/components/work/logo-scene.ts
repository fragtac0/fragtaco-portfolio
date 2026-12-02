import type { ReactNode } from "react";
import { RAMP, sampleCoverage } from "./engines/logo-chars";
import { bandX, logoCells, logoMetrics, updateHold, type LogoCells, type LogoMetrics } from "./logo-frame";
import { logoAlpha } from "./logo-raster";
import { ACCENT } from "../../styles/tokens";

/** At rest the characters are checked 12 times a second (and drawn only where they changed). */
export const HOLD_FRAME_MS = 1000 / 12;
/** The cell's coverage is read from the drawing at this many pixels a cell. */
const SAMPLE_W = 6;
const SAMPLE_H = 10;

/** The logo's characters on one canvas: made once for a box, built (and rebuilt at a new size), and ticked while it shimmers. */
export interface LogoScene {
  /** True once the characters have been drawn. */
  readonly ready: boolean;
  /** The size (CSS pixels) the characters were last drawn for; 0 before the first draw. */
  readonly width: number;
  readonly height: number;
  /**
   * Draws the whole logo, settled, at the box's size, at once. False (and what was drawn stays) if the box has no size, the
   * canvas could not be had, or nothing came out. Throws if the browser will not let the picture be read.
   */
  build(): boolean;
  /** One tick of the shimmer and the band: only the cells that changed are drawn again. */
  tick(now: number): void;
  /** Every cell back at its rest character. */
  settle(): void;
}

export function createScene(host: HTMLElement, art: HTMLCanvasElement, ctx: CanvasRenderingContext2D, nodes: ReactNode[]): LogoScene {
  let width = 0;
  let height = 0;
  let ratio = 1;
  let metrics: LogoMetrics | null = null;
  let cells: LogoCells | null = null;
  // the ramp position each cell shows on the canvas now, and the ten glyphs drawn once
  let shown = new Uint8Array(0);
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
    sctx.fillStyle = ACCENT; // the logo on this page is drawn in the accent (the owner, 2 December: "change the color to #fc4c00")
    for (let idx = 1; idx < RAMP.length; idx++) sctx.fillText(RAMP.charAt(idx), idx * glyphW + glyphW / 2, glyphH / 2 + 0.5 * scale);
    return sheet;
  };

  const drawSettled = () => {
    if (!metrics || !cells || width === 0) return;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const { cols } = metrics;
    for (let k = 0; k < cells.idx.length; k++) {
      if (cells.idx[k] > 0) put(metrics, k % cols, Math.floor(k / cols), cells.idx[k], cells.alpha[k]);
    }
    ctx.globalAlpha = 1;
    shown = Uint8Array.from(cells.idx);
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
      const next = logoCells(sampleCoverage(alpha, pw, ph, m.cols, m.rows), m.cols);
      if (!next.idx.some((idx) => idx > 0)) return false;
      const sheet = makeAtlas(m, scale);
      if (!sheet) return false;
      width = w;
      height = h;
      ratio = scale;
      metrics = m;
      cells = next;
      atlas = sheet;
      art.width = Math.round(w * ratio);
      art.height = Math.round(h * ratio);
      drawSettled();
      ready = true;
      return true;
    },
    tick(now) {
      if (!ready || !metrics || !cells || width === 0) return;
      const changed = updateHold(cells, shown, metrics.cols, metrics.cw, metrics.ox, Math.floor(now / HOLD_FRAME_MS), bandX(now, width), false);
      if (changed.length === 0) return;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      for (const k of changed) {
        const i = k % metrics.cols;
        const j = Math.floor(k / metrics.cols);
        ctx.clearRect(metrics.ox + i * metrics.cw, metrics.oy + j * metrics.ch, metrics.cw, metrics.ch);
        put(metrics, i, j, shown[k], cells.alpha[k]);
      }
      ctx.globalAlpha = 1;
    },
    settle() {
      if (ready) drawSettled();
    },
  };
}
