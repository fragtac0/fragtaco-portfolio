import type { CSSProperties, Ref } from "react";
import { countLabel } from "../../../utils/count-label";
import type { SiteBook, SiteVideo } from "../../../types";
import type { LayerKind } from "../layer/layer-state";
import { pileBars } from "./box-pictures";
import { BLOCK_ID } from "./block-ids";
import { isIntent, type IntentEvent } from "./intent";
import WallReel from "./wall-reel";

type InterestBoxProps = {
  kind: LayerKind;
  books: readonly SiteBook[];
  videos: readonly SiteVideo[];
  /** A click, Enter or Space on the box: the layer for `kind` opens, from this button (focus comes back to it). */
  onOpen: (kind: LayerKind, from: HTMLElement) => void;
  /** The visitor shows intent on the box (a pointer on it, keyboard focus, a press: intent.ts): its 3D scene is prepared now, and not before. */
  onIntent: (kind: LayerKind) => void;
  buttonRef?: Ref<HTMLButtonElement>;
};

/** The room the pile has, in pixels: the box's inner height less the line it stands on (brain.css `.box`, `.pile`). */
const PILE_ROOM = 160;

/**
 * One of the two boxes on the brain, in two columns: at the left the title, the count and the pill that says what it opens, as one group
 * centred top to bottom; at the right a flat picture made from the real content (a pile of books lying flat, or a tall wall of thumbnails that
 * glides while the pointer is over the box). It is a real button (its id, `blkRead` or `blkWatch`, and `data-xp` are what the layer and the
 * deep links find it by), so it is whole with no JavaScript but opens nothing until the page has hydrated. No scene runs in it.
 */
export default function InterestBox({ kind, books, videos, onOpen, onIntent, buttonRef }: InterestBoxProps) {
  const reading = kind === "reading";
  const intent = (e: IntentEvent) => {
    if (isIntent(e)) onIntent(kind);
  };
  return (
    <button
      ref={buttonRef}
      type="button"
      className="box"
      id={BLOCK_ID[kind]}
      data-xp={kind}
      onPointerEnter={(e) => intent({ type: "pointerenter", pointerType: e.pointerType })}
      onPointerDown={(e) => intent({ type: "pointerdown", pointerType: e.pointerType })}
      onFocus={() => intent({ type: "focus" })}
      onClick={(e) => onOpen(kind, e.currentTarget)}
    >
      <span className="info">
        <span className="t">
          {"What I'm"}
          <br aria-hidden="true" /> {reading ? "reading" : "watching"}
        </span>
        <span className="sub">
          {reading ? countLabel(books.length, "book", "books") : countLabel(videos.length, "video", "videos")}
        </span>
        <span className="open">{reading ? "Open the shelf" : "Open the wall"}</span>
      </span>
      {reading ? <Pile books={books} /> : <WallReel videos={videos} />}
    </button>
  );
}

/** The pile: bars lying flat, one on another, each as long as its book is tall and as thick as it has pages, on a thin line. */
function Pile({ books }: { books: readonly SiteBook[] }) {
  return (
    <span className="pic pile" aria-hidden="true">
      {pileBars(books, PILE_ROOM).map((bar) => (
        <i
          key={bar.id}
          style={{ "--len": `${bar.lengthPct}%`, "--left": `${bar.leftPct}%`, "--th": `${bar.thickness}px`, "--b": `${bar.bottom}px`, "--c": bar.colour } as CSSProperties}
        />
      ))}
    </span>
  );
}
