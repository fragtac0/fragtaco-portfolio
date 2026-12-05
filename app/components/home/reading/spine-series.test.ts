import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { EMBLEMS } from "./spine-emblems";
import {
  AUTHOR_FONT,
  SERIES,
  bookLook,
  designFor,
  familyList,
  hasSeries,
  parseFont,
  plainSeries,
  seriesFaces,
  stretchOf,
  titleText,
  trackOf,
} from "./spine-series";
import { contrast, spineColours } from "./spine-styles";

type Book = { id: string; title: string; author: string; color: string; pages: number; series?: string };
const books = (
  JSON.parse(readFileSync(path.join(process.cwd(), "content", "site", "books.json"), "utf8")) as { items: Book[] }
).items;

describe("the series", () => {
  it("has a design for every book on the shelf, and keeps the first fourteen designs of books that are off the shelf for now", () => {
    expect(books).toHaveLength(8);
    for (const b of books) expect(Object.keys(SERIES), b.id).toContain(b.id);
    expect(Object.keys(SERIES)).toHaveLength(22);
    expect(Object.keys(SERIES).slice(0, 14)).toEqual([
      "in-the-blink-of-an-eye",
      "sculpting-in-time",
      "making-movies",
      "on-film-editing",
      "story",
      "save-the-cat",
      "the-creative-act",
      "steal-like-an-artist",
      "show-your-work",
      "ways-of-seeing",
      "understanding-comics",
      "thinking-with-type",
      "grid-systems-in-graphic-design",
      "the-design-of-everyday-things",
    ]);
  });

  it("resolves every book in books.json to its own design", () => {
    for (const b of books) {
      const colours = spineColours({ dominant: b.color, secondary: b.color });
      expect(hasSeries(b), b.id).toBe(true);
      expect(designFor(b, colours), b.id).toBe(SERIES[b.series ?? b.id]);
    }
  });

  it("names a design in books.json that exists, for every book that names one", () => {
    for (const b of books) if (b.series) expect(SERIES[b.series], b.id).toBeDefined();
  });

  it("gives every design a readable foil on its cloth, a real emblem and a font that parses", () => {
    for (const [id, d] of Object.entries(SERIES)) {
      expect(contrast(d.foil, d.cloth), id).toBeGreaterThanOrEqual(3); // large display type, as the preview
      if (d.block) expect(contrast(d.block.ink, d.block.fill), id).toBeGreaterThanOrEqual(3);
      expect(d.emblem === "none" || d.emblem in EMBLEMS, id).toBe(true);
      const f = parseFont(d.font);
      expect(f.family, id).not.toBe("");
      expect(f.size, id).toBeGreaterThan(8);
      expect(d.font, id).toMatch(/^(italic )?\d{3} [\d.]+px "[^"]+"$/);
      expect(Number.isFinite(stretchOf(d)) && Number.isFinite(trackOf(d)), id).toBe(true);
    }
  });

  it("keeps the fourteen designs of the preview: spot checks", () => {
    expect(SERIES.story).toMatchObject({ cloth: "#1e3b2d", foil: "#dcbb78", emblem: "arc", emSize: 30, track: "0.1em" });
    expect(SERIES["sculpting-in-time"]).toMatchObject({ stretch: "62%", rules: true, upper: true });
    expect(SERIES["making-movies"].stretch).toBe("125%");
    expect(SERIES["grid-systems-in-graphic-design"].block).toEqual({ fill: "#d5311b", ink: "#ffffff" });
    expect(SERIES["the-design-of-everyday-things"].lines).toEqual(["The Design of", "Everyday Things"]);
    expect(SERIES["thinking-with-type"].lower).toBe(true);
  });

  it("binds the eight books on the shelf with no emblem, in faces the page already loads", () => {
    const added = books.map((b) => b.id);
    expect(added).toEqual([
      "careless-people",
      "the-silent-patient",
      "the-outsider",
      "butter",
      "range",
      "madonna-in-a-fur-coat",
      "the-black-swan",
      "the-vegetarian",
    ]);
    for (const id of added) expect(SERIES[id].emblem, id).toBe("none");
    // eight different designs: no two share a cloth, and the title faces are not all one
    expect(new Set(added.map((id) => SERIES[id].cloth)).size).toBe(8);
    expect(new Set(added.map((id) => parseFont(SERIES[id].font).family)).size).toBeGreaterThanOrEqual(5);
  });

  it("sets exactly the long titles on two lines, each line a piece of the title", () => {
    // the titles of the two long titles whose books are off the shelf for now, so their lines are still checked
    const titles: Record<string, string> = {
      "grid-systems-in-graphic-design": "Grid Systems in Graphic Design",
      "the-design-of-everyday-things": "The Design of Everyday Things",
      ...Object.fromEntries(books.map((b) => [b.id, b.title])),
    };
    for (const [id, d] of Object.entries(SERIES)) {
      if (d.lines) expect(d.lines.join(" ").toLowerCase(), id).toBe(titles[id].toLowerCase());
    }
    expect(Object.entries(SERIES).filter(([, d]) => d.lines).map(([id]) => id).sort()).toEqual([
      "careless-people",
      "grid-systems-in-graphic-design",
      "madonna-in-a-fur-coat",
      "the-design-of-everyday-things",
      "the-silent-patient",
    ]);
  });
});

describe("plainSeries and designFor", () => {
  it("makes the plain style from a cover's colours, with ink that reads on it", () => {
    for (const hex of ["#151312", "#ece6d6", "#c21f2b", "#8a6a4a"]) {
      const c = spineColours({ dominant: hex, secondary: hex });
      const d = plainSeries(c);
      expect(d.cloth).toBe(c.ground);
      expect(d.foil).toBe(c.ink);
      expect(contrast(d.foil, d.cloth)).toBeGreaterThanOrEqual(4.5);
      expect(parseFont(d.font).family).toBe("Newsreader");
    }
  });

  it("gives a book with no entry the plain style, and honours a book's own `series` key", () => {
    const c = spineColours({ dominant: "#8a6a4a", secondary: "#8a6a4a" });
    expect(hasSeries({ id: "not-in-the-series" })).toBe(false);
    expect(designFor({ id: "not-in-the-series" }, c)).toEqual(plainSeries(c));
    expect(designFor({ id: "not-in-the-series", series: "story" }, c)).toBe(SERIES.story);
  });
});

describe("type helpers", () => {
  it("parses a series font", () => {
    expect(parseFont('italic 500 19px "Bodoni Moda"')).toEqual({ italic: true, weight: 500, size: 19, family: "Bodoni Moda" });
    expect(parseFont('900 19px "Archivo"')).toEqual({ italic: false, weight: 900, size: 19, family: "Archivo" });
  });

  it("applies the case and the lines of a design to the title", () => {
    expect(titleText({ title: "Story" }, SERIES.story)).toEqual(["STORY"]);
    expect(titleText({ title: "Thinking with Type" }, SERIES["thinking-with-type"])).toEqual(["thinking with type"]);
    expect(titleText({ title: "x" }, SERIES["the-design-of-everyday-things"])).toEqual(["The Design of", "Everyday Things"]);
    expect(titleText({ title: "In the Blink of an Eye" }, SERIES["in-the-blink-of-an-eye"])).toEqual(["In the Blink of an Eye"]);
  });

  it("names a generic fallback for each face", () => {
    expect(familyList("Bodoni Moda")).toBe('"Bodoni Moda", serif');
    expect(familyList("Archivo")).toBe('"Archivo", sans-serif');
    expect(familyList("IBM Plex Mono")).toBe('"IBM Plex Mono", monospace');
  });

  it("lists the faces a design needs: title, author and the emblem's letters", () => {
    expect(seriesFaces(SERIES.story)).toEqual(['800 46px "Bodoni Moda"', `${AUTHOR_FONT.weight} ${AUTHOR_FONT.size}px "IBM Plex Mono"`]);
    expect(seriesFaces(SERIES["thinking-with-type"])).toContain('600 17px "Bodoni Moda"');
    expect(seriesFaces(SERIES["in-the-blink-of-an-eye"])[0]).toBe('italic 500 19px "Bodoni Moda"');
  });

  it("uses only the faces the page loads: the six spine faces and IBM Plex Mono", () => {
    const families = new Set(Object.values(SERIES).map((d) => parseFont(d.font).family));
    for (const f of families) {
      expect(["Archivo", "Bodoni Moda", "Newsreader", "Space Grotesk", "Unbounded", "Young Serif", "IBM Plex Mono"]).toContain(f);
    }
  });
});

describe("bookLook (every face of a book takes the spine's cloth, R90)", () => {
  it("is the design's cloth and foil for a designed book, and the plain style from its colour for others", () => {
    expect(bookLook({ id: "story", color: "#151312" })).toEqual({ cloth: SERIES.story.cloth, foil: SERIES.story.foil });
    expect(bookLook({ id: "x", series: "ways-of-seeing", color: "#c21f2b" })).toEqual({
      cloth: SERIES["ways-of-seeing"].cloth,
      foil: SERIES["ways-of-seeing"].foil,
    });
    const plain = bookLook({ id: "no-design", color: "#101010" });
    expect(plain.cloth).toBe("#101010");
  });
  it("has type that reads on the cloth, for every design (the generated cover's title and author)", () => {
    for (const id of Object.keys(SERIES)) {
      const { cloth, foil } = bookLook({ id, color: "#000000" });
      expect(contrast(cloth, foil), id).toBeGreaterThanOrEqual(3);
    }
  });
});
