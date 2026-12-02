import { useEffect, useRef } from "react";
import { usePageArrived } from "../../lib/use-page-settled";
import { useReducedMotion } from "../../utils/use-reduced-motion";
import { RAMP, sampleCoverage } from "./engines/logo-chars";
import {
  REVEAL_MS,
  bandX,
  logoCells,
  logoMetrics,
  revealFront,
  revealGlyph,
  updateHold,
  type LogoCells,
  type LogoMetrics,
} from "./logo-frame";
import { logoNodes } from "./logo-mask";
import { revealEase } from "./reveal-ease";

/** The logo's own box: its width, and the ratio of its drawing (the home page's logo is the same drawing). */
const VIEW_BOX = "465 227 1228 296";
const DRAWING_WIDTH = 1228;
const DRAWING_HEIGHT = 296;

/** At rest the characters are checked 12 times a second (and drawn only where they changed); the reveal draws at most 30. */
const HOLD_FRAME_MS = 1000 / 12;
const REVEAL_FRAME_MS = 33;
/** The cell's coverage is read from the drawing at this many pixels a cell. */
const SAMPLE_W = 6;
const SAMPLE_H = 10;
/** The glyphs are Space Mono Bold, which has to be loaded before the first draw. */
const FONT_FACE = '700 16px "Space Mono"';
const CREAM = "#fdfce6"; // --cream in app/styles/tokens.css
/** If the picture came out empty, it is tried once more after this long, and then given up quietly. */
const RETRY_MS = 300;

/** The logo's elements, with this page's mask id, made once. */
const NODES = logoNodes();

/** Resolves once the font the characters use is loaded (or at once, or on failure: the draw then uses a fallback). */
async function fontsReady(): Promise<void> {
  if (!("fonts" in document)) return;
  try {
    await document.fonts.load(FONT_FACE);
    await document.fonts.ready;
  } catch {
    // a font that will not load must not keep the logo from being drawn
  }
}

/** Loads the logo's SVG, as drawn in the page, as a decoded picture the canvas can read; null if it will not load or decode. */
async function loadDrawing(svg: SVGSVGElement): Promise<HTMLImageElement | null> {
  const copy = svg.cloneNode(true) as SVGSVGElement;
  copy.setAttribute("width", String(DRAWING_WIDTH));
  copy.setAttribute("height", String(DRAWING_HEIGHT));
  copy.setAttribute("preserveAspectRatio", "none");
  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
  try {
    await image.decode();
    return image.naturalWidth > 0 ? image : null;
  } catch {
    return null;
  }
}

/**
 * The FragTaco logo at the top of the work page. The server draws it solid (the same drawing as the home page's logo, with a mask
 * id of its own so it can sit in the document beside the home page's during a page change); in the browser, once the fonts are
 * loaded and the page has arrived, a canvas draws it in characters (each cell one from the ramp ` .:-=+*#%@` by how much of it the
 * logo covers) and the solid one is hidden, but only if at least one character was drawn. It is revealed once by a sweep from left
 * to right; after that it holds, and only the cells that shimmer, and the columns the soft band of brightness crosses, are
 * drawn again (from a small atlas of the ten glyphs); with the band away and nothing shimmering nothing is drawn. Under reduced
 * motion it is one still frame. If the canvas cannot be had, the drawing comes out empty (once retried) or the size is nothing,
 * the solid logo stays.
 *
 * The box carries the name for assistive technology; the drawing and the canvas are hidden from it.
 */
export default function LogoArt() {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  // the sweep plays once, however often this effect runs again (a change of the reduced motion setting)
  const played = useRef(false);
  // not while a page change is running: the sweep begins when the page has arrived
  const arrived = usePageArrived();
  const reduced = useReducedMotion();

  useEffect(() => {
    const root = box.current;
    const cv = canvas.current;
    const svg = root?.querySelector("svg");
    if (!arrived || !root || !cv || !svg) return;
    const context = cv.getContext("2d");
    if (!context) return;
    const ctx = context;
    const host = root;
    const art = cv;
    const drawing = svg;

    let disposed = false;
    let started = false;
    let retried = false;
    let image: HTMLImageElement | null = null;
    let width = 0;
    let height = 0;
    let ratio = 1;
    let metrics: LogoMetrics | null = null;
    let cells: LogoCells | null = null;
    let coverage: Float32Array | null = null;
    // the ramp position each cell shows on the canvas now, and the ten glyphs drawn once
    let shown = new Uint8Array(0);
    let atlas: HTMLCanvasElement | null = null;
    let glyphW = 1;
    let glyphH = 1;
    let mode: "reveal" | "hold" = "hold";
    let progress = 0;
    let frame = 0;
    let holdTimer = 0;
    let retryTimer = 0;
    let inView = true;
    let lastRevealDraw = -Infinity;
    let revealStart = 0;

    /** One cell's glyph, from the atlas, at its place on the canvas. */
    const put = (m: LogoMetrics, i: number, j: number, idx: number, alpha: number) => {
      if (!atlas || idx <= 0) return;
      ctx.globalAlpha = alpha;
      ctx.drawImage(atlas, idx * glyphW, 0, glyphW, glyphH, m.ox + i * m.cw, m.oy + j * m.ch, m.cw, m.ch);
    };

    /** The whole logo at rest: drawn once, and again only when the size changes. */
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

    /** A frame of the reveal sweep: every cell, as the front crosses it. */
    const drawReveal = () => {
      if (!metrics || !cells || !coverage || width === 0) return;
      const { cw, cols, rows, ox } = metrics;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, width, height);
      const front = revealFront(progress, width);
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const k = j * cols + i;
          const g = revealGlyph(coverage[k], cells.idx[k], cells.alpha[k], i, j, ox + (i + 0.5) * cw, front);
          if (g) put(metrics, i, j, RAMP.indexOf(g.ch), g.alpha);
        }
      }
      ctx.globalAlpha = 1;
    };

    /** One tick of the hold: only the cells that changed are cleared and drawn again. */
    const holdTick = () => {
      if (!metrics || !cells || width === 0) return;
      const now = performance.now();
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
    };

    const stopHold = () => {
      if (holdTimer) window.clearInterval(holdTimer);
      holdTimer = 0;
    };
    // the shimmer runs only while the logo is on the screen, the tab shows, and motion is welcome
    const syncHold = () => {
      const on = started && mode === "hold" && !reduced && inView && !document.hidden;
      if (on && !holdTimer) holdTimer = window.setInterval(holdTick, HOLD_FRAME_MS);
      else if (!on) stopHold();
    };

    /** The ten glyphs of the ramp, drawn once at the cells' size. */
    const makeAtlas = (m: LogoMetrics): boolean => {
      glyphW = Math.max(1, Math.ceil(m.cw * ratio));
      glyphH = Math.max(1, Math.ceil(m.ch * ratio));
      const sheet = document.createElement("canvas");
      sheet.width = glyphW * RAMP.length;
      sheet.height = glyphH;
      const sctx = sheet.getContext("2d");
      if (!sctx) return false;
      sctx.font = `700 ${(m.fontSize * ratio).toFixed(2)}px "Space Mono", monospace`;
      sctx.textAlign = "center";
      sctx.textBaseline = "middle";
      sctx.fillStyle = CREAM;
      for (let idx = 1; idx < RAMP.length; idx++) sctx.fillText(RAMP.charAt(idx), idx * glyphW + glyphW / 2, glyphH / 2 + 0.5 * ratio);
      atlas = sheet;
      return true;
    };

    /** Size the canvas, read the drawing's coverage and make the cells. False while the logo has no size (the observer tries again when it has one). */
    const layout = (): boolean => {
      if (!image) return false;
      const rect = host.getBoundingClientRect();
      const w = Math.round(rect.width);
      const h = Math.round(rect.height);
      if (w === 0 || h === 0) return false;
      width = w;
      height = h;
      ratio = Math.min(window.devicePixelRatio || 1, 2);
      art.width = Math.round(width * ratio);
      art.height = Math.round(height * ratio);
      metrics = logoMetrics(width, height);
      const pw = metrics.cols * SAMPLE_W;
      const ph = metrics.rows * SAMPLE_H;
      if (pw === 0 || ph === 0) return false;
      const off = document.createElement("canvas");
      off.width = pw;
      off.height = ph;
      const octx = off.getContext("2d", { willReadFrequently: true });
      if (!octx) return false;
      octx.drawImage(image, 0, 0, pw, ph);
      coverage = sampleCoverage(octx.getImageData(0, 0, pw, ph).data, pw, ph, metrics.cols, metrics.rows);
      cells = logoCells(coverage, metrics.cols);
      return makeAtlas(metrics);
    };

    const reveal = (now: number) => {
      frame = 0;
      if (disposed) return;
      if (!revealStart) revealStart = now;
      const t = Math.min(1, (now - revealStart) / REVEAL_MS);
      if (now - lastRevealDraw >= REVEAL_FRAME_MS || t >= 1) {
        lastRevealDraw = now;
        progress = revealEase(t);
        drawReveal();
      }
      if (t < 1) frame = requestAnimationFrame(reveal);
      else {
        mode = "hold";
        drawSettled();
        syncHold();
      }
    };

    const begin = () => {
      started = true;
      host.dataset.drawn = ""; // the solid logo is hidden only now that characters are on the canvas
      if (reduced || played.current) {
        mode = "hold";
        drawSettled();
        syncHold();
        return;
      }
      played.current = true;
      mode = "reveal";
      progress = 0;
      drawReveal();
      frame = requestAnimationFrame(reveal);
    };

    /** Try the drawing once more after a moment if it came out empty; the second time the solid logo simply stays. */
    const retryOnce = () => {
      if (retried || disposed) return;
      retried = true;
      retryTimer = window.setTimeout(() => void load(), RETRY_MS);
    };

    const tryStart = () => {
      if (started || disposed || !image) return;
      let ok = false;
      try {
        ok = layout();
      } catch {
        ok = false; // the browser would not let the picture be read
        retryOnce();
        return;
      }
      if (!ok) return; // no size yet: the observer starts it when there is one
      // hidden only if something was drawn: an empty picture leaves the solid logo
      if (!cells?.idx.some((idx) => idx > 0)) {
        image = null;
        retryOnce();
        return;
      }
      begin();
    };

    const load = async () => {
      await fontsReady();
      if (disposed) return;
      const loaded = await loadDrawing(drawing);
      if (disposed) return;
      if (!loaded) {
        retryOnce();
        return;
      }
      image = loaded;
      tryStart();
    };
    void load();

    // a new size makes new cells; the reveal, if it is still going, carries on from where it is
    let resizeFrame = 0;
    const observer = new ResizeObserver(() => {
      if (resizeFrame) return;
      resizeFrame = requestAnimationFrame(() => {
        resizeFrame = 0;
        if (disposed) return;
        if (!started) {
          tryStart();
          return;
        }
        try {
          if (layout() && mode === "hold") drawSettled();
        } catch {
          // keep what is drawn
        }
      });
    });
    observer.observe(host);
    const seen = typeof IntersectionObserver === "undefined"
      ? null
      : new IntersectionObserver((entries) => {
          inView = entries[entries.length - 1]?.isIntersecting ?? true;
          syncHold();
        });
    seen?.observe(host);
    const onVisibility = () => syncHold();
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      cancelAnimationFrame(resizeFrame);
      window.clearTimeout(retryTimer);
      stopHold();
      observer.disconnect();
      seen?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [arrived, reduced]);

  return (
    <div ref={box} className="work-logo" role="img" aria-label="FragTaco" data-sand-clear="">
      <svg viewBox={VIEW_BOX} aria-hidden="true" focusable="false">
        {NODES}
      </svg>
      <canvas ref={canvas} aria-hidden="true" />
    </div>
  );
}
