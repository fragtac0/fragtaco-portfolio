import { useEffect, useRef } from "react";
import { usePageArrived } from "../../lib/use-page-settled";
import { useReducedMotion } from "../../utils/use-reduced-motion";
import { CELL, createSandDriver, type SandDriver } from "./sand-driver";
import {
  DRAW_MARGIN,
  canvasScale,
  cellBlocked,
  cellCovered,
  cellOf,
  gridSize,
  grow,
  rowRange,
  stillAreas,
  wanderShare,
  type Box,
} from "./sand-layout";

/** At most this many frames drawn a second, and none when nothing changed. */
const FRAME_MS = 33;
/** The simulation advances this often while something is falling or flashing; with only the wanderer dripping, this often. */
const TICK_MS = 33;
const WANDERER_TICK_MS = 100;
/** The wanderer's place is refreshed this often. */
const WANDER_REFRESH_MS = 90;
/** The pointer's moves are heard this often. */
const POINTER_HEARD_MS = 90;
/** After the width changes, wait this long before making the grid again (a change of height only is made at once). */
const RESIZE_WAIT_MS = 150;
/** The margin round the logo and other `data-sand-clear` boxes where nothing is drawn. */
const CLEAR_MARGIN = 8;

// colours as channel triples: --cream and --accent in app/styles/tokens.css
const CREAM = "253, 252, 230";
const ORANGE = "252, 76, 0";
const ALPHA = { plus: 0.07, circle: 0.1, square: 0.14, hot: 0.5 } as const;

/**
 * The abelian sandpile behind the work page, drawn on one canvas as tall as the page that scrolls with it, so piles stay
 * where they were made. While the pointer moves, grains fall at its cell; when it stops a drip goes on there; with no fine
 * pointer, or after 4 idle seconds, a slow wanderer drips in the visible part of the page. Cells topple, and every 2.5 seconds
 * a few grains fade (sand-driver.ts holds the rules, engines/sandpile.ts the pile). Drawn as 1px hairlines: a plus for one
 * grain, a circle for two, a square for three, cream, and orange for a cell that has just toppled under the pointer.
 *
 * Only the rows on the screen (and a margin) are drawn, and a scroll draws the rows coming in; cells under the page's opaque
 * column are never drawn. The canvas's CSS size is set in pixels from here, so the browser never stretches its picture: a change
 * of the page's height (Show all, the fonts) makes the grid again at once and draws it in the same task.
 *
 * The canvas is client-only: the server renders it empty and the same way, and nothing here runs before hydration. It does not
 * start until the page has arrived (after a page change), draws at most 30 frames a second and none when nothing changed, stops
 * its timer when nothing is alive and while the tab is hidden, and under reduced motion draws one still, sparse picture. Its pixel
 * count is capped (the picture gets coarser on a very tall page, never smaller). Without a 2D context it does nothing, and the
 * page is complete without it. Nothing is drawn inside the boxes marked `data-sand-clear` (the logo).
 */
export default function SandpileCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);
  const arrived = usePageArrived();
  const reduced = useReducedMotion();
  // the pile and its place outlast a change of the reduced-motion setting
  const driver = useRef<SandDriver | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    const page = canvas?.parentElement;
    if (!arrived || !canvas || !page) return;
    const context = canvas.getContext("2d");
    if (!context) return;
    const ctx = context;
    const cv = canvas;
    const host = page;

    let width = 0;
    let height = 0;
    let scale = 1;
    // where the canvas is in the document and where the screen is on it, read when the page is measured or scrolled, never while drawing
    let pageTop = 0;
    let viewTop = 0;
    let viewHeight = window.innerHeight;
    let clearBoxes: Box[] = [];
    let covered: Box[] = [];
    let column = { left: 0, right: 0 };
    let started = false;
    let disposed = false;
    let tickTimer = 0;
    let frame = 0;
    let resizeTimer = 0;
    let lastDraw = -Infinity;
    let lastWander = -Infinity;
    let lastHeard = -Infinity;
    const fine = window.matchMedia("(pointer: fine)");

    /** Where the logo's box (kept clear) and the opaque column (never seen) are, from the canvas's own corner. */
    const measure = () => {
      const origin = cv.getBoundingClientRect();
      pageTop = origin.top + window.scrollY;
      viewHeight = window.innerHeight;
      const rel = (r: DOMRect): Box => ({ l: r.left - origin.left, t: r.top - origin.top, r: r.right - origin.left, b: r.bottom - origin.top });
      clearBoxes = [...document.querySelectorAll("[data-sand-clear]")].map((el) => grow(rel(el.getBoundingClientRect()), CLEAR_MARGIN));
      covered = [];
      column = { left: 0, right: width };
      for (const el of document.querySelectorAll("[data-sand-covered]")) {
        const col = el.querySelector(".work-col")?.getBoundingClientRect();
        if (!col) continue;
        const sec = el.getBoundingClientRect();
        covered.push(rel(new DOMRect(col.left, sec.top, col.width, sec.height)));
        column = { left: col.left - origin.left, right: col.right - origin.left };
      }
    };

    /** Tell the driver which rows the screen shows (after a scroll or a new size). */
    const syncView = () => {
      viewTop = window.scrollY - pageTop;
      const d = driver.current;
      if (!d) return;
      const rows = rowRange(viewTop, viewHeight, 0, d.pile.rows);
      d.setVisible(rows.first, rows.last);
    };

    /** Give the canvas the page's size, in CSS pixels and in canvas pixels, and the pile its grid. False while the page has no size. */
    const resizeTo = (w: number, h: number): boolean => {
      if (w <= 0 || h <= 0) return false;
      const changed = w !== width || h !== height;
      width = w;
      height = h;
      if (changed) {
        // pinned in pixels: the browser never stretches the picture to fit a box that has changed
        cv.style.width = `${w}px`;
        cv.style.height = `${h}px`;
        scale = canvasScale(w, h, window.devicePixelRatio || 1);
        cv.width = Math.max(1, Math.round(w * scale));
        cv.height = Math.max(1, Math.round(h * scale));
        const { cols, rows } = gridSize(w, h);
        if (!driver.current) driver.current = createSandDriver(cols, rows, Math.random);
        else if (driver.current.pile.cols !== cols || driver.current.pile.rows !== rows) driver.current.resize(cols, rows);
      }
      measure();
      syncView();
      return true;
    };

    const draw = (now: number) => {
      const d = driver.current;
      if (!d || width <= 0) return;
      const { cols, rows, grains } = d.pile;
      const band = rowRange(viewTop, viewHeight, DRAW_MARGIN, rows);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.clearRect(0, band.first * CELL, width, (band.last - band.first + 1) * CELL);
      ctx.lineWidth = 1;
      const plus = new Path2D();
      const circle = new Path2D();
      const square = new Path2D();
      const hot = new Path2D();
      const half = CELL / 2;
      for (let cy = band.first; cy <= band.last; cy++) {
        for (let cx = 0; cx < cols; cx++) {
          const i = cy * cols + cx;
          const g = grains[i];
          if (!g || cellCovered(cx, cy, covered) || cellBlocked(cx, cy, clearBoxes)) continue;
          const x = cx * CELL + half + 0.5;
          const y = cy * CELL + half + 0.5;
          const path = d.isHot(i, now) ? hot : g === 1 ? plus : g === 2 ? circle : square;
          if (g === 1) {
            path.moveTo(x - 2.5, y);
            path.lineTo(x + 2.5, y);
            path.moveTo(x, y - 2.5);
            path.lineTo(x, y + 2.5);
          } else if (g === 2) {
            path.moveTo(x + 3, y);
            path.arc(x, y, 3, 0, Math.PI * 2);
          } else {
            path.rect(x - 2.5, y - 2.5, 5, 5);
          }
        }
      }
      ctx.strokeStyle = `rgba(${CREAM}, ${ALPHA.plus})`;
      ctx.stroke(plus);
      ctx.strokeStyle = `rgba(${CREAM}, ${ALPHA.circle})`;
      ctx.stroke(circle);
      ctx.strokeStyle = `rgba(${CREAM}, ${ALPHA.square})`;
      ctx.stroke(square);
      ctx.strokeStyle = `rgba(${ORANGE}, ${ALPHA.hot})`;
      ctx.stroke(hot);
      d.drawn();
    };

    // reduced motion: one sparse, settled picture, made once (in the side gutters of the first screen) and drawn again whenever the canvas is cleared
    const still = () => {
      const d = driver.current;
      if (!d) return;
      if (d.pile.occupied() === 0) d.still(Math.random, stillAreas(column.left, column.right, width, viewHeight, d.pile.cols, d.pile.rows));
      draw(performance.now());
    };

    const schedule = () => {
      if (!frame && !disposed) frame = requestAnimationFrame(paint);
    };
    const paint = (now: number) => {
      frame = 0;
      if (now - lastDraw < FRAME_MS) {
        schedule();
        return;
      }
      lastDraw = now;
      draw(performance.now());
    };

    /** The size now, made and drawn in this task, so the old picture is never shown stretched. */
    const applySize = () => {
      window.clearTimeout(resizeTimer);
      if (disposed || !resizeTo(host.offsetWidth, host.offsetHeight)) return;
      if (reduced) still();
      else draw(performance.now());
    };

    const wanderWanted = (now: number): boolean => !(fine.matches && (driver.current?.pointerBusy(now) ?? false));

    const loop = () => {
      tickTimer = 0;
      const d = driver.current;
      if (disposed || !d || document.hidden) return;
      const now = performance.now();
      // no fine pointer, or an idle one: the wanderer drips in the visible part of the page (the driver keeps it in the visible rows)
      if (now - lastWander >= WANDER_REFRESH_MS && wanderWanted(now)) {
        lastWander = now;
        const share = wanderShare(now);
        const cell = cellOf(share.x * width, viewTop + share.y * viewHeight, d.pile.cols, d.pile.rows);
        d.wander(cell.cx, cell.cy, now);
      }
      d.tick(now);
      if (d.needsDraw(now)) schedule();
      // nothing alive and no wanderer wanted: the timer stops until the next grain
      const busy = d.alive(now);
      if (busy || wanderWanted(now)) tickTimer = window.setTimeout(loop, busy ? TICK_MS : WANDERER_TICK_MS);
    };
    const wake = () => {
      if (!tickTimer && !reduced && !document.hidden && !disposed) tickTimer = window.setTimeout(loop, 0);
    };

    const onMove = (event: PointerEvent) => {
      if (!fine.matches || event.pointerType === "touch") return;
      const d = driver.current;
      const now = performance.now();
      if (!d || now - lastHeard < POINTER_HEARD_MS) return;
      lastHeard = now;
      const cell = cellOf(event.clientX, event.clientY + window.scrollY - pageTop, d.pile.cols, d.pile.rows);
      d.pointer(cell.cx, cell.cy, now);
      schedule();
      wake();
    };
    // a scroll brings new rows into view: they are drawn fresh, through the same frame scheduling
    const onScroll = () => {
      syncView();
      schedule();
    };
    const onVisibility = () => {
      window.clearTimeout(tickTimer);
      tickTimer = 0;
      if (!document.hidden) wake();
    };

    const start = () => {
      if (started || disposed || !resizeTo(host.offsetWidth, host.offsetHeight)) return;
      started = true;
      if (reduced) {
        still(); // no timers
        return;
      }
      document.addEventListener("pointermove", onMove, { passive: true });
      document.addEventListener("visibilitychange", onVisibility);
      wake();
      schedule();
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    // the page's height changes when "Show all" opens, and its width with the window. A change of height alone is made at once; a
    // change of width waits for the resizing to settle. Until the page has a size, the first size starts everything.
    const observer = new ResizeObserver(() => {
      if (!started) {
        start();
        return;
      }
      if (host.offsetWidth !== width) {
        window.clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(applySize, RESIZE_WAIT_MS);
      } else if (host.offsetHeight !== height) applySize();
    });
    observer.observe(host);
    // fonts change the page's height (the text the grid's cells hold) and where the boxes are
    void document.fonts?.ready.then(() => {
      if (!disposed && started) applySize();
    });
    start();

    return () => {
      disposed = true;
      window.clearTimeout(tickTimer);
      cancelAnimationFrame(frame);
      window.clearTimeout(resizeTimer);
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [arrived, reduced]);

  return <canvas ref={ref} className="work-sand" aria-hidden="true" />;
}
