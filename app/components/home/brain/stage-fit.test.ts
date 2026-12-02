import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BRAIN_MAX_W, BRAIN_MIN_W, BRAIN_VW, CUSHION, FACT_H, HEADING_GAP, HEADING_H, SPOTS, boxWidth, brainHeight, brainWidth, minStageHeight, overlaps, stageHeight, wideLayout } from "./stage-fit";

const css = readFileSync(new URL("./brain.css", import.meta.url), "utf8");
const DOCK = 108;
/** Wide windows, the short and the landscape-phone ones among them. */
const WINDOWS: Array<[number, number]> = [
  [932, 430], [915, 412], [900, 500], [1024, 600], [1024, 768], [1180, 820], [1280, 600], [1366, 768], [1440, 900], [1440, 600], [1920, 1080], [2560, 1440], [3440, 800],
];

describe("the wide layout on every wide window, short ones included", () => {
  for (const [vw, vh] of WINDOWS) {
    it(`${vw} by ${vh}: nothing overlaps, and everything is above the dock`, () => {
      const l = wideLayout(vw, vh, DOCK);
      const names = ["brain", "heading", "read", "watch", "rank", "cat"] as const;
      for (let i = 0; i < names.length; i++) {
        const a = l[names[i]];
        expect(a.top, names[i]).toBeGreaterThanOrEqual(0);
        expect(a.top + a.height, names[i]).toBeLessThanOrEqual(l.stage.height);
        expect(a.left, names[i]).toBeGreaterThanOrEqual(0);
        expect(a.left + a.width, names[i]).toBeLessThanOrEqual(vw);
        for (let j = i + 1; j < names.length; j++) expect(overlaps(a, l[names[j]]), `${names[i]} with ${names[j]}`).toBe(false);
      }
    });
  }

  it("keeps the window's own height when it is tall enough, and is taller than the window when it is not", () => {
    expect(stageHeight(1440, 900, DOCK)).toBe(900 - DOCK);
    expect(stageHeight(932, 430, DOCK)).toBeGreaterThan(430 - DOCK);
    expect(stageHeight(932, 430, DOCK)).toBeCloseTo(minStageHeight(932), 6);
  });

  it("would overlap without the least height (the rule is what keeps them apart)", () => {
    const l = wideLayout(932, 430, DOCK);
    const bare = 430 - DOCK;
    const heading = l.brain.top + l.brain.height; // the stage the window alone would give is centred on bare / 2
    const catTop = SPOTS.cat.y * bare - FACT_H / 2;
    const headingBottom = (bare + brainHeight(brainWidth(932))) / 2 + HEADING_GAP + HEADING_H;
    expect(heading).toBeGreaterThan(0);
    expect(catTop).toBeLessThan(headingBottom);
  });

  it("states the same numbers in brain.css as in this module", () => {
    expect(css).toContain(`--brain-w: clamp(${BRAIN_MIN_W}px, ${BRAIN_VW * 100}vw, ${BRAIN_MAX_W}px)`);
    const k = HEADING_GAP + HEADING_H + CUSHION + FACT_H / 2;
    expect(css).toContain(`--stage-min: calc((${k}px + var(--brain-w) * ${(0.78 / 2).toFixed(2)}) / ${(SPOTS.cat.y - 0.5).toFixed(2)})`);
    expect(css).toMatch(/min-height:\s*max\(100svh,\s*calc\(var\(--stage-min\) \+ var\(--dock-clear, 96px\)\)\)/);
  });

  it("uses the box widths the stylesheet does", () => {
    expect(boxWidth(900)).toBe(220);
    expect(boxWidth(999)).toBe(220);
    expect(boxWidth(1000)).toBe(240);
    expect(boxWidth(1440)).toBeCloseTo(316.8, 6);
    expect(boxWidth(3000)).toBe(320);
  });
});
