/**
 * The home page's content, kept in memory for the rest of the document (the route's `clientLoader`, routes/_index.tsx).
 *
 * The document's own response is never cached: the server picks the first painting per visit, so a cached page would repeat it. But once the
 * page is running, a move to home does not need the server again: the content is the same for every visitor and only the first painting differs.
 * So the first copy (from the document when the visitor landed on home, from a warm-up on another page, or from the router's first fetch) is kept,
 * and each arrival gets it at once with a first painting picked here by the same rule as the server's, minus the paintings shown lately.
 *
 * Pure of the page: the network is the `serverLoader` a caller hands in, the clock and the random are injectable, so all of it is tested.
 */

/** What the cache needs of the home data: the painting list with each one's blurred placeholder, and the id of the first painting. */
export interface HomeLike {
  firstPaintingId: string;
  heroPaintings: Array<{ id: string; file: string; blur: string }>;
}

/** The content is dropped (the next arrival fetches it again) after this long, so a long session does not keep a list from before a deploy. */
export const MAX_AGE_MS = 30 * 60 * 1000;

/**
 * Pure: the first painting for an arrival. The server's rule, a uniform pick from the list, but never one of `recent` while others remain;
 * `preferred` (a pick already made, or the server's own) wins when it is not recent. When every painting is recent, it is any but the newest one
 * (`recent` is oldest first). `random` is injectable (a seeded one gives a fixed pick). Returns "" for an empty list.
 */
export function pickFirstPainting(ids: readonly string[], recent: readonly string[], random: () => number, preferred?: string): string {
  if (ids.length === 0) return "";
  if (preferred && ids.includes(preferred) && !recent.includes(preferred)) return preferred;
  let pool = ids.filter((id) => !recent.includes(id));
  if (pool.length === 0) {
    const newest = recent[recent.length - 1];
    pool = ids.filter((id) => id !== newest);
    if (pool.length === 0) pool = [...ids];
  }
  return pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))];
}

export interface HomeCacheDeps {
  random?: () => number;
  /** The paintings shown lately, oldest first (the hero's session entry). */
  recent?: () => string[];
  now?: () => number;
}

/** A cache of the home content of type `T`. One lives for the document (`homeCache` below); tests make their own. */
export function createHomeCache<T extends HomeLike>(deps: HomeCacheDeps = {}) {
  const random = deps.random ?? Math.random;
  const recent = deps.recent ?? (() => []);
  const now = deps.now ?? (() => Date.now());

  let content: T | null = null;
  let storedAt = 0;
  /** The blurred placeholders learnt so far: a response carries only its own first painting's, and the one picked here needs its own. */
  const blurs = new Map<string, string>();
  /** The first painting the next arrival will show, once it is known (the warm-up starts loading its picture). */
  let pick: string | null = null;
  let inflight: Promise<T> | null = null;
  /** Paintings whose picture would not load (a file a deploy removed): never picked again from this copy. */
  const bad = new Set<string>();

  const learn = (data: T) => {
    for (const p of data.heroPaintings) if (p.blur) blurs.set(p.id, p.blur);
  };
  const fresh = () => content !== null && now() - storedAt <= MAX_AGE_MS;

  const store = (data: T) => {
    learn(data);
    content = data;
    storedAt = now();
    bad.clear(); // a new copy is a new list
  };

  /** The content with the first painting set to `id`, and that painting's placeholder in it (the others are left bare, as the server sends them). */
  const shaped = (data: T, id: string): T => ({
    ...data,
    firstPaintingId: id,
    heroPaintings: data.heroPaintings.map((p) => (p.id === id ? { ...p, blur: blurs.get(id) ?? p.blur } : { ...p, blur: "" })),
  });

  const choose = (data: T) => {
    const all = data.heroPaintings.map((p) => p.id);
    const good = all.filter((id) => !bad.has(id));
    pick = pickFirstPainting(
      good.length > 0 ? good : all,
      recent(),
      random,
      pick ?? data.firstPaintingId,
    );
    return pick;
  };

  const has = fresh;

  /**
   * The kept content, fetched with `serverLoader` when there is none (or it is old). A call while a fetch is under way joins it instead of starting
   * another; if that fetch fails the joiner makes its own. An error is thrown to the caller and never kept.
   */
  async function fill(serverLoader: () => Promise<T>): Promise<T> {
    if (content !== null && fresh()) return content;
    if (inflight) {
      try {
        return await inflight;
      } catch {
        if (content !== null && fresh()) return content;
      }
    }
    const request = serverLoader().then((data) => {
      store(data);
      return data;
    });
    const mine = request.finally(() => {
      if (inflight === mine) inflight = null;
    });
    inflight = mine;
    return mine;
  }

  /**
   * The first painting the next arrival will show, decided now and kept until an arrival takes it: what the warm-up loads the picture of. Null
   * when there is no content yet.
   */
  function nextPick(): string | null {
    if (content === null || !fresh()) return null;
    if (pick !== null && !recent().includes(pick)) return pick;
    return choose(content);
  }

  /** The content for an arrival: at once when it is kept, else from the server. It takes the decided pick (a new one is decided for the arrival after). */
  async function arrive(serverLoader: () => Promise<T>): Promise<T> {
    const data = await fill(serverLoader);
    const id = nextPick() ?? data.firstPaintingId;
    pick = null;
    return shaped(data, id);
  }

  /** The file of a painting of the kept list, or null. */
  const fileOf = (id: string): string | null => content?.heroPaintings.find((p) => p.id === id)?.file ?? null;

  return {
    /** The document's own data (the visitor landed on home): kept as the first copy. Does nothing when a fresh copy is already kept. */
    seed(data: T): void {
      learn(data);
      if (!fresh()) store(data);
    },
    /** Whether a fresh copy is kept. */
    has,
    /** Whether a fetch is under way. */
    loading: () => inflight !== null,
    fill,
    nextPick,
    fileOf,
    arrive,
    /**
     * The picture of the painting decided for the next arrival would not load: forget that pick and never pick that painting from this copy,
     * so the next arrival shows another one.
     */
    dropPick(id: string): void {
      bad.add(id);
      if (pick === id) pick = null;
    },
    /**
     * Forgets the kept content: the next arrival asks the server again. For when the first painting of an arrival could not be loaded, which says
     * the list is older than the files (a deploy removed one).
     */
    drop(): void {
      content = null;
      pick = null;
      bad.clear();
    },
    /** For tests: forget everything. */
    reset(): void {
      content = null;
      pick = null;
      inflight = null;
      bad.clear();
      blurs.clear();
    },
  };
}
