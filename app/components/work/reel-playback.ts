/**
 * When the silent loop in the work page's first long form cell plays. It plays while enough of it is on screen, the tab is visible and the visitor
 * has not asked for reduced motion, and is paused otherwise. A play the browser refuses (Low Power Mode, a browser's autoplay rules) leaves the
 * poster showing and is tried again the next time something changes. Kept free of the DOM so it can be run against fakes in a test
 * (use-reel-playback.ts makes the real environment).
 */

/** How much of the video must be on screen before it plays ("about a third"). */
export const ON_SCREEN_RATIO = 0.3;

export type ReelGate = {
  /** The visitor asked for reduced motion: the poster stays and nothing plays. */
  reduced: boolean;
  /** The tab is hidden. */
  hidden: boolean;
  /** How much of the video is on screen, 0 to 1. */
  ratio: number;
};

/** The whole rule, pure: plays only with motion allowed, the tab visible and at least ON_SCREEN_RATIO of the video on screen. */
export function reelShouldPlay(gate: ReelGate): boolean {
  return !gate.reduced && !gate.hidden && gate.ratio >= ON_SCREEN_RATIO;
}

/** What the playback needs from the browser: passed in, so the whole of it can be run against fakes. */
export type ReelEnv = {
  video: { play(): Promise<void> | void; pause(): void };
  /** Whether the visitor asked for reduced motion (read now). */
  reduced: () => boolean;
  /** Calls `fn` when that preference changes; returns what stops it. */
  onReducedChange: (fn: () => void) => () => void;
  /** Whether the tab is hidden (read now). */
  hidden: () => boolean;
  /** Calls `fn` when the tab is shown or hidden; returns what stops it. */
  onVisibilityChange: (fn: () => void) => () => void;
  /** Calls `fn` with how much of the video is on screen each time that changes (and once when watching starts); returns what stops it. */
  watch: (fn: (ratio: number) => void) => () => void;
};

/**
 * Starts the playback and returns its stop. Stopping removes every listener and the observer, pauses a video that is playing and ignores
 * whatever a play that is still pending answers later, so it can run again at once (StrictMode runs an effect, cleans it up and runs it again).
 */
export function startReelPlayback(env: ReelEnv): () => void {
  let stopped = false;
  let reduced = env.reduced();
  let hidden = env.hidden();
  let ratio = 0;
  let playing = false;
  // each play gets a number, so that the answer of an old one (a pause that cut it short, say) never changes the state of a newer one
  let attempt = 0;

  const sync = () => {
    if (stopped) return;
    const want = reelShouldPlay({ reduced, hidden, ratio });
    if (want === playing) return;
    playing = want;
    attempt += 1;
    if (!want) {
      env.video.pause();
      return;
    }
    const mine = attempt;
    let pending: Promise<void> | void;
    try {
      pending = env.video.play();
    } catch {
      playing = false;
      return;
    }
    // a refused play (or one cut short by a pause) leaves the poster: nothing is shown, and the next change tries again
    Promise.resolve(pending).catch(() => {
      if (!stopped && attempt === mine) playing = false;
    });
  };

  const offReduced = env.onReducedChange(() => {
    reduced = env.reduced();
    sync();
  });
  const offVisibility = env.onVisibilityChange(() => {
    hidden = env.hidden();
    sync();
  });
  const offWatch = env.watch((next) => {
    ratio = next;
    sync();
  });

  return () => {
    if (stopped) return;
    stopped = true;
    offReduced();
    offVisibility();
    offWatch();
    if (playing) env.video.pause();
    playing = false;
  };
}
