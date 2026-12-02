import type { CSSProperties, Ref } from "react";
import { countLabel } from "../../../utils/count-label";
import type { SiteBook, SiteVideo } from "../../../types";
import type { LayerKind } from "../layer/layer-state";
import { shelfBars, thumbUrl, wallCells } from "./box-pictures";
import { BLOCK_ID } from "./block-ids";

type InterestBoxProps = {
  kind: LayerKind;
  books: readonly SiteBook[];
  videos: readonly SiteVideo[];
  /** A click, Enter or Space on the box: the layer for `kind` opens, from this button (focus comes back to it). */
  onOpen: (kind: LayerKind, from: HTMLElement) => void;
  buttonRef?: Ref<HTMLButtonElement>;
};

/**
 * One of the two boxes on the brain: the title, the count, a flat picture made from the real content and the pill that says what it
 * opens. It is a real button (its id, `blkRead` or `blkWatch`, and `data-xp` are what the layer and the deep links find it by), so it
 * is whole with no JavaScript but opens nothing until the page has hydrated. The picture is not live: no scene runs in it.
 * The title and the count are the same text on the server and the client.
 */
export default function InterestBox({ kind, books, videos, onOpen, buttonRef }: InterestBoxProps) {
  const reading = kind === "reading";
  return (
    <button
      ref={buttonRef}
      type="button"
      className="box"
      id={BLOCK_ID[kind]}
      data-xp={kind}
      onClick={(e) => onOpen(kind, e.currentTarget)}
    >
      <span className="t">
        {"What I'm"}
        <br aria-hidden="true" /> {reading ? "reading" : "watching"}
      </span>
      <span className="sub">
        {reading ? countLabel(books.length, "book", "books") : countLabel(videos.length, "video", "videos")}
      </span>
      {reading ? <Shelf books={books} /> : <Wall videos={videos} />}
      <span className="open">{reading ? "Open the shelf" : "Open the wall"}</span>
    </button>
  );
}

/** The shelf: a row of spines on a line, as wide, as tall and in the colour of the real books. */
function Shelf({ books }: { books: readonly SiteBook[] }) {
  return (
    <span className="shelf" aria-hidden="true">
      {shelfBars(books).map((bar) => (
        <i key={bar.id} style={{ "--w": bar.weight, "--h": `${bar.height}px`, "--c": bar.colour } as CSSProperties} />
      ))}
    </span>
  );
}

/** The wall: a small still grid of video thumbnails (grey until the box is hovered or focused), with plain cells between. */
function Wall({ videos }: { videos: readonly SiteVideo[] }) {
  return (
    <span className="wall" aria-hidden="true">
      {wallCells(videos).map((cell, i) =>
        cell.kind === "thumb" ? (
          <span key={i}>
            <img src={thumbUrl(cell.id)} width={320} height={180} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" />
          </span>
        ) : (
          <span key={i} />
        ),
      )}
    </span>
  );
}
