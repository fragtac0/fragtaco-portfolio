import { useCallback, useEffect, useMemo, useState } from "react";
import { giveUpMs, givingUp, isGaveUp } from "./layer/give-up";
import type { LayerKind, LayerState } from "./layer/layer-state";

type PerKind<T> = Record<LayerKind, T>;

/**
 * What the layer's scene reports while the layer is up (the scene is made when the layer opens and goes with it, so none runs, or draws,
 * while no layer is open): whether it has drawn its first frame this opening (`drawn`: its DOM shows), whether it can never draw (`plain`
 * for good: no WebGL, a failed scene or a lost context), and whether this opening gave up on it (`gaveUp`: it had not drawn within
 * `giveUpMs` of the layer being open: 3 s for a scene's first opening this visit, which loads its 3D, 1.5 s for a later one; the plain grid then shows
 * until the layer is gone and the next opening tries the scene again). `drawn` and `warm` are what the layer's label reads.
 */
export function useLayerScene(layer: LayerState) {
  const [plainKinds, setPlainKinds] = useState<PerKind<boolean>>({ reading: false, watching: false });
  const [drawn, setDrawn] = useState(false);
  const [gaveUpKind, setGaveUpKind] = useState<LayerKind | null>(null);

  // a scene that has drawn once this visit is warm: its next opening is a warm one
  const [warmKinds, setWarmKinds] = useState<PerKind<boolean>>({ reading: false, watching: false });

  const onDrawn = useCallback((kind: LayerKind) => {
    setDrawn(true);
    setWarmKinds((prev) => (prev[kind] ? prev : { ...prev, [kind]: true }));
  }, []);
  const onPlain = useCallback(
    (kind: LayerKind) => setPlainKinds((prev) => (prev[kind] ? prev : { ...prev, [kind]: true })),
    [],
  );

  const { kind, phase } = layer;
  const plainNow = kind !== null && plainKinds[kind];
  useEffect(() => {
    if (kind === null || !givingUp({ phase, drawn, plain: plainNow })) return;
    const timer = window.setTimeout(() => setGaveUpKind(kind), giveUpMs(!warmKinds[kind]));
    return () => window.clearTimeout(timer);
  }, [kind, phase, drawn, plainNow, warmKinds]);

  // one opening's state lasts until its layer is gone
  if (phase === "closed" && (drawn || gaveUpKind !== null)) {
    setDrawn(false);
    setGaveUpKind(null);
  }

  const gaveUp = useMemo<PerKind<boolean>>(
    () => ({
      reading: isGaveUp(gaveUpKind, "reading", kind, phase),
      watching: isGaveUp(gaveUpKind, "watching", kind, phase),
    }),
    [gaveUpKind, kind, phase],
  );
  const plain = plainNow || (kind !== null && gaveUp[kind]);
  return { drawn, plain, gaveUp, onDrawn, onPlain };
}
