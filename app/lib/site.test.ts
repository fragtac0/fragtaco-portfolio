import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { FALLBACK, PAGES, SITE } from "./site";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));

/** Every file under `dir` (relative to the repo's root) that is text we write: sources, content and notes, not pictures or fonts. */
function textFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(join(ROOT, dir), { withFileTypes: true })) {
    const rel = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...textFiles(rel));
    else if (/\.(tsx?|jsx?|mjs|json|css|md|txt|xml|svg)$/.test(entry.name)) out.push(rel);
  }
  return out;
}

describe("the site's address (lib/site.ts)", () => {
  it("is an https origin with no trailing slash and no path", () => {
    expect(SITE.origin).toMatch(/^https:\/\/[a-z0-9.-]+$/);
  });

  it("is written in exactly one file under app/ and content/, so a new domain is a one-line change", () => {
    const host = new URL(SITE.origin).host;
    const holders = [...textFiles("app"), ...textFiles("content")].filter((f) => {
      const text = readFileSync(join(ROOT, f), "utf8");
      return text.includes(SITE.origin) || text.includes(host);
    });
    expect(holders).toEqual([join("app", "lib", "site.ts")]);
  });

  it("is the only Vercel address under app/ and content/", () => {
    const others = [...textFiles("app"), ...textFiles("content")].filter((f) => new RegExp("vercel" + "\\.app").test(readFileSync(join(ROOT, f), "utf8")));
    // no file but the setting's own may hold one (and once the address is his own domain, none does)
    expect(others.filter((f) => f !== join("app", "lib", "site.ts"))).toEqual([]);
  });
});

describe("the words of each page", () => {
  it("are the ones the owner asked for", () => {
    expect(PAGES.home.title).toBe("Aditya Bhoir (FragTaco) - Creative Strategist, Mumbai");
    expect(PAGES.home.description).toBe(
      "Aditya Bhoir, known online as FragTaco, is a video editor and creative strategist from Mumbai. See his work for YouTube creators and brands, his experience, and how to reach him.",
    );
    expect(PAGES.work.title).toBe("Work - Aditya Bhoir (FragTaco)");
    expect(PAGES.work.description).toBe("Videos, shorts and brand work by Aditya Bhoir (FragTaco), video editor and creative strategist from Mumbai.");
    expect(PAGES.experience.title).toBe("My experience - Aditya Bhoir (FragTaco)");
    expect(PAGES.experience.description).toContain("Aditya Bhoir (FragTaco)");
  });

  it("hold no em or en dash, and every description is a sentence of search-snippet length", () => {
    expect(JSON.stringify({ SITE, PAGES, FALLBACK })).not.toMatch(/[–—]/);
    for (const p of Object.values(PAGES)) {
      expect(p.description.length).toBeGreaterThan(60);
      expect(p.description.length).toBeLessThanOrEqual(200);
      expect(p.description.endsWith(".")).toBe(true);
    }
  });
});

/** The size of a baseline or progressive JPEG, read from its first start-of-frame marker (no dependency). */
function jpegSize(file: string): { width: number; height: number } {
  const b = readFileSync(file);
  expect(b[0]).toBe(0xff);
  expect(b[1]).toBe(0xd8);
  let i = 2;
  while (i < b.length) {
    if (b[i] !== 0xff) throw new Error("not a marker");
    const marker = b[i + 1];
    if (marker === 0xff) { i++; continue; }
    const length = b.readUInt16BE(i + 2);
    // SOF0 to SOF15, except DHT (c4), JPG (c8) and DAC (cc)
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return { height: b.readUInt16BE(i + 5), width: b.readUInt16BE(i + 7) };
    i += 2 + length;
  }
  throw new Error("no frame header");
}

describe("the share picture (public/share.jpg)", () => {
  const file = join(ROOT, "public", "share.jpg");

  it("exists", () => {
    expect(existsSync(file)).toBe(true);
  });

  it("is 1200 by 630, the size the tags say, and light enough for a chat app to take", () => {
    const { width, height } = jpegSize(file);
    expect({ width, height }).toEqual({ width: SITE.share.width, height: SITE.share.height });
    expect(statSync(file).size).toBeLessThan(300 * 1024);
  });
});
