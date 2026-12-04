import { describe, expect, it } from "vitest";
import { ON_SCREEN_RATIO, reelShouldPlay, startReelPlayback, type ReelEnv } from "./reel-playback";

/** A fake browser: a video that counts plays and pauses (and can refuse a play), the motion preference, the tab's visibility and the observer. */
function fake(opts: { reduced?: boolean; hidden?: boolean; refuse?: "reject" | "throw" | "never" } = {}) {
  const state = { reduced: opts.reduced ?? false, hidden: opts.hidden ?? false };
  const log: string[] = [];
  const pending: { resolve: () => void; reject: (e: unknown) => void }[] = [];
  let reducedListener: (() => void) | null = null;
  let visibilityListener: (() => void) | null = null;
  let ratioListener: ((ratio: number) => void) | null = null;
  const removed: string[] = [];
  const env: ReelEnv = {
    video: {
      play() {
        log.push("play");
        if (opts.refuse === "throw") throw new Error("blocked");
        if (opts.refuse === "reject") return Promise.reject(new DOMException("blocked", "NotAllowedError"));
        if (opts.refuse === "never") return new Promise<void>((resolve, reject) => pending.push({ resolve, reject }));
        return Promise.resolve();
      },
      pause() {
        log.push("pause");
      },
    },
    reduced: () => state.reduced,
    onReducedChange: (fn) => {
      reducedListener = fn;
      return () => {
        reducedListener = null;
        removed.push("reduced");
      };
    },
    hidden: () => state.hidden,
    onVisibilityChange: (fn) => {
      visibilityListener = fn;
      return () => {
        visibilityListener = null;
        removed.push("visibility");
      };
    },
    watch: (fn) => {
      ratioListener = fn;
      return () => {
        ratioListener = null;
        removed.push("watch");
      };
    },
  };
  return {
    env,
    log,
    removed,
    pending,
    ratio: (r: number) => ratioListener?.(r),
    setReduced(v: boolean) {
      state.reduced = v;
      reducedListener?.();
    },
    setHidden(v: boolean) {
      state.hidden = v;
      visibilityListener?.();
    },
    listening: () => ({ reduced: reducedListener !== null, visibility: visibilityListener !== null, ratio: ratioListener !== null }),
  };
}

const settle = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

describe("reelShouldPlay", () => {
  it("plays with motion allowed, the tab visible and about a third on screen", () => {
    expect(ON_SCREEN_RATIO).toBeGreaterThan(0.25);
    expect(ON_SCREEN_RATIO).toBeLessThan(0.4);
    expect(reelShouldPlay({ reduced: false, hidden: false, ratio: 1 })).toBe(true);
    expect(reelShouldPlay({ reduced: false, hidden: false, ratio: ON_SCREEN_RATIO })).toBe(true);
  });

  it("does not play when too little is on screen, when the tab is hidden or under reduced motion", () => {
    expect(reelShouldPlay({ reduced: false, hidden: false, ratio: 0 })).toBe(false);
    expect(reelShouldPlay({ reduced: false, hidden: false, ratio: ON_SCREEN_RATIO - 0.01 })).toBe(false);
    expect(reelShouldPlay({ reduced: false, hidden: true, ratio: 1 })).toBe(false);
    expect(reelShouldPlay({ reduced: true, hidden: false, ratio: 1 })).toBe(false);
  });
});

describe("startReelPlayback", () => {
  it("does nothing until the video is on screen", () => {
    const f = fake();
    startReelPlayback(f.env);
    f.ratio(0);
    f.ratio(0.1);

    expect(f.log).toEqual([]);
  });

  it("plays when about a third is on screen and pauses when it leaves", () => {
    const f = fake();
    startReelPlayback(f.env);
    f.ratio(0.5);
    f.ratio(1);
    f.ratio(0);

    expect(f.log).toEqual(["play", "pause"]);
  });

  it("does not ask for a second play while it is playing, nor a second pause while it is paused", () => {
    const f = fake();
    startReelPlayback(f.env);
    f.ratio(0.4);
    f.ratio(0.9);
    f.ratio(0.31);
    f.ratio(0);
    f.ratio(0.05);

    expect(f.log).toEqual(["play", "pause"]);
  });

  it("never plays under reduced motion, whatever is on screen", () => {
    const f = fake({ reduced: true });
    startReelPlayback(f.env);
    f.ratio(1);

    expect(f.log).toEqual([]);
  });

  it("pauses when reduced motion is turned on while it plays, and plays again when it is turned off", () => {
    const f = fake();
    startReelPlayback(f.env);
    f.ratio(1);
    f.setReduced(true);
    f.setReduced(false);

    expect(f.log).toEqual(["play", "pause", "play"]);
  });

  it("starts at once when reduced motion is turned off while it is on screen", () => {
    const f = fake({ reduced: true });
    startReelPlayback(f.env);
    f.ratio(1);
    f.setReduced(false);

    expect(f.log).toEqual(["play"]);
  });

  it("pauses in a hidden tab and resumes when the tab is shown, if it is still on screen", () => {
    const f = fake();
    startReelPlayback(f.env);
    f.ratio(1);
    f.setHidden(true);
    f.setHidden(false);

    expect(f.log).toEqual(["play", "pause", "play"]);
  });

  it("does not resume when the tab is shown and the video is off screen", () => {
    const f = fake();
    startReelPlayback(f.env);
    f.ratio(1);
    f.ratio(0);
    f.setHidden(true);
    f.setHidden(false);

    expect(f.log).toEqual(["play", "pause"]);
  });

  it("does not play when it scrolls into view in a tab that is hidden, and plays when the tab is shown", () => {
    const f = fake({ hidden: true });
    startReelPlayback(f.env);
    f.ratio(1);
    expect(f.log).toEqual([]);
    f.setHidden(false);

    expect(f.log).toEqual(["play"]);
  });

  it("leaves the poster when the play is refused (a rejected promise), says nothing and tries again at the next change", async () => {
    const f = fake({ refuse: "reject" });
    startReelPlayback(f.env);
    f.ratio(1);
    await settle();
    f.ratio(0);
    f.ratio(1);

    expect(f.log).toEqual(["play", "play"]);
  });

  it("does not pause a video whose play was refused (it is not playing)", async () => {
    const f = fake({ refuse: "reject" });
    startReelPlayback(f.env);
    f.ratio(1);
    await settle();
    f.ratio(0);

    expect(f.log).toEqual(["play"]);
  });

  it("survives a play that throws at once", () => {
    const f = fake({ refuse: "throw" });
    startReelPlayback(f.env);

    expect(() => f.ratio(1)).not.toThrow();
    expect(f.log).toEqual(["play"]);
  });

  it("is not fooled by the answer of an old play: a pause cut it short, a newer play is running", async () => {
    const f = fake({ refuse: "never" });
    startReelPlayback(f.env);
    f.ratio(1);
    f.ratio(0);
    f.ratio(1);
    f.pending[0].reject(new DOMException("interrupted by a call to pause()", "AbortError"));
    await settle();
    f.ratio(0.9);
    f.ratio(0);

    expect(f.log).toEqual(["play", "pause", "play", "pause"]);
  });

  it("stops: removes every listener and pauses what plays", () => {
    const f = fake();
    const stop = startReelPlayback(f.env);
    f.ratio(1);
    stop();

    expect(f.log).toEqual(["play", "pause"]);
    expect([...f.removed].sort()).toEqual(["reduced", "visibility", "watch"]);
    expect(f.listening()).toEqual({ reduced: false, visibility: false, ratio: false });
  });

  it("stops without a pause when nothing played, and a second stop does nothing", () => {
    const f = fake();
    const stop = startReelPlayback(f.env);
    stop();
    stop();

    expect(f.log).toEqual([]);
    expect(f.removed).toHaveLength(3);
  });

  it("ignores a play that answers after the stop", async () => {
    const f = fake({ refuse: "reject" });
    const stop = startReelPlayback(f.env);
    f.ratio(1);
    stop();
    await settle();

    // the stop paused it once; the refusal that came after it changed nothing
    expect(f.log).toEqual(["play", "pause"]);
  });

  it("runs again at once after a stop (StrictMode's second effect), with nothing left over from the first", () => {
    const f = fake();
    const first = startReelPlayback(f.env);
    f.ratio(1);
    first();
    const second = startReelPlayback(f.env);
    f.ratio(1);
    f.ratio(0);
    second();

    expect(f.log).toEqual(["play", "pause", "play", "pause"]);
    expect(f.listening()).toEqual({ reduced: false, visibility: false, ratio: false });
  });
});
