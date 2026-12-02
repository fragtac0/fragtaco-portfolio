import { useEffect, useRef, type RefObject } from "react";
import { afterSettled, isPageSettled } from "../../../lib/page-change";
import { whenIdle } from "../../../utils/idle";
import type { LayerKind } from "../layer/layer-state";

/** A box comes "near" this far outside the viewport. */
const NEAR_MARGIN = "240px 0px";
/** The scene's prepare() starts in idle time, at the latest this long after the box comes near. */
const NEAR_IDLE_TIMEOUT_MS = 1200;
/** A page that arrives through a page change has the hero to start first: the scenes wait this long after the change is over. */
const ARRIVAL_QUIET_MS = 1500;

export type NearGate = {
  /** The box of `kind` is near: its callback is scheduled, once per kind. */
  hit(kind: LayerKind): void;
  /** Drops every callback that has not run yet. */
  cancel(): void;
};

/**
 * Fires `onNear` once per kind. `schedule` defers the call (idle time in the page, by hand in the
 * tests) and returns its cancel. A kind that is already scheduled or has fired is ignored.
 */
export function createNearGate(
  schedule: (run: () => void) => () => void,
  onNear: (kind: LayerKind) => void,
): NearGate {
  const fired = new Set<LayerKind>();
  const pending = new Map<LayerKind, () => void>();
  return {
    hit(kind) {
      if (fired.has(kind) || pending.has(kind)) return;
      pending.set(
        kind,
        schedule(() => {
          pending.delete(kind);
          fired.add(kind);
          onNear(kind);
        }),
      );
    },
    cancel() {
      for (const cancel of pending.values()) cancel();
      pending.clear();
    },
  };
}

export type NearTimers = {
  afterSettled: (quietMs: number, fn: () => void) => () => void;
  whenIdle: (cb: () => void, timeoutMs?: number) => () => void;
};

/**
 * How a box's callback is deferred: in idle time (at the latest `NEAR_IDLE_TIMEOUT_MS` later), and for a page that arrived through a
 * page change also only after the change is over and `ARRIVAL_QUIET_MS` have passed. Returns one cancel that stops whichever step is
 * waiting, the idle one too: a callback never runs after its cancel.
 */
export function nearSchedule(timers: NearTimers, arriving: boolean): (run: () => void) => () => void {
  return (run) => {
    if (!arriving) return timers.whenIdle(run, NEAR_IDLE_TIMEOUT_MS);
    let cancelIdle = () => {};
    const cancelQuiet = timers.afterSettled(ARRIVAL_QUIET_MS, () => {
      cancelIdle = timers.whenIdle(run, NEAR_IDLE_TIMEOUT_MS);
    });
    return () => {
      cancelQuiet();
      cancelIdle();
    };
  };
}

/**
 * Each scene starts preparing, once, in idle time, when its box is near: the one warming that happens before a layer is opened. It builds
 * (the shelf's three.js scene, the wall's context and atlas) but draws nothing; the box itself is a flat picture.
 */
export function useNear(
  boxes: ReadonlyArray<readonly [LayerKind, RefObject<HTMLElement>]>,
  onNear: (kind: LayerKind) => void,
) {
  const latest = useRef({ onNear });
  useEffect(() => {
    latest.current = { onNear };
  });

  useEffect(() => {
    // Mounted in the middle of a page change: nothing here is needed yet, and the hero's start comes first.
    const arriving = !isPageSettled();
    const gate = createNearGate(nearSchedule({ afterSettled, whenIdle }, arriving), (kind) => latest.current.onNear(kind));
    const kindOf = new Map<Element, LayerKind>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const kind = kindOf.get(e.target);
          if (kind && e.isIntersecting) gate.hit(kind);
        }
      },
      { rootMargin: NEAR_MARGIN },
    );
    for (const [kind, ref] of boxes) {
      const el = ref.current;
      if (!el) continue;
      kindOf.set(el, kind);
      io.observe(el);
    }
    return () => {
      io.disconnect();
      gate.cancel();
    };
    // the refs are stable and the boxes are fixed for the page's life
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
