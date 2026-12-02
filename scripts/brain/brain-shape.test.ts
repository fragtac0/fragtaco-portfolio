import { describe, expect, it } from "vitest";
import { BRAIN_H, BRAIN_W, STROKES, distanceToOutline, flatten, insideOutline, measure } from "./brain-shape";

describe("measure", () => {
  it("knows a straight cubic's length and where a distance along it is", () => {
    const m = measure("M 0 0 C 10 0 20 0 30 0");
    expect(m.length).toBeCloseTo(30, 3);
    expect(m.at(15).x).toBeCloseTo(15, 2);
    expect(m.at(15).y).toBeCloseTo(0, 6);
  });

  it("clamps a distance to the ends of the path", () => {
    const m = measure("M 5 5 C 5 15 5 25 5 35");
    expect(m.at(-10)).toEqual({ x: 5, y: 5 });
    expect(m.at(1000).y).toBeCloseTo(35, 6);
  });

  it("closes a path with Z back to its start", () => {
    const [line] = flatten("M 0 0 C 0 0 10 0 10 0 C 10 0 10 10 10 10 Z");
    expect(line[0]).toEqual(line[line.length - 1]);
  });

  it("measures every stroke of the brain as a line with some length", () => {
    for (const s of STROKES) expect(measure(s.d).length).toBeGreaterThan(50);
  });
});

describe("the outline", () => {
  it("has the middle of the cerebrum inside and the corners and the stem's foot outside", () => {
    expect(insideOutline(500, 300)).toBe(true);
    expect(insideOutline(10, 10)).toBe(false);
    expect(insideOutline(990, 770)).toBe(false);
    expect(insideOutline(600, 740)).toBe(false);
  });

  it("is within a pixel of itself and far from the middle", () => {
    expect(distanceToOutline(80, 400)).toBeLessThan(1);
    expect(distanceToOutline(500, 300)).toBeGreaterThan(100);
  });

  it("keeps every stroke inside the drawing's space", () => {
    for (const s of STROKES) {
      for (const p of flatten(s.d).flat()) {
        expect(p.x).toBeGreaterThan(0);
        expect(p.x).toBeLessThan(BRAIN_W);
        expect(p.y).toBeGreaterThan(0);
        expect(p.y).toBeLessThan(BRAIN_H);
      }
    }
  });
});
