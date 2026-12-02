import { describe, expect, it } from "vitest";
import { FIELDS } from "./ytdlp";
import {
  channelVideosUrl,
  idsFromListing,
  mergeLongForm,
  parseSources,
  parseVideoRecord,
  plainDashes,
  toWorkVideo,
  uniqueById,
  watchUrl,
} from "./work-sources";

describe("parseSources", () => {
  it("reads ids and @handles in order, skipping blanks and comments", () => {
    const text = "9hkHhSmcA9s\n\n# a comment\n@AllRiskIsCreative9  # trailing\n-_ovL8w1TMM\n@TheSamderShow\n";

    expect(parseSources(text)).toEqual([
      { kind: "video", id: "9hkHhSmcA9s" },
      { kind: "channel", handle: "AllRiskIsCreative9" },
      { kind: "video", id: "-_ovL8w1TMM" },
      { kind: "channel", handle: "TheSamderShow" },
    ]);
  });

  it("refuses a line that is neither", () => {
    expect(() => parseSources("short")).toThrow(/Not a video id/);
    expect(() => parseSources("@x")).toThrow();
  });
});

describe("addresses", () => {
  it("point at the long form tab and the watch page", () => {
    expect(channelVideosUrl("Abc")).toBe("https://www.youtube.com/@Abc/videos");
    expect(watchUrl("9hkHhSmcA9s")).toBe("https://www.youtube.com/watch?v=9hkHhSmcA9s");
  });
});

describe("idsFromListing", () => {
  it("keeps the channel's order and leaves out Shorts and junk lines", () => {
    const out = [
      JSON.stringify({ id: "aaaaaaaaaaa", url: "https://www.youtube.com/watch?v=aaaaaaaaaaa" }),
      JSON.stringify({ id: "bbbbbbbbbbb", url: "https://www.youtube.com/shorts/bbbbbbbbbbb" }),
      "WARNING: not json",
      JSON.stringify({ id: "ddddddddddd", url: "https://www.youtube.com/shorts/ddddddddddd", webpage_url: "https://www.youtube.com/watch?v=ddddddddddd" }),
      JSON.stringify({ id: "UCqnltx9awILOOP53q80ASJg" }),
      JSON.stringify({ id: "ccccccccccc", webpage_url: "https://www.youtube.com/watch?v=ccccccccccc" }),
    ].join("\n");

    expect(idsFromListing(out)).toEqual(["aaaaaaaaaaa", "ccccccccccc"]);
  });
});

describe("parseVideoRecord", () => {
  const line = (over: Record<string, unknown>) =>
    JSON.stringify({ id: "9hkHhSmcA9s", title: " A title ", channel: "A channel", duration: 1470, upload_date: "20260729", ...over });

  it("reads title, channel, length and upload year", () => {
    expect(parseVideoRecord(line({}))).toEqual({
      id: "9hkHhSmcA9s",
      title: "A title",
      channel: "A channel",
      seconds: 1470,
      year: 2026,
    });
  });

  it("reads the view count when there is one, and leaves it out when there is not", () => {
    expect(parseVideoRecord(line({ view_count: 798609 }))).toMatchObject({ views: 798609 });
    expect(parseVideoRecord(line({}))).not.toHaveProperty("views");
    expect(parseVideoRecord(line({ view_count: null }))).not.toHaveProperty("views");
    expect(parseVideoRecord(line({ view_count: -3 }))).not.toHaveProperty("views");
    expect(parseVideoRecord(line({ view_count: 12.5 }))).not.toHaveProperty("views");
  });

  it("copes with a missing channel, length and date", () => {
    expect(parseVideoRecord(line({ channel: null, duration: null, upload_date: null }))).toMatchObject({
      channel: "YouTube",
      seconds: null,
      year: null,
    });
  });

  it("returns null for a bad id, an empty title or text that is not JSON", () => {
    expect(parseVideoRecord(line({ id: "short" }))).toBeNull();
    expect(parseVideoRecord(line({ title: "  " }))).toBeNull();
    expect(parseVideoRecord("nope")).toBeNull();
  });
});

describe("uniqueById", () => {
  it("keeps the first of each id, in the order given across lists", () => {
    const a = [{ id: "1" }, { id: "2" }];
    const b = [{ id: "2", extra: true }, { id: "3" }, { id: "1" }];

    expect(uniqueById<{ id: string; extra?: boolean }>(a, b)).toEqual([{ id: "1" }, { id: "2" }, { id: "3" }]);
  });
});

describe("plainDashes", () => {
  it("turns a spaced em or en dash into a comma and an unspaced one into a hyphen", () => {
    expect(plainDashes("One — two")).toBe("One, two");
    expect(plainDashes("One – two")).toBe("One, two");
    expect(plainDashes("2020–2024")).toBe("2020-2024");
  });
});

describe("toWorkVideo", () => {
  it("carries the views to the entry when there are some", () => {
    const video = { id: "9hkHhSmcA9s", title: "A", channel: "C", seconds: 60, year: 2026, views: 949 };

    expect(toWorkVideo(video, 2026)).toMatchObject({ views: 949 });
  });

  it("writes no views when YouTube gave none", () => {
    const video = { id: "9hkHhSmcA9s", title: "A", channel: "C", seconds: 60, year: 2026 };

    expect(toWorkVideo(video, 2026)).not.toHaveProperty("views");
  });

  it("builds a YouTube entry", () => {
    const video = { id: "9hkHhSmcA9s", title: "A — B", channel: "C", seconds: 60, year: null };

    expect(toWorkVideo(video, 2026)).toEqual({
      id: "yt-9hkHhSmcA9s",
      title: "A, B",
      for: "C",
      year: 2026,
      url: "https://www.youtube.com/watch?v=9hkHhSmcA9s",
      source: "youtube",
    });
  });
});

describe("mergeLongForm", () => {
  const entry = (id: string, extra: object = {}) => ({
    id: `yt-${id}`,
    title: id,
    for: "C",
    year: 2026,
    url: watchUrl(id),
    source: "youtube" as const,
    ...extra,
  });

  it("keeps a marked video marked, with the fresh count", () => {
    const merged = mergeLongForm([entry("a", { featured: true, views: 5 })], [entry("a", { views: 9 })]);

    expect(merged).toEqual([entry("a", { featured: true, views: 9 })]);
  });

  it("keeps the previous count when the new record has none", () => {
    const merged = mergeLongForm([entry("a", { views: 5 })], [entry("a")]);

    expect(merged[0].views).toBe(5);
  });

  it("brings a new video in clean", () => {
    const merged = mergeLongForm([entry("a", { featured: true, views: 5 })], [entry("a"), entry("b")]);

    expect(merged[1]).toEqual(entry("b"));
    expect(merged[1]).not.toHaveProperty("featured");
  });

  it("drops a video that is no longer listed and takes the order from the fresh list", () => {
    const merged = mergeLongForm([entry("a", { views: 1 }), entry("b", { views: 2 })], [entry("b", { views: 3 })]);

    expect(merged.map((v) => v.id)).toEqual(["yt-b"]);
  });

  it("keeps featured: false as it was", () => {
    expect(mergeLongForm([entry("a", { featured: false })], [entry("a")])[0].featured).toBe(false);
  });
});

describe("FIELDS", () => {
  it("asks yt-dlp for the view count", () => {
    expect(FIELDS).toContain("view_count");
  });
});
