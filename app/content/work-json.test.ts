import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { WorkSchema } from "./schemas";
import { SHORT_COLUMNS } from "../components/work/work-grid";
import { featuredLong, orderLong } from "../components/work/work-select";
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
    expect(work.clients).toHaveLength(19);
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

  it("never puts the two reels that were made for Atique Kudchi (tagged Frido now) beside or above each other, at any of the grid's column counts (the owner's note)", () => {
    const at = (id: string) => work.shortForm.findIndex((v) => v.id === id);
    const a = at("ig-DWY-H3pS-mB");
    const b = at("ig-DYXO8t0s-Ia");
    expect(a).toBeGreaterThanOrEqual(0);
    expect(b).toBeGreaterThanOrEqual(0);
    expect(work.shortForm[a].for).toBe("Frido");
    expect(work.shortForm[b].for).toBe("Frido");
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

  it("tags the shorts by who they were for: the reels that were Atique Kudchi's are Frido, and the owner's own are Personal", () => {
    const tags = work.shortForm.map((v) => v.for);
    expect(tags).not.toContain("Atique Kudchi");
    expect(tags).not.toContain("FragTaco");
    expect(work.shortForm.filter((v) => v.for === "Frido").map((v) => v.id)).toEqual(["ig-DWY-H3pS-mB", "ig-DYXO8t0s-Ia"]);
    expect(work.shortForm.filter((v) => v.for === "Personal").map((v) => v.id)).toEqual(["ig-DPoUQ0lDMad", "ig-DPWURCjDKlg", "ig-DAqenHOo0Xu", "ig-C-IKYTaS69Q"]);
  });

  it("points every short's cover, when it has one, at a file that exists under public", () => {
    for (const v of work.shortForm) {
      if (v.cover === undefined) continue;
      expect(v.cover.startsWith("/")).toBe(true);
      expect(existsSync(path.join(process.cwd(), "public", v.cover))).toBe(true);
    }
  });

  it("gives every Instagram short a cover named after its id under public/work/shorts, and every file there belongs to one; the YouTube Shorts have none (the page asks YouTube)", () => {
    const files = readdirSync(path.join(process.cwd(), "public", "work", "shorts")).filter((f) => !f.startsWith("."));
    const instagram = work.shortForm.filter((v) => v.source === "instagram");
    expect(instagram).toHaveLength(18);
    for (const v of instagram) expect(v.cover, v.id).toBe(`/work/shorts/${v.id}.jpg`);
    expect(files.sort()).toEqual(instagram.map((v) => `${v.id}.jpg`).sort());
    for (const v of work.shortForm.filter((x) => x.source === "youtube")) expect(v.cover, v.id).toBeUndefined();
  });

  it("orders the long form newest year first, a channel's videos kept apart, as the owner asked (2026 pinned, by id)", () => {
    const out = orderLong(work.longForm);
    expect(out.slice(0, 16).map((v) => `${v.for} ${v.views}`)).toEqual([
      "Roshan Kotla 799044",
      "SCALER 632873",
      "All Risk is Creative 59602",
      "Roshan Kotla 95717",
      "SCALER 12899",
      "All Risk is Creative 24560",
      "Roshan Kotla 91638",
      "All Risk is Creative 1700",
      "SCALER 953",
      "All Risk is Creative 1655",
      "Roshan Kotla 8280",
      "All Risk is Creative 1404",
      "Samder Khangarot 692",
      "All Risk is Creative 551",
      "Samder Khangarot 78",
      "All Risk is Creative 402",
    ]);
    expect(out.slice(0, 16).map((v) => v.id)).toEqual([
      "yt-o321t-rfScA", "yt-pjMlXwicWMw", "yt-x9Y46uLTBII", "yt-yTF_aczKJzg", "yt--_ovL8w1TMM", "yt-qUgTxEgefI0", "yt-FKc_IY2oQK4", "yt-NqanK_RY-JI",
      "yt-dU1E51HJ688", "yt-B3N4HFdmlzw", "yt-9hkHhSmcA9s", "yt-FOoyGkjnmnk", "yt-kljyWIun3hc", "yt-QJTryps5RZA", "yt-dwLzJdvj63s", "yt-E13RNse11ao",
    ]);
    // then the five older ones, all one channel, so they sit together: 2025 by views, then 2024, then 2023
    expect(out.slice(16).map((v) => `${v.year} ${v.for} ${v.views}`)).toEqual([
      "2025 Bharat in Germany! 192258",
      "2025 Bharat in Germany! 18718",
      "2025 Bharat in Germany! 9546",
      "2024 Bharat in Germany! 119583",
      "2023 Bharat in Germany! 101047",
    ]);
    expect(out).toHaveLength(work.longForm.length);
  });

  it("shows the first six of that order first, and none of the long form is marked featured", () => {
    expect(work.longForm.some((v) => v.featured === true)).toBe(false);
    const out = orderLong(work.longForm);
    expect(featuredLong(out)).toHaveLength(6);
    expect(featuredLong(out).map((v) => v.id)).toEqual(out.slice(0, 6).map((v) => v.id));
  });

  it("keeps a long form channel's videos apart in 2026 wherever that can be avoided (never two in a row until the last of the year)", () => {
    const year = orderLong(work.longForm).filter((v) => v.year === 2026);
    for (let i = 1; i < year.length; i++) expect(year[i].for, `at ${i}`).not.toBe(year[i - 1].for);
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

  it("lists the five designations in order, the social one last", () => {
    expect(work.designations).toEqual([
      "Video Editor",
      "Videographer",
      "Graphic Designer",
      "Motion Graphics Designer",
      "Social Media Manager",
    ]);
  });

  it("has the recent work cell: 35 sec, the YouTube video it opens, the silent loop and its poster, both files in public/work", () => {
    expect(work.showreel).toEqual({
      length: "35 sec",
      label: "Recent work",
      line: "A highlight of my recent work.",
      url: "https://www.youtube.com/watch?v=lbf5MSALiB8",
      poster: "/work/recent-work.jpg",
      video: "/work/recent-work.mp4",
    });
    expect(youtubeId(work.showreel.url ?? "")).toBe("lbf5MSALiB8");
    for (const file of [work.showreel.video, work.showreel.poster]) {
      expect(file).toMatch(/^\//);
      expect(existsSync(path.join(process.cwd(), "public", file ?? "missing")), `${file} is under public/`).toBe(true);
    }
  });

  it("keeps the loop small: under 4 MB, so a visitor who scrolls to it is not made to wait", () => {
    expect(statSync(path.join(process.cwd(), "public", "work", "recent-work.mp4")).size).toBeLessThan(4 * 1024 * 1024);
  });

  it("never calls the cell a showreel in any word the page shows", () => {
    const words = collectStrings(work.showreel).filter((word) => !word.startsWith("/") && !word.startsWith("https://"));
    expect(words.length).toBeGreaterThan(0);
    for (const word of words) expect(word).not.toMatch(/showreel/i);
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
      "Licious",
      "Elra",
      "Savaari Foods",
      "Scalpe",
      "Supa",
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
    expect(byName.Licious).toBe("https://www.instagram.com/licious_foods/");
    expect(byName["Savaari Foods"]).toBe("https://www.instagram.com/savaarifoods/");
    expect(byName.Supa).toBe("https://heysupa.com/");
    // Elra and Scalpe have no confirmed page yet: no address, so the page shows each name as plain text
    expect(work.clients.filter((c) => c.url === undefined).map((c) => c.name)).toEqual(["Elra", "Scalpe"]);
    expect(work.clients.map((c) => c.id)).toEqual(Array.from({ length: 19 }, (_, i) => `ft-client-${String(i + 1).padStart(2, "0")}`));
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
