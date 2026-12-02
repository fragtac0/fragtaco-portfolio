import { memo, useCallback, useMemo, useRef } from "react";
import { inertProps } from "../../../utils/inert";
import type { SiteBook, SiteBrain, SiteVideo } from "../../../types";
import type { LayerKind } from "../layer/layer-state";
import "./brain.css";
import BrainCanvas from "./brain-canvas";
import BrainFact from "./brain-fact";
import BrainLinks from "./brain-links";
import type { BranchId } from "./brain-branches";
import InterestBox from "./interest-box";
import { useNear } from "./use-near";

type BrainSectionProps = {
  books: readonly SiteBook[];
  videos: readonly SiteVideo[];
  brain: SiteBrain;
  /** A click on a box: the layer for that kind opens, from that button. */
  onOpen: (kind: LayerKind, from: HTMLElement) => void;
  /** Fires once per kind, in idle time, when its box comes within 240 px of the viewport (the scene is prepared; nothing is drawn). */
  onNear: (kind: LayerKind) => void;
  /** A hero card is open over the page: the section is out of the tab order until it closes. */
  blocked?: boolean;
  /** An open layer covers the page: the brain draws nothing under it. */
  covered?: boolean;
};

/**
 * "Inside my head": the home page's second section. A brain drawn in particles with four branches off it: the two boxes (what I'm
 * reading, what I'm watching: real buttons that open the shelf and the wall) and two facts (Valorant rank, cat dad). On a wide screen
 * the boxes and facts stand round the brain and thin lines tie them to it (brain-links.tsx); under 900 px the section is a column, the
 * brain on top and the four items stacked, each with a short stem and a plus mark. The server renders everything but the picture and
 * the lines, so with no JavaScript the section is whole, in a sensible order: the heading, the two boxes, then the two facts.
 */
function BrainSection({ books, videos, brain, onOpen, onNear, blocked = false, covered = false }: BrainSectionProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const brainRef = useRef<HTMLDivElement>(null);
  const readRef = useRef<HTMLButtonElement>(null);
  const watchRef = useRef<HTMLButtonElement>(null);
  const boxes = useMemo(
    () =>
      [
        ["reading", readRef],
        ["watching", watchRef],
      ] as const,
    [],
  );
  const near = useCallback((kind: LayerKind) => onNear(kind), [onNear]);
  useNear(boxes, near);

  const branch = (id: BranchId) => ({ "data-branch": id });
  return (
    <section className="home-brain" id="below" aria-labelledby="brain-title" {...inertProps(blocked)}>
      <div ref={stageRef} className="stage">
        <div ref={brainRef} className="brain">
          <BrainCanvas covered={covered} />
          <h2 id="brain-title">Inside my head</h2>
        </div>
        <BrainLinks stageRef={stageRef} brainRef={brainRef} />

        <div className="node n-read" {...branch("read")}>
          <span className="mk" aria-hidden="true" />
          <InterestBox kind="reading" books={books} videos={videos} onOpen={onOpen} buttonRef={readRef} />
        </div>
        <div className="node n-watch" {...branch("watch")}>
          <span className="mk" aria-hidden="true" />
          <InterestBox kind="watching" books={books} videos={videos} onOpen={onOpen} buttonRef={watchRef} />
        </div>
        <div className="node n-rank" {...branch("rank")}>
          <span className="mk" aria-hidden="true" />
          <BrainFact fact={brain.rank} standIn="chip" />
        </div>
        <div className="node n-cat" {...branch("cat")}>
          <span className="mk" aria-hidden="true" />
          <BrainFact fact={brain.cat} standIn="cat" />
        </div>
      </div>
    </section>
  );
}

// Memoised: the page re-renders on every card move, and the section only cares about its own props.
export default memo(BrainSection);
