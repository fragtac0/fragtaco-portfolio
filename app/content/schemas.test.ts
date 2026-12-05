import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  BooksSectionSchema,
  BrainFactSchema,
  BrainSchema,
  CreditsPersonSchema,
  CreditsSchema,
  HeroPaintingSchema,
  HeroPaintingsSchema,
  HomeContentSchema,
  VideosFileSchema,
  WorkClientSchema,
  WorkSchema,
  WorkStackItemSchema,
  WorkVideoSchema,
} from "./schemas";

const readSiteJson = (fileName: string): unknown =>
  JSON.parse(
    readFileSync(path.join(process.cwd(), "content", "site", fileName), "utf8"),
  );

const collectStrings = (value: unknown): string[] => {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(collectStrings);
  if (value && typeof value === "object") {
    return Object.values(value).flatMap(collectStrings);
  }
  return [];
};

const validBook = {
  id: "story",
  title: "Story",
  author: "Robert McKee",
  pages: 466,
  isbn: "9780060391683",
  heightIn: 9.5,
  aspect: 0.66,
  color: "#151312",
  style: "band",
  note: "Placeholder for one or two lines on why this book stays with you.",
};

const validVideo = {
  id: "GrtKxfATyTw",
  title: "t",
  channel: "c",
  channelUrl: "https://www.youtube.com/@c",
  subscribers: "158K",
  thumb: "sd",
};

describe("books.json", () => {
  const books = BooksSectionSchema.parse(readSiteJson("books.json"));

  it("holds 8 books", () => {
    expect(books.items).toHaveLength(8);
  });

  it("has unique ids", () => {
    const ids = books.items.map((book) => book.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("home.json", () => {
  const raw = readSiteJson("home.json");

  it("parses with HomeContentSchema", () => {
    expect(() => HomeContentSchema.parse(raw)).not.toThrow();
  });

  it("carries the new hero roles and two intro paragraphs: who he is, then his last role and his freelance practice", () => {
    const home = HomeContentSchema.parse(raw);
    expect(home.hero.roles).toBe("Editor - Creative - Design");
    expect(home.about.paragraphs).toHaveLength(2);
    expect(home.about.paragraphs[1]).toBe(
      "Most recently, I led content strategy end-to-end for Bharat in Germany (editing, packaging, and publishing cadence across YouTube and Instagram). In December 2025 I left that full-time role to start my own freelance practice, working with agencies, brands and YouTube channels on everything from long-form documentaries to short-form videos, podcasts and more.",
    );
    expect(home.about.paragraphs.join(" ")).not.toMatch(/gaming montages|collecting references/);
  });

  it("contains no em dash anywhere", () => {
    expect(collectStrings(raw).filter((s) => s.includes("—"))).toEqual([]);
  });

  it("holds the four facts on the brain: the rank, the chess pawn and the McLaren mark with their pictures, and the cat with none yet", () => {
    const home = HomeContentSchema.parse(raw);
    expect(home.brain.rank).toEqual({ title: "Ascendant 1", note: "Valorant rank", image: "/brain/ascendant-1.webp" });
    expect(home.brain.chess).toEqual({ title: "1000+ Elo", note: "Still hanging my queen", image: "/brain/chess-pawn.webp" });
    expect(home.brain.cat.title).toBe("Cat dad");
    expect(home.brain.cat.image).toBeUndefined();
    expect(home.brain.team).toEqual({ title: "Team Papaya", note: "Whatever it takes", image: "/brain/mclaren-mark.webp" });
  });

  it("ends the credits on a line of thanks, which the card may also do without", () => {
    const { credits } = HomeContentSchema.parse(raw);
    expect(credits.thanks).toBe("Special thanks to my girlfriend, Yashashvi, for being the best and for supporting everything I do.");
    const { thanks: _omitted, ...without } = credits;
    expect(CreditsSchema.safeParse(without).success).toBe(true);
    expect(CreditsSchema.safeParse({ ...without, thanks: "" }).success).toBe(false);
  });

  it("adds the Chess.com and McLaren notice after the Trademarks line", () => {
    const { facts } = HomeContentSchema.parse(raw).credits;
    expect(facts.map((f) => f.label)).toEqual(["Paintings", "Trademarks", "Other marks"]);
    expect(facts[2]?.value).toBe(
      "The Chess.com pawn and the McLaren speedmark are trademarks of their owners, Chess.com, LLC and McLaren Racing Limited. This site is not affiliated with or endorsed by either.",
    );
  });

  it("carries Riot's notice among the credits", () => {
    const home = HomeContentSchema.parse(raw);
    const notice = home.credits.facts.find((f) => f.label === "Trademarks");
    expect(notice?.value).toBe(
      "Valorant and its rank badges are trademarks of Riot Games, Inc. This site is not endorsed by Riot Games and does not reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties.",
    );
  });

  it("credits Ohshin and Nina as design inspiration, Nina with no photo and only her site", () => {
    const { people } = HomeContentSchema.parse(raw).credits;
    expect(people.map((p) => [p.name, p.role])).toEqual([
      ["Ohshin Bhat", "Design inspiration"],
      ["Nina", "Design inspiration"],
    ]);
    expect(people[0]?.links.map((l) => l.url)).toEqual([
      "https://ohshin.dev/",
      "https://github.com/ohshinbhat",
      "https://x.com/ohshinbhat",
    ]);
    expect(people[1]?.image).toBeUndefined();
    expect(people[1]?.links.map((l) => l.url)).toEqual(["https://niinale.com/"]);
  });

  it("points the credits photo at a file that is in public/", () => {
    const { people } = HomeContentSchema.parse(raw).credits;
    for (const person of people) {
      if (person.image) expect(existsSync(path.join(process.cwd(), "public", person.image)), person.name).toBe(true);
    }
  });

  it("points the badge, the pawn and the McLaren mark at files that are in public/", () => {
    const home = HomeContentSchema.parse(raw);
    for (const fact of [home.brain.rank, home.brain.chess, home.brain.team]) {
      expect(existsSync(path.join(process.cwd(), "public", fact.image ?? "missing")), fact.title).toBe(true);
    }
  });

  it("does not take a home page without its brain", () => {
    const { brain: _brain, ...without } = raw as Record<string, unknown>;
    expect(HomeContentSchema.safeParse(without).success).toBe(false);
  });
});

describe("BrainFactSchema", () => {
  const fact = { title: "Cat dad", note: "Full time" };

  it("accepts a fact with no picture, and one with a picture under public/", () => {
    expect(BrainFactSchema.safeParse(fact).success).toBe(true);
    expect(BrainFactSchema.safeParse({ ...fact, image: "/brain/cat.webp" }).success).toBe(true);
    expect(BrainFactSchema.safeParse({ ...fact, image: "/brain/cat-1.PNG" }).success).toBe(true);
  });

  it("rejects an empty title or note", () => {
    expect(BrainFactSchema.safeParse({ ...fact, title: "" }).success).toBe(false);
    expect(BrainFactSchema.safeParse({ ...fact, note: "" }).success).toBe(false);
    expect(BrainFactSchema.safeParse({ title: "Cat dad" }).success).toBe(false);
  });

  it("rejects a picture that is not a path to an image file", () => {
    for (const image of ["", "cat.webp", "//cdn.example.com/cat.webp", "https://example.com/cat.webp", "/brain/cat", "/brain/cat.gif", "/brain/../cat.txt"]) {
      expect(BrainFactSchema.safeParse({ ...fact, image }).success, image).toBe(false);
    }
  });

  it("needs all four facts on the brain", () => {
    expect(BrainSchema.safeParse({ rank: fact, chess: fact, cat: fact, team: fact }).success).toBe(true);
    expect(BrainSchema.safeParse({ rank: fact, cat: fact }).success).toBe(false);
    expect(BrainSchema.safeParse({ rank: fact, chess: fact, cat: fact }).success).toBe(false);
    expect(BrainSchema.safeParse({ rank: fact, cat: fact, team: fact }).success).toBe(false);
  });
});

describe("CreditsSchema", () => {
  const link = { type: "website" as const, url: "https://example.com/" };
  const person = { name: "Nina", role: "Design inspiration", blurb: "A paragraph.", links: [link] };
  const facts = [{ label: "Paintings", value: "Public domain" }];

  it("accepts a person with no image, and one with a picture under public/", () => {
    expect(CreditsPersonSchema.safeParse(person).success).toBe(true);
    expect(CreditsPersonSchema.safeParse({ ...person, image: "/portraits/ohshin.jpg" }).success).toBe(true);
    expect(CreditsSchema.safeParse({ people: [person], facts }).success).toBe(true);
  });

  it("rejects a person with more than three links, and accepts none to three", () => {
    expect(CreditsPersonSchema.safeParse({ ...person, links: [link, link, link, link] }).success).toBe(false);
    expect(CreditsPersonSchema.safeParse({ ...person, links: [link, link, link] }).success).toBe(true);
    expect(CreditsPersonSchema.safeParse({ ...person, links: [] }).success).toBe(true);
  });

  it("rejects a picture that is not a path to an image file", () => {
    for (const image of ["", "ohshin.jpg", "https://example.com/a.jpg", "/portraits/ohshin"]) {
      expect(CreditsPersonSchema.safeParse({ ...person, image }).success, image).toBe(false);
    }
  });

  it("needs between one and four people", () => {
    expect(CreditsSchema.safeParse({ people: [], facts }).success).toBe(false);
    expect(CreditsSchema.safeParse({ people: [person, person, person, person], facts }).success).toBe(true);
    expect(CreditsSchema.safeParse({ people: [person, person, person, person, person], facts }).success).toBe(false);
  });

  it("has no placeholder note any more", () => {
    expect("note" in CreditsSchema.shape).toBe(false);
    expect("note" in CreditsPersonSchema.shape).toBe(false);
  });
});

describe("BooksSectionSchema", () => {
  it("accepts a valid book", () => {
    expect(BooksSectionSchema.safeParse({ items: [validBook] }).success).toBe(
      true,
    );
  });

  it("rejects a non-hex book colour", () => {
    const result = BooksSectionSchema.safeParse({
      items: [{ ...validBook, color: "red" }],
    });
    expect(result.success).toBe(false);
  });

  it("accepts a book with or without a spine design and rejects an empty name", () => {
    expect("series" in validBook).toBe(false);
    expect(BooksSectionSchema.safeParse({ items: [{ ...validBook, series: "story" }] }).success).toBe(true);
    expect(BooksSectionSchema.safeParse({ items: [{ ...validBook, series: "" }] }).success).toBe(false);
  });

  it("accepts a book without a spine picture and one with a path under public/", () => {
    expect("spine" in validBook).toBe(false);
    for (const spine of ["/books/story-spine.webp", "/books/a_b-1/c.JPG"]) {
      const result = BooksSectionSchema.safeParse({ items: [{ ...validBook, spine }] });
      expect(result.success, spine).toBe(true);
    }
  });

  it("rejects a spine that is not an image path under public/", () => {
    for (const spine of [
      "#151312",
      "books/story.webp",
      "/books/../secret.png",
      "https://example.com/a.png",
      "/books/story.svg",
      "/books/story",
      "",
    ]) {
      const result = BooksSectionSchema.safeParse({ items: [{ ...validBook, spine }] });
      expect(result.success, spine).toBe(false);
    }
  });

  it("rejects an ISBN that is not 13 digits", () => {
    const result = BooksSectionSchema.safeParse({
      items: [{ ...validBook, isbn: "123" }],
    });
    expect(result.success).toBe(false);
  });
});

describe("VideosFileSchema", () => {
  const file = {
    playlistId: "PLV4vaojDpwnw",
    syncedAt: "2026-11-02T00:00:00.000Z",
    items: [validVideo],
  };

  it("accepts a valid videos file", () => {
    expect(VideosFileSchema.safeParse(file).success).toBe(true);
  });

  it("accepts a null subscriber count and a count like 1.01M", () => {
    const result = VideosFileSchema.safeParse({
      ...file,
      items: [
        { ...validVideo, subscribers: null },
        { ...validVideo, subscribers: "1.01M" },
      ],
    });
    expect(result.success).toBe(true);
  });

  it("rejects a subscriber count that is not a number", () => {
    const result = VideosFileSchema.safeParse({
      ...file,
      items: [{ ...validVideo, subscribers: "lots" }],
    });
    expect(result.success).toBe(false);
  });

  it("rejects a video id of the wrong length", () => {
    const result = VideosFileSchema.safeParse({
      ...file,
      items: [{ ...validVideo, id: "short" }],
    });
    expect(result.success).toBe(false);
  });
});

describe("hero-paintings.json", () => {
  const parsed = HeroPaintingsSchema.parse(readSiteJson("hero-paintings.json"));
  const loaded = parsed.items.filter((item) => !item.missing);

  it("holds 22 available paintings", () => {
    expect(loaded).toHaveLength(22);
  });

  it("gives every loaded painting a small blurred placeholder", () => {
    for (const item of loaded) {
      expect(item.blur, item.id).toBeDefined();
      expect(item.blur!.startsWith("data:image/jpeg;base64,"), item.id).toBe(true);
      expect(item.blur!.length, item.id).toBeLessThan(2500);
    }
  });
});

describe("HeroPaintingSchema blur", () => {
  const base = {
    id: "a",
    file: "a.jpg",
    title: "A",
    artist: "B",
    year: 1800,
    focal: "50% 50%",
  };

  it("accepts a small data image", () => {
    expect(() =>
      HeroPaintingSchema.parse({ ...base, blur: "data:image/jpeg;base64,AAAA" }),
    ).not.toThrow();
  });

  it("rejects a blur that is not a data image", () => {
    expect(() =>
      HeroPaintingSchema.parse({ ...base, blur: "https://example.com/a.jpg" }),
    ).toThrow();
  });

  it("rejects a blur of 2,500 characters or more", () => {
    const blur = `data:image/jpeg;base64,${"A".repeat(2500)}`;
    expect(() => HeroPaintingSchema.parse({ ...base, blur })).toThrow();
  });

  it("requires a blur on a painting that is not missing", () => {
    expect(() => HeroPaintingSchema.parse(base)).toThrow();
    expect(() => HeroPaintingSchema.parse({ ...base, missing: true })).not.toThrow();
  });
});

const validWorkVideo = {
  id: "ft-long-01",
  title: "Placeholder long 01",
  for: "Placeholder",
  year: 2026,
  url: "https://www.youtube.com/@fragtaco",
  // Not a real file: the schema only checks the shape of the path.
  cover: "/work/not-a-real-cover.jpg",
  source: "other",
};

const validWorkClient = {
  id: "ft-client-01",
  name: "Placeholder client 01",
  handle: "@placeholder",
  avatar: "/work/placeholder-avatar.svg",
  url: "https://www.youtube.com/@fragtaco",
  socials: [{ type: "youtube", url: "https://www.youtube.com/@fragtaco" }],
};

describe("WorkStackItemSchema", () => {
  it("accepts a mark of 1 to 3 characters", () => {
    expect(WorkStackItemSchema.safeParse({ id: "a", mark: "Pr", label: "Premiere Pro" }).success).toBe(true);
    expect(WorkStackItemSchema.safeParse({ id: "a", mark: "P", label: "x" }).success).toBe(true);
    expect(WorkStackItemSchema.safeParse({ id: "a", mark: "Pre", label: "x" }).success).toBe(true);
  });

  it("accepts an icon under /stack/ and no icon at all", () => {
    const base = { id: "a", mark: "Pr", label: "Premiere Pro" };

    expect(WorkStackItemSchema.safeParse({ ...base, icon: "/stack/premiere-pro.svg" }).success).toBe(true);
    expect(WorkStackItemSchema.safeParse({ ...base, icon: "/stack/final-cut-pro.png" }).success).toBe(true);
    expect(WorkStackItemSchema.safeParse(base).success).toBe(true);
  });

  it("rejects an icon that is not a file under /stack/", () => {
    const base = { id: "a", mark: "Pr", label: "Premiere Pro" };

    expect(WorkStackItemSchema.safeParse({ ...base, icon: "/other/pr.svg" }).success).toBe(false);
    expect(WorkStackItemSchema.safeParse({ ...base, icon: "stack/pr.svg" }).success).toBe(false);
    expect(WorkStackItemSchema.safeParse({ ...base, icon: "https://example.com/stack/pr.svg" }).success).toBe(false);
    expect(WorkStackItemSchema.safeParse({ ...base, icon: "/stack/../secret.svg" }).success).toBe(false);
    expect(WorkStackItemSchema.safeParse({ ...base, icon: "/stack/pr.exe" }).success).toBe(false);
    expect(WorkStackItemSchema.safeParse({ ...base, icon: "" }).success).toBe(false);
  });

  it("rejects an empty mark and one of 4 characters", () => {
    expect(WorkStackItemSchema.safeParse({ id: "a", mark: "", label: "x" }).success).toBe(false);
    expect(WorkStackItemSchema.safeParse({ id: "a", mark: "Prem", label: "x" }).success).toBe(false);
  });
});

const workExtras = { designations: ["Video Editor", "Creator"], showreel: { length: "1 min" } };

describe("WorkSchema", () => {
  const stack = [{ id: "a", mark: "Pr", label: "Premiere Pro" }];
  const intro = { title: "Work", text: "Short intro." };
  const videos = (kind: string, n: number) =>
    Array.from({ length: n }, (_, i) => ({ ...validWorkVideo, id: `${kind}-${i + 1}` }));

  it("parses 35 long form and 35 short form entries", () => {
    const parsed = WorkSchema.safeParse({ intro, stack, longForm: videos("long", 35), shortForm: videos("short", 35), clients: [], ...workExtras });

    expect(parsed.success).toBe(true);
  });

  it("takes clients as empty or present", () => {
    const base = { intro, stack, longForm: videos("long", 1), shortForm: videos("short", 1), ...workExtras };

    expect(WorkSchema.safeParse({ ...base, clients: [] }).success).toBe(true);
    expect(WorkSchema.safeParse({ ...base, clients: [validWorkClient] }).success).toBe(true);
  });
});

describe("WorkVideoSchema", () => {
  it("accepts a valid video", () => {
    expect(WorkVideoSchema.safeParse(validWorkVideo).success).toBe(true);
  });

  it("requires an https url", () => {
    expect(WorkVideoSchema.safeParse({ ...validWorkVideo, url: "http://example.com/a" }).success).toBe(false);
  });

  it("takes views as a whole number of zero or more, and featured as a boolean, both optional", () => {
    expect(WorkVideoSchema.safeParse({ ...validWorkVideo, views: 798609, featured: true }).success).toBe(true);
    expect(WorkVideoSchema.safeParse({ ...validWorkVideo, views: 0 }).success).toBe(true);
    expect(WorkVideoSchema.safeParse({ ...validWorkVideo, views: -1 }).success).toBe(false);
    expect(WorkVideoSchema.safeParse({ ...validWorkVideo, views: 12.5 }).success).toBe(false);
    expect(WorkVideoSchema.safeParse({ ...validWorkVideo, featured: "yes" }).success).toBe(false);
  });

  it("accepts a root-relative cover and rejects a protocol-relative or http one", () => {
    expect(WorkVideoSchema.safeParse({ ...validWorkVideo, cover: "/work/a.jpg" }).success).toBe(true);
    expect(WorkVideoSchema.safeParse({ ...validWorkVideo, cover: "//cdn.example.com/a.jpg" }).success).toBe(false);
    expect(WorkVideoSchema.safeParse({ ...validWorkVideo, cover: "http://example.com/a.jpg" }).success).toBe(false);
  });

  it("lets a YouTube item omit its cover only when its url holds a video id", () => {
    const { cover: _cover, ...noCover } = validWorkVideo;
    void _cover;

    expect(
      WorkVideoSchema.safeParse({ ...noCover, source: "youtube", url: "https://youtu.be/GrtKxfATyTw" }).success,
    ).toBe(true);
    expect(
      WorkVideoSchema.safeParse({ ...noCover, source: "youtube", url: "https://www.youtube.com/@fragtaco" }).success,
    ).toBe(false);
    expect(
      WorkVideoSchema.safeParse({ ...noCover, source: "instagram", url: "https://www.instagram.com/reel/abc/" }).success,
    ).toBe(true);
  });

  it("rejects an unknown source", () => {
    expect(WorkVideoSchema.safeParse({ ...validWorkVideo, source: "tiktok" }).success).toBe(false);
  });
});

describe("WorkClientSchema", () => {
  it("accepts a valid client and rejects an avatar that is neither a path nor https", () => {
    expect(WorkClientSchema.safeParse(validWorkClient).success).toBe(true);
    expect(WorkClientSchema.safeParse({ ...validWorkClient, avatar: "avatar.png" }).success).toBe(false);
  });

  it("takes a client with no link (its tag is plain text) and with only an id and a name", () => {
    const { url: _url, ...noLink } = validWorkClient;
    expect(WorkClientSchema.safeParse(noLink).success).toBe(true);
    expect(WorkClientSchema.safeParse({ id: "ft-client-09", name: "Frido" }).success).toBe(true);
  });

  it("takes a client with a link and nothing else, and still rejects a link that is not https", () => {
    expect(WorkClientSchema.safeParse({ id: "a", name: "Frido", url: "https://www.instagram.com/myfrido/" }).success).toBe(true);
    expect(WorkClientSchema.safeParse({ id: "a", name: "Frido", url: "http://www.instagram.com/myfrido/" }).success).toBe(false);
  });

  it("still needs an id and a name", () => {
    expect(WorkClientSchema.safeParse({ id: "a" }).success).toBe(false);
    expect(WorkClientSchema.safeParse({ name: "Frido" }).success).toBe(false);
  });

  it("rejects an unknown social type", () => {
    expect(
      WorkClientSchema.safeParse({ ...validWorkClient, socials: [{ type: "tiktok", url: "https://x.com/a" }] }).success,
    ).toBe(false);
  });
});

describe("WorkSchema", () => {
  const base = {
    intro: { title: "Work", text: "Short text." },
    stack: [{ id: "a", mark: "Pr", label: "Premiere Pro" }],
    longForm: [validWorkVideo],
    shortForm: [],
    clients: [validWorkClient],
    ...workExtras,
  };

  it("accepts a minimal valid file", () => {
    expect(WorkSchema.safeParse(base).success).toBe(true);
  });

  it("rejects an intro of 21 words", () => {
    const text = Array.from({ length: 21 }, (_, i) => `w${i}`).join(" ");

    expect(WorkSchema.safeParse({ ...base, intro: { title: "Work", text } }).success).toBe(false);
  });

  it("requires the designations, and at least one", () => {
    const { designations: _omitted, ...without } = base;

    expect(WorkSchema.safeParse(without).success).toBe(false);
    expect(WorkSchema.safeParse({ ...base, designations: [] }).success).toBe(false);
    expect(WorkSchema.safeParse({ ...base, designations: ["Video Editor", ""] }).success).toBe(false);
  });

  it("requires the showreel, whose url, poster, video, label and line are optional", () => {
    const { showreel: _omitted, ...without } = base;

    expect(WorkSchema.safeParse(without).success).toBe(false);
    expect(WorkSchema.safeParse({ ...base, showreel: { length: "" } }).success).toBe(false);
    expect(
      WorkSchema.safeParse({
        ...base,
        showreel: { length: "1 min", url: "https://www.youtube.com/watch?v=9hkHhSmcA9s", poster: "/work/reel.jpg" },
      }).success,
    ).toBe(true);
    expect(WorkSchema.safeParse({ ...base, showreel: { length: "1 min", url: "http://example.com/a" } }).success).toBe(false);
  });

  it("takes a video that is a path under public/ and nothing else, with a label and a line", () => {
    const withShowreel = (showreel: object) => WorkSchema.safeParse({ ...base, showreel }).success;
    const ok = { length: "35 sec", label: "Recent work", line: "A highlight of my recent work.", poster: "/work/recent-work.jpg" };

    expect(withShowreel({ ...ok, video: "/work/recent-work.mp4" })).toBe(true);
    expect(withShowreel({ ...ok, video: "https://example.com/recent-work.mp4" })).toBe(false);
    expect(withShowreel(ok)).toBe(true);
    expect(withShowreel({ ...ok, video: "work/recent-work.mp4" })).toBe(false);
    expect(withShowreel({ ...ok, video: "//example.com/recent-work.mp4" })).toBe(false);
    expect(withShowreel({ ...ok, video: "http://example.com/recent-work.mp4" })).toBe(false);
    expect(withShowreel({ ...ok, video: "" })).toBe(false);
    expect(withShowreel({ ...ok, label: "" })).toBe(false);
    expect(withShowreel({ ...ok, line: "" })).toBe(false);
  });

  it("rejects a repeated id within one list", () => {
    expect(WorkSchema.safeParse({ ...base, longForm: [validWorkVideo, validWorkVideo] }).success).toBe(false);
    expect(WorkSchema.safeParse({ ...base, clients: [validWorkClient, validWorkClient] }).success).toBe(false);
    expect(
      WorkSchema.safeParse({ ...base, stack: [base.stack[0], base.stack[0]] }).success,
    ).toBe(false);
  });
});
