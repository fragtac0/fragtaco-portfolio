import { useEffect, useRef } from "react";
import { usePageArrived } from "../../lib/use-page-settled";
import { LOGO_NODES } from "../home/hero/logo-nodes";
import { RAMP, sampleCoverage } from "./engines/logo-chars";
import {
  REVEAL_MS,
  bandX,
  holdIndex,
  logoCells,
  logoMetrics,
  revealFront,
  revealGlyph,
  type LogoCells,
  type LogoMetrics,
} from "./logo-frame";
import { revealEase } from "./reveal-ease";
import { useReducedMotion } from "../../utils/use-reduced-motion";

/** The logo's own box: its width, and the ratio of its drawing (the home page's logo is the same drawing). */
const VIEW_BOX = "465 227 1228 296";
const DRAWING_WIDTH = 1228;
const DRAWING_HEIGHT = 296;

/** At rest the characters are drawn 12 times a second; the reveal at most 30. */
const HOLD_FRAME_MS = 1000 / 12;
const REVEAL_FRAME_MS = 33;
/** The cell's coverage is read from the drawing at this many pixels a cell. */
const SAMPLE_W = 6;
const SAMPLE_H = 10;
/** The glyphs are Space Mono Bold, which has to be loaded before the first draw. */
const FONT_FACE = '700 16px "Space Mono"';
const CREAM = "#fdfce6"; // --cream in app/styles/tokens.css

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

/** Loads the logo's SVG, as drawn in the page, as a picture the canvas can read; null if it will not load. */
function loadDrawing(svg: SVGSVGElement): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const copy = svg.cloneNode(true) as SVGSVGElement;
    copy.setAttribute("width", String(DRAWING_WIDTH));
    copy.setAttribute("height", String(DRAWING_HEIGHT));
    copy.setAttribute("preserveAspectRatio", "none");
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
  });
}

/**
 * The FragTaco logo at the top of the work page. The server draws it solid (the same drawing as the home page's logo);
 * in the browser, once the fonts are loaded and the page has arrived, a canvas draws it in characters (each cell one
 * from the ramp ` .:-=+*#%@` by how much of it the logo covers) and the solid one is hidden. It is revealed once by a
 * sweep from left to right; after that it holds with a light shimmer and a soft band of brightness that passes now and
 * then. Under reduced motion it is one still frame. If the canvas cannot be had, or the size is nothing, the solid logo stays.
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
    const ctx = cv.getContext("2d");
    if (!ctx) return;

    let disposed = false;
    let ready = false;
    let image: HTMLImageElement | null = null;
    let width = 0;
    let height = 0;
    let ratio = 1;
    let metrics: LogoMetrics | null = null;
    let cells: LogoCells | null = null;
    let coverage: Float32Array | null = null;
    let mode: "reveal" | "hold" = "hold";
    let progress = 0;
    let frame = 0;
    let holdTimer = 0;
    let resizeFrame = 0;
    let inView = true;
    let lastRevealDraw = -Infinity;
    let revealStart = 0;

    const draw = (now: number) => {
      if (!metrics || !cells || !coverage || width === 0) return;
      const { cw, ch, fontSize, cols, rows, ox, oy } = metrics;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.font = `700 ${fontSize.toFixed(2)}px "Space Mono", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = CREAM;
      const step = Math.floor(now / HOLD_FRAME_MS);
      const front = revealFront(progress, width);
      const band = mode === "hold" && !reduced ? bandX(now, width) : -1e9;
      for (let j = 0; j < rows; j++) {
        const y = oy + (j + 0.5) * ch + 0.5;
        for (let i = 0; i < cols; i++) {
          const k = j * cols + i;
          const x = ox + (i + 0.5) * cw;
          let glyph: string;
          let alpha: number;
          if (mode === "reveal") {
            const g = revealGlyph(coverage[k], cells.idx[k], cells.alpha[k], i, j, x, front);
            if (!g) continue;
            glyph = g.ch;
            alpha = g.alpha;
          } else {
            const idx = holdIndex(cells.idx[k], i, j, step, x, band, reduced);
            if (idx === 0) continue;
            glyph = RAMP.charAt(idx);
            alpha = cells.alpha[k];
          }
          ctx.globalAlpha = alpha;
          ctx.fillText(glyph, x, y);
        }
      }
      ctx.globalAlpha = 1;
    };

    const stopHold = () => {
      if (holdTimer) window.clearInterval(holdTimer);
      holdTimer = 0;
    };
    // the shimmer runs only while the logo is on the screen, the tab shows, and motion is welcome
    const syncHold = () => {
      const on = ready && mode === "hold" && !reduced && inView && !document.hidden;
      if (on && !holdTimer) holdTimer = window.setInterval(() => draw(performance.now()), HOLD_FRAME_MS);
      else if (!on) stopHold();
    };

    const layout = () => {
      if (!image) return;
      const rect = root.getBoundingClientRect();
      width = Math.round(rect.width);
      height = Math.round(rect.height);
      if (width === 0 || height === 0) return;
      ratio = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(width * ratio);
      cv.height = Math.round(height * ratio);
      metrics = logoMetrics(width, height);
      const pw = metrics.cols * SAMPLE_W;
      const ph = metrics.rows * SAMPLE_H;
      if (pw === 0 || ph === 0) return;
      const off = document.createElement("canvas");
      off.width = pw;
      off.height = ph;
      const octx = off.getContext("2d", { willReadFrequently: true });
      if (!octx) return;
      octx.drawImage(image, 0, 0, pw, ph);
      coverage = sampleCoverage(octx.getImageData(0, 0, pw, ph).data, pw, ph, metrics.cols, metrics.rows);
      cells = logoCells(coverage, metrics.cols);
    };

    const reveal = (now: number) => {
      frame = 0;
      if (disposed) return;
      if (!revealStart) revealStart = now;
      const t = Math.min(1, (now - revealStart) / REVEAL_MS);
      if (now - lastRevealDraw >= REVEAL_FRAME_MS || t >= 1) {
        lastRevealDraw = now;
        progress = revealEase(t);
        draw(now);
      }
      if (t < 1) frame = requestAnimationFrame(reveal);
      else {
        mode = "hold";
        syncHold();
      }
    };

    const begin = () => {
      if (!cells) return; // no drawing to show: the solid logo stays
      root.dataset.drawn = "";
      if (reduced || played.current) {
        mode = "hold";
        progress = 1;
        draw(performance.now());
        syncHold();
        return;
      }
      played.current = true;
      mode = "reveal";
      progress = 0;
      draw(performance.now());
      frame = requestAnimationFrame(reveal);
    };

    void Promise.all([fontsReady(), loadDrawing(svg)]).then(([, loaded]) => {
      if (disposed || !loaded) return;
      image = loaded;
      try {
        layout();
      } catch {
        return; // the browser would not let the picture be read: the solid logo stays
      }
      ready = true;
      begin();
    });

    // a new size makes new cells; the reveal, if it is still going, carries on from where it is
    const observer = new ResizeObserver(() => {
      if (resizeFrame || !ready) return;
      resizeFrame = requestAnimationFrame(() => {
        resizeFrame = 0;
        try {
          layout();
        } catch {
          return;
        }
        draw(performance.now());
      });
    });
    observer.observe(root);
    const seen = typeof IntersectionObserver === "undefined"
      ? null
      : new IntersectionObserver((entries) => {
          inView = entries[entries.length - 1]?.isIntersecting ?? true;
          syncHold();
        });
    seen?.observe(root);
    const onVisibility = () => syncHold();
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      cancelAnimationFrame(resizeFrame);
      stopHold();
      observer.disconnect();
      seen?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [arrived, reduced]);

  return (
    <div ref={box} className="work-logo" role="img" aria-label="FragTaco" data-sand-clear="">
      <svg viewBox={VIEW_BOX} aria-hidden="true" focusable="false">
        {LOGO_NODES}
      </svg>
      <canvas ref={canvas} aria-hidden="true" />
    </div>
  );
}
