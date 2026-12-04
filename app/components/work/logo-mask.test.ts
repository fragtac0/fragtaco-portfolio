import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LOGO_NODES } from "../home/hero/logo-nodes";
import { LOADER_MASK_ID, WORK_MASK_ID, logoNodes } from "./logo-mask";

const markup = (nodes: unknown[]) => renderToStaticMarkup(createElement("svg", null, ...(nodes as never[])));

describe("logoNodes", () => {
  const home = markup(LOGO_NODES);
  const work = markup(logoNodes());

  it("the home page's logo has the mask under its own id (the source is not changed)", () => {
    expect(home).toContain('id="fragCut"');
    expect(home).toContain("url(#fragCut)");
  });

  it("gives the page's copy a mask id of its own, and every reference follows", () => {
    expect(work).not.toContain('id="fragCut"');
    expect(work).not.toContain("url(#fragCut)");
    expect(work).toContain(`id="${WORK_MASK_ID}"`);
    expect(work).toContain(`url(#${WORK_MASK_ID})`);
  });

  it("changes nothing but the id and what points at it", () => {
    expect(work.split(WORK_MASK_ID).join("fragCut")).toBe(home);
  });

  it("the two copies can be in one document with no id twice", () => {
    const ids = [...(home + work).matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("the loader cover's copy has a third id, so home's, the page's and the cover's logos can all be in one document", () => {
    const cover = markup(logoNodes(LOADER_MASK_ID));
    expect(LOADER_MASK_ID).not.toBe(WORK_MASK_ID);
    expect(cover).toContain(`id="${LOADER_MASK_ID}"`);
    expect(cover).toContain(`url(#${LOADER_MASK_ID})`);
    expect(cover.split(LOADER_MASK_ID).join("fragCut")).toBe(home);
    const ids = [...(home + work + cover).matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
