import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { commitCount } from "../../lib/change-state";
import { awaitCharacterFont, characterFontReady } from "../../lib/character-font";
import { usePageArrived } from "../../lib/use-page-settled";
import { useReducedMotion } from "../../utils/use-reduced-motion";
import { logoNodes } from "./logo-mask";
import { LOGO_VIEW_BOX } from "./logo-raster";
import { HOLD_FRAME_MS, createScene, type LogoScene } from "./logo-scene";

/** How long the canvas takes to appear on a hard load. */
const FADE_MS = 200;
/** A layout effect where there is a document (the server has none to lay out, and React warns if it is asked to run one there). */
const useIsomorphicLayoutEffect = typeof document === "undefined" ? useEffect : useLayoutEffect;

/** The logo's elements, with this page's mask id, made once. */
const NODES = logoNodes();

/** The solid drawing: for a visitor without JavaScript (inside a noscript) and where the characters cannot be had. */
function Solid() {
  return (
    <svg viewBox={LOGO_VIEW_BOX} aria-hidden="true" focusable="false">
      {NODES}
    </svg>
  );
}

/** The canvas appears with a short fade (on a hard load only): the opacity is set to 0 and resolved, then released to 1 with the transition. */
function fadeIn(art: HTMLCanvasElement) {
  art.style.transition = "none";
  art.style.opacity = "0";
  void art.offsetWidth; // the style at 0 is settled before the transition starts
  art.style.transition = `opacity ${FADE_MS}ms ease-out`;
  art.style.opacity = "1";
}

/**
 * The FragTaco logo at the top of the work page, in characters from the first frame the page is visible: each cell is one from the
 * ramp ` .:-=+*#%@` by how much of the logo it covers. There is no solid logo for a visitor with JavaScript and no reveal. The
 * characters are drawn at once, in a layout effect at mount, from the logo's shapes painted straight onto a small canvas
 * (logo-raster.ts: nothing to decode or wait for), so on a client-side arrival the picture of the arriving page already has the whole
 * name. They need Space Mono Bold: if it is loaded they are drawn at once, if not the box (its size reserved) stays empty until it is,
 * and they are never drawn with another face and drawn again (the app asks for the face when it starts, on every page,
 * lib/character-font.ts). If it has not come within 1.5 s the solid logo is shown. On a hard load the canvas fades in over 200 ms.
 * The server renders the empty box at its size, and the solid logo inside a noscript.
 *
 * After arrival a flow of loose characters drifts over the logo while it is on screen (engines/logo-flow.ts, logo-drift.ts): the logo
 * itself never moves, but four small patches, each about one letter across, wander slowly over it, and the cells under a patch
 * dissolve into scattered light characters (about a third of them blank) and reform when it has passed; each patch fades out in
 * turn and returns somewhere else. No more than a quarter of the logo is ever taken, and nothing is drawn outside the logo's own
 * cells. The flow eases in over about a second. The soft band of brightness crosses every nine seconds or so and lifts whatever it
 * passes. One timer, 12 ticks a second, and only the cells that changed are drawn again; it stops while the logo is off screen or
 * the tab is hidden. Under reduced motion there is no flow and no band: one still frame, the whole name. If the canvas cannot be
 * had, the face will not load, the box has no size or nothing came out, the solid logo is shown instead and the box is never left
 * empty for good. A new size draws again at it.
 *
 * The box carries the name for assistive technology; the drawing and the canvas are hidden from it.
 */
export default function LogoArt() {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<LogoScene | null>(null);
  // the solid logo stands in (never the first thing a visitor with JavaScript sees)
  const [solid, setSolid] = useState(false);
  // the flow, the shimmer and the band wait for the page to have arrived
  const arrived = usePageArrived();
  const reduced = useReducedMotion();

  // The characters: drawn in a layout effect, so before the browser's first picture of this page (of an arrival too).
  useIsomorphicLayoutEffect(() => {
    const host = box.current;
    const art = canvas.current;
    if (!host || !art) return;
    const ctx = art.getContext("2d");
    if (!ctx) {
      setSolid(true);
      return;
    }
    const mine = createScene(host, art, ctx, NODES);
    scene.current = mine;

    let disposed = false;
    // on a hard load (no page has committed yet) the first draw fades in; on an arrival by a page change nothing fades
    const fade = commitCount() === 0 && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let drawn = false;
    let fontOk = false;

    const draw = () => {
      if (disposed) return;
      let ok = false;
      try {
        ok = mine.build();
      } catch {
        ok = false; // the browser would not let the picture be read
      }
      if (ok) {
        if (!drawn && fade) fadeIn(art);
        drawn = true;
        setSolid(false);
      } else if (!drawn) {
        setSolid(true);
      }
    };

    const fonts = "fonts" in document ? document.fonts : undefined;
    if (characterFontReady(fonts)) {
      fontOk = true;
      draw();
    } else if (fonts) {
      // the box stays empty until the face is here, for at most FACE_WAIT_MS: then the solid logo stands in (never an empty box for good)
      void awaitCharacterFont(fonts).then((ok) => {
        if (disposed) return;
        if (ok) {
          fontOk = true;
          draw();
        } else setSolid(true); // no face, no characters: never a fallback face
      });
    }

    // a new size draws again at it (the observer's first report, for the size already drawn, changes nothing)
    let frame = 0;
    const observer = new ResizeObserver(() => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (disposed || !fontOk) return;
        if (drawn && Math.round(host.offsetWidth) === mine.width && Math.round(host.offsetHeight) === mine.height) return;
        draw();
      });
    });
    observer.observe(host);

    return () => {
      disposed = true;
      scene.current = null;
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);

  // The flow, the shimmer and the band: after arrival, while the logo is on screen and the tab shows, and motion is welcome.
  useEffect(() => {
    const host = box.current;
    if (!host) return;
    if (reduced) {
      scene.current?.settle(); // a change to reduced motion while the page is open leaves the still frame
      return;
    }
    if (!arrived) return;
    let inView = true;
    let timer = 0;
    const stop = () => {
      if (timer) window.clearInterval(timer);
      timer = 0;
    };
    const sync = () => {
      const on = inView && !document.hidden;
      if (on && !timer) timer = window.setInterval(() => scene.current?.tick(performance.now()), HOLD_FRAME_MS);
      else if (!on) stop();
    };
    const seen =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver((entries) => {
            inView = entries[entries.length - 1]?.isIntersecting ?? true;
            sync();
          });
    seen?.observe(host);
    document.addEventListener("visibilitychange", sync);
    sync();
    return () => {
      stop();
      seen?.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, [arrived, reduced]);

  return (
    <div ref={box} className="work-logo" role="img" aria-label="FragTaco" data-sand-clear="">
      <canvas ref={canvas} aria-hidden="true" />
      {solid ? <Solid /> : null}
      <noscript>
        <Solid />
      </noscript>
    </div>
  );
}
