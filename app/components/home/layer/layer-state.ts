export type LayerKind = "reading" | "watching";

/** The layer's own URL: /#reading and /#watching. */
export function layerFromHash(hash: string): LayerKind | null {
  if (hash === "#reading") return "reading";
  if (hash === "#watching") return "watching";
  return null;
}

export type LayerPhase = "closed" | "opening" | "open" | "closing";
export type LayerState = { kind: LayerKind | null; phase: LayerPhase };

export type LayerAction =
  | { type: "open"; kind: LayerKind }
  | { type: "opened" }
  | { type: "close" }
  | { type: "closed" };

/** Out-of-order actions return the same state object, so React skips the render. */
export function layerReducer(s: LayerState, a: LayerAction): LayerState {
  switch (a.type) {
    case "open":
      if (s.phase === "closed") return { kind: a.kind, phase: "opening" };
      // a click on the box that is closing turns the slide round from where it is (slide-driver.ts); the other box's click is not heard, so there is never a second layer
      return s.phase === "closing" && s.kind === a.kind ? { kind: a.kind, phase: "opening" } : s;
    case "opened":
      return s.phase === "opening" ? { kind: s.kind, phase: "open" } : s;
    case "close":
      // Close during an opening turns it round from where it is; the kind is kept so the layer can close back into its own box
      return s.phase === "opening" || s.phase === "open" ? { kind: s.kind, phase: "closing" } : s;
    case "closed":
      return s.phase === "closing" ? { kind: null, phase: "closed" } : s;
  }
}

/** What Esc closes: an open video, then an open book, then the layer itself. */
export function escTarget(s: {
  bookOpen: boolean;
  videoOpen: boolean;
  layer: LayerState;
}): "book" | "video" | "layer" | null {
  if (s.layer.phase !== "opening" && s.layer.phase !== "open") return null;
  if (s.videoOpen) return "video";
  if (s.bookOpen) return "book";
  return "layer";
}
