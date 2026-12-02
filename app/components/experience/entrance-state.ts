// When My experience's entrance plays (round 7 second look, spec 8), as a pure reducer: the page is waiting for its time, playing (counted from
// `t0`, the start of the page change's fade, for a reveal `ms` long: the fade's length), or done (everything shown). Nothing here reads the clock or the
// page: use-entrance.ts feeds it events.
import type { Reveal } from "../../lib/change-state";
import { entranceEnd } from "./entrance";

export type EntranceState =
  | { phase: "wait" }
  /** `t0` is `performance.now()` when the reveal began (or the picture was shown), `ms` the reveal's length, `lag` how late the page learnt of it. */
  | { phase: "play"; t0: number; ms: number; lag: number }
  | { phase: "done" };

export type EntranceEvent =
  /** The running change's reveal changed (a page that was made by a change). `now` is `performance.now()`. */
  | { type: "reveal"; reveal: Reveal; now: number }
  /**
   * The picture is shown (loaded, or it failed), on a page that was not made by a change: the same entrance, counted from `at` (when the picture came,
   * `performance.now()`; `now` when it is not known), so a script that was slow to wake does not push the words back by its wait.
   */
  | { type: "picture"; now: number; at?: number; reduced: boolean }
  /** A pointer press or a key press on the page. */
  | { type: "press" }
  /** The entrance has run its length. */
  | { type: "end" };

export const WAITING: EntranceState = { phase: "wait" };

/** The length the entrance is scaled to on a page no change made (a first load, a deep link), as the words' timings and the trail's start are: 2.25 s, or none under reduced motion (everything fades in at once). */
export const QUIET_REVEAL_MS = 2250;
export const quietLength = (reduced: boolean): number => (reduced ? 0 : QUIET_REVEAL_MS);

const MODIFIER_KEYS = new Set(["Shift", "Control", "Alt", "Meta", "AltGraph", "CapsLock", "OS"]);
/** F1 to F24, and the hardware keys the browser or the system handles: Browser*, Audio*, Media*, Launch*. */
const SYSTEM_KEY = /^(F\d{1,2}|(Browser|Audio|Media|Launch)\w*)$/;

/**
 * Pure: does this key press finish the entrance at once? Browser shortcuts (a key with Ctrl, Cmd or Alt), a bare modifier key, the function keys
 * (F5 reload, F6 address bar, F11 full screen) and the media and browser keys (BrowserBack, AudioVolumeUp, MediaPlayPause, LaunchMail) are not
 * presses: they are the browser's or the system's.
 */
export function isFinishingKey(e: Pick<KeyboardEvent, "key" | "ctrlKey" | "metaKey" | "altKey">): boolean {
  return !(e.ctrlKey || e.metaKey || e.altKey) && !MODIFIER_KEYS.has(e.key) && !SYSTEM_KEY.test(e.key);
}

export function nextEntrance(state: EntranceState, event: EntranceEvent): EntranceState {
  if (state.phase === "done") return state;

  switch (event.type) {
    case "press":
    case "end":
      return event.type === "end" && state.phase === "wait" ? state : { phase: "done" };
    case "picture":
      return state.phase === "wait" ? { phase: "play", t0: Math.min(event.at ?? event.now, event.now), ms: quietLength(event.reduced), lag: Math.max(0, event.now - (event.at ?? event.now)) } : state;
    case "reveal": {
      const { reveal, now } = event;

      // a change cut short (a press, Back, a newer link) or one that never revealed: the page shows itself at once
      if (reveal.phase === "over" && reveal.skipped) return { phase: "done" };
      if (state.phase === "play") return state;
      if ((reveal.phase === "run" || reveal.phase === "over") && reveal.at !== null) return { phase: "play", t0: reveal.at, ms: reveal.ms, lag: Math.max(0, now - reveal.at) };

      return state;
    }
  }
}

/** The page's own clock for "done" is a failsafe where the map draws the trace: it waits this long past the entrance's nominal end, since the map says when it is over (a trace that began late must not be cut short). */
export const ENGINE_GRACE_MS = 3000;
/** Where there is no map (it draws no trace), the page calls the entrance over this long after its nominal end, so the last words' frames are not cut. */
export const END_SLACK_MS = 150;

/** How long from `now` (the page's clock, `performance.now()`) until the page calls a playing entrance over by itself: `engine` is whether a map is there to say it ended first. */
export function endDelay(play: { t0: number; ms: number }, now: number, engine: boolean): number {
  return Math.max(0, play.t0 + entranceEnd(play.ms) + (engine ? ENGINE_GRACE_MS : END_SLACK_MS) - now);
}

/** A picture that came longer ago than this is not "just shown": a page made by a client navigation with no change (the picture came with a visit minutes ago) counts from now. */
export const PICTURE_MAX_AGE_MS = 5000;

/**
 * When a picture that is already complete when the page wakes was shown, on the page's clock: when its resource finished arriving (the browser's timing
 * entries for its address, the last one), never later than `now`; `now` when there is no entry (a cache that keeps none, a browser without the timeline)
 * or the entry is older than `PICTURE_MAX_AGE_MS`.
 */
export function shownAtOf(entries: ReadonlyArray<{ responseEnd: number }>, now: number): number {
  const end = entries.length > 0 ? entries[entries.length - 1].responseEnd : 0;

  return end > 0 && now - end <= PICTURE_MAX_AGE_MS ? Math.min(end, now) : now;
}
