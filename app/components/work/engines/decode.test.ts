import { describe, expect, it } from "vitest";
import { GLYPHS, article, decodeFrames } from "./decode";

const seeded = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};

const PAIRS: [string, string][] = [
  ["Video Editor", "Social Media Manager"],
  ["Social Media Manager", "Graphics Designer"],
  ["Graphics Designer", "Videographer"],
  ["Videographer", "Motion Graphic Designer"],
  ["Motion Graphic Designer", "Creator"],
  ["Creator", "Video Editor"],
  ["Ab", "Xyzzy"],
  ["Xyzzy", "Ab"],
  ["", "Hi"],
  ["Hi", ""],
];

describe("article", () => {
  it("is an before a vowel and a before anything else, whatever the case", () => {
    expect(article("editor")).toBe("an");
    expect(article("Editor")).toBe("an");
    expect(article("Animator")).toBe("an");
    expect(article("Video Editor")).toBe("a");
    expect(article("creator")).toBe("a");
    expect(article("")).toBe("a");
  });
});

describe("GLYPHS", () => {
  it("is a run of capitals, digits and symbols with no repeats", () => {
    expect(GLYPHS.length).toBeGreaterThan(30);
    expect(new Set(GLYPHS).size).toBe(GLYPHS.length);
    expect(GLYPHS).not.toContain(" ");
  });
});

describe("decodeFrames", () => {
  it("ends exactly at the new word", () => {
    for (const [from, to] of PAIRS) {
      const frames = decodeFrames(from, to, seeded(from.length * 31 + to.length));
      expect(frames[frames.length - 1]).toBe(to);
    }
  });

  it("is a short sequence: about 700ms at 40ms a frame for a normal word, never a runaway", () => {
    for (const [from, to] of PAIRS) {
      const frames = decodeFrames(from, to, seeded(3));
      expect(frames.length).toBeGreaterThanOrEqual(2);
      expect(frames.length).toBeLessThanOrEqual(40);
    }
    expect(decodeFrames("Video Editor", "Creator", seeded(3)).length).toBeLessThanOrEqual(24);
  });

  it("changes the length by at most one character from one frame to the next, starting from the old word", () => {
    for (const [from, to] of PAIRS) {
      for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
        const frames = decodeFrames(from, to, seeded(seed));
        let prev = from.length;
        for (const f of frames) {
          expect(Math.abs(f.length - prev)).toBeLessThanOrEqual(1);
          prev = f.length;
        }
      }
    }
  });

  it("shows only glyphs, the old letters and the new letters", () => {
    for (const [from, to] of PAIRS) {
      const allowed = new Set([...GLYPHS, ...from, ...to]);
      for (const f of decodeFrames(from, to, seeded(11))) for (const ch of f) expect(allowed.has(ch)).toBe(true);
    }
  });

  it("settles left to right: once the front of the string matches the new word, it never changes again", () => {
    const pairs = PAIRS.filter(([from, to]) => {
      // a letter the old and new words share at the same place would show early and scramble away
      for (let i = 0; i < Math.min(from.length, to.length); i++) if (from[i].toUpperCase() === to[i].toUpperCase()) return false;
      return true;
    });
    expect(pairs.length).toBeGreaterThan(5);
    for (const [from, to] of pairs) {
      for (const seed of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
        const frames = decodeFrames(from, to, seeded(seed));
        let settled = 0;
        for (const f of frames) {
          let n = 0;
          while (n < f.length && n < to.length && f[n] === to[n]) n++;
          expect(n).toBeGreaterThanOrEqual(settled);
          settled = n;
        }
        expect(settled).toBe(to.length);
      }
    }
  });

  it("puts every position through 2 to 4 glyphs before it settles", () => {
    // The old and new letters are not in GLYPHS, so a position is a glyph exactly when it shows neither.
    const from = "........";
    const to = "~~~~~~~~";
    for (const seed of [1, 2, 3, 4, 5]) {
      const frames = decodeFrames(from, to, seeded(seed));
      for (let i = 0; i < to.length; i++) {
        const glyphFrames = frames.filter((f) => f[i] !== from[i] && f[i] !== to[i]).length;
        expect(glyphFrames).toBeGreaterThanOrEqual(2);
        expect(glyphFrames).toBeLessThanOrEqual(4);
      }
    }
  });

  it("is deterministic for a given generator and different for another", () => {
    const a = decodeFrames("Video Editor", "Creator", seeded(5));
    const b = decodeFrames("Video Editor", "Creator", seeded(5));
    const c = decodeFrames("Video Editor", "Creator", seeded(6));
    expect(a).toEqual(b);
    expect(a).not.toEqual(c);
  });

  it("copes with a generator that returns exactly 0 or the largest value below 1", () => {
    for (const r of [() => 0, () => 0.9999999999]) {
      const frames = decodeFrames("Video Editor", "Creator", r);
      expect(frames[frames.length - 1]).toBe("Creator");
    }
  });

  it("handles identical words and two empty words", () => {
    const same = decodeFrames("Creator", "Creator", seeded(2));
    expect(same[same.length - 1]).toBe("Creator");
    expect(decodeFrames("", "", seeded(2))).toEqual([""]);
  });
});
