import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { WorkVideo } from "../../types";
import {
  EDGE_PAD,
  INNER_PAD,
  LONG_COLUMNS,
  SHORT_COLUMNS,
  canShowAll,
  cellEdges,
  clientTag,
  commentText,
  designationSentence,
  fillerCount,
  gridTracks,
  trackExtras,
  remaining,
  showAllLabel,
  viewsLabel,
} from "./work-grid";
import { featuredLong, featuredShort, orderByViews } from "./work-select";

const video = (id: string, views?: number, featured?: boolean): WorkVideo => ({
  id,
  title: `Title ${id}`,
  for: "Channel",
  year: 2026,
  url: `https://www.youtube.com/watch?v=${id}`,
  source: "youtube",
  ...(views === undefined ? {} : { views }),
  ...(featured === undefined ? {} : { featured }),
});

describe("viewsLabel", () => {
  it("writes a count in short form", () => {
    expect(viewsLabel(798609)).toBe("798.6K views");
    expect(viewsLabel(2090925)).toBe("2.1M views");
    expect(viewsLabel(949)).toBe("949 views");
    expect(viewsLabel(0)).toBe("0 views");
  });
  it("says one view in the singular", () => {
    expect(viewsLabel(1)).toBe("1 view");
  });
  it("gives nothing for a video that has no count, so the page shows no views line", () => {
    expect(viewsLabel(undefined)).toBeNull();
    expect(viewsLabel(Number.NaN)).toBeNull();
    expect(viewsLabel(-5)).toBeNull();
  });
});

describe("the words of a grid", () => {
  it("writes the comment row and the button", () => {
    expect(commentText("Long form", 8, 21)).toBe("Long form, 8 of 21");
    expect(commentText("Long form", 21, 21)).toBe("Long form, 21 of 21");
    expect(showAllLabel(false, 21)).toBe("Show all 21");
    expect(showAllLabel(true, 21)).toBe("Show fewer");
  });
  it("has no em or en dash", () => {
    const all = [commentText("Short form", 18, 35), showAllLabel(false, 35), showAllLabel(true, 35), designationSentence(["A", "B"])];
    for (const text of all) expect(text).not.toMatch(/[–—]/);
  });
});

describe("canShowAll", () => {
  it("is true only when there is more than the first view shows", () => {
    expect(canShowAll(21, 8)).toBe(true);
    expect(canShowAll(8, 8)).toBe(false);
    expect(canShowAll(3, 3)).toBe(false);
    expect(canShowAll(0, 0)).toBe(false);
  });
});

describe("what the featured grids show when the data is thin", () => {
  it("treats a missing view count as 0, in the featured pick and in the rest", () => {
    const list = [video("a"), video("b", 50), video("c", 10), video("d")];
    expect(featuredLong(list, 2).map((v) => v.id)).toEqual(["b", "c"]);
    expect(orderByViews(list).map((v) => v.id)).toEqual(["b", "c", "a", "d"]);
  });
  it("shows every long video and no button when there are fewer than 8", () => {
    const list = [video("a", 3), video("b", 9), video("c", 1)];
    const shown = featuredLong(list);
    expect(shown).toHaveLength(3);
    expect(canShowAll(list.length, shown.length)).toBe(false);
    expect(remaining(orderByViews(list), shown)).toEqual([]);
  });
  it("shows every short and no button when there are fewer than 18", () => {
    const list = Array.from({ length: 5 }, (_, i) => video(`s${i}`));
    const shown = featuredShort(list);
    expect(shown).toHaveLength(5);
    expect(canShowAll(list.length, shown.length)).toBe(false);
  });
  it("has the button once there is more, and the rest follow by views", () => {
    const list = Array.from({ length: 21 }, (_, i) => video(`v${i}`, i * 10));
    const shown = featuredLong(list);
    expect(shown).toHaveLength(8);
    expect(canShowAll(list.length, shown.length)).toBe(true);
    const rest = remaining(orderByViews(list), shown);
    expect(rest).toHaveLength(13);
    expect(rest[0].id).toBe("v12");
    expect(rest.map((v) => v.views)).toEqual([...rest.map((v) => v.views)].sort((a, b) => (b ?? 0) - (a ?? 0)));
  });
  it("keeps marked videos first, then the rest by views", () => {
    const list = [video("a", 1), video("b", 100), video("c", 50, true), video("d", 2, true)];
    const shown = featuredLong(list);
    expect(shown.map((v) => v.id)).toEqual(["c", "d"]);
    expect(remaining(orderByViews(list), shown).map((v) => v.id)).toEqual(["b", "a"]);
  });
});

describe("remaining", () => {
  it("drops what is shown, by id, and keeps the order", () => {
    const all = [video("a"), video("b"), video("c")];
    expect(remaining(all, [all[1]]).map((v) => v.id)).toEqual(["a", "c"]);
    expect(remaining(all, [])).toHaveLength(3);
  });
});

describe("fillerCount", () => {
  it("is 0 when the rows end square", () => {
    // the reel covers 4 cells; 8 videos make 12 cells: three rows of 4, four of 3
    expect(fillerCount(8, 4, true)).toBe(0);
    expect(fillerCount(8, 3, true)).toBe(0);
  });
  it("completes the last row", () => {
    expect(fillerCount(9, 4, true)).toBe(3);
    expect(fillerCount(9, 3, true)).toBe(2);
    expect(fillerCount(21, 4, true)).toBe(3);
    expect(fillerCount(18, 9, false)).toBe(0);
    expect(fillerCount(35, 9, false)).toBe(1);
    expect(fillerCount(35, 6, false)).toBe(1);
    expect(fillerCount(35, 4, false)).toBe(1);
  });
  it("counts the reel as a whole row on two columns", () => {
    expect(fillerCount(8, 2, true)).toBe(0);
    expect(fillerCount(9, 2, true)).toBe(1);
    expect(fillerCount(0, 2, true)).toBe(0);
  });
  it("fills the cells beside the reel's two rows when there are few videos, on four columns", () => {
    expect(fillerCount(0, 4, true)).toBe(4);
    expect(fillerCount(1, 4, true)).toBe(3);
    expect(fillerCount(2, 4, true)).toBe(2);
    expect(fillerCount(3, 4, true)).toBe(1);
    expect(fillerCount(4, 4, true)).toBe(0);
    expect(fillerCount(5, 4, true)).toBe(3);
  });
  it("does the same on three columns", () => {
    expect(fillerCount(0, 3, true)).toBe(2);
    expect(fillerCount(1, 3, true)).toBe(1);
    expect(fillerCount(2, 3, true)).toBe(0);
    expect(fillerCount(3, 3, true)).toBe(2);
  });
  it("leaves a short list with no reel to finish its one row", () => {
    expect(fillerCount(3, 4, false)).toBe(1);
    expect(fillerCount(0, 9, false)).toBe(0);
  });
  it("always leaves every row full, counting the reel's cells and the two rows it needs", () => {
    for (const columns of [2, 3, 4, 6, 9]) {
      for (let items = 0; items < 40; items++) {
        for (const reel of [true, false]) {
          const n = fillerCount(items, columns, reel);
          const reelCells = reel ? (columns >= 3 ? 4 : columns) : 0;
          const used = items + reelCells + n;
          expect(n).toBeGreaterThanOrEqual(0);
          expect(used % columns).toBe(0);
          if (reel && columns >= 3) expect(used / columns).toBeGreaterThanOrEqual(2);
        }
      }
    }
    expect(fillerCount(5, 0, false)).toBe(0);
  });
});

describe("designationSentence", () => {
  it("lists every designation for a screen reader", () => {
    expect(designationSentence(["Video Editor", "Social Media Manager", "Creator"])).toBe(
      "Hey I am Aditya: a video editor, social media manager and creator.",
    );
  });
  it("handles one and none", () => {
    expect(designationSentence(["Video Editor"])).toBe("Hey I am Aditya: a video editor.");
    expect(designationSentence([])).toBe("Hey I am Aditya.");
  });
});

describe("cellEdges", () => {
  it("marks the cells that touch the column's sides on four columns beside the reel", () => {
    // the reel (columns 1 and 2, rows 1 and 2), then two videos beside it, two more under them, then full rows
    expect(cellEdges(10, 4, true)).toEqual(["l", "", "r", "", "r", "l", "", "", "r", "l"]);
  });
  it("does the same on three columns", () => {
    // reel, one beside it in each of its rows, then full rows
    expect(cellEdges(8, 3, true)).toEqual(["l", "r", "r", "l", "", "r", "l", ""]);
  });
  it("gives the reel both sides when it takes a whole row (two columns)", () => {
    expect(cellEdges(5, 2, true)).toEqual(["l r", "l", "r", "l", "r"]);
  });
  it("marks a grid with no reel row by row", () => {
    expect(cellEdges(6, 4, false)).toEqual(["l", "", "", "r", "l", ""]);
    expect(cellEdges(3, 1, false)).toEqual(["l r", "l r", "l r"]);
  });
  it("ends on the column's right side once the empty cells have finished the last row", () => {
    for (const columns of [2, 3, 4, 6, 9]) {
      for (const reel of [true, false]) {
        for (let items = 0; items < 30; items++) {
          const n = items + fillerCount(items, columns, reel) + (reel ? 1 : 0);
          if (n === 0) continue;
          const edges = cellEdges(n, columns, reel);
          expect(edges[edges.length - 1]).toContain("r");
        }
      }
    }
  });
  it("is empty for no columns or no cells", () => {
    expect(cellEdges(5, 0, false)).toEqual([]);
    expect(cellEdges(0, 4, true)).toEqual([]);
  });
});

describe("clientTag", () => {
  it("is a link, named as opening in a new tab, when the client has an address", () => {
    expect(clientTag({ name: "Frido", url: "https://www.instagram.com/myfrido/" })).toEqual({
      href: "https://www.instagram.com/myfrido/",
      label: "Frido, opens in a new tab",
    });
  });
  it("is plain text, with no link and no label of its own, when it has none", () => {
    expect(clientTag({ name: "ishtum" })).toEqual({ href: null, label: null });
    expect(clientTag({ name: "ishtum", url: "" })).toEqual({ href: null, label: null });
  });
});

describe("the tracks of a grid", () => {
  const widthOf = (column: number, columns: number, total: number) => (total - 20) / columns + trackExtras(columns)[column];
  const padOf = (column: number, columns: number) => (column === 0 ? EDGE_PAD : INNER_PAD) + (column === columns - 1 ? EDGE_PAD : INNER_PAD);

  it("makes the two edge tracks 10px wider than the inner ones", () => {
    expect(trackExtras(4)).toEqual([10, 0, 0, 10]);
    expect(trackExtras(9)).toEqual([10, 0, 0, 0, 0, 0, 0, 0, 10]);
    expect(trackExtras(2)).toEqual([10, 10]);
  });

  it("gives every picture the same width, at every column count, once the cell's padding is taken off its track", () => {
    for (const columns of [...LONG_COLUMNS, ...SHORT_COLUMNS]) {
      for (const total of [288, 358, 554, 1000]) {
        const pictures = Array.from({ length: columns }, (_, c) => widthOf(c, columns, total) - padOf(c, columns));
        for (const p of pictures) expect(p).toBeCloseTo(pictures[0], 9);
        expect(pictures[0]).toBeCloseTo((total - 20) / columns - 20, 9);
      }
    }
  });

  it("fills the grid's width exactly, so nothing is left over or overflows", () => {
    for (const columns of [...LONG_COLUMNS, ...SHORT_COLUMNS]) {
      const sum = Array.from({ length: columns }, (_, c) => widthOf(c, columns, 1000)).reduce((a, b) => a + b, 0);
      expect(sum).toBeCloseTo(1000, 9);
    }
  });

  it("writes one track per column, with the edge ones 10px wider", () => {
    const tracks = gridTracks(4);
    expect(tracks.match(/minmax/g)).toHaveLength(4);
    expect(tracks).toBe(
      "minmax(0, calc((100% - 20px) / 4 + 10px)) minmax(0, calc((100% - 20px) / 4)) minmax(0, calc((100% - 20px) / 4)) minmax(0, calc((100% - 20px) / 4 + 10px))",
    );
    expect(gridTracks(2)).toBe("minmax(0, calc((100% - 20px) / 2 + 10px)) minmax(0, calc((100% - 20px) / 2 + 10px))");
  });

  it("is read by the stylesheet from the grid's own variables, one per column count, with no track list of its own", () => {
    const css = readFileSync(new URL("./work.css", import.meta.url), "utf8");
    expect(css).toContain("grid-template-columns: var(--t0)");
    expect(css).toContain("grid-template-columns: var(--t1)");
    expect(css).toContain("grid-template-columns: var(--t2)");
    expect(css).not.toMatch(/repeat\(\d+, minmax/);
  });
});
