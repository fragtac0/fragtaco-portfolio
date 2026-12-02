import type { LayerKind } from "../layer/layer-state";

/** The ids the layer and the deep link find the boxes by (they are the boxes' buttons). */
export const BLOCK_ID: Record<LayerKind, string> = {
  reading: "blkRead",
  watching: "blkWatch",
};
