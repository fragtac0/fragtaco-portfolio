import { describe, expect, it } from "vitest";
import type { WorkVideo } from "../../types";
import { channelTag, featuredLong, featuredShort, formatViews, orderByViews, orderLong, shortCover } from "./work-select";

const video = (id: string, over: Partial<WorkVideo> = {}): WorkVideo => ({
  id,
  title: `Title ${id}`,
  for: "Channel",
  year: 2026,
  url: `https://www.youtube.com/watch?v=${id}`,
  source: "youtube",
  ...over,
});

const ids = (list: WorkVideo[]) => list.map((v) => v.id);

describe("orderByViews", () => {
  it("puts the most viewed first", () => {
    const list = [video("a", { views: 10 }), video("b", { views: 300 }), video("c", { views: 20 })];

    expect(ids(orderByViews(list))).toEqual(["b", "c", "a"]);
  });

  it("keeps file order for ties", () => {
    const list = [video("a", { views: 5 }), video("b", { views: 5 }), video("c", { views: 5 })];

    expect(ids(orderByViews(list))).toEqual(["a", "b", "c"]);
  });

  it("counts a missing views as 0, after every video that has some", () => {
    const list = [video("a"), video("b", { views: 1 }), video("c", { views: 0 }), video("d")];

    expect(ids(orderByViews(list))).toEqual(["b", "a", "c", "d"]);
  });

  it("does not change the list it is given", () => {
    const list = [video("a", { views: 1 }), video("b", { views: 2 })];

    orderByViews(list);

    expect(ids(list)).toEqual(["a", "b"]);
  });
});

describe("orderLong", () => {
  /** A video of `year` for `channel` with `views` (a missing count is left out). */
  const v = (id: string, channel: string, views: number | undefined, year = 2026): WorkVideo => video(id, { for: channel, year, ...(views === undefined ? {} : { views }) });

  it("puts the newest year first, whatever the file's order, and the older years after it", () => {
    const list = [v("old", "A", 900, 2023), v("mid", "B", 800, 2024), v("new", "C", 1, 2026), v("prev", "D", 700, 2025)];

    expect(ids(orderLong(list))).toEqual(["new", "prev", "mid", "old"]);
  });

  it("keeps each year together: a year's videos are never mixed with another's", () => {
    const list = [v("a", "X", 5, 2025), v("b", "Y", 50, 2026), v("c", "X", 500, 2025), v("d", "Y", 5000, 2026), v("e", "Z", 1, 2026)];
    const years = orderLong(list).map((x) => x.year);

    expect(years).toEqual([...years].sort((x, y) => y - x));
  });

  it("is plain order by views for a year with one channel (the unavoidable case)", () => {
    const list = [v("a", "A", 10), v("b", "A", 30), v("c", "A", 20)];

    expect(ids(orderLong(list))).toEqual(["b", "c", "a"]);
  });

  it("starts a year with its most viewed video", () => {
    const list = [v("a", "A", 10), v("b", "B", 30), v("c", "C", 20)];

    expect(ids(orderLong(list))).toEqual(["b", "c", "a"]);
  });

  it("never puts a channel's videos together when there are others to put between", () => {
    const list = [v("a1", "A", 90), v("a2", "A", 80), v("b1", "B", 70), v("b2", "B", 60), v("c1", "C", 50)];
    const out = orderLong(list);

    expect(out).toHaveLength(5);
    for (let i = 1; i < out.length; i++) expect(out[i].for, `at ${i}`).not.toBe(out[i - 1].for);
  });

  it("keeps a channel two apart where that is free: after A and B, the third channel goes before A comes again, though A's next has more views", () => {
    const list = [v("a1", "A", 100), v("a2", "A", 99), v("b1", "B", 50), v("c1", "C", 40)];

    expect(ids(orderLong(list))).toEqual(["a1", "b1", "c1", "a2"]);
  });

  it("is forced to place a channel that holds more than half of what is left, so it is not stranded at the end", () => {
    const list = [v("a1", "A", 10), v("a2", "A", 9), v("a3", "A", 8), v("b1", "B", 100), v("c1", "C", 90)];

    // by views alone B and C would go first and A's three would end the year together
    expect(ids(orderLong(list))).toEqual(["a1", "b1", "a2", "c1", "a3"]);
  });

  it("puts a channel's videos together only when nothing else is left, and then in order of views", () => {
    const list = [v("a1", "A", 30), v("a2", "A", 20), v("a3", "A", 10), v("b1", "B", 1)];

    expect(ids(orderLong(list))).toEqual(["a1", "b1", "a2", "a3"]);
  });

  it("counts a missing views as 0, and breaks a tie between channels by the file's order", () => {
    const list = [v("b1", "B", 5), v("a1", "A", 5), v("c1", "C", undefined)];

    expect(ids(orderLong(list))).toEqual(["b1", "a1", "c1"]);
  });

  it("keeps the file's order between a channel's own videos with equal views", () => {
    const list = [v("a1", "A", 5), v("a2", "A", 5), v("b1", "B", 1)];

    expect(ids(orderLong(list))).toEqual(["a1", "b1", "a2"]);
  });

  it("returns every video once, and does not change the list it is given", () => {
    const list = [v("a", "A", 1, 2025), v("b", "B", 2), v("c", "A", 3), v("d", "B", 4, 2025)];
    const before = ids(list);
    const out = orderLong(list);

    expect(ids(list)).toEqual(before);
    expect(ids(out).sort()).toEqual(["a", "b", "c", "d"]);
  });

  it("returns an empty list for an empty list", () => {
    expect(orderLong([])).toEqual([]);
  });
});

describe("featuredLong", () => {
  const many = Array.from({ length: 12 }, (_, i) => video(`v${i}`, { views: (i + 1) * 100 }));

  it("lists the videos marked featured, in the order given, however many views they have", () => {
    const list = many.map((x) => (x.id === "v1" || x.id === "v9" || x.id === "v4" ? { ...x, featured: true } : x));

    expect(ids(featuredLong(list))).toEqual(["v1", "v4", "v9"]);
  });

  it("takes the first 6 of the order given when none is marked", () => {
    expect(ids(featuredLong(many))).toEqual(ids(many.slice(0, 6)));
  });

  it("takes the count asked for", () => {
    expect(ids(featuredLong(many, 3))).toEqual(["v0", "v1", "v2"]);
  });

  it("returns everything when there are fewer videos than the count", () => {
    const few = [video("a", { views: 1 }), video("b", { views: 2 })];

    expect(ids(featuredLong(few))).toEqual(["a", "b"]);
  });

  it("returns an empty list for an empty list", () => {
    expect(featuredLong([])).toEqual([]);
  });
});

describe("shortCover", () => {
  const yt = (over: Partial<WorkVideo> = {}) => video("yt-lRohArXMeJ8", { url: "https://www.youtube.com/shorts/lRohArXMeJ8", ...over });

  it("is the short's own cover when it has one, whatever its source", () => {
    expect(shortCover(yt({ cover: "/work/shorts/yt-lRohArXMeJ8.jpg" }))).toBe("/work/shorts/yt-lRohArXMeJ8.jpg");
    expect(shortCover(video("ig-a", { source: "instagram", url: "https://www.instagram.com/reel/a/", cover: "/work/shorts/ig-a.jpg" }))).toBe("/work/shorts/ig-a.jpg");
  });

  it("is YouTube's portrait thumbnail (1080 by 1920) for a YouTube Short without a cover, from the id in its address", () => {
    expect(shortCover(yt())).toBe("https://i.ytimg.com/vi/lRohArXMeJ8/oar2.jpg");
  });

  it("is nothing for a short from anywhere else without a cover, or a YouTube address with no video id", () => {
    expect(shortCover(video("ig-a", { source: "instagram", url: "https://www.instagram.com/reel/a/" }))).toBeNull();
    expect(shortCover(yt({ url: "https://www.youtube.com/@someone" }))).toBeNull();
  });
});

describe("featuredShort", () => {
  const shorts = Array.from({ length: 35 }, (_, i) => video(`s${i}`));

  it("takes the first 18 in file order", () => {
    expect(ids(featuredShort(shorts))).toEqual(ids(shorts.slice(0, 18)));
  });

  it("takes the count asked for, and all of a short list", () => {
    expect(featuredShort(shorts, 4)).toHaveLength(4);
    expect(featuredShort(shorts.slice(0, 5))).toHaveLength(5);
    expect(featuredShort([])).toEqual([]);
  });
});

describe("formatViews", () => {
  it("writes thousands and millions in short form with one decimal", () => {
    expect(formatViews(798609)).toBe("798.6K");
    expect(formatViews(2090925)).toBe("2.1M");
    expect(formatViews(8277)).toBe("8.3K");
  });

  it("writes a small number as it is", () => {
    expect(formatViews(949)).toBe("949");
    expect(formatViews(0)).toBe("0");
  });
});

describe("channelTag", () => {
  it("upper-cases the name", () => {
    expect(channelTag("Roshan Kotla")).toBe("ROSHAN KOTLA");
    expect(channelTag("Bharat in Germany!")).toBe("BHARAT IN GERMANY!");
  });
});
