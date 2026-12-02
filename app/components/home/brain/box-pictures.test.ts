import { describe, expect, it } from "vitest";
import type { SiteBook } from "../../../types";
import { SHELF_MAX_H, SHELF_MIN_H, WALL_CELLS, shelfBars, thumbUrl, wallCells } from "./box-pictures";

const book = (id: string, over: Partial<SiteBook> = {}): SiteBook => ({
  id,
  title: `Title of ${id}`,
  author: "A. Writer",
  pages: 300,
  isbn: "9780000000000",
  heightIn: 9,
  aspect: 0.65,
  color: "#7a2b1e",
  style: "plain",
  note: "",
  ...over,
});
const videos = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `v${i}` }));

describe("shelfBars", () => {
  it("is nothing for no books", () => {
    expect(shelfBars([])).toEqual([]);
  });

  it("is one bar for each book, in order, the tallest book at the full height", () => {
    const bars = shelfBars([book("a", { heightIn: 8 }), book("b", { heightIn: 10 }), book("c", { heightIn: 9 })]);
    expect(bars.map((b) => b.id)).toEqual(["a", "b", "c"]);
    expect(bars[1].height).toBe(SHELF_MAX_H);
    expect(bars[0].height).toBeLessThan(bars[2].height);
    expect(bars[2].height).toBeLessThan(SHELF_MAX_H);
  });

  it("never draws a spine shorter than the least", () => {
    const [tiny] = shelfBars([book("a", { heightIn: 4 }), book("b", { heightIn: 16 })]);
    expect(tiny.height).toBe(SHELF_MIN_H);
  });

  it("makes a thicker book a wider bar, and gives every bar some width and a colour", () => {
    const [thin, thick] = shelfBars([book("a", { pages: 90 }), book("b", { pages: 900 })]);
    expect(thick.weight).toBeGreaterThan(thin.weight);
    for (const bar of [thin, thick]) {
      expect(bar.weight).toBeGreaterThanOrEqual(1);
      expect(bar.colour).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });

  it("does not use a book's title anywhere: a very long title cannot widen the box", () => {
    const long = shelfBars([book("a", { title: "x".repeat(5000), author: "y".repeat(5000) })]);
    expect(JSON.stringify(long)).not.toContain("xxxx");
  });
});

describe("wallCells", () => {
  it("is twelve cells, and every third one stays plain", () => {
    const cells = wallCells(videos(109));
    expect(cells).toHaveLength(WALL_CELLS);
    for (const i of [2, 5, 8, 11]) expect(cells[i].kind).toBe("plain");
    expect(cells.filter((c) => c.kind === "thumb")).toHaveLength(8);
  });

  it("spreads its eight thumbnails over the whole list, each different", () => {
    const ids = wallCells(videos(109)).flatMap((c) => (c.kind === "thumb" ? [c.id] : []));
    expect(new Set(ids).size).toBe(8);
    expect(ids[0]).toBe("v0");
    expect(Number(ids[7].slice(1))).toBeGreaterThan(90);
  });

  it("with few videos shows only those, and with none is all plain (the box still opens)", () => {
    expect(wallCells(videos(3)).filter((c) => c.kind === "thumb")).toHaveLength(3);
    expect(wallCells(videos(0)).every((c) => c.kind === "plain")).toBe(true);
    expect(wallCells(videos(0))).toHaveLength(WALL_CELLS);
  });

  it("asks only for small thumbnails", () => {
    expect(thumbUrl("abc")).toBe("https://i.ytimg.com/vi/abc/mqdefault.jpg");
  });
});
