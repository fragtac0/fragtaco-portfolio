import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import LogoArt from "./logo-art";
import WorkLoader from "./work-loader";

const read = (rel: string) => readFileSync(new URL(rel, import.meta.url), "utf8");
const strip = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, "");

describe("LogoArt on the server", () => {
  const html = renderToString(createElement(LogoArt));
  const outsideNoscript = html.replace(/<noscript>[\s\S]*?<\/noscript>/g, "");
  /** The same, without the edge layer (an outline under the characters, which is not the solid logo). */
  const withoutEdge = outsideNoscript.replace(/<svg class="work-logo-edge"[\s\S]*?<\/svg>/, "");

  it("renders the box with its name, and an empty canvas", () => {
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="FragTaco"');
    expect(html).toContain("<canvas");
    expect(html).toContain("work-logo");
  });

  it("has no solid logo for a visitor with JavaScript: the drawing is only inside the noscript", () => {
    expect(withoutEdge).not.toContain("<svg");
    expect(withoutEdge).not.toContain("<path");
    const inside = /<noscript>([\s\S]*?)<\/noscript>/.exec(html)?.[1] ?? "";
    expect(inside).toContain("<svg");
    expect(inside).toContain('viewBox="465 227 1228 296"');
    expect(inside).toContain("fragCutWork");
  });
});

describe("LogoArt's edge layer (small screens)", () => {
  const html = renderToString(createElement(LogoArt));
  const outsideNoscript = html.replace(/<noscript>[\s\S]*?<\/noscript>/g, "");
  const edge = /<svg class="work-logo-edge"[\s\S]*?<\/svg>/.exec(outsideNoscript)?.[0] ?? "";
  const logoArtTsx = read("./logo-art.tsx");
  const css = strip(read("./work.css"));
  const decls = (selector: string) => {
    const esc = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(?:^|\\})\\s*${esc}\\s*\\{([^}]*)\\}`).exec(css.replace(/\s+/g, " "))?.[1].trim() ?? "";
  };

  it("is a svg of the logo's drawing, hidden from assistive technology and never focusable, under the canvas", () => {
    expect(edge).toContain('aria-hidden="true"');
    expect(edge).toContain('focusable="false"');
    expect(edge).toContain('viewBox="465 227 1228 296"');
    expect(edge).toContain("<path");
    expect(outsideNoscript.indexOf('class="work-logo-edge"')).toBeLessThan(outsideNoscript.indexOf("<canvas"));
  });
  it("has the outline filter: the letters' alpha grown, the letters taken out of it, the ring flooded and laid over a faint fill, applied to the whole drawing, so the masked group's cut-outs get an outline too", () => {
    expect(edge).toContain('<filter id="fragEdgeFx"');
    expect(edge).toContain("<feMorphology");
    expect(edge).toContain('in="SourceAlpha"');
    expect(edge).toContain('operator="dilate"');
    expect(edge).toMatch(/<feComposite in="grown" in2="SourceAlpha" operator="out"/);
    expect(edge).toContain('class="edge-flood"');
    expect(edge).toMatch(/<feMerge><feMergeNode in="fill"><\/feMergeNode><feMergeNode in="outline"><\/feMergeNode><\/feMerge>/);
    expect(edge).toContain('<g filter="url(#fragEdgeFx)">');
    expect(edge).toContain("url(#fragCutEdge)"); // the drawing's own mask, under its own id
  });
  it("carries a faint fill (about 0.14) and an outline of about 0.6 in the site's cream, not a new colour", () => {
    expect(edge).toMatch(/0 0 0 0\.14 0/);
    expect(edge).toMatch(/radius="3"/);
    expect(decls(".work-logo .edge-flood")).toContain("flood-color: var(--cream)");
    expect(decls(".work-logo .edge-flood")).toContain("flood-opacity: 0.6");
    expect(decls(".work-logo svg")).toContain("fill: var(--cream)");
  });
  it("has ids no other logo in the document has (home's, the cover's, the page's own stand-in in the noscript), so no mask or filter is looked up in the wrong copy", () => {
    const loader = renderToStaticMarkup(createElement(WorkLoader));
    const all = [...(loader + html).matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    expect(all).toContain("fragEdgeFx");
    expect(all).toContain("fragCutEdge");
    expect(all).toContain("fragCutWork");
    expect(all).toContain("fragCutLoader");
    expect(new Set(all).size).toBe(all.length);
    expect(all).not.toContain("fragCut");
  });
  it("is not there on the server: the box has no data-drawn, which only the draw path sets, once the characters are on the canvas", () => {
    expect(html).not.toContain("data-drawn");
    expect(logoArtTsx).toContain('const DRAWN_ATTR = "data-drawn";');
    // set when a picture was drawn, taken off when the solid logo has to stand in (and never set while the face is awaited), and when the box goes
    expect(logoArtTsx).toMatch(/drawn = true;\s*host\.setAttribute\(DRAWN_ATTR, ""\);/);
    expect(logoArtTsx).toMatch(/else if \(!drawn\) \{\s*host\.removeAttribute\(DRAWN_ATTR\);\s*setSolid\(true\);/);
    expect(logoArtTsx).toMatch(/disposed = true;\s*host\.removeAttribute\(DRAWN_ATTR\);/);
  });
  it("fades in over the canvas's own 200 ms on a hard load: the same function, in the same place", () => {
    expect(logoArtTsx).toContain("const FADE_MS = 200;");
    expect(logoArtTsx).toMatch(/fadeIn\(art\);\s*if \(edge\.current\) fadeIn\(edge\.current\);/);
  });
  it("is display: none by default, and shown only below 1056 px and only once the box says the characters are drawn", () => {
    expect(decls(".work-logo .work-logo-edge")).toBe("display: none;");
    const m = /@media \(max-width: ([\d.]+)px\) \{\s*\.work-logo\[data-drawn\] \.work-logo-edge \{\s*display: block;\s*\}\s*\}/.exec(css);
    expect(m).not.toBeNull();
    expect(Number(m?.[1])).toBeCloseTo(1055.98, 2);
    // the breakpoint is where the grid stops having its designed 176 columns: a 528 px logo, which is half of a 1056 px window
    expect(Math.ceil(Number(m?.[1]))).toBe(1056);
    expect(css.match(/work-logo-edge/g)?.length).toBeGreaterThanOrEqual(2);
    // nothing outside that media query shows it
    const outside = css.replace(/@media[^{]*\{(?:[^{}]*\{[^}]*\})*[^}]*\}/g, "");
    expect(outside).not.toMatch(/work-logo-edge[^{]*\{[^}]*display:\s*(?:block|inline|flex|grid)/);
  });
  it("leaves the logo as it was above that width: no rule for the box itself changes it there", () => {
    expect(decls(".work-logo")).toBe("position: relative; width: var(--logo-w); aspect-ratio: 1228 / 296;");
  });
  it("takes the column's whole width below 760 px (and keeps the logo's proportions, the box having an aspect ratio)", () => {
    expect(css).toMatch(/@media \(max-width: 759\.98px\) \{\s*\.work-page \{\s*--col: calc\(100vw - 32px\);\s*--logo-w: var\(--col\);\s*\}\s*\}/);
    expect(decls(".work-logo")).toContain("aspect-ratio: 1228 / 296");
    expect(decls(".work-page")).toContain("--logo-w: min(clamp(280px, 50vw, 820px), var(--col));");
  });
  it("adds no motion: nothing in the layer is animated or transitioned in CSS (the fade-in is inline and a hard load's only, off under reduced motion)", () => {
    expect(css).not.toMatch(/work-logo-edge[^{]*\{[^}]*(animation|transition)/);
    expect(logoArtTsx).toContain('window.matchMedia("(prefers-reduced-motion: reduce)").matches');
  });
});
