import { useEffect, useRef, useState } from "react";
import { usePageSettled } from "../../../lib/use-page-settled";
import { useReducedMotion } from "../../../utils/use-reduced-motion";
import { videoPlan } from "./video-rule";

type BrainVideoProps = {
  /** A layer covers the page: the video pauses under it. */
  covered: boolean;
};

/** The section counts as near the screen this far outside it: the video starts loading then. */
const NEAR_MARGIN = "400px 0px";

/**
 * The brain: a pre-made loop of it moving, drawn once by scripts/brain/make-brain-loop.ts, so the browser computes nothing. The poster is the
 * loop's first frame and is the picture the section shows on the server, with no JavaScript, under reduced motion, and wherever the video
 * will not play (it fails, or Low Power Mode refuses it). The video loads when the section is near the screen and plays only while it is
 * on screen, the tab is visible, no layer covers the page and no page change runs (video-rule.ts). The MP4 comes first: Safari in the
 * iOS simulator picked the WebM when it was first and then never played it, so the WebM is only the fallback for a browser without
 * H.264. Four thin strips fade the ground over its
 * edges, so a decoder that shifts near-black a level or two never shows the video's rectangle (brain.css `.brain-art`). The wrapper is the
 * one thing here with a label; the video itself is hidden from assistive technology.
 */
export default function BrainVideo({ covered }: BrainVideoProps) {
  const wrap = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const settled = usePageSettled();
  const reduced = useReducedMotion();
  const [near, setNear] = useState(false);
  const [onScreen, setOnScreen] = useState(false);
  const [tab, setTab] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = wrap.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const nearIo = new IntersectionObserver((e) => setNear(e[e.length - 1]?.isIntersecting ?? false), { rootMargin: NEAR_MARGIN });
    const screenIo = new IntersectionObserver((e) => setOnScreen(e[e.length - 1]?.isIntersecting ?? false));
    nearIo.observe(el);
    screenIo.observe(el);
    return () => {
      nearIo.disconnect();
      screenIo.disconnect();
    };
  }, []);

  useEffect(() => {
    const on = () => setTab(!document.hidden);
    on();
    document.addEventListener("visibilitychange", on);
    return () => document.removeEventListener("visibilitychange", on);
  }, []);

  const plan = videoPlan({ near, onScreen, tab, settled, covered, reduced, failed });
  const loaded = useRef(false);
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (plan.load && !loaded.current) {
      loaded.current = true;
      v.preload = "auto";
      v.load();
    }
    if (plan.play) {
      v.muted = true; // React does not write `muted` into the server's HTML, and a video that is not muted is not allowed to start by itself
      v.play().catch((e: unknown) => {
        // a pause that came right after the play is not a refusal; Low Power Mode and a browser's autoplay rules are: the poster stays
        if (!(e instanceof DOMException && e.name === "AbortError")) setFailed(true);
      });
    } else if (loaded.current) {
      v.pause();
    }
  }, [plan.load, plan.play]);

  return (
    <div ref={wrap} className="brain-art" role="img" aria-label="A brain drawn in particles">
      <video
        ref={video}
        poster="/brain/brain-poster.webp"
        muted
        loop
        playsInline
        preload="none"
        aria-hidden="true"
        tabIndex={-1}
        onError={() => setFailed(true)}
      >
        <source src="/brain/brain-loop.mp4" type="video/mp4" />
        <source src="/brain/brain-loop.webm" type="video/webm" onError={() => setFailed(true)} />
      </video>
      <i className="edge top" aria-hidden="true" />
      <i className="edge bottom" aria-hidden="true" />
      <i className="edge left" aria-hidden="true" />
      <i className="edge right" aria-hidden="true" />
    </div>
  );
}
