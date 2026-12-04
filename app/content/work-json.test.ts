import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { WorkSchema } from "./schemas";
import { SHORT_COLUMNS } from "../components/work/work-grid";
import { youtubeId } from "./work-media";

const readWorkJson = (): unknown =>
  JSON.parse(readFileSync(path.join(process.cwd(), "content", "site", "work.json"), "utf8"));

const collectStrings = (value: unknown): string[] => {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(collectStrings);
  if (value && typeof value === "object") return Object.values(value).flatMap(collectStrings);
  return [];
};

describe("work.json", () => {
  const work = WorkSchema.parse(readWorkJson());

  it("parses and holds the real long form and short form lists", () => {
    expect(work.stack).toHaveLength(8);
    expect(work.longForm).toHaveLength(21);
    expect(work.shortForm).toHaveLength(21);
    expect(work.clients).toHaveLength(14);
  });

  it("makes every short an Instagram reel or a YouTube short, with its id from its address and no placeholder left", () => {
    for (const v of work.shortForm) {
      const url = new URL(v.url);
      if (v.source === "instagram") {
        expect(url.hostname).toBe("www.instagram.com");
        expect(url.pathname).toMatch(/^\/reel\/[A-Za-z0-9_-]+\/$/);
        expect(v.id).toBe(`ig-${url.pathname.split("/")[2]}`);
      } else {
        expect(v.source).toBe("youtube");
        expect(url.pathname).toMatch(/^\/shorts\//);
        expect(v.id).toBe(`yt-${youtubeId(v.url)}`);
      }
      expect(v.for).not.toBe("Placeholder");
    }
    expect(work.shortForm.filter((v) => v.source === "youtube")).toHaveLength(3);
    expect(new Set(work.shortForm.map((v) => v.url)).size).toBe(work.shortForm.length);
  });

  it("keeps the share tracking off every short's address (nothing after the path)", () => {
    for (const v of work.shortForm) {
      const url = new URL(v.url);
      expect(url.search).toBe("");
      expect(url.hash).toBe("");
    }
  });

  it("never puts the two Atique Kudchi reels beside or above each other, at any of the grid's column counts (the owner's note)", () => {
    const at = (id: string) => work.shortForm.findIndex((v) => v.id === id);
    const a = at("ig-DWY-H3pS-mB");
    const b = at("ig-DYXO8t0s-Ia");
    expect(a).toBeGreaterThanOrEqual(0);
    expect(b).toBeGreaterThanOrEqual(0);
    for (const cols of SHORT_COLUMNS) {
      const sameRow = Math.floor(a / cols) === Math.floor(b / cols);
      expect(sameRow && Math.abs(a - b) === 1, `side by side at ${cols} columns`).toBe(false);
      expect(Math.abs(a - b) === cols, `one above the other at ${cols} columns`).toBe(false);
    }
  });

  it("keeps the owner's order for the shorts, but for the one he asked to move", () => {
    expect(work.shortForm.map((v) => v.id.replace(/^(ig|yt)-/, ""))).toEqual([
      "DfXC6IBOmiy", "DcGh1SijcRN", "DdBBp3eIiZ7", "DWTqSygDSdS", "lRohArXMeJ8", "DWY-H3pS-mB", "DPoUQ0lDMad",
      "DYXO8t0s-Ia", "DPWURCjDKlg", "DAqenHOo0Xu", "C-IKYTaS69Q", "s75uHy9C-Zg", "DIRIzigSczh", "DRugNdnDDUT",
      "DIWb6Y1yAy5", "C_afUweBetO", "DNQkPcdyhZl", "DKpOBwSyTvL", "s4VzS7wJTSo", "DV_PbmpCNk-", "DQySTIFDM_e",
    ]);
  });

  it("points every short's cover, when it has one, at a file that exists under public", () => {
    for (const v of work.shortForm) {
      if (v.cover === undefined) continue;
      expect(v.cover.startsWith("/")).toBe(true);
      expect(existsSync(path.join(process.cwd(), "public", v.cover))).toBe(true);
    }
  });

  it("makes every long form item a YouTube video with its own 11-character id, none twice", () => {
    for (const v of work.longForm) {
      expect(v.source).toBe("youtube");
      expect(youtubeId(v.url)).not.toBeNull();
      expect(v.id).toBe(`yt-${youtubeId(v.url)}`);
    }
    expect(new Set(work.longForm.map((v) => v.url)).size).toBe(work.longForm.length);
  });

  it("starts the long form list with the twelve listed videos, in order", () => {
    const first = [
      "9hkHhSmcA9s", "FKc_IY2oQK4", "yTF_aczKJzg", "o321t-rfScA", "-_ovL8w1TMM", "pjMlXwicWMw",
      "dU1E51HJ688", "JIkttg_SUg8", "5_d7HivYULE", "ZDk9QKOLoLA", "67tM7Vb_-HU", "wit1TTy0UWY",
    ];

    expect(work.longForm.slice(0, 12).map((v) => youtubeId(v.url))).toEqual(first);
  });

  it("lists the six designations in order and a showreel that is not delivered yet", () => {
    expect(work.designations).toEqual([
      "Video Editor",
      "Social Media Manager",
      "Graphics Designer",
      "Videographer",
      "Motion Graphic Designer",
      "Creator",
    ]);
    expect(work.showreel).toEqual({ length: "1 min" });
  });

  it("names the clients in order, with a link where one is confirmed", () => {
    expect(work.clients.map((c) => c.name)).toEqual([
      "Roshan Kotla",
      "SCALER",
      "Bharat in Germany!",
      "All Risk is Creative",
      "Edit Perfumes",
      "ishtum",
      "Frido",
      "Nykaa",
      "Vaseline",
      "Upstox",
      "antimattr",
      "House of Govinda",
      "POP UPI",
      "Terractive",
    ]);
    const byName = Object.fromEntries(work.clients.map((c) => [c.name, c.url]));
    expect(byName["Roshan Kotla"]).toBe("https://www.youtube.com/@RoshanKotla");
    expect(byName.Frido).toBe("https://www.instagram.com/myfrido/");
    expect(byName.Nykaa).toBe("https://www.instagram.com/mynykaa/");
    expect(byName.Vaseline).toBe("https://www.instagram.com/vaselineindia/");
    expect(byName["POP UPI"]).toBe("https://www.instagram.com/popclubofficial/");
    expect(byName.Terractive).toBe("https://www.instagram.com/terractive.in/");
    expect(byName["Edit Perfumes"]).toBe("https://www.instagram.com/editing.everyday/");
    expect(byName.ishtum).toBe("https://www.instagram.com/ish_tum/");
    expect(byName["House of Govinda"]).toBe("https://www.instagram.com/thehouseofgovinda/");
    expect(byName.antimattr).toBe("https://www.instagram.com/antimattr.in/");
    expect(byName.Upstox).toBe("https://www.youtube.com/@UpstoxOfficial");
    // every client has an address now (a client without one would be a plain tag: the page handles it)
    expect(work.clients.every((c) => c.url !== undefined)).toBe(true);
  });

  it("keeps a long form video's view count, when it has one, a whole number of 0 or more (the page shows no views line without one)", () => {
    for (const v of work.longForm) {
      if (v.views === undefined) continue;
      expect(Number.isInteger(v.views)).toBe(true);
      expect(v.views).toBeGreaterThanOrEqual(0);
    }
  });

  it("points every stack icon at a file that exists under public/stack", () => {
    for (const item of work.stack) {
      if (item.icon === undefined) continue;

      expect(existsSync(path.join(process.cwd(), "public", item.icon))).toBe(true);
    }
  });

  it("points every client avatar at a file that exists under public", () => {
    for (const client of work.clients) {
      if (client.avatar === undefined) continue;
      expect(client.avatar.startsWith("/")).toBe(true);
      expect(existsSync(path.join(process.cwd(), "public", client.avatar))).toBe(true);
    }
  });

  it("keeps the tools in the old tech stack's order", () => {
    expect(work.stack.map((item) => item.mark)).toEqual([
      "Pr", "Ae", "Fc", "Bl", "Ps", "Ai", "Fg", "Lr",
    ]);
  });

  it("has an intro of at most 20 words", () => {
    expect(work.intro.text.trim().split(/\s+/).length).toBeLessThanOrEqual(20);
  });

  it("has no em or en dash in any string", () => {
    const dashes = collectStrings(readWorkJson()).filter((s) => /[\u2013\u2014]/.test(s));

    expect(dashes).toEqual([]);
  });
});
