import { describe, expect, it } from "vitest";
import type { WorkVideo } from "../../types";
import { channelTag, featuredLong, featuredShort, formatViews, orderByViews } from "./work-select";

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

describe("featuredLong", () => {
  const many = Array.from({ length: 12 }, (_, i) => video(`v${i}`, { views: (i + 1) * 100 }));

  it("lists the videos marked featured, in file order, however many views they have", () => {
    const list = many.map((v) => (v.id === "v1" || v.id === "v9" || v.id === "v4" ? { ...v, featured: true } : v));

    expect(ids(featuredLong(list))).toEqual(["v1", "v4", "v9"]);
  });

  it("takes the 8 most viewed when none is marked", () => {
    expect(ids(featuredLong(many))).toEqual(["v11", "v10", "v9", "v8", "v7", "v6", "v5", "v4"]);
  });

  it("takes the count asked for", () => {
    expect(ids(featuredLong(many, 3))).toEqual(["v11", "v10", "v9"]);
  });

  it("returns everything when there are fewer videos than the count", () => {
    const few = [video("a", { views: 1 }), video("b", { views: 2 })];

    expect(ids(featuredLong(few))).toEqual(["b", "a"]);
  });

  it("still selects when no video has views", () => {
    const none = [video("a"), video("b"), video("c")];

    expect(ids(featuredLong(none, 2))).toEqual(["a", "b"]);
  });

  it("returns an empty list for an empty list", () => {
    expect(featuredLong([])).toEqual([]);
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
