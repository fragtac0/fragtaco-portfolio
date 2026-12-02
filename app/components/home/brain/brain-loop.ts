/**
 * The brain's frame loop and what it owes the canvas, apart from the DOM so it is tested with a hand-turned clock. One still picture is
 * drawn when the brain may draw and has none for its size; a loop of frames (at most 30 a second) runs only while a wave is alive and
 * ends on a frame drawn with the wave gone. When the gate shuts (off screen, a hidden tab, a layer over the page, a page change) in the
 * middle of a wave, the wave's last frame is still on the canvas, so the picture is marked stale and is drawn again when the gate opens.
 */

/** At most this many frames a second while a wave is alive. */
export const FRAME_MS = 33;

export type BrainLoopDeps = {
  /** The gate: on screen, tab visible, page settled and no layer over it. */
  allowed: () => boolean;
  /** Makes the canvas ready for drawing (places the brain at its size now); false while it cannot be. Called when a picture is due. */
  ready: () => boolean;
  /** Whether a wave is still alive at `t` (seconds). */
  alive: (t: number) => boolean;
  /** Draws one picture for time `t`. */
  paint: (t: number) => void;
  now: () => number;
  frame: { request: (cb: (ts: number) => void) => number; cancel: (id: number) => void };
  /** Reduced motion: the still picture only, never a loop. */
  reduced: boolean;
};

export type BrainLoop = {
  /** Draws what the gate allows: the still picture if the canvas has none for now, and picks a live wave's loop up. Stops the loop if the gate is shut. */
  apply(): void;
  /** A wave has started: runs the loop if it is not running. */
  kick(): void;
  /** The picture on the canvas is not the one for now (a new size). */
  markStale(): void;
  dispose(): void;
};

export function createBrainLoop(deps: BrainLoopDeps): BrainLoop {
  let stale = true;
  let raf = 0;
  let last = -Infinity;
  let disposed = false;

  const stop = () => {
    if (raf) deps.frame.cancel(raf);
    raf = 0;
  };
  const paint = (t: number) => {
    deps.paint(t);
    stale = false;
  };

  function step(ts: number) {
    raf = 0;
    if (disposed) return;
    if (!deps.allowed()) {
      stale = true; // a wave's frame is on the canvas: the rest picture is owed when the gate opens
      return;
    }
    const t = deps.now();
    const alive = deps.alive(t);
    // the last frame, with no wave left, is the still picture: drawn at once, however soon after the one before
    if (ts - last >= FRAME_MS || !alive) {
      last = ts;
      paint(t);
    }
    if (alive) raf = deps.frame.request(step);
  }

  return {
    apply() {
      if (disposed) return;
      if (!deps.allowed()) {
        if (raf || deps.alive(deps.now())) stale = true;
        stop();
        return;
      }
      if (stale) {
        if (!deps.ready()) return;
        paint(deps.now());
      }
      if (!deps.reduced && !raf && deps.alive(deps.now())) raf = deps.frame.request(step);
    },
    kick() {
      if (disposed || deps.reduced || raf) return;
      raf = deps.frame.request(step);
    },
    markStale() {
      stale = true;
    },
    dispose() {
      disposed = true;
      stop();
    },
  };
}
