import type { LayerKind, LayerPhase } from "./layer-state";

/**
 * A layer that is open on a scene that has not drawn this long after it opened gives up on 3D for this opening (a slow scene). The first opening of
 * a scene in a visit is cold: its engine's code, three.js, the context and the atlas are loaded and built now (nothing of the 3D is touched before the
 * visitor shows intent), so it gets 3 s. Every later opening is warm and gets 1.5 s.
 */
export const SCENE_GIVE_UP_MS = 1500;
export const SCENE_GIVE_UP_COLD_MS = 3000;

/** The give-up time for an opening of a scene that has not drawn yet this visit (`cold`) or has. */
export function giveUpMs(cold: boolean): number {
  return cold ? SCENE_GIVE_UP_COLD_MS : SCENE_GIVE_UP_MS;
}

/**
 * Whether the give-up timer should run: the layer is open (the slide is over), its scene has not drawn its first frame yet and it has not
 * already fallen back to the plain grid for good (no WebGL, a failed scene, a lost context).
 */
export function givingUp(o: { phase: LayerPhase; drawn: boolean; plain: boolean }): boolean {
  return o.phase === "open" && !o.drawn && !o.plain;
}

/**
 * Whether `kind`'s layer shows the plain grid because it gave up on 3D (`gaveUp` is the kind that did, or null). A give-up lasts
 * one opening: once the layer is closed it is over, and the next opening tries the scene again. It never marks a scene as failed.
 */
export function isGaveUp(
  gaveUp: LayerKind | null,
  kind: LayerKind,
  layerKind: LayerKind | null,
  phase: LayerPhase,
): boolean {
  return gaveUp === kind && layerKind === kind && phase !== "closed";
}
