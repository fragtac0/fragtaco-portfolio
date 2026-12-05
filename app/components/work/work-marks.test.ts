import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { WorkVideo } from "../../types";
import { contrast } from "../../styles/contrast";
import FeaturedGrid from "./featured-grid";
import { ConceptLine, Marker } from "./marks";
import { ShortCell, VideoCell } from "./work-cells";

const video = (over: Partial<WorkVideo> = {}): WorkVideo => ({
  id: "yt-9hkHhSmcA9s",
  title: "Why MBA is a Complete Waste Of Money",
  for: "Roshan Kotla",
  year: 2026,
  url: "https://www.youtube.com/watch?v=9hkHhSmcA9s",
  source: "youtube",
  views: 8280,
  ...over,
});

const text = (html: string) => html.replace(/<[^>]*>/g, "");

describe("the cells show no year", () => {
  it("a long form cell has the channel tag, the title and the views, and no year anywhere (not in its name either)", () => {
    const html = renderToStaticMarkup(createElement(VideoCell, { video: video(), eager: true }));
    expect(html).toContain("[ROSHAN KOTLA]");
    expect(html).toContain("Why MBA is a Complete Waste Of Money");
    expect(html).toContain("8.3K views");
    expect(html).not.toContain("2026");
    expect(html).not.toMatch(/\[\d{4}\]/);
  });

  it("a short has its title and nothing under it", () => {
    const html = renderToStaticMarkup(createElement(ShortCell, { video: video({ id: "ig-abc", title: "Cut in 30", year: 2023 }) }));
    expect(html).toContain("Cut in 30");
    expect(html).not.toContain("2023");
    expect(html).not.toContain("work-sy");
    expect(html.match(/class="work-st"/g)).toHaveLength(1);
  });
});

describe("a short's cell", () => {
  const reel = video({ id: "ig-abc", title: "The real Black Forest cake", for: "Bharat in Germany!", url: "https://www.instagram.com/reel/abc/", source: "instagram" });

  it("is one link to the reel in a new tab, named by its title, who it was for and where it opens", () => {
    const html = renderToStaticMarkup(createElement(ShortCell, { video: reel }));
    expect(html.match(/<a /g)).toHaveLength(1);
    expect(html).toContain('href="https://www.instagram.com/reel/abc/"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain('aria-label="The real Black Forest cake, Bharat in Germany!, Instagram reel, opens in a new tab"');
  });

  it("without a cover is a plain tile with the two letters of where it opens, the bracket tag under it, and loads no picture", () => {
    const html = renderToStaticMarkup(createElement(ShortCell, { video: reel }));
    expect(html).toContain('<span class="work-short-tag">[BHARAT IN GERMANY!]</span>');
    expect(html).toContain('<span class="work-tile-src">IG</span>');
    expect(html).not.toContain("<img");
  });

  it("a YouTube short with no cover says so, and shows YouTube's portrait thumbnail, loaded when it is viewed, with no alt text", () => {
    const html = renderToStaticMarkup(
      createElement(ShortCell, { video: video({ id: "yt-x", url: "https://www.youtube.com/shorts/lRohArXMeJ8", source: "youtube" }) }),
    );
    expect(html).toContain("YouTube short, opens in a new tab");
    expect(html).toContain('<span class="work-tile-src">YT</span>');
    expect(html).toContain('src="https://i.ytimg.com/vi/lRohArXMeJ8/oar2.jpg"');
    expect(html).toContain('width="180"');
    expect(html).toContain('height="320"');
    expect(html).toContain('alt=""');
    expect(html).toContain('loading="lazy"');
    expect(html).toContain('decoding="async"');
  });

  it("a YouTube short that has a cover shows its own, not YouTube's", () => {
    const html = renderToStaticMarkup(
      createElement(ShortCell, { video: video({ id: "yt-x", url: "https://www.youtube.com/shorts/lRohArXMeJ8", source: "youtube", cover: "/work/shorts/yt-x.jpg" }) }),
    );
    expect(html).toContain('src="/work/shorts/yt-x.jpg"');
    expect(html).not.toContain("ytimg");
  });

  it("a YouTube short whose address holds no video id has a plain tile (nothing to ask YouTube for)", () => {
    const html = renderToStaticMarkup(createElement(ShortCell, { video: video({ id: "yt-x", url: "https://www.youtube.com/@someone", source: "youtube" }) }));
    expect(html).not.toContain("<img");
  });

  it("with a cover shows the still in the tile, lazily, with no alt text, and keeps the tag under it", () => {
    const html = renderToStaticMarkup(createElement(ShortCell, { video: { ...reel, cover: "/work/shorts/ig-abc.webp" } }));
    expect(html).toContain('src="/work/shorts/ig-abc.webp"');
    expect(html).toContain('alt=""');
    expect(html).toContain('loading="lazy"');
    expect(html).toContain('<span class="work-short-tag">[BHARAT IN GERMANY!]</span>');
    expect(html).toContain('<span class="work-tile-src">IG</span>');
  });

  it("a short from somewhere else has no letters in the corner", () => {
    const html = renderToStaticMarkup(createElement(ShortCell, { video: video({ id: "o", url: "https://example.com/v", source: "other" }) }));
    expect(html).not.toContain("work-tile-src");
    expect(html).toContain("short, opens in a new tab");
  });
});

describe("the comment markers", () => {
  it("are their own elements in the accent class, hidden from assistive technology", () => {
    const html = renderToStaticMarkup(createElement(Marker, null, "// "));
    expect(html).toBe('<span class="work-mark" aria-hidden="true">// </span>');
  });

  it("round the concept line leave its words as they were", () => {
    const html = renderToStaticMarkup(createElement(ConceptLine));
    expect(html.match(/class="work-mark" aria-hidden="true"/g)).toHaveLength(2);
    expect(text(html.replace(/<span class="work-mark"[^>]*>[^<]*<\/span>/g, ""))).toBe("Concept to publish, one person");
    expect(text(html)).toBe("/* Concept to publish, one person */");
  });

});

describe("a featured grid's heading", () => {
  const grid = (kind: "long" | "short", heading: string, rest: WorkVideo[] = []) =>
    renderToStaticMarkup(createElement(FeaturedGrid<WorkVideo>, { kind, heading, featured: [video({ id: "a" })], rest, renderItem: () => null }));

  it("is an h2 that labels the grid, written as it is read (the stylesheet makes it capitals), and there is no comment row", () => {
    const html = grid("short", "Featured Short Form");
    const id = /<h2 id="([^"]+)" class="work-fh">Featured Short Form<\/h2>/.exec(html)?.[1];
    expect(id).toBeDefined();
    expect(html).toContain(`aria-labelledby="${id}"`);
    expect(html).not.toContain("work-cm");
    expect(html).not.toContain("aria-live");
    expect(html).not.toContain("1 of 1");
    expect(html).not.toContain("work-mark");
  });

  it("has a rule under the heading and a closing rule, and one more above the button where there is one (the page's own rule is above the first heading)", () => {
    const rules = (html: string) => html.match(/class="work-rule"/g)?.length ?? 0;
    expect(rules(grid("long", "Featured Long Form"))).toBe(2);
    expect(rules(grid("long", "Featured Long Form", [video({ id: "b" })]))).toBe(3);
  });
});

describe("the headings in the stylesheet", () => {
  const css = readFileSync(new URL("./work.css", import.meta.url), "utf8");

  it("sets a heading in capitals at 28px, and on a phone lets the size follow the room so that FEATURED SHORT FORM stays on one line", () => {
    expect(css).toMatch(/\.work-fh \{\s*font: 800 28px \/ 1 Doto, monospace;\s*text-transform: uppercase;/);
    const phone = /@media \(max-width: 759\.98px\) \{[^@]*?\.work-fh \{\s*font-size: min\(28px, calc\(\(100vw - 68px\) \/ 11\.5\)\);/.exec(css);
    expect(phone).not.toBeNull();
  });

  it("no longer has a comment row's rule", () => {
    expect(css).not.toContain(".work-cm {");
  });
});

describe("the accent in the stylesheet", () => {
  const css = readFileSync(new URL("./work.css", import.meta.url), "utf8");
  const uses = [...css.matchAll(/var\(--accent\)/g)].length;

  it("is used in exactly six places: the plus marks, the changing designation, the comment markers, the My experience pill, and the channel tag on hover and on focus", () => {
    expect(uses).toBe(6);
    const rules = [...css.matchAll(/([^{}]+)\{([^{}]*var\(--accent\)[^{}]*)\}/g)].map((m) => m[1].replace(/\/\*[\s\S]*?\*\//g, "").trim());
    expect(rules).toEqual([
      ".work-x::before,\n.work-x::after",
      ".work-hey-chg",
      ".work-mark",
      ".work-pill.work-pill-go,\n.work-pill.work-pill-go:hover",
      ".work-page a.work-vid:not(.work-reel):focus-visible .work-tags",
      ".work-page a.work-vid:not(.work-reel):hover .work-tags",
    ]);
  });

  it("puts the ground's dark on the My experience pill at more than 4.5 to 1", () => {
    const tokens = readFileSync(new URL("../../styles/tokens.css", import.meta.url), "utf8");
    const token = (name: string) => new RegExp(`${name}:\\s*(#[0-9a-f]{6});`, "i").exec(tokens)?.[1] as string;
    expect(contrast(token("--ground"), token("--accent"))).toBeGreaterThan(4.5);
    expect(css).toMatch(/\.work-pill\.work-pill-go\s*\{[^}]*color: var\(--ground\);/);
  });

  it("never writes the orange as a colour of its own", () => {
    expect(css).not.toMatch(/#fc4c00/i);
    expect(css).not.toMatch(/252,\s*76,\s*0/);
  });

  it("changes the tag's colour over 150ms with the site's ease", () => {
    expect(css).toMatch(/\.work-tags\s*\{\s*transition: color 150ms var\(--ease-panel\);/);
  });
});
