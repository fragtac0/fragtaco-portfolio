import type { CSSProperties } from "react";
import { logoNodes, LOADER_MASK_ID } from "./logo-mask";
import { LOGO_VIEW_BOX } from "./logo-raster";
import { useWorkLoader } from "./use-work-loader";
import "../home/hero/name-keyframes.css";
import "./work-loader.css";

/** The name the loader opens with: the home page's hero name (the work page's content has no name of its own). */
const NAME = "Aditya Bhoir";

/** The logo's elements with the cover's own mask id, made once (the page's logo, LogoArt, has another, so no id is in the document twice). */
const NODES = logoNodes(LOADER_MASK_ID);

/**
 * The work page's first-visit loader: a black cover with the home loader's opening, the big name and then the logo (work-loader.css). It is
 * in the server's HTML, hidden and inert, and everything it does runs from CSS under html.intro from the first paint, so it
 * needs neither hydration nor a script to start. The name's letters carry their index as `--i`, as home's lockup does, and the client
 * renders exactly the same markup (no remount, no class changes: either would restart the animations). `useWorkLoader` only decides when
 * html.intro comes off, which starts the fade. The cover is for the eyes alone: the page's own logo and heading carry the names for
 * assistive technology, so it is hidden from them.
 */
export default function WorkLoader() {
  useWorkLoader();
  return (
    <div className="work-loader" aria-hidden="true">
      <div className="slot">
        <div className="name-big">
          {Array.from(NAME).map((ch, i) => (
            <span key={i} style={{ "--i": i } as CSSProperties}>
              {ch === " " ? "\u00a0" : ch}
            </span>
          ))}
        </div>
        <svg className="logo" viewBox={LOGO_VIEW_BOX} focusable="false">
          {NODES}
        </svg>
      </div>
    </div>
  );
}
