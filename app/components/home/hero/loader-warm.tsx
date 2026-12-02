import { PrefetchPageLinks } from "@remix-run/react";
import { useEffect, useState } from "react";
import { LOADER_WARM_PAGES, warmDuringLoader, warmUpAllowedHere, whenIdle } from "../../../lib/warm-up";

/**
 * While the first-visit loader covers the page and the main thread is otherwise idle, the code and data of the page the next click is most likely
 * to open (the dock's work tab) are fetched, so the loader's wait is spent on something. Nothing else is warmed here, nothing is shown, and
 * nothing happens when the loader is not playing (seen this session, a deep link, reduced motion) or on a data-saver connection. The same
 * `PrefetchPageLinks` the dock uses (site-nav.tsx), so the dock's own warm-up later finds it already in hand.
 */
export default function LoaderWarm() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const introPlaying = document.documentElement.classList.contains("intro");
    if (!warmDuringLoader({ introPlaying, allowed: warmUpAllowedHere() })) return;
    return whenIdle(() => setOn(true));
  }, []);
  if (!on) return null;
  return (
    <>
      {LOADER_WARM_PAGES.map((page) => (
        <PrefetchPageLinks key={page} page={page} />
      ))}
    </>
  );
}
