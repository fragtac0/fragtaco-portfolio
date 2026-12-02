import { createContext, useContext } from "react";
import type { LayerKind } from "./layer-state";

/** Registered by the scenes (shelf, wall) so Esc can close an open book or video before the layer. */
export type LayerSceneHooks = {
  isBookOpen?: () => boolean;
  closeBook?: () => void;
  isVideoOpen?: () => boolean;
  closeVideo?: () => void;
};

export type LayerControl = {
  /**
   * `from` is the box the layer opens from (focus goes back to it when the layer is gone). `push: false` opens without a history entry (deep links); `instant` opens with no
   * slide at all (a deep link or a hard load that starts open).
   */
  openLayer: (kind: LayerKind, from: HTMLElement, opts?: { push?: boolean; instant?: boolean }) => void;
  closeLayer: () => void;
  /** A scene registers its hooks while it is mounted (while its layer is up), kept per kind. Returns the function that unregisters them. */
  registerSceneHooks: (kind: LayerKind, hooks: LayerSceneHooks) => () => void;
  /** A scene hides the layer's header while it shows something over it (an open video). */
  setHeaderHidden: (hidden: boolean) => void;
};

/** No default: a component that needs the layer outside HomePage is a bug, not a no-op. */
export const LayerControlContext = createContext<LayerControl | null>(null);

export function useLayerControl(): LayerControl {
  const control = useContext(LayerControlContext);
  if (!control) throw new Error("LayerControl used outside its provider");
  return control;
}
