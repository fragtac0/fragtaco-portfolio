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
  designationSentence,
  fillerCount,
  gridTracks,
  reelSpan,
  trackExtras,
  remaining,
  showAllLabel,
  viewsLabel,
} from "./work-grid";
import { featuredLong, featuredShort, orderLong } from "./work-select";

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
  it("writes the button", () => {
    expect(showAllLabel(false, 21)).toBe("Show all 21");
    expect(showAllLabel(true, 21)).toBe("Show fewer");
  });
  it("has no em or en dash", () => {
    const all = [showAllLabel(false, 35), showAllLabel(true, 35), designationSentence(["A", "B"])];
    for (const text of all) expect(text).not.toMatch(/[–—]/);
  });
});

describe("canShowAll", () => {
  it("is true only when there is more than the first view shows", () => {
    expect(canShowAll(21, 6)).toBe(true);
    expect(canShowAll(6, 6)).toBe(false);
    expect(canShowAll(3, 3)).toBe(false);
    expect(canShowAll(0, 0)).toBe(false);
  });
});

describe("what the featured grids show when the data is thin", () => {
  it("treats a missing view count as 0, in the featured pick and in the rest", () => {
    const list = [video("a"), video("b", 50), video("c", 10), video("d")];
    expect(featuredLong(orderLong(list), 2).map((v) => v.id)).toEqual(["b", "c"]);
    expect(orderLong(list).map((v) => v.id)).toEqual(["b", "c", "a", "d"]);
  });
  it("shows every long video and no button when there are fewer than 6", () => {
    const list = [video("a", 3), video("b", 9), video("c", 1)];
    const ordered = orderLong(list);
    const shown = featuredLong(ordered);
    expect(shown).toHaveLength(3);
    expect(canShowAll(list.length, shown.length)).toBe(false);
    expect(remaining(ordered, shown)).toEqual([]);
  });
  it("shows every short and no button when there are fewer than 18", () => {
    const list = Array.from({ length: 5 }, (_, i) => video(`s${i}`));
    const shown = featuredShort(list);
    expect(shown).toHaveLength(5);
    expect(canShowAll(list.length, shown.length)).toBe(false);
  });
  it("has the button once there is more, and the rest follow in the same order", () => {
    const list = Array.from({ length: 21 }, (_, i) => video(`v${i}`, i * 10));
    const ordered = orderLong(list);
    const shown = featuredLong(ordered);
    expect(shown).toHaveLength(6);
    expect(shown).toEqual(ordered.slice(0, 6));
    expect(canShowAll(list.length, shown.length)).toBe(true);
    const rest = remaining(ordered, shown);
    expect(rest).toHaveLength(15);
    expect(rest[0].id).toBe("v14");
    expect(rest.map((v) => v.views)).toEqual([...rest.map((v) => v.views)].sort((a, b) => (b ?? 0) - (a ?? 0)));
  });
  it("keeps marked videos first, then the rest in the grid's order", () => {
    const list = [video("a", 1), video("b", 100), video("c", 50, true), video("d", 2, true)];
    const ordered = orderLong(list);
    const shown = featuredLong(ordered);
    expect(shown.map((v) => v.id)).toEqual(["c", "d"]);
    expect(remaining(ordered, shown).map((v) => v.id)).toEqual(["b", "a"]);
  });
});

describe("remaining", () => {
  it("drops what is shown, by id, and keeps the order", () => {
    const all = [video("a"), video("b"), video("c")];
    expect(remaining(all, [all[1]]).map((v) => v.id)).toEqual(["a", "c"]);
    expect(remaining(all, [])).toHaveLength(3);
  });
});

describe("reelSpan", () => {
  it("is 3 by 2 cells from 4 columns, with the two beside it stacked in the fourth column", () => {
    expect(reelSpan(4)).toEqual({ w: 3, h: 2 });
  });
  it("is the whole row, one high, on 3 and on 2 columns", () => {
    expect(reelSpan(3)).toEqual({ w: 3, h: 1 });
    expect(reelSpan(2)).toEqual({ w: 2, h: 1 });
  });
  it("never covers more columns than the grid has, or less than one cell", () => {
    for (let columns = 0; columns < 12; columns++) {
      const { w, h } = reelSpan(columns);
      expect(w).toBeLessThanOrEqual(Math.max(1, columns));
      expect(w).toBeGreaterThanOrEqual(1);
      expect(h).toBeGreaterThanOrEqual(1);
    }
  });
});

describe("fillerCount", () => {
  it("is 0 for the first view, six videos, at every column count of the long form grid", () => {
    // 4 columns: the reel's 6 cells, 2 beside it and 4 under; 3 columns: a row of 3, then 3; 2 columns: a row of 2, then 2, 2, 2
    for (const columns of LONG_COLUMNS) expect(fillerCount(6, columns, true), `${columns} columns`).toBe(0);
  });
  it("finishes the last row when all 21 are shown", () => {
    expect(fillerCount(21, 4, true)).toBe(1); // 6 + 21 = 27 cells, 28 make seven rows of 4
    expect(fillerCount(21, 3, true)).toBe(0); // 3 + 21 = 24 cells, eight rows of 3
    expect(fillerCount(21, 2, true)).toBe(1); // 2 + 21 = 23 cells, 24 make twelve rows of 2
  });
  it("completes the last row in other cases", () => {
    expect(fillerCount(7, 4, true)).toBe(3);
    expect(fillerCount(7, 3, true)).toBe(2);
    expect(fillerCount(18, 9, false)).toBe(0);
    expect(fillerCount(35, 9, false)).toBe(1);
    expect(fillerCount(35, 6, false)).toBe(1);
    expect(fillerCount(35, 4, false)).toBe(1);
  });
  it("counts the reel as a whole row on two columns", () => {
    expect(fillerCount(6, 2, true)).toBe(0);
    expect(fillerCount(7, 2, true)).toBe(1);
    expect(fillerCount(0, 2, true)).toBe(0);
  });
  it("fills the cells beside the reel's two rows when there are few videos, on four columns", () => {
    expect(fillerCount(0, 4, true)).toBe(2);
    expect(fillerCount(1, 4, true)).toBe(1);
    expect(fillerCount(2, 4, true)).toBe(0);
    expect(fillerCount(3, 4, true)).toBe(3);
    expect(fillerCount(6, 4, true)).toBe(0);
  });
  it("fills the rest of the reel's one row on three columns", () => {
    expect(fillerCount(0, 3, true)).toBe(0);
    expect(fillerCount(1, 3, true)).toBe(2);
    expect(fillerCount(3, 3, true)).toBe(0);
    expect(fillerCount(4, 3, true)).toBe(2);
  });
  it("leaves a short list with no reel to finish its one row", () => {
    expect(fillerCount(3, 4, false)).toBe(1);
    expect(fillerCount(0, 9, false)).toBe(0);
  });
  it("always leaves every row full, counting the reel's cells and the rows it is tall", () => {
    for (const columns of [2, 3, 4, 6, 9]) {
      for (let items = 0; items < 40; items++) {
        for (const reel of [true, false]) {
          const n = fillerCount(items, columns, reel);
          const { w, h } = reel ? reelSpan(columns) : { w: 0, h: 0 };
          const used = items + w * h + n;
          expect(n).toBeGreaterThanOrEqual(0);
          expect(used % columns).toBe(0);
          expect(used / columns).toBeGreaterThanOrEqual(h);
        }
      }
    }
    expect(fillerCount(5, 0, false)).toBe(0);
  });
});

describe("designationSentence", () => {
  it("lists every designation for a screen reader", () => {
    expect(designationSentence(["Video Editor", "Social Media Manager", "Creator"])).toBe(
      "I am a video editor, social media manager and creator.",
    );
  });
  it("handles one and none", () => {
    expect(designationSentence(["Video Editor"])).toBe("I am a video editor.");
    expect(designationSentence([])).toBe("");
  });
});

describe("cellEdges", () => {
  it("gives the reel the left side only on four columns, and the two beside it the right", () => {
    // the reel (columns 1 to 3, rows 1 and 2), two videos stacked in the fourth column, then full rows of four
    expect(cellEdges(10, 4, true)).toEqual(["l", "r", "r", "l", "", "", "r", "l", "", ""]);
  });
  it("gives the reel both sides when it takes the whole row, on three columns and on two", () => {
    expect(cellEdges(7, 3, true)).toEqual(["l r", "l", "", "r", "l", "", "r"]);
    expect(cellEdges(5, 2, true)).toEqual(["l r", "l", "r", "l", "r"]);
  });
  it("marks the first view, the reel and six videos, at each column count", () => {
    expect(cellEdges(7, 4, true)).toEqual(["l", "r", "r", "l", "", "", "r"]);
    expect(cellEdges(7, 3, true).filter((e) => e.includes("r"))).toHaveLength(3);
    expect(cellEdges(7, 2, true)).toEqual(["l r", "l", "r", "l", "r", "l", "r"]);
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

describe("the reel's cell in the stylesheet", () => {
  const css = readFileSync(new URL("./work.css", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  /** The `.work-cell-reel` declarations that apply at one width: the plain rule, then the one inside each media query that matches. */
  const spansAt = (width: number): { col: string; row: string } => {
    let col = "";
    let row = "";
    const take = (body: string) => {
      for (const m of body.matchAll(/\.work-cell-reel\s*\{([^}]*)\}/g)) {
        col = m[1].match(/grid-column:\s*([^;]+);/)?.[1].trim() ?? col;
        row = m[1].match(/grid-row:\s*([^;]+);/)?.[1].trim() ?? row;
      }
    };
    const queries = [...css.matchAll(/@media\s*\(([^)]*)\)(?:\s*and\s*\(([^)]*)\))?\s*\{((?:[^{}]|\{[^{}]*\})*)\}/g)];
    const outside = queries.reduce((rest, q) => rest.replace(q[0], ""), css);
    take(outside);
    for (const q of queries) {
      const conditions = [q[1], q[2]].filter(Boolean);
      const holds = conditions.every((c) => {
        const m = c.match(/^(min|max)-width:\s*([\d.]+)px$/);
        return m ? (m[1] === "min" ? width >= Number(m[2]) : width <= Number(m[2])) : false;
      });
      if (holds) take(q[3]);
    }
    return { col, row };
  };
  /** The tracks a span of `w` by `h` cells is written as, for a grid of `columns`. */
  const written = (w: number, h: number, columns: number) => ({ col: w === columns ? "1 / -1" : `span ${w}`, row: `span ${h}` });

  it("covers what reelSpan says at each column count, 4 from 1100px, 3 from 760px, 2 below", () => {
    const tiers: [number, number][] = [[1100, LONG_COLUMNS[0]], [1500, LONG_COLUMNS[0]], [760, LONG_COLUMNS[1]], [1099.9, LONG_COLUMNS[1]], [759.9, LONG_COLUMNS[2]], [320, LONG_COLUMNS[2]]];
    for (const [width, columns] of tiers) {
      const { w, h } = reelSpan(columns);
      expect(spansAt(width), `${width}px, ${columns} columns`).toEqual(written(w, h, columns));
    }
  });
});
