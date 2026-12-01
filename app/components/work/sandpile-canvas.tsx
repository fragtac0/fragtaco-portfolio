import { useEffect, useRef } from "react";
import { usePageArrived } from "../../lib/use-page-settled";
import { CELL, createSandDriver, type SandDriver } from "./sand-driver";
import { canvasScale, cellBlocked, cellOf, gridSize, grow, wanderShare, type Box } from "./sand-layout";
import { useReducedMotion } from "../../utils/use-reduced-motion";

/** At most this many frames drawn a second, and none when nothing changed. */
const FRAME_MS = 33;
/** The simulation advances this often (a drawn frame topples at most 300 cells). */
const TICK_MS = 33;
/** The wanderer's place is refreshed this often. */
const WANDER_REFRESH_MS = 90;
/** The pointer's moves are heard this often. */
const POINTER_HEARD_MS = 90;
/** Wait this long after the size settles before making the grid again. */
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
 * The canvas is client-only: the server renders it empty and the same way, and nothing here runs before hydration. It stops
 * while the tab is hidden, does not start until the page has arrived (after a page change), draws at most 30 frames a second and
 * none when nothing changed, and under reduced motion draws one still, sparse picture. Its pixel count is capped (the picture
 * gets coarser on a very tall page, never smaller). Without a 2D context it does nothing, and the page is complete without it.
 * Nothing is drawn inside the boxes marked `data-sand-clear` (the logo), and the page's opaque cells hide the rest.
 */
export default function SandpileCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);
  const arrived = usePageArrived();
  const reduced = useReducedMotion();
  // the pile and its place outlast a change of the reduced-motion setting
  const driver = useRef<SandDriver | null>(null);

  useEffect(() => {
    const cv = ref.current;
    if (!arrived || !cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const canvas = cv;
    const context = ctx;

    let width = 0;
    let height = 0;
    let scale = 1;
    let boxes: Box[] = [];
    let tickTimer = 0;
    let frame = 0;
    let resizeTimer = 0;
    let disposed = false;
    let lastDraw = -Infinity;
    let lastWander = -Infinity;
    let lastHeard = -Infinity;
    const fine = window.matchMedia("(pointer: fine)");

    /** Where the boxes the sand keeps clear of are, from the canvas's own corner. */
    const measureBoxes = () => {
      const origin = canvas.getBoundingClientRect();
      boxes = [...document.querySelectorAll("[data-sand-clear]")].map((el) => {
        const r = el.getBoundingClientRect();
        return grow({ l: r.left - origin.left, t: r.top - origin.top, r: r.right - origin.left, b: r.bottom - origin.top }, CLEAR_MARGIN);
      });
    };

    /** The page-tall canvas's size, in cells and pixels; the pile is kept across a new size. False when there is no size yet. */
    const size = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return false;
      const changed = rect.width !== width || rect.height !== height;
      width = rect.width;
      height = rect.height;
      if (changed) {
        scale = canvasScale(width, height, window.devicePixelRatio || 1);
        canvas.width = Math.max(1, Math.round(width * scale));
        canvas.height = Math.max(1, Math.round(height * scale));
        const { cols, rows } = gridSize(width, height);
        if (!driver.current) driver.current = createSandDriver(cols, rows, Math.random);
        else if (driver.current.pile.cols !== cols || driver.current.pile.rows !== rows) driver.current.resize(cols, rows);
      }
      measureBoxes();
      return true;
    };

    const draw = (now: number) => {
      const d = driver.current;
      if (!d || width <= 0) return;
      const { cols, rows, grains } = d.pile;
      context.setTransform(scale, 0, 0, scale, 0, 0);
      context.clearRect(0, 0, width, height);
      context.lineWidth = 1;
      const plus = new Path2D();
      const circle = new Path2D();
      const square = new Path2D();
      const hot = new Path2D();
      const half = CELL / 2;
      for (let cy = 0; cy < rows; cy++) {
        for (let cx = 0; cx < cols; cx++) {
          const i = cy * cols + cx;
          const g = grains[i];
          if (!g || cellBlocked(cx, cy, boxes)) continue;
          const x = cx * CELL + half + 0.5;
          const y = cy * CELL + half + 0.5;
          const orange = d.isHot(i, now);
          const path = orange ? hot : g === 1 ? plus : g === 2 ? circle : square;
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
      context.strokeStyle = `rgba(${CREAM}, ${ALPHA.plus})`;
      context.stroke(plus);
      context.strokeStyle = `rgba(${CREAM}, ${ALPHA.circle})`;
      context.stroke(circle);
      context.strokeStyle = `rgba(${CREAM}, ${ALPHA.square})`;
      context.stroke(square);
      context.strokeStyle = `rgba(${ORANGE}, ${ALPHA.hot})`;
      context.stroke(hot);
      d.drawn();
    };

    // reduced motion: one sparse, settled picture, made once and drawn again whenever the canvas is cleared
    const still = () => {
      const d = driver.current;
      if (!d) return;
      if (d.pile.occupied() === 0) d.still(Math.random);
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

    /** The pointer's place in the page, from the canvas's own corner, so scrolling cannot misplace it. */
    const cellAtPoint = (clientX: number, clientY: number) => {
      const d = driver.current;
      if (!d) return null;
      const origin = canvas.getBoundingClientRect();
      return cellOf(clientX - origin.left, clientY - origin.top, d.pile.cols, d.pile.rows);
    };

    const tick = () => {
      const d = driver.current;
      if (!d || document.hidden) return;
      const now = performance.now();
      // no fine pointer, or an idle one: the wanderer drips in the visible part of the page
      if (now - lastWander >= WANDER_REFRESH_MS && !(fine.matches && d.pointerBusy(now))) {
        lastWander = now;
        const share = wanderShare(now);
        const origin = canvas.getBoundingClientRect();
        const cell = cellOf(share.x * width, share.y * window.innerHeight - origin.top, d.pile.cols, d.pile.rows);
        d.wander(cell.cx, cell.cy, now);
      }
      d.tick(now);
      if (d.needsDraw(now)) schedule();
    };

    const onMove = (event: PointerEvent) => {
      if (!fine.matches || event.pointerType === "touch") return;
      const now = performance.now();
      if (now - lastHeard < POINTER_HEARD_MS) return;
      lastHeard = now;
      const cell = cellAtPoint(event.clientX, event.clientY);
      if (!cell) return;
      driver.current?.pointer(cell.cx, cell.cy, now);
      schedule();
    };

    const startTimer = () => {
      if (reduced || tickTimer || document.hidden) return;
      tickTimer = window.setInterval(tick, TICK_MS);
      schedule();
    };
    const stopTimer = () => {
      window.clearInterval(tickTimer);
      tickTimer = 0;
    };
    const onVisibility = () => {
      if (document.hidden) stopTimer();
      else startTimer();
    };

    // the page's height changes when "Show all" opens, and its width with the window: make the grid again, keeping the grains
    const observer = new ResizeObserver(() => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        if (!size()) return;
        if (reduced) still();
        else schedule();
      }, RESIZE_WAIT_MS);
    });
    // fonts change the page's height (the text the grid's cells hold), so the boxes are measured again once they are in
    void document.fonts?.ready.then(() => {
      if (disposed || !size()) return;
      if (reduced) still();
      else schedule();
    });

    if (!size()) return;
    observer.observe(canvas);
    if (reduced) {
      still(); // no timers
    } else {
      document.addEventListener("pointermove", onMove, { passive: true });
      document.addEventListener("visibilitychange", onVisibility);
      startTimer();
    }

    return () => {
      disposed = true;
      stopTimer();
      cancelAnimationFrame(frame);
      window.clearTimeout(resizeTimer);
      observer.disconnect();
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [arrived, reduced]);

  return <canvas ref={ref} className="work-sand" aria-hidden="true" />;
}
