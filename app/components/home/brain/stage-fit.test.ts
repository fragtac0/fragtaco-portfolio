import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BOX_H, BRAIN_MAX_W, BRAIN_MIN_W, BRAIN_VW, CUSHION, FACT_H, FACT_W, HEADING_GAP, HEADING_H, PICTURE_H, SPOTS, boxWidth, brainHeight, brainWidth, minStageHeight, overlaps, stageHeight, wideLayout } from "./stage-fit";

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
      const names = ["brain", "heading", "read", "watch", "rank", "chess", "cat", "team"] as const;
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
    const catTop = SPOTS.cat.y * bare - PICTURE_H / 2;
    const teamTop = SPOTS.team.y * bare - PICTURE_H / 2;
    const headingBottom = (bare + brainHeight(brainWidth(932))) / 2 + HEADING_GAP + HEADING_H;
    expect(heading).toBeGreaterThan(0);
    expect(catTop).toBeLessThan(headingBottom);
    expect(teamTop).toBeLessThan(headingBottom);
  });

  it("clears the heading with both bottom facts at the least height, and stands the facts as mirrors of each other", () => {
    for (const vw of [900, 932, 1024, 1440, 2560]) {
      const l = wideLayout(vw, 300, DOCK); // a window far too short: the least height rules
      const headingBottom = l.heading.top + l.heading.height;
      expect(l.cat.top - headingBottom, `cat at ${vw}`).toBeGreaterThanOrEqual(CUSHION - 1e-6);
      expect(l.team.top - headingBottom, `team at ${vw}`).toBeGreaterThanOrEqual(CUSHION - 1e-6);
    }
    expect(SPOTS.chess.x).toBeCloseTo(1 - SPOTS.rank.x, 9);
    expect(SPOTS.chess.y).toBe(SPOTS.rank.y);
    expect(SPOTS.team.x).toBeCloseTo(1 - SPOTS.cat.x, 9);
    expect(SPOTS.team.y).toBe(SPOTS.cat.y);
  });

  it("keeps the top facts clear of the brain and the bottom facts clear of the dock's room, at the least stage height and at a tall one, at 900, 1000, 1280 and 1440 wide", () => {
    for (const vw of [900, 1000, 1280, 1440]) {
      for (const vh of [300, 1200]) {
        const l = wideLayout(vw, vh, DOCK);
        for (const name of ["rank", "chess"] as const) {
          expect(l[name].top, `${name} at ${vw} by ${vh}`).toBeGreaterThanOrEqual(0);
          expect(l[name].top + l[name].height, `${name} above the brain at ${vw} by ${vh}`).toBeLessThanOrEqual(l.brain.top);
        }
        for (const name of ["cat", "team"] as const) {
          expect(l[name].top + l[name].height, `${name} above the dock at ${vw} by ${vh}`).toBeLessThanOrEqual(l.stage.height);
          expect(l[name].top, `${name} below the heading at ${vw} by ${vh}`).toBeGreaterThanOrEqual(l.heading.top + l.heading.height);
        }
      }
    }
  });

  it("keeps the facts inside the stage's width at 900, with the glass box's width", () => {
    const l = wideLayout(900, 600, DOCK);
    for (const name of ["rank", "chess", "cat", "team"] as const) {
      expect(l[name].width).toBe(FACT_W);
      expect(l[name].left, name).toBeGreaterThanOrEqual(0);
      expect(l[name].left + l[name].width, name).toBeLessThanOrEqual(900);
    }
    expect(l.chess.left + l.chess.width).toBeLessThan(l.rank.left);
    expect(l.cat.left + l.cat.width).toBeLessThan(l.team.left);
    expect(BOX_H).toBe(196);
  });

  it("makes a fact as tall as its picture and the padding above and below it in brain.css, and wide enough for the longest text", () => {
    const rule = css.match(/\.home-brain \.fact \{([^}]*)\}/)![1];
    const pad = rule.match(/padding:\s*(\d+)px (\d+)px (\d+)px (\d+)px;/)!.map(Number);
    const picture = Number(css.match(/\.home-brain \.fact \.ic \{[^}]*height:\s*(\d+)px;/)![1]);
    expect(FACT_H).toBe(picture + pad[1] + pad[3]);
    const gap = Number(rule.match(/gap:\s*(\d+)px;/)![1]);
    // the longest text, "Still hanging my queen", is about 160 px at 12 px Space Mono
    expect(FACT_W).toBeGreaterThanOrEqual(160 + picture + gap + pad[2] + pad[4]);
    // the radial tint is centred on the picture: the left padding and half its width
    expect(rule).toContain(`at ${pad[4] + picture / 2}px 50%`);
  });

  it("states every item's place in brain.css as SPOTS has it, for all six", () => {
    for (const [id, spot] of Object.entries(SPOTS)) {
      const rule = css.match(new RegExp(`\\.home-brain \\.n-${id} \\{([^}]*)\\}`));
      expect(rule, id).not.toBeNull();
      expect(rule![1], id).toContain(`left: ${Math.round(spot.x * 100)}%;`);
      const top = `${Math.round(spot.y * 100)}%`;
      // a fact stands `dy` px off its share (the glass box's extra goes outward); a box has none
      const want = spot.dy === 0 ? top : `calc(${top} ${spot.dy < 0 ? "-" : "+"} ${Math.abs(spot.dy)}px)`;
      expect(rule![1], id).toContain(`top: ${want};`);
    }
    // half of the fact's vertical padding on each side of the picture, outward: up for the top facts, down for the bottom ones
    const rule = css.match(/\.home-brain \.fact \{([^}]*)\}/)![1];
    const pad = rule.match(/padding:\s*(\d+)px \d+px (\d+)px/)!.map(Number);
    expect(SPOTS.rank.dy).toBe(-pad[1]);
    expect(SPOTS.chess.dy).toBe(-pad[1]);
    expect(SPOTS.cat.dy).toBe(pad[2]);
    expect(SPOTS.team.dy).toBe(pad[2]);
    expect(SPOTS.read.dy + SPOTS.watch.dy).toBe(0);
    // so each fact's edge that faces the brain is where the bare picture's was
    for (const id of ["rank", "chess"] as const) expect(SPOTS[id].dy + FACT_H / 2).toBe(PICTURE_H / 2);
    for (const id of ["cat", "team"] as const) expect(SPOTS[id].dy - FACT_H / 2).toBe(-PICTURE_H / 2);
    expect(Object.keys(SPOTS).sort()).toEqual(["cat", "chess", "rank", "read", "team", "watch"]);
  });

  it("states the same numbers in brain.css as in this module", () => {
    expect(css).toContain(`--brain-w: clamp(${BRAIN_MIN_W}px, ${BRAIN_VW * 100}vw, ${BRAIN_MAX_W}px)`);
    const k = HEADING_GAP + HEADING_H + CUSHION + PICTURE_H / 2;
    expect(css).toContain(`--stage-min: calc((${k}px + var(--brain-w) * ${(0.78 / 2).toFixed(2)}) / ${(Math.min(SPOTS.cat.y, SPOTS.team.y) - 0.5).toFixed(2)})`);
    expect(css).toMatch(/min-height:\s*max\(100svh,\s*calc\(var\(--stage-min\) \+ var\(--dock-clear, 96px\)\)\)/);
  });

  it("uses the box widths the stylesheet does", () => {
    expect(boxWidth(900)).toBe(240);
    expect(boxWidth(999)).toBe(240);
    expect(boxWidth(1000)).toBe(280);
    expect(boxWidth(1440)).toBeCloseTo(345.6, 6);
    expect(boxWidth(3000)).toBe(360);
  });
});
