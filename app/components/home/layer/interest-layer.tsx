import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { inertProps } from "../../../utils/inert";
import CloseButton from "../../close-button";
import "./layer.css";
import type { LayerKind, LayerState } from "./layer-state";
import { createSlideDriver, type SlideDriver } from "./slide-driver";

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

type InterestLayerProps = {
  state: LayerState;
  /** The box the layer opened from: focus goes back to it when the layer is gone. */
  from: HTMLElement | null;
  /** Opened with no slide at all (a deep link or a hard load that starts open). */
  instant: boolean;
  title: string;
  meta: string;
  /** A scene is showing something over the header (an open video): fade it out and make it inert. */
  headerHidden?: boolean;
  /** The scene has drawn its first frame, or is the plain grid: its DOM shows (layer.css `.layer-scene`). */
  shown: boolean;
  /** The scene is the plain grid: no WebGL, a failed scene, or one that did not draw in time. */
  plain: boolean;
  /** Puts away an open video of this kind (a close that does not come from Esc). */
  closeDetail: (kind: LayerKind) => void;
  onClose: () => void;
  /** Dispatched when the slide has brought the layer into the window, and when it has taken it down again. */
  onOpened: () => void;
  onClosed: () => void;
  /** The scene: the shelf or the wall. It is made when the layer opens and goes with it, so it draws only while the layer is open. */
  children: ReactNode;
};

/**
 * The layer the shelf and the wall open into: the chrome (heading, count, Close), the dark scrim laid over the home page, and the
 * stage the scene is drawn on. It covers the window and slides up from below (layer/slide-driver.ts); this component starts the slide,
 * turns it round (Close during an opening, a click on the box during a closing) and keeps focus and the Tab key where they belong. It
 * mounts when a box is clicked and goes when it has slid back down, with its scene.
 */
export default function InterestLayer({
  state,
  from,
  instant,
  title,
  meta,
  headerHidden = false,
  shown,
  plain,
  closeDetail,
  onClose,
  onOpened,
  onClosed,
  children,
}: InterestLayerProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLElement>(null);
  const driverRef = useRef<SlideDriver | null>(null);
  const { kind, phase } = state;
  const live = phase === "opening" || phase === "open" || phase === "closing";

  // Everything the slide calls back is read at fire time, so the effects below restart only on a phase change.
  const latest = useRef({ from, kind, instant, onOpened, onClosed, closeDetail });
  useLayoutEffect(() => {
    latest.current = { from, kind, instant, onOpened, onClosed, closeDetail };
  });

  // opening: up into the window (a fresh slide, or a closing turned round); closing: back down
  useLayoutEffect(() => {
    const root = rootRef.current;
    const scrim = scrimRef.current;
    if ((phase !== "opening" && phase !== "closing") || !root || !scrim) return;
    let driver = driverRef.current;
    const fresh = !driver;
    if (!driver) {
      driver = driverRef.current = createSlideDriver({
        layer: root,
        scrim,
        reduced: reducedMotion(),
        done: (to) => {
          if (to === 0) {
            latest.current.onOpened();
            return;
          }
          // it is down: focus goes back to the box that opened it, then the layer goes
          latest.current.from?.focus({ preventScroll: true });
          latest.current.onClosed();
        },
      });
    }
    if (phase === "closing" && latest.current.kind) latest.current.closeDetail(latest.current.kind); // an open video is put away as the closing begins
    driver.go(phase === "opening" ? 0 : 1, fresh && phase === "opening" && latest.current.instant);
    // the elements are fixed for the layer's life; everything else is read through `latest`
  }, [phase]);
  // a new layer takes focus at once: the Close button, so Esc and Tab work from the first frame of the slide
  useLayoutEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
  }, []);
  useEffect(
    () => () => {
      driverRef.current?.dispose();
      driverRef.current = null;
    },
    [],
  );

  // keep Tab inside the layer while it is up or moving
  useEffect(() => {
    if (!live) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const root = rootRef.current;
      if (!root) return;
      const items = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (el) =>
          el.tabIndex >= 0 &&
          !el.closest("[inert]") &&
          getComputedStyle(el).visibility !== "hidden" &&
          (el.offsetParent !== null || el === document.activeElement),
      );
      if (items.length === 0) {
        e.preventDefault();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (!active || !root.contains(active)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus({ preventScroll: true });
      } else if (e.shiftKey && active === first) {
        e.preventDefault();
        last.focus({ preventScroll: true });
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus({ preventScroll: true });
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [live]);

  if (phase === "closed" || kind === null) return null;

  return (
    <>
      <div ref={scrimRef} className="home-layer-scrim" aria-hidden="true" />
      <div
        ref={rootRef}
        className="home-layer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="home-layer-title"
      >
        <div
          className="layer-scene"
          data-kind={kind}
          data-drawn={shown ? "" : undefined}
          data-plain={plain ? "" : undefined}
        >
          <div className="tex" />
          {children}
        </div>
        {/* until the scene has drawn (a cold opening loads its 3D first) the layer shows a quiet line, after a short beat so a quick scene never flashes it */}
        {!shown && (
          <p className="layer-wait" role="status">
            {kind === "watching" ? "Opening the wall" : "Opening the shelf"}
          </p>
        )}
        <header
          className={`xp-head${kind === "watching" ? " xp-head--wall" : ""}${
            headerHidden ? " hidden" : ""
          }`}
          {...inertProps(headerHidden)}
        >
          <div className="xp-titles">
            <h2 className="display" id="home-layer-title">
              {title}
            </h2>
            <span className="xp-meta">{meta}</span>
          </div>
          <CloseButton ref={closeRef} label="Close" onClick={onClose} />
        </header>
      </div>
    </>
  );
}
