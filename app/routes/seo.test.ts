import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { meta as rootMeta } from "../root";
import { meta as experienceMeta } from "./experience";
import { meta as homeMeta } from "./_index";
import { meta as workMeta } from "./work";
import { loader as robots } from "./[robots.txt]";
import { loader as sitemap } from "./[sitemap.xml]";
import { SITE } from "../lib/site";
import socialLinks from "../../content/site/social-links.json";

type Tag = Record<string, unknown>;
// A meta function takes more than a test has: this is what these ones read.
const run = (fn: unknown, args: Record<string, unknown> = {}) => (fn as (a: unknown) => Tag[])({ params: {}, matches: [], location: {}, ...args });
const named = (tags: Tag[], n: string) => tags.find((t) => t.name === n || t.property === n)?.content;

const PAGES = [
  { path: "/", meta: homeMeta, args: { data: { socialLinks } } },
  { path: "/work", meta: workMeta, args: {} },
  { path: "/experience", meta: experienceMeta, args: {} },
];

describe.each(PAGES)("the meta of $path", ({ path, meta, args }) => {
  const tags = run(meta, args);

  it("has a title and a description", () => {
    expect(tags.some((t) => typeof t.title === "string" && t.title.length > 10)).toBe(true);
    expect(String(named(tags, "description")).length).toBeGreaterThan(60);
    expect(named(tags, "og:description")).toBe(named(tags, "description"));
  });

  it("has a canonical link for its own path", () => {
    const expected = path === "/" ? `${SITE.origin}/` : `${SITE.origin}${path}`;
    expect(tags.filter((t) => t.rel === "canonical")).toEqual([{ tagName: "link", rel: "canonical", href: expected }]);
    expect(named(tags, "og:url")).toBe(expected);
  });

  it("has the share image in Open Graph and in Twitter", () => {
    expect(named(tags, "og:image")).toBe(`${SITE.origin}/share.jpg`);
    expect(named(tags, "twitter:image")).toBe(`${SITE.origin}/share.jpg`);
    expect(named(tags, "twitter:card")).toBe("summary_large_image");
  });

  it("is not marked noindex", () => {
    expect(named(tags, "robots")).toBeUndefined();
  });
});

describe("the structured data", () => {
  // It is rendered by root.tsx's Layout, once, with the response's nonce (lib/structured-data.ts has its own test). A script in a route's `meta`
  // would be made again in the browser on every return to that page, with no nonce.
  it("is in no page's meta", () => {
    for (const m of [homeMeta, workMeta, experienceMeta, rootMeta]) expect(run(m).some((t) => "script:ld+json" in t)).toBe(false);
  });

  it("is rendered by the root's Layout with the nonce, and not on an error page", () => {
    const root = readFileSync(new URL("../root.tsx", import.meta.url), "utf8");
    expect(root).toContain('{failed ? null : <script type="application/ld+json" nonce={nonce} dangerouslySetInnerHTML={{ __html: STRUCTURED_DATA }} />}');
  });
});

describe("the root's meta", () => {
  it("gives a page with no meta of its own a title and a description", () => {
    const tags = run(rootMeta);
    expect(tags.some((t) => typeof t.title === "string")).toBe(true);
    expect(named(tags, "description")).toBeTruthy();
    expect(named(tags, "robots")).toBeUndefined();
  });

  it("marks an error page noindex and gives it no canonical and no description to show for it", () => {
    for (const error of [{ status: 404, statusText: "Not Found", data: null, internal: false }, new Error("boom")]) {
      const tags = run(rootMeta, { error });
      expect(named(tags, "robots")).toBe("noindex");
      expect(tags.some((t) => t.rel === "canonical")).toBe(false);
      expect(tags.some((t) => typeof t.title === "string")).toBe(true);
    }
  });

  it("names the error: a page that is not there, or something that went wrong", () => {
    const title = (error: unknown) => run(rootMeta, { error }).find((t) => typeof t.title === "string")?.title;
    expect(title({ status: 404, statusText: "Not Found", data: null, internal: false })).toBe("Page not found - FragTaco");
    expect(title(new Error("boom"))).toBe("Something went wrong - FragTaco");
  });
});

describe("/robots.txt", () => {
  const res = robots();

  it("answers as plain text, cached in public for an hour", () => {
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("text/plain; charset=utf-8");
    expect(res.headers.get("Cache-Control")).toBe("public, max-age=3600");
  });

  it("allows everything but /api/ and names the sitemap with its absolute address", async () => {
    const lines = (await res.text()).split("\n");
    expect(lines).toContain("User-agent: *");
    expect(lines).toContain("Allow: /");
    expect(lines).toContain("Disallow: /api/");
    expect(lines).toContain(`Sitemap: ${SITE.origin}/sitemap.xml`);
    expect(lines.filter((l) => l.startsWith("Disallow:"))).toEqual(["Disallow: /api/"]);
  });
});

describe("/sitemap.xml", () => {
  const res = sitemap();

  it("answers as XML, cached in public for an hour", () => {
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("application/xml; charset=utf-8");
    expect(res.headers.get("Cache-Control")).toBe("public, max-age=3600");
  });

  it("lists the three pages and no redirect, with no lastmod", async () => {
    const xml = await res.text();
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(xml).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
    expect([...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])).toEqual([`${SITE.origin}/`, `${SITE.origin}/work`, `${SITE.origin}/experience`]);
    expect(xml).not.toContain("lastmod");
    for (const redirect of ["timeline", "long-form", "short-form"]) expect(xml).not.toContain(redirect);
  });
});
