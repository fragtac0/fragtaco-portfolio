import { useEffect, type RefObject } from "react";
import { ON_SCREEN_RATIO, startReelPlayback } from "./reel-playback";

/**
 * Plays the silent loop in `ref` while it is on screen (reel-playback.ts has the rule). Does nothing where the browser has no
 * IntersectionObserver: the poster stays. There is no `autoPlay` attribute, so nothing starts before this does, and the file is only
 * fetched once the first play asks for it (the video has `preload="none"`).
 */
export function useReelPlayback(ref: RefObject<HTMLVideoElement>): void {
  useEffect(() => {
    const video = ref.current;
    if (!video || typeof IntersectionObserver === "undefined") return;
    // React does not write `muted` into the server's HTML, and a video that is not muted is not allowed to start by itself
    video.defaultMuted = true;
    video.muted = true;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    return startReelPlayback({
      video,
      reduced: () => motion.matches,
      onReducedChange: (fn) => {
        motion.addEventListener("change", fn);
        return () => motion.removeEventListener("change", fn);
      },
      hidden: () => document.visibilityState === "hidden",
      onVisibilityChange: (fn) => {
        document.addEventListener("visibilitychange", fn);
        return () => document.removeEventListener("visibilitychange", fn);
      },
      watch: (fn) => {
        const observer = new IntersectionObserver(
          (entries) => {
            const last = entries[entries.length - 1];
            if (last) fn(last.intersectionRatio);
          },
          { threshold: [0, ON_SCREEN_RATIO] },
        );
        observer.observe(video);
        return () => observer.disconnect();
      },
    });
  }, [ref]);
}
