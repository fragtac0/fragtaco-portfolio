import { describe, expect, it } from "vitest";
import type { SiteBook } from "../../../types";
import { PILE_FLOOR, PILE_GAP, PILE_MAX_THICK, PILE_MIN_LENGTH, PILE_MIN_THICK, WALL_COUNT, pileBars, reelCells, replaceFailed, thumbUrl, wallPicks } from "./box-pictures";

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
/** The top of the pile above the line. */
const topOf = (bars: { thickness: number; bottom: number }[]) => Math.max(...bars.map((b) => b.bottom + b.thickness));

describe("pileBars", () => {
  it("is nothing for no books", () => {
    expect(pileBars([], 160)).toEqual([]);
  });

  it("is one bar for each book, in order, the tallest book the full length", () => {
    const bars = pileBars([book("a", { heightIn: 8 }), book("b", { heightIn: 10 }), book("c", { heightIn: 9 })], 160);
    expect(bars.map((b) => b.id)).toEqual(["a", "b", "c"]);
    expect(bars[1].lengthPct).toBe(100);
    expect(bars[0].lengthPct).toBeLessThan(bars[2].lengthPct);
    expect(bars[2].lengthPct).toBeLessThan(100);
  });

  it("never draws a bar shorter than the least, however short the book", () => {
    const [tiny] = pileBars([book("a", { heightIn: 4 }), book("b", { heightIn: 16 })], 160);
    expect(tiny.lengthPct).toBe(PILE_MIN_LENGTH);
  });

  it("makes a book with more pages a thicker bar, within the thickness limits, and gives every bar its cloth", () => {
    const [thin, thick] = pileBars([book("a", { pages: 90 }), book("b", { pages: 900 })], 160);
    expect(thick.thickness).toBeGreaterThan(thin.thickness);
    expect(thin.thickness).toBe(PILE_MIN_THICK);
    expect(thick.thickness).toBe(PILE_MAX_THICK);
    for (const bar of [thin, thick]) expect(bar.colour).toMatch(/^#[0-9a-f]{6}$/i);
  });

  it("leans each bar a little to one side or the other, always inside the pile, the same every time", () => {
    const books = Array.from({ length: 14 }, (_, i) => book(`b${i}`, { heightIn: 7 + (i % 4), pages: 120 + i * 40 }));
    const bars = pileBars(books, 160);
    for (const b of bars) {
      expect(b.leftPct).toBeGreaterThanOrEqual(0);
      expect(b.leftPct + b.lengthPct).toBeLessThanOrEqual(100.0001);
    }
    expect(new Set(bars.map((b) => b.leftPct)).size).toBeGreaterThan(3);
    expect(pileBars(books, 160)).toEqual(bars);
  });

  const fourteen = Array.from({ length: 14 }, (_, i) => book(`b${i}`, { heightIn: 7 + (i % 4), pages: 120 + ((i * 97) % 600) }));

  it("lies the first book ON the line and stacks the others upward from it with a pixel between: the lowest bar touches the line", () => {
    const bars = pileBars(fourteen, 150);
    expect(bars[0].bottom).toBe(0);
    for (let i = 1; i < bars.length; i++) expect(bars[i].bottom).toBeCloseTo(bars[i - 1].bottom + bars[i - 1].thickness + PILE_GAP, 1);
    expect(Math.min(...bars.map((b) => b.bottom))).toBe(0);
  });

  it("with twelve books or more fills at least 70% of the room, each bar about 8 to 13 px thick (a little less only when the pile must be thinned to fit)", () => {
    for (const n of [12, 13, 14]) {
      const bars = pileBars(fourteen.slice(0, n), 150);
      expect(topOf(bars) / 150, `${n} books`).toBeGreaterThanOrEqual(0.7);
      expect(topOf(bars)).toBeLessThanOrEqual(150);
      expect(bars).toHaveLength(n);
      for (const b of bars) {
        expect(b.thickness).toBeGreaterThanOrEqual(PILE_MIN_THICK - 1.5);
        expect(b.thickness).toBeLessThanOrEqual(PILE_MAX_THICK);
      }
    }
  });

  it("with the real books (eight now) makes a short pile at full thickness, all shown, on the line", async () => {
    const { readFileSync } = await import("node:fs");
    const real = (JSON.parse(readFileSync(new URL("../../../../content/site/books.json", import.meta.url), "utf8")) as { items: SiteBook[] }).items;
    const bars = pileBars(real, 160);
    expect(bars).toHaveLength(real.length);
    expect(bars[0].bottom).toBe(0);
    // eight bars of 8 to 13 px with a pixel between: about 94 px of the 160, no thinning needed
    for (const b of bars) {
      expect(b.thickness).toBeGreaterThanOrEqual(PILE_MIN_THICK);
      expect(b.thickness).toBeLessThanOrEqual(PILE_MAX_THICK);
    }
    expect(topOf(bars) / 160).toBeCloseTo(0.586, 2);
  });

  it("with few books is a shorter pile, still on the line", () => {
    const bars = pileBars(fourteen.slice(0, 3), 150);
    expect(bars).toHaveLength(3);
    expect(bars[0].bottom).toBe(0);
    expect(topOf(bars)).toBeLessThan(0.3 * 150);
  });

  it("with a room too small for the books thins the bars (never under the floor) and then leaves the top books out", () => {
    const tight = pileBars(fourteen, 100);
    expect(topOf(tight)).toBeLessThanOrEqual(100);
    expect(tight.length).toBeLessThan(14);
    expect(tight.length).toBeGreaterThan(9);
    expect(Math.min(...tight.map((b) => b.thickness))).toBeGreaterThanOrEqual(PILE_FLOOR);
    const many = Array.from({ length: 60 }, (_, i) => book(`m${i}`, { pages: 100 + i * 10 }));
    const bars = pileBars(many, 150);
    expect(bars.length).toBeLessThan(60);
    expect(bars.length).toBeGreaterThan(8);
    expect(topOf(bars)).toBeLessThanOrEqual(150);
    expect(bars.map((b) => b.id)).toEqual(many.slice(0, bars.length).map((b) => b.id)); // the first books stay, the top ones go
    expect(Math.min(...bars.map((b) => b.thickness))).toBeGreaterThanOrEqual(PILE_FLOOR);
    expect(bars[0].bottom).toBe(0);
  });

  it("does not use a book's title anywhere: a very long title cannot widen the box", () => {
    const long = pileBars([book("a", { title: "x".repeat(5000), author: "y".repeat(5000) })], 160);
    expect(JSON.stringify(long)).not.toContain("xxxx");
  });
});

describe("wallPicks", () => {
  it("is sixteen thumbnails spread over the whole list, each different, an even number", () => {
    const { shown, spare } = wallPicks(videos(109));
    expect(shown).toHaveLength(WALL_COUNT);
    expect(new Set(shown).size).toBe(WALL_COUNT);
    expect(shown[0]).toBe("v0");
    expect(Number(shown[WALL_COUNT - 1].slice(1))).toBeGreaterThan(95);
    expect(shown.length % 2).toBe(0);
    expect(spare).toHaveLength(109 - WALL_COUNT);
    expect(spare.some((id) => shown.includes(id))).toBe(false);
  });

  it("with few videos shows as many as it can in pairs, and with none is empty (the box still opens)", () => {
    expect(wallPicks(videos(5)).shown).toHaveLength(4);
    expect(wallPicks(videos(2)).shown).toEqual(["v0", "v1"]);
    expect(wallPicks(videos(1)).shown).toEqual(["v0", "v0"]);
    expect(wallPicks(videos(0))).toEqual({ shown: [], spare: [], failed: [] });
  });

  it("asks only for small thumbnails", () => {
    expect(thumbUrl("abc")).toBe("https://i.ytimg.com/vi/abc/mqdefault.jpg");
  });
});

describe("replaceFailed (a thumbnail that fails is replaced by the next video's, never left blank)", () => {
  it("puts the first spare where the failed one was, and uses it up", () => {
    const state = wallPicks(videos(40));
    const dead = state.shown[3];
    const next = replaceFailed(state, dead);
    expect(next.shown[3]).toBe(state.spare[0]);
    expect(next.shown).toHaveLength(state.shown.length);
    expect(next.shown.includes(dead)).toBe(false);
    expect(next.spare).not.toContain(state.spare[0]);
    expect(next.failed).toEqual([dead]);
  });

  it("is the same for a second report of the same picture (the reel shows each twice)", () => {
    const state = wallPicks(videos(40));
    const once = replaceFailed(state, state.shown[0]);
    expect(replaceFailed(once, state.shown[0])).toBe(once);
  });

  it("when the replacement fails too, takes the one after it, and never a failed one", () => {
    let state = wallPicks(videos(40));
    const first = state.spare[0];
    const second = state.spare[1];
    state = replaceFailed(state, state.shown[0]);
    state = replaceFailed(state, first);
    expect(state.shown[0]).toBe(second);
    expect(state.shown.some((id) => state.failed.includes(id))).toBe(false);
  });

  it("with no spare left shows a picture that has not failed instead of a hole", () => {
    const state = wallPicks(videos(4));
    expect(state.spare).toEqual([]);
    const next = replaceFailed(state, "v0");
    expect(next.shown).toHaveLength(4);
    expect(next.shown).not.toContain("v0");
  });

  it("when every picture has failed leaves the state as it is", () => {
    let state = wallPicks(videos(2));
    state = replaceFailed(state, "v0");
    state = replaceFailed(state, "v1");
    expect(state.shown).toHaveLength(2);
    expect(state.failed).toEqual(["v0", "v1"]);
  });

  it("ignores a picture the wall does not show", () => {
    const state = wallPicks(videos(40));
    expect(replaceFailed(state, "elsewhere")).toBe(state);
  });
});

describe("reelCells (the reel is seamless)", () => {
  it("is the pictures twice, so the glide by half the reel's height lands exactly on its start", () => {
    const { shown } = wallPicks(videos(109));
    const cells = reelCells(shown);
    expect(cells).toHaveLength(2 * shown.length);
    expect(cells.slice(0, shown.length)).toEqual(cells.slice(shown.length));
  });

  it("is empty for an empty wall", () => {
    expect(reelCells([])).toEqual([]);
  });
});
