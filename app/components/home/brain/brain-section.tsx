import { memo, useRef } from "react";
import { inertProps } from "../../../utils/inert";
import type { SiteBook, SiteBrain, SiteVideo } from "../../../types";
import type { LayerKind } from "../layer/layer-state";
import "./brain.css";
import BrainVideo from "./brain-video";
import BrainFact from "./brain-fact";
import BrainLinks from "./brain-links";
import type { BranchId } from "./brain-branches";
import InterestBox from "./interest-box";

type BrainSectionProps = {
  books: readonly SiteBook[];
  videos: readonly SiteVideo[];
  brain: SiteBrain;
  /** A click on a box: the layer for that kind opens, from that button. */
  onOpen: (kind: LayerKind, from: HTMLElement) => void;
  /** The visitor shows intent on a box (a pointer on it, keyboard focus, a press): that box's 3D scene is prepared now, and not before (brain/intent.ts). */
  onIntent: (kind: LayerKind) => void;
  /** A hero card is open over the page: the section is out of the tab order until it closes. */
  blocked?: boolean;
  /** An open layer covers the page: the brain's video pauses under it. */
  covered?: boolean;
};

/**
 * "Inside my head": the home page's second section. A brain, a pre-made loop of it drawn in particles, with six branches off it: the two boxes (what I'm
 * reading, what I'm watching: real buttons that open the shelf and the wall) and four facts (Valorant rank, chess, cat dad, McLaren), each in a tinted glass box. On a wide
 * screen the boxes stand left and right of the brain, the facts in its four corners, and thin lines tie them to it (brain-links.tsx); under 900 px
 * the section is a column, the brain on top and the six items stacked, each hanging from a short stem. The server renders everything but the lines
 * (the brain is its poster until the video plays), so with no JavaScript the section is whole, in a sensible order: the heading, the two boxes,
 * then the four facts (rank, chess, cat, team). That DOM order is the column's too.
 */
function BrainSection({ books, videos, brain, onOpen, onIntent, blocked = false, covered = false }: BrainSectionProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const brainRef = useRef<HTMLDivElement>(null);

  const branch = (id: BranchId) => ({ "data-branch": id });
  return (
    <section className="home-brain" id="below" aria-labelledby="brain-title" {...inertProps(blocked)}>
      <div ref={stageRef} className="stage">
        <div ref={brainRef} className="brain">
          <BrainVideo covered={covered} />
          <h2 id="brain-title">Inside my head</h2>
        </div>
        <BrainLinks stageRef={stageRef} brainRef={brainRef} />

        <div className="node n-read" {...branch("read")}>
          <InterestBox kind="reading" books={books} videos={videos} onOpen={onOpen} onIntent={onIntent} />
        </div>
        <div className="node n-watch" {...branch("watch")}>
          <InterestBox kind="watching" books={books} videos={videos} onOpen={onOpen} onIntent={onIntent} />
        </div>
        <div className="node n-rank" {...branch("rank")}>
          <BrainFact fact={brain.rank} standIn="chip" />
        </div>
        <div className="node n-chess" {...branch("chess")}>
          <BrainFact fact={brain.chess} standIn="chip" />
        </div>
        <div className="node n-cat" {...branch("cat")}>
          <BrainFact fact={brain.cat} standIn="cat" />
        </div>
        <div className="node n-team" {...branch("team")}>
          <BrainFact fact={brain.team} standIn="chip" />
        </div>
      </div>
    </section>
  );
}

// Memoised: the page re-renders on every card move, and the section only cares about its own props.
export default memo(BrainSection);
