import { describe, expect, it } from "vitest";
import { absoluteUrl, canonicalUrl, pageMeta, shareImageUrl } from "./page-meta";
import { SITE } from "./site";

type Tag = Record<string, string>;
const tags = () => pageMeta({ title: "A title", description: "A description.", path: "/work" }) as Tag[];
const prop = (p: string) => tags().find((t) => t.property === p)?.content;
const named = (n: string) => tags().find((t) => t.name === n)?.content;

describe("canonicalUrl", () => {
  it("is the origin and the path, absolute", () => {
    expect(canonicalUrl("/work")).toBe(`${SITE.origin}/work`);
    expect(canonicalUrl("/experience")).toBe(`${SITE.origin}/experience`);
  });

  it("keeps the root's one slash and drops every other trailing slash", () => {
    expect(canonicalUrl("/")).toBe(`${SITE.origin}/`);
    expect(canonicalUrl("")).toBe(`${SITE.origin}/`);
    expect(canonicalUrl("/work/")).toBe(`${SITE.origin}/work`);
    expect(canonicalUrl("/work//")).toBe(`${SITE.origin}/work`);
  });

  it("drops the query and the hash", () => {
    expect(canonicalUrl("/work?view=long")).toBe(`${SITE.origin}/work`);
    expect(canonicalUrl("/#reading")).toBe(`${SITE.origin}/`);
    expect(canonicalUrl("/work/?a=1#b")).toBe(`${SITE.origin}/work`);
  });

  it("takes a path without its leading slash, and an address of this site's own", () => {
    expect(canonicalUrl("work")).toBe(`${SITE.origin}/work`);
    expect(canonicalUrl(`${SITE.origin}/work/?x=1`)).toBe(`${SITE.origin}/work`);
    expect(canonicalUrl(SITE.origin)).toBe(`${SITE.origin}/`);
  });

  it("never ends in a slash but at the root", () => {
    for (const p of ["/work", "/work/", "/experience/", "/a/b/"]) expect(canonicalUrl(p)).not.toMatch(/[^/]\/$/);
  });
});

describe("the share image address", () => {
  it("is absolute and is the file in public/", () => {
    expect(shareImageUrl()).toBe(`${SITE.origin}/share.jpg`);
    expect(absoluteUrl(SITE.portraitPath)).toBe(`${SITE.origin}/portraits/aditya.jpg`);
  });
});

describe("pageMeta", () => {
  it("has the title and the description", () => {
    expect(tags()[0]).toEqual({ title: "A title" });
    expect(named("description")).toBe("A description.");
  });

  it("has an absolute canonical link for the page's own path", () => {
    expect(tags().filter((t) => t.rel === "canonical")).toEqual([{ tagName: "link", rel: "canonical", href: `${SITE.origin}/work` }]);
  });

  it("has every Open Graph tag", () => {
    expect(prop("og:type")).toBe("website");
    expect(prop("og:site_name")).toBe("FragTaco");
    expect(prop("og:title")).toBe("A title");
    expect(prop("og:description")).toBe("A description.");
    expect(prop("og:url")).toBe(`${SITE.origin}/work`);
    expect(prop("og:image")).toBe(`${SITE.origin}/share.jpg`);
    expect(prop("og:image:width")).toBe("1200");
    expect(prop("og:image:height")).toBe("630");
    expect(String(prop("og:image:alt")).length).toBeGreaterThan(20);
    expect(prop("og:locale")).toBe("en_IN");
  });

  it("has every Twitter tag", () => {
    expect(named("twitter:card")).toBe("summary_large_image");
    expect(named("twitter:title")).toBe("A title");
    expect(named("twitter:description")).toBe("A description.");
    expect(named("twitter:image")).toBe(`${SITE.origin}/share.jpg`);
  });

  it("holds no robots tag and no relative address, and no dash in the words", () => {
    expect(named("robots")).toBeUndefined();
    for (const t of tags()) for (const k of ["href", "content"]) if (/^https?:|^\//.test(t[k] ?? "")) expect(t[k]).toMatch(/^https:\/\//);
    expect(JSON.stringify(tags())).not.toMatch(/[–—]/);
  });

  it("has no tag twice", () => {
    const keys = tags().map((t) => t.property ?? t.name ?? t.rel ?? "title");
    expect(new Set(keys).size).toBe(keys.length);
  });
});
