import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { MAX_AGE_MS, createHomeCache, pickFirstPainting, type HomeLike } from "./home-cache";

/** A small seeded random (mulberry32), so a pick is the same every run. */
function seeded(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const IDS = ["a", "b", "c", "d", "e"];

describe("pickFirstPainting", () => {
  it("is the server's rule: a uniform pick from the list, the same for the same seed", () => {
    expect(pickFirstPainting(IDS, [], () => 0)).toBe("a");
    expect(pickFirstPainting(IDS, [], () => 0.999)).toBe("e");
    expect(pickFirstPainting(IDS, [], () => 0.5)).toBe("c");
    const run = () => Array.from({ length: 20 }, ((r) => () => pickFirstPainting(IDS, [], r))(seeded(7)));
    expect(run()).toEqual(run());
  });

  it("never picks one of the recent ones while others remain", () => {
    const random = seeded(42);
    for (let i = 0; i < 300; i++) expect(["a", "b", "c"]).not.toContain(pickFirstPainting(IDS, ["a", "b", "c"], random));
    expect(pickFirstPainting(IDS, ["a", "b", "c"], () => 0)).toBe("d");
    expect(pickFirstPainting(IDS, ["a", "b", "c"], () => 0.99)).toBe("e");
  });

  it("keeps the preferred painting when it is not recent, and leaves it when it is", () => {
    expect(pickFirstPainting(IDS, ["a"], () => 0, "d")).toBe("d");
    expect(pickFirstPainting(IDS, ["d"], () => 0, "d")).toBe("a");
    expect(pickFirstPainting(IDS, [], () => 0, "nope")).toBe("a"); // not in the list
  });

  it("when every painting is recent it is any but the newest, and with one painting it is that one; none gives nothing", () => {
    expect(pickFirstPainting(["a", "b"], ["a", "b"], () => 0)).toBe("a");
    expect(pickFirstPainting(["a", "b"], ["b", "a"], () => 0)).toBe("b");
    expect(pickFirstPainting(["a"], ["a"], () => 0)).toBe("a");
    expect(pickFirstPainting([], [], () => 0)).toBe("");
  });

  it("is varied: over many arrivals each painting not recent comes up", () => {
    const random = seeded(3);
    const seen = new Set<string>();
    for (let i = 0; i < 200; i++) seen.add(pickFirstPainting(IDS, ["a"], random));
    expect([...seen].sort()).toEqual(["b", "c", "d", "e"]);
  });
});

const content = (first = "a"): HomeLike & { extra: string } => ({
  extra: "x",
  firstPaintingId: first,
  heroPaintings: IDS.map((id) => ({ id, file: `${id}.jpg`, blur: id === first ? `data:blur-${id}` : "" })),
});

describe("the home cache", () => {
  const make = (recent: string[] = [], now = () => 0) => createHomeCache<ReturnType<typeof content>>({ random: seeded(1), recent: () => recent, now });

  it("is empty at first, and filled by the document's own data when the visitor landed on home", async () => {
    const cache = make();
    expect(cache.has()).toBe(false);
    cache.seed(content("c"));
    expect(cache.has()).toBe(true);
    const server = vi.fn(() => Promise.reject(new Error("no network needed")));
    const data = await cache.arrive(server);
    expect(server).not.toHaveBeenCalled();
    expect(data.extra).toBe("x");
  });

  it("on a miss asks the server once and keeps the answer; the next arrival is a hit with no request", async () => {
    const cache = make();
    const server = vi.fn(() => Promise.resolve(content("b")));
    const first = await cache.arrive(server);
    expect(server).toHaveBeenCalledTimes(1);
    expect(first.firstPaintingId).toBe("b"); // the server's own pick is kept when it is not recent
    const second = await cache.arrive(server);
    expect(server).toHaveBeenCalledTimes(1);
    expect(second.heroPaintings).toHaveLength(5);
  });

  it("gives the first painting its blurred placeholder and the others none, whichever is picked", async () => {
    const recent = ["b"];
    const cache = make(recent);
    cache.seed(content("b")); // b has the placeholder, but b was shown lately
    const data = await cache.arrive(() => Promise.reject(new Error("no")));
    expect(data.firstPaintingId).not.toBe("b");
    expect(data.heroPaintings.filter((p) => p.blur)).toEqual([]); // no placeholder known for the new pick
    recent.length = 0; // b is no longer recent: it comes back with the placeholder the cache has kept for it
    const later = await cache.arrive(() => Promise.reject(new Error("no")));
    expect(later.firstPaintingId).toBe("b");
    expect(later.heroPaintings.filter((p) => p.blur).map((p) => p.id)).toEqual(["b"]);
  });

  it("decides the next arrival's painting ahead (for the warm-up) and the arrival then uses that same one", async () => {
    const cache = make(["a"]);
    cache.seed(content("a"));
    const planned = cache.nextPick();
    expect(planned).not.toBeNull();
    expect(planned).not.toBe("a");
    expect(cache.nextPick()).toBe(planned); // stays decided
    expect(cache.fileOf(planned as string)).toBe(`${planned}.jpg`);
    const arrival = await cache.arrive(() => Promise.reject(new Error("no")));
    expect(arrival.firstPaintingId).toBe(planned);
  });

  it("decides again after an arrival took the pick, and avoids a pick that has become recent meanwhile", async () => {
    const recent: string[] = [];
    const cache = make(recent);
    cache.seed(content("a"));
    expect(cache.nextPick()).toBe("a"); // the server's own, not recent
    const one = await cache.arrive(() => Promise.reject(new Error("no")));
    expect(one.firstPaintingId).toBe("a");
    recent.push("a");
    const two = await cache.arrive(() => Promise.reject(new Error("no")));
    expect(two.firstPaintingId).not.toBe("a");
    const planned = cache.nextPick();
    recent.push(planned as string); // it was shown by another route of the same session
    expect(cache.nextPick()).not.toBe(planned);
  });

  it("a click that comes while a warm-up is under way joins it: one request, one answer for both", async () => {
    const cache = make();
    let answer: (c: ReturnType<typeof content>) => void = () => {};
    const server = vi.fn(() => new Promise<ReturnType<typeof content>>((resolve) => (answer = resolve)));
    const warm = cache.fill(server);
    expect(cache.loading()).toBe(true);
    const click = cache.arrive(server); // the router's clientLoader
    expect(server).toHaveBeenCalledTimes(1);
    answer(content("e"));
    await warm;
    const arrival = await click;
    expect(arrival.firstPaintingId).toBe("e");
    expect(server).toHaveBeenCalledTimes(1);
    expect(cache.loading()).toBe(false);
  });

  it("an error from the server is thrown to the caller and does not poison the cache: the next try asks again", async () => {
    const cache = make();
    const failing = vi.fn(() => Promise.reject(new Error("503")));
    await expect(cache.arrive(failing)).rejects.toThrow("503");
    expect(cache.has()).toBe(false);
    expect(cache.loading()).toBe(false);
    const working = vi.fn(() => Promise.resolve(content("c")));
    await expect(cache.arrive(working)).resolves.toMatchObject({ firstPaintingId: "c" });
    expect(working).toHaveBeenCalledTimes(1);
  });

  it("a click that joined a warm-up that failed asks for itself", async () => {
    const cache = make();
    let fail: (e: Error) => void = () => {};
    const warm = cache.fill(() => new Promise<ReturnType<typeof content>>((_, reject) => (fail = reject)));
    const own = vi.fn(() => Promise.resolve(content("d")));
    const click = cache.arrive(own);
    fail(new Error("aborted"));
    await expect(warm).rejects.toThrow("aborted");
    await expect(click).resolves.toMatchObject({ firstPaintingId: "d" });
    expect(own).toHaveBeenCalledTimes(1);
  });

  it("drops a copy older than MAX_AGE_MS and fetches again", async () => {
    let t = 0;
    const cache = make([], () => t);
    const server = vi.fn(() => Promise.resolve(content("a")));
    await cache.arrive(server);
    t = MAX_AGE_MS;
    expect(cache.has()).toBe(true);
    await cache.arrive(server);
    expect(server).toHaveBeenCalledTimes(1);
    t = MAX_AGE_MS + 1;
    expect(cache.has()).toBe(false);
    expect(cache.nextPick()).toBeNull();
    await cache.arrive(server);
    expect(server).toHaveBeenCalledTimes(2);
  });
});

describe("a painting whose file is gone", () => {
  const make = (recent: string[] = []) => createHomeCache<HomeLike>({ random: () => 0, recent: () => recent });
  const list = (first = "a"): HomeLike => ({ firstPaintingId: first, heroPaintings: IDS.map((id) => ({ id, file: `${id}.jpg`, blur: "" })) });

  it("dropPick forgets the pick made ahead and never picks that painting again from this copy", async () => {
    const cache = make();
    cache.seed(list("a"));
    expect(cache.nextPick()).toBe("a");
    cache.dropPick("a");
    const next = cache.nextPick();
    expect(next).not.toBeNull();
    expect(next).not.toBe("a");
    const arrival = await cache.arrive(() => Promise.reject(new Error("no")));
    expect(arrival.firstPaintingId).toBe(next);
    for (let i = 0; i < 20; i++) expect((await cache.arrive(() => Promise.reject(new Error("no")))).firstPaintingId).not.toBe("a");
  });

  it("a new copy from the server is a new list: a painting dropped before may be picked again", async () => {
    const cache = make();
    cache.seed(list("a"));
    cache.dropPick("a");
    cache.drop();
    const arrival = await cache.arrive(() => Promise.resolve(list("a")));
    expect(arrival.firstPaintingId).toBe("a");
  });

  it("when every painting has been dropped it still gives one rather than nothing", () => {
    const cache = make();
    cache.seed(list("a"));
    for (const id of IDS) cache.dropPick(id);
    expect(IDS).toContain(cache.nextPick());
  });

  it("drop forgets the content: the next arrival asks the server again", async () => {
    const cache = make();
    cache.seed(list("a"));
    cache.drop();
    expect(cache.has()).toBe(false);
    expect(cache.nextPick()).toBeNull();
    const server = vi.fn(() => Promise.resolve(list("b")));
    const arrival = await cache.arrive(server);
    expect(server).toHaveBeenCalledTimes(1);
    expect(arrival.firstPaintingId).toBe("b");
  });
});

describe("the home route", () => {
  const route = readFileSync(new URL("../routes/_index.tsx", import.meta.url), "utf8");

  it("has a clientLoader that is not run on hydration, and keeps the document uncached", () => {
    expect(route).toMatch(/export async function clientLoader/);
    expect(route).not.toMatch(/clientLoader\.hydrate/);
    expect(route).toContain('"Cache-Control": "private, no-store"');
    expect(route).toContain('"Cache-Control": "private, no-cache"');
  });

  it("explains at its top why the document is not cached and the client-side arrival is", () => {
    expect(route.slice(0, 400)).toMatch(/document is not cached and the client-side arrival is/);
  });
});
