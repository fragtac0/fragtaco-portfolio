/**
 * The six branches off the brain, and the thin lines that tie each one to its place on it (the mockup's `layout`). Where a
 * branch sits in the section is the stylesheet's (`.n-read` and the others); where its line leaves the brain is here, as a share of
 * the brain's box. Pure: every rectangle is handed in, in the section's own pixels.
 */

export type BranchId = "read" | "watch" | "rank" | "chess" | "cat" | "team";

/**
 * Where each branch's line leaves the brain, as shares of the brain's width and height. The first four are the mockup's. `chess` and `team` are
 * the two facts added later: each sits on the brain's drawn shape on the side that faces its item (chess on the upper left of the dome, team on the lower
 * right, above and clear of the stem that hangs at about 0.57 to 0.64 across). Tune them here.
 */
export const BRANCHES: readonly { id: BranchId; fx: number; fy: number }[] = [
  { id: "read", fx: 0.18, fy: 0.42 },
  { id: "watch", fx: 0.8, fy: 0.38 },
  { id: "rank", fx: 0.62, fy: 0.12 },
  { id: "cat", fx: 0.4, fy: 0.71 },
  { id: "chess", fx: 0.34, fy: 0.14 },
  { id: "team", fx: 0.68, fy: 0.65 },
];

export type Rect = { left: number; top: number; width: number; height: number };

/** A branch's marker (a small square with a plus, centred at `x`, `y`) and its line (null when the marker is already inside the item's box). */
export type Link = {
  id: BranchId;
  x: number;
  y: number;
  line: { x1: number; y1: number; x2: number; y2: number } | null;
};

/** The marker is a square this many pixels on a side, and the line starts just outside it. */
export const MARKER = 22;
const GAP_FROM_MARKER = 11;
/** The line stops this far short of the item's box. */
export const GAP_TO_ITEM = 10;

/**
 * The link for one branch: the marker on the brain at (`fx`, `fy`) of `brain`, and the line from it toward the middle of `item`
 * that stops `GAP_TO_ITEM` outside the item's box. The marker sits on a half pixel so its hairline is crisp.
 */
export function linkFor(id: BranchId, brain: Rect, item: Rect, fx: number, fy: number): Link {
  const ax = brain.left + fx * brain.width;
  const ay = brain.top + fy * brain.height;
  const L = item.left - GAP_TO_ITEM;
  const R = item.left + item.width + GAP_TO_ITEM;
  const T = item.top - GAP_TO_ITEM;
  const B = item.top + item.height + GAP_TO_ITEM;
  const dx = (L + R) / 2 - ax;
  const dy = (T + B) / 2 - ay;
  const x = Math.round(ax) + 0.5;
  const y = Math.round(ay) + 0.5;
  const far = Math.max(Math.abs(dx), Math.abs(dy));
  if (far === 0) return { id, x, y, line: null };
  // the ray from the marker toward the item's middle, and where it first meets the padded box (the slab method)
  const slab = (lo: number, hi: number, from: number, d: number): [number, number] =>
    d === 0 ? (from > lo && from < hi ? [-Infinity, Infinity] : [Infinity, -Infinity]) : [Math.min((lo - from) / d, (hi - from) / d), Math.max((lo - from) / d, (hi - from) / d)];
  const [x0, x1] = slab(L, R, ax, dx);
  const [y0, y1] = slab(T, B, ay, dy);
  const enter = Math.max(x0, y0);
  const leave = Math.min(x1, y1);
  const start = GAP_FROM_MARKER / far;
  if (!(enter <= leave) || enter <= start) return { id, x, y, line: null };
  return {
    id,
    x,
    y,
    line: { x1: x + dx * start, y1: y + dy * start, x2: x + dx * enter, y2: y + dy * enter },
  };
}

/**
 * Every branch's link in the wide layout. All rectangles are in the window's pixels (a `getBoundingClientRect`); the links come out in
 * the stage's own pixels. A branch whose item has no rectangle yet is left out. The column layout has no links at all (`isColumn`).
 */
export function computeLinks(stage: Rect, brain: Rect, items: Partial<Record<BranchId, Rect>>): Link[] {
  const rel = (r: Rect): Rect => ({ left: r.left - stage.left, top: r.top - stage.top, width: r.width, height: r.height });
  const b = rel(brain);
  const out: Link[] = [];
  for (const { id, fx, fy } of BRANCHES) {
    const item = items[id];
    if (item) out.push(linkFor(id, b, rel(item), fx, fy));
  }
  return out;
}
