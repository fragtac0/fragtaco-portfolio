import { useCallback, useEffect, useRef, useState } from "react";
import type { SiteBook, SiteVideo } from "../../types";
import { hasWebGL, hasWebGL2 } from "../../lib/webgl-support";
import type { LayerKind } from "./layer/layer-state";
import type { ShelfEngine } from "./reading/shelf-engine";
import { createPickChannel } from "./watching/pick-channel";
import type { WallEngine } from "./watching/wall-types";

/**
 * The shelf and wall engines, made on intent and not before. Nothing of the 3D (the engine's code, a WebGL context, the wall's atlas of thumbnails,
 * the shelf's three.js scene) is fetched or built until the visitor shows intent on a box (a pointer on it, keyboard focus, a press: brain/intent.ts)
 * or opens a layer (a click, a deep link). `prepare(kind)` then loads that engine's code with a dynamic import, makes the engine (only a canvas), and
 * prepares it (its scene, in idle slices; urgent once its layer waits). It is once per kind, and without the WebGL the scene needs nothing is loaded:
 * its plain grid is shown. The engines live as long as the page and are freed when it goes away; the free is deferred one tick so StrictMode's
 * simulated unmount (cleanup, then the same effect again) does not kill them. Before an engine exists its scene is given `null` and waits.
 * A tile the wall reports as picked reaches the watching scene through the channel.
 */
export function useSceneEngines(books: SiteBook[], videos: SiteVideo[]) {
  const [shelf, setShelf] = useState<ShelfEngine | null>(null);
  const [wall, setWall] = useState<WallEngine | null>(null);
  const [wallPicks] = useState(createPickChannel);
  const asked = useRef<Record<LayerKind, boolean>>({ reading: false, watching: false });
  // the engines made so far, kept for the deferred free (a plain object that outlives renders; not a ref, whose `.current` the lint rule distrusts in a cleanup)
  const [made] = useState<{ shelf: ShelfEngine | null; wall: WallEngine | null }>(() => ({ shelf: null, wall: null }));
  const gone = useRef(false);
  const disposeTimer = useRef<number | null>(null);

  useEffect(() => {
    gone.current = false;
    if (disposeTimer.current !== null) window.clearTimeout(disposeTimer.current);
    disposeTimer.current = null;
    return () => {
      disposeTimer.current = window.setTimeout(() => {
        gone.current = true;
        made.shelf?.dispose();
        made.wall?.dispose();
      }, 0);
    };
  }, [made]);

  /** Loads, makes and prepares the engine of `kind`: once, and only where the scene can draw. */
  const prepare = useCallback(
    (kind: LayerKind) => {
      if (asked.current[kind]) return;
      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (kind === "reading") {
        // without the context the scene needs, its plain grid is shown and nothing is loaded
        if (!hasWebGL2()) return;
        asked.current.reading = true;
        void import("./reading/shelf-engine").then(({ createShelf }) => {
          if (gone.current) return;
          const engine = createShelf(books, { reducedMotion });
          made.shelf = engine;
          setShelf(engine);
          void engine.prepare();
        });
      } else {
        if (!hasWebGL()) return;
        asked.current.watching = true;
        void import("./watching/wall-engine").then(({ createWall }) => {
          if (gone.current) return;
          const engine = createWall(videos, {
            fine: window.matchMedia("(hover: hover) and (pointer: fine)").matches,
            reducedMotion,
            onPick: (index, rect, key) => wallPicks.emit(index, rect, key),
          });
          made.wall = engine;
          setWall(engine);
          void engine.prepare();
        });
      }
    },
    [books, videos, wallPicks, made],
  );

  // A test hook for the audit scripts (set sessionStorage "ft:debug-engines" to "1"): the two engines, once they exist.
  useEffect(() => {
    try {
      if (sessionStorage.getItem("ft:debug-engines") !== "1") return;
    } catch {
      return;
    }
    const w = window as { __ftEngines?: { shelf: ShelfEngine | null; wall: WallEngine | null } };
    w.__ftEngines = { shelf, wall };
    return () => {
      delete w.__ftEngines;
    };
  }, [shelf, wall]);

  return { shelf, wall, wallPicks, prepare };
}
