import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FADE_MS, FADE_REDUCED_MS } from "../lib/change-plan";

const css = readFileSync(new URL("./page-transition.css", import.meta.url), "utf8");
const tokens = readFileSync(new URL("../styles/tokens.css", import.meta.url), "utf8");
/** The rules without the comments. */
const rules = css.replace(/\/\*[\s\S]*?\*\//g, "");

describe("page-transition.css (the page change is a plain fade)", () => {
  it("reads the fade's length from --change-ms and its easing from the site's own, on the browser's cross-fade animations", () => {
    expect(rules).toMatch(/::view-transition-old\(\*\)[\s\S]*?animation-duration:\s*var\(--change-ms, 200ms\);\s*animation-timing-function:\s*var\(--ease-panel, ease\);/);
    expect(tokens).toMatch(/--ease-panel:\s*cubic-bezier\(0\.65, 0, 0\.35, 1\);/); // the site's ease
  });

  it("is 120 ms under reduced motion, the length change-plan.ts gives it", () => {
    expect(FADE_MS).toBe(500);
    expect(rules).toMatch(new RegExp(`@media \\(prefers-reduced-motion: reduce\\) \\{[\\s\\S]*?animation-duration:\\s*${FADE_REDUCED_MS}ms`));
  });

  it("lets a click through the pictures to the live page under them", () => {
    expect(rules).toMatch(/html::view-transition\s*\{\s*pointer-events:\s*none;\s*\}/);
  });

  it("keeps the dock's own name so it stands still during the fade", () => {
    expect(rules).toMatch(/\[data-dock-glass\]\s*\{\s*view-transition-name:\s*site-dock;\s*\}/);
  });

  it("does not cross-fade the dock: the old dock's picture is not drawn and the new, live dock is whole from the first frame", () => {
    expect(rules).toMatch(/::view-transition-old\(site-dock\)\s*\{\s*display:\s*none;\s*\}/);
    expect(rules).toMatch(/::view-transition-new\(site-dock\)\s*\{\s*animation:\s*none;\s*opacity:\s*1;\s*\}/);
    expect(rules).toMatch(/::view-transition-group\(site-dock\)\s*\{\s*clip-path:/); // the group's clip stays
    expect(rules).toMatch(/object-fit:\s*none;/); // and the sizing rule
  });

  it("holds nothing and marks no kind: no paused animations, no data-change attributes", () => {
    expect(rules).not.toMatch(/animation-play-state|data-change|data-glass|mask-image|--glass-p/);
  });
});
