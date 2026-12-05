import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import LogoArt from "./logo-art";
import WorkLoader from "./work-loader";

const loader = renderToStaticMarkup(createElement(WorkLoader));

describe("the work loader's markup (the server's HTML)", () => {
  it("is one cover, hidden from assistive technology", () => {
    expect(loader.startsWith('<div class="work-loader" aria-hidden="true">')).toBe(true);
    expect(loader).not.toMatch(/<(h1|a|button|input)\b/);
    expect(loader).not.toContain("tabindex");
  });
  it("has no canvas: the opening's is made by script, only when the loader is joined", () => {
    expect(loader).not.toContain("<canvas");
  });
  it("has the name's letters, each with its index as --i, as home's lockup does", () => {
    const spans = [...loader.matchAll(/<span style="--i:(\d+)">([^<]*)<\/span>/g)];
    expect(spans.map((m) => Number(m[1]))).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    expect(spans.map((m) => m[2]).join("").replace(/\u00a0/g, " ")).toBe("Aditya Bhoir");
  });
  it("has the logo with its groups: one .gw and four .gl, in a box of home's view box", () => {
    expect(loader).toContain('viewBox="465 227 1228 296"');
    expect(loader.match(/class="gw"/g)).toHaveLength(1);
    expect(loader.match(/class="gl"/g)).toHaveLength(4);
  });
  it("has no id of home's logo or of the page's own, and no id twice in the document with the page's logo", () => {
    expect(loader).not.toContain('id="fragCut"');
    expect(loader).not.toContain('id="fragCutWork"');
    expect(loader).toContain('id="fragCutLoader"');
    const page = renderToStaticMarkup(createElement(LogoArt));
    const ids = [...(loader + page).matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
