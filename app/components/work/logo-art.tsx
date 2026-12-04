import { useEffect, useLayoutEffect, useRef, useState, type Ref } from "react";
import { commitCount } from "../../lib/change-state";
import { awaitCharacterFont, characterFontReady } from "../../lib/character-font";
import { usePageArrived } from "../../lib/use-page-settled";
import { useReducedMotion } from "../../utils/use-reduced-motion";
import { EDGE_MASK_ID, logoNodes } from "./logo-mask";
import { LOGO_VIEW_BOX } from "./logo-raster";
import { HOLD_FRAME_MS, createScene, type LogoScene } from "./logo-scene";

/** How long the canvas takes to appear on a hard load. */
const FADE_MS = 200;
/** A layout effect where there is a document (the server has none to lay out, and React warns if it is asked to run one there). */
const useIsomorphicLayoutEffect = typeof document === "undefined" ? useEffect : useLayoutEffect;

/** The logo's elements, with this page's mask id, made once. */
const NODES = logoNodes();

/** The edge layer's copy of the logo, with a mask id of its own (the page's solid logo, the loader's and home's are in the document too). */
const EDGE_NODES = logoNodes(EDGE_MASK_ID);
/** The id of the edge layer's filter, unique in the document like the mask ids. */
const EDGE_FILTER_ID = "fragEdgeFx";
/** How far the outline reaches, in the logo's own units (the drawing is 1228 wide): about one CSS pixel at the widths where the layer shows (343 to 528 px: 0.84 to 1.3 px). */
const EDGE_RADIUS = 3;
/** How much of the faint fill the logo keeps in the layer, as the filter's alpha scale. */
const EDGE_FILL_ALPHA = 0.14;
/** Set on the box once the characters are on the canvas (never on the server's empty box, while the face is awaited, or while the solid logo stands in); work.css shows the edge layer by it. */
const DRAWN_ATTR = "data-drawn";

/**
 * The edge layer: the logo's own drawing under the characters, as a faint cream fill with a crisp cream outline just outside the letters, so that on
 * a small screen, where the grid of characters is too coarse to carry the letterforms, the shapes can still be read. work.css shows it only below 1056
 * px, and only once the characters are drawn. The outline is made by a filter on the group, so the cut-outs of the masked group get one too: the
 * letters' alpha is grown (feMorphology), the letters taken out of it, and what is left (a ring) is flooded with the cream (the colour and its strength
 * are CSS, `.edge-flood` in work.css, from the cream token) and laid over the letters' faint fill. Hidden from assistive technology, never focusable.
 */
function Edge({ edgeRef }: { edgeRef: Ref<SVGSVGElement> }) {
  return (
    <svg ref={edgeRef} className="work-logo-edge" viewBox={LOGO_VIEW_BOX} aria-hidden="true" focusable="false">
      <filter id={EDGE_FILTER_ID} x="-5%" y="-10%" width="110%" height="120%" colorInterpolationFilters="sRGB">
        <feMorphology in="SourceAlpha" operator="dilate" radius={EDGE_RADIUS} result="grown" />
        <feComposite in="grown" in2="SourceAlpha" operator="out" result="ring" />
        <feFlood className="edge-flood" result="paint" />
        <feComposite in="paint" in2="ring" operator="in" result="outline" />
        <feColorMatrix in="SourceGraphic" type="matrix" values={`1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 ${EDGE_FILL_ALPHA} 0`} result="fill" />
        <feMerge>
          <feMergeNode in="fill" />
          <feMergeNode in="outline" />
        </feMerge>
      </filter>
      <g filter={`url(#${EDGE_FILTER_ID})`}>{EDGE_NODES}</g>
    </svg>
  );
}

/** The solid drawing: for a visitor without JavaScript (inside a noscript) and where the characters cannot be had. */
function Solid() {
  return (
    <svg viewBox={LOGO_VIEW_BOX} aria-hidden="true" focusable="false">
      {NODES}
    </svg>
  );
}

/** The canvas (and the edge layer with it) appears with a short fade (on a hard load only): the opacity is set to 0 and resolved, then released to 1 with the transition. */
function fadeIn(art: HTMLElement | SVGElement) {
  art.style.transition = "none";
  art.style.opacity = "0";
  void getComputedStyle(art).opacity; // the style at 0 is settled before the transition starts
  art.style.transition = `opacity ${FADE_MS}ms ease-out`;
  art.style.opacity = "1";
}

/**
 * The FragTaco logo at the top of the work page, in characters from the first frame the page is visible: each cell is one from the
 * ramp ` .:-=+*#%@` by how much of the logo it covers. There is no solid logo for a visitor with JavaScript and no reveal. The
 * characters are drawn at once, in a layout effect at mount, from the logo's shapes painted straight onto a small canvas
 * (logo-raster.ts: nothing to decode or wait for), so on a client-side arrival the picture of the arriving page already has them.
 * They need Space Mono Bold: if it is loaded they are drawn at once, if not the box (its size reserved) stays empty until it is, and
 * they are never drawn with another face and drawn again (the app asks for the face when it starts, on every page, lib/character-font.ts). If it has not come within 1.5 s the solid logo is shown.
 * On a hard load the canvas fades in over 200 ms. The server renders the empty box at its size, and the solid logo inside a
 * noscript. After arrival the cells that shimmer, and the columns the soft band of brightness crosses, are drawn again (from a
 * small atlas of the ten glyphs) while the logo is on screen; under reduced motion it is one still frame. If the canvas cannot be
 * had, the face will not load, the box has no size or nothing came out, the solid logo is shown instead and the box is never left
 * empty for good. A new size draws the characters again at it.
 *
 * The box carries the name for assistive technology; the drawing and the canvas are hidden from it.
 */
export default function LogoArt() {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const edge = useRef<SVGSVGElement>(null);
  const scene = useRef<LogoScene | null>(null);
  // the solid logo stands in (never the first thing a visitor with JavaScript sees)
  const [solid, setSolid] = useState(false);
  // the shimmer and the band wait for the page to have arrived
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
        if (!drawn && fade) {
          fadeIn(art);
          if (edge.current) fadeIn(edge.current);
        }
        drawn = true;
        host.setAttribute(DRAWN_ATTR, "");
        setSolid(false);
      } else if (!drawn) {
        host.removeAttribute(DRAWN_ATTR);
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
      host.removeAttribute(DRAWN_ATTR);
      scene.current = null;
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);

  // The shimmer and the band: after arrival, while the logo is on screen and the tab shows, and motion is welcome.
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
      <Edge edgeRef={edge} />
      <canvas ref={canvas} aria-hidden="true" />
      {solid ? <Solid /> : null}
      <noscript>
        <Solid />
      </noscript>
    </div>
  );
}
