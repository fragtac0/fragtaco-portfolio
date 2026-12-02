import { useEffect, useRef, useState } from "react";
import type { SiteVideo } from "../../../types";
import { reelCells, replaceFailed, thumbUrl, wallPicks } from "./box-pictures";
import { imageFailed } from "./fact-mark";

/**
 * The watching box's picture: a tall wall of real video thumbnails, two columns of 16:9 pictures, taller than the box and clipped by it, fading
 * out at the top and the bottom into the box's own colour (brain.css `.pic`). Every cell holds a thumbnail; one that fails to load is
 * replaced by the next video's, never left blank (box-pictures.ts `replaceFailed`), also when it failed before the page was hydrated. At rest it
 * is still; while the pointer is over the box, or the box has keyboard focus, it glides slowly upward in a seamless loop, which is the pictures
 * twice and a CSS transform (brain.css `.reel`); under reduced motion and on touch screens it never moves. Grey at rest, colour on hover.
 * Lazy, no referrer, with fixed sizes so nothing shifts.
 */
export default function WallReel({ videos }: { videos: readonly SiteVideo[] }) {
  const [state, setState] = useState(() => wallPicks(videos));
  const reel = useRef<HTMLSpanElement>(null);

  // a thumbnail that failed before this page was hydrated never told `onError`: look once for those
  useEffect(() => {
    const dead = Array.from(reel.current?.querySelectorAll("img") ?? []).filter(imageFailed);
    if (dead.length === 0) return;
    setState((s) => dead.reduce((acc, img) => replaceFailed(acc, img.dataset.id ?? ""), s));
  }, []);

  return (
    <span className="pic wall" aria-hidden="true">
      <span ref={reel} className="reel">
        {reelCells(state.shown).map((id, i) => (
          <img
            key={`${i}-${id}`}
            data-id={id}
            src={thumbUrl(id)}
            width={320}
            height={180}
            alt=""
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setState((s) => replaceFailed(s, id))}
          />
        ))}
      </span>
    </span>
  );
}
