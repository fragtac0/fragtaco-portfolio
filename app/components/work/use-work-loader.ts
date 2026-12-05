import { useEffect } from "react";
import { startWorkLoader } from "./work-loader-run";
import { createLogoTravel } from "./work-logo-travel";

// counts effect runs, so a cleanup can tell an unmount from StrictMode's immediate re-run
let effectRuns = 0;

/**
 * How far the cover's animations have run, in ms: the document's animation clock less the moment they started. They all start together,
 * with the first style pass, so any one of them tells. Null when the browser cannot say (no cover, no animation, no clock).
 */
function coverPlayed(): number | null {
  const cover = document.querySelector(".work-loader");
  const first = cover?.getAnimations?.({ subtree: true })[0];
  const started = first?.startTime;
  const clock = document.timeline?.currentTime;
  return typeof started === "number" && typeof clock === "number" ? clock - started : null;
}

/**
 * While the cover is up the page behind it can still be reached with Tab, though nothing of it can be seen: the key is held until the loader is over.
 * A screen reader reads the page itself meanwhile (the cover is hidden from it), and a pointer meets the cover.
 */
function holdTab(): () => void {
  const onKey = (event: KeyboardEvent) => {
    if (event.key === "Tab") event.preventDefault();
  };
  document.addEventListener("keydown", onKey, true);
  return () => document.removeEventListener("keydown", onKey, true);
}

/**
 * The script side of the work page's first-visit loader. work-loader.css runs the name and the logo's rise from the first paint, under html.intro;
 * this decides how the cover ends and takes html.intro off. It reads what the home hero's loader reads (the seen flag, reduced motion, the head
 * script's clock `__introT0`, whether html.intro is present) and does one of three things (startWorkLoader):
 * - join: the head script ran and the page is still locked. When the cover's animations have reached WORK_LOADER.cue (and the fonts are loaded,
 *   so the logo in characters can be drawn behind the cover, but never more than WORK_LOADER.readyMaxWait past that on the head script's clock:
 *   workCueDue) the solid logo glides up to the page's logo over the still-black cover (work-logo-travel.ts). As it all but arrives the cover
 *   is marked and `intro-landed` starts the page's wipe in CSS: one soft line travels down the screen, the page above it and the black below,
 *   and the solid logo goes with the black. When that is done (the wipe's time and a spare of 50 ms after the landing, 1.85 s after the cue) it takes html.intro off and marks the loader seen (the
 *   flag home reads, so neither page plays it again in this tab session). Where the cue is found too late for that to end inside the lock
 *   bound (workOpenFits), or in a hidden tab, the black fades out instead. The Tab key is held meanwhile.
 * - late: the failsafe already took the class off, the lock bound (WORK_LOCK_MS) has passed, or the head script never ran (a client-side arrival
 *   from another page, which has nothing to play). The classes are gone and the loader is marked seen.
 * - skip: seen, reduced motion or a deep link. The classes are gone and nothing else.
 * The page is never left locked: when the visitor leaves the work page mid-loader, the classes come off, the loader is marked seen
 * (home then takes its skipped form) and the clock is forgotten.
 */
export function useWorkLoader() {
  useEffect(() => {
    const run = ++effectRuns;
    const loader = startWorkLoader({
      classes: document.documentElement.classList,
      storage: () => sessionStorage,
      reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      hash: window.location.hash,
      win: window,
      now: () => performance.now(),
      setTimeout: (fn, ms) => window.setTimeout(fn, ms),
      clearTimeout: (id) => window.clearTimeout(id),
      fonts: "fonts" in document ? document.fonts : undefined,
      shown: coverPlayed,
      holdTab,
      hidden: () => document.visibilityState === "hidden",
      logo: createLogoTravel(),
      cover: { wiped: () => document.querySelector(".work-loader")?.classList.add("wiped") },
    });
    return () => {
      loader.stop();
      // StrictMode (dev) runs the effect twice at once: the second run carries on with the same clock, so the name's animation is not
      // restarted. Only a cleanup that no run has followed by the next task is the visitor leaving.
      window.setTimeout(() => {
        if (effectRuns === run) loader.leave();
      }, 0);
    };
  }, []);
}
