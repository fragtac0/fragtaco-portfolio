import { describe, expect, it } from "vitest";
import { BRANCHES, GAP_TO_ITEM, MARKER, computeLinks, linkFor, type Rect } from "./brain-branches";

const brain: Rect = { left: 100, top: 50, width: 500, height: 390 };

describe("linkFor", () => {
  it("puts the marker on the brain at its share of the box, on a half pixel", () => {
    const item: Rect = { left: 800, top: 150, width: 100, height: 100 };
    const link = linkFor("watch", brain, item, 0.8, 0.38);
    expect(link.x).toBe(Math.round(100 + 0.8 * 500) + 0.5);
    expect(link.y).toBe(Math.round(50 + 0.38 * 390) + 0.5);
  });

  it("runs a line from just outside the marker to just outside the item's box", () => {
    // an item straight to the right of the marker
    const a = { x: 100 + 0.8 * 500, y: 50 + 0.38 * 390 };
    const item: Rect = { left: 800, top: a.y - 50, width: 100, height: 100 };
    const { line, x, y } = linkFor("watch", brain, item, 0.8, 0.38);
    expect(line).not.toBeNull();
    expect(Math.hypot(line!.x1 - x, line!.y1 - y)).toBeCloseTo(MARKER / 2, 3);
    expect(line!.x2).toBeCloseTo(x + (800 - GAP_TO_ITEM - a.x), 3);
    expect(line!.y2).toBeCloseTo(y, 3);
  });

  it("meets the item's top edge for an item above the marker", () => {
    const item: Rect = { left: 300, top: -200, width: 100, height: 60 };
    const { line, y } = linkFor("rank", brain, item, 0.62, 0.12);
    expect(line).not.toBeNull();
    expect(line!.y2).toBeGreaterThan(item.top + item.height); // it stops short of the item, below its bottom edge
    expect(line!.y2).toBeLessThan(y);
  });

  it("has no line when the marker is already at the item (nothing to join)", () => {
    const item: Rect = { left: 300, top: 100, width: 400, height: 300 };
    expect(linkFor("read", brain, item, 0.5, 0.5).line).toBeNull();
    const apart: Rect = { left: 450, top: 245, width: 0, height: 0 };
    expect(linkFor("read", brain, apart, 0.5, 0.5).line).not.toBeNull();
  });

  it("is never NaN, whatever the item", () => {
    const item: Rect = { left: 350, top: 245, width: 0, height: 0 };
    const link = linkFor("read", brain, item, 0.5, 0.5);
    for (const v of [link.x, link.y, link.line?.x1 ?? 0, link.line?.y2 ?? 0]) expect(Number.isNaN(v)).toBe(false);
  });
});

describe("computeLinks", () => {
  const stage: Rect = { left: 40, top: 20, width: 1200, height: 800 };
  const items = {
    read: { left: 100, top: 300, width: 300, height: 240 },
    watch: { left: 1000, top: 280, width: 300, height: 240 },
    rank: { left: 800, top: 40, width: 200, height: 60 },
    cat: { left: 300, top: 650, width: 200, height: 60 },
    chess: { left: 200, top: 40, width: 200, height: 60 },
    team: { left: 900, top: 650, width: 200, height: 60 },
  };

  it("gives one link for each branch, in the stage's own pixels", () => {
    const links = computeLinks(stage, { left: 440, top: 220, width: 500, height: 390 }, items);
    expect(links.map((l) => l.id)).toEqual(BRANCHES.map((b) => b.id));
    const read = links[0];
    expect(read.x).toBe(Math.round(400 + 0.18 * 500) + 0.5);
    expect(read.y).toBe(Math.round(200 + 0.42 * 390) + 0.5);
  });

  it("leaves out a branch whose item has no box yet", () => {
    const links = computeLinks(stage, { left: 440, top: 220, width: 500, height: 390 }, { read: items.read });
    expect(links.map((l) => l.id)).toEqual(["read"]);
  });

  it("keeps the first four anchors where the mockup had them, and gives the two new facts theirs", () => {
    expect(BRANCHES.slice(0, 4)).toEqual([
      { id: "read", fx: 0.18, fy: 0.42 },
      { id: "watch", fx: 0.8, fy: 0.38 },
      { id: "rank", fx: 0.62, fy: 0.12 },
      { id: "cat", fx: 0.4, fy: 0.71 },
    ]);
    expect(BRANCHES.map((b) => b.id).sort()).toEqual(["cat", "chess", "rank", "read", "team", "watch"]);
  });

  it("keeps every anchor inside the brain's box and no two markers nearer than a marker's width, at the smallest wide brain (380 px)", () => {
    const w = 380;
    const h = (w * 780) / 1000;
    for (const { id, fx, fy } of BRANCHES) {
      expect(fx, id).toBeGreaterThan(0);
      expect(fx, id).toBeLessThan(1);
      expect(fy, id).toBeGreaterThan(0);
      expect(fy, id).toBeLessThan(1);
    }
    for (let i = 0; i < BRANCHES.length; i++) {
      for (let j = i + 1; j < BRANCHES.length; j++) {
        const a = BRANCHES[i];
        const b = BRANCHES[j];
        const apart = Math.hypot((a.fx - b.fx) * w, (a.fy - b.fy) * h);
        expect(apart, `${a.id} and ${b.id}`).toBeGreaterThanOrEqual(MARKER);
      }
    }
  });
});
