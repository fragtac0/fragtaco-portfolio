import { describe, expect, it, vi } from "vitest";
import { IDLE_TIMEOUT_MS, NO_IDLE_WAIT_MS, warmHome, warmUpAllowed, whenIdle, type WarmCache } from "./warm-up";
import { createHomeCache, type HomeLike } from "./home-cache";

describe("warmUpAllowed (the save-data rule)", () => {
  it("is false only when the connection asks to save data", () => {
    expect(warmUpAllowed({ saveData: true })).toBe(false);
    expect(warmUpAllowed({ saveData: false })).toBe(true);
    expect(warmUpAllowed({})).toBe(true);
    expect(warmUpAllowed(undefined)).toBe(true); // a browser with no connection API
  });
});

describe("whenIdle", () => {
  it("asks the browser for an idle moment, with a timeout, and cancels it", () => {
    const request = vi.fn(() => 9);
    const cancel = vi.fn();
    const env = { requestIdleCallback: request, cancelIdleCallback: cancel, setTimeout: vi.fn(), clearTimeout: vi.fn() } as unknown as Window;
    const fn = vi.fn();
    const off = whenIdle(fn, env);
    expect(request).toHaveBeenCalledWith(fn, { timeout: IDLE_TIMEOUT_MS });
    off();
    expect(cancel).toHaveBeenCalledWith(9);
  });

  it("waits a fixed time where there is no idle callback, and cancels that", () => {
    const set = vi.fn(() => 4);
    const clear = vi.fn();
    const env = { setTimeout: set, clearTimeout: clear } as unknown as Window;
    const fn = vi.fn();
    const off = whenIdle(fn, env);
    expect(set).toHaveBeenCalledWith(fn, NO_IDLE_WAIT_MS);
    off();
    expect(clear).toHaveBeenCalledWith(4);
  });
});

describe("warmHome", () => {
  const home = (first = "a"): HomeLike => ({
    firstPaintingId: first,
    heroPaintings: ["a", "b", "c"].map((id) => ({ id, file: `${id}.jpg`, blur: "" })),
  });
  const setup = (opts: { remembered?: boolean; recent?: string[] } = {}) => {
    const cache = createHomeCache<HomeLike>({ random: () => 0, recent: () => opts.recent ?? [] });
    const fetchHome = vi.fn(() => Promise.resolve(home()));
    const loadPicture = vi.fn();
    const loaded = new Set<string>();
    const run = () => warmHome({ cache, fetchHome, remembered: () => opts.remembered ?? false, loadPicture, loaded });
    return { cache, fetchHome, loadPicture, run };
  };

  it("loads the home content once, then the picture of the painting the arrival will show, and the arrival uses that painting", async () => {
    const w = setup();
    await w.run();
    expect(w.fetchHome).toHaveBeenCalledTimes(1);
    expect(w.loadPicture).toHaveBeenCalledExactlyOnceWith("a.jpg");
    const arrival = await w.cache.arrive(() => Promise.reject(new Error("no request on arrival")));
    expect(arrival.firstPaintingId).toBe("a");
  });

  it("does not fetch the content or the picture twice", async () => {
    const w = setup();
    await w.run();
    await w.run();
    expect(w.fetchHome).toHaveBeenCalledTimes(1);
    expect(w.loadPicture).toHaveBeenCalledTimes(1);
  });

  it("loads the picture of a pick that avoids the recent paintings", async () => {
    const w = setup({ recent: ["a"] });
    await w.run();
    expect(w.loadPicture).toHaveBeenCalledExactlyOnceWith("b.jpg");
  });

  it("does not load a picture when the hero remembers a painting (the arrival shows that one)", async () => {
    const w = setup({ remembered: true });
    await w.run();
    expect(w.fetchHome).toHaveBeenCalledTimes(1);
    expect(w.loadPicture).not.toHaveBeenCalled();
  });

  it("swallows a failed fetch: it is only a head start", async () => {
    const w = setup();
    w.fetchHome.mockImplementationOnce(() => Promise.reject(new Error("offline")));
    await expect(w.run()).resolves.toBeUndefined();
    expect(w.loadPicture).not.toHaveBeenCalled();
    expect(w.cache.has()).toBe(false);
  });

  it("works with the minimal cache the type asks for", () => {
    const cache: WarmCache = createHomeCache<HomeLike>();
    expect(cache.has()).toBe(false);
  });
});
