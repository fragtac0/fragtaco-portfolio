import { youtubeId } from "../../content/work-media";
import type { SiteWork, WorkVideo } from "../../types";
import { viewsLabel } from "./work-grid";
import { channelTag, shortCover } from "./work-select";

/** A YouTube thumbnail, 16 to 9 and 320 pixels wide (a cell is never wider than that on the page's screens). */
const thumbnail = (id: string): string => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;

const OUTSIDE = { target: "_blank", rel: "noopener noreferrer" } as const;

interface VideoCellProps {
  video: WorkVideo;
  /** The thumbnail is asked for at once (the first row); the rest wait until they near the screen. */
  eager: boolean;
}

/**
 * One long video: a single link to YouTube in a new tab, holding the thumbnail (grey and a little dim at rest, full
 * colour on hover and focus), the bracket tag of the channel (the accent on hover and focus), the title (two lines at most)
 * and the views (no year: the owner asked for the title). The picture has no
 * alt text: the title is in the same link. A video with no views shows no views line; one whose address is not a
 * YouTube video shows a plain tile in place of the picture.
 */
export function VideoCell({ video, eager }: VideoCellProps) {
  const id = video.source === "youtube" ? youtubeId(video.url) : null;
  const views = viewsLabel(video.views);
  const name = [video.title, video.for, ...(views ? [views] : []), "opens in a new tab"].join(", ");
  return (
    <a className="work-vid" href={video.url} {...OUTSIDE} aria-label={name}>
      {id ? (
        <img
          className="work-pic"
          src={thumbnail(id)}
          width={320}
          height={180}
          alt=""
          loading={eager ? undefined : "lazy"}
          decoding="async"
          referrerPolicy="no-referrer"
        />
      ) : (
        <span className="work-pic work-pic-blank" aria-hidden="true" />
      )}
      <span className="work-tags">[{channelTag(video.for)}]</span>
      <span className="work-t">{video.title}</span>
      {views ? <span className="work-v">{views}</span> : null}
    </a>
  );
}

/** What a short is called in its link's name, by where it lives. */
const SHORT_KIND: Record<WorkVideo["source"], string> = {
  instagram: "Instagram reel",
  youtube: "YouTube short",
  vimeo: "short on Vimeo",
  other: "short",
};
/** The two letters in the tile's corner that say where the short opens. */
const SHORT_MARK: Partial<Record<WorkVideo["source"], string>> = { instagram: "IG", youtube: "YT" };

/**
 * One short: a single link to the reel or short in a new tab, holding a 9 to 16 tile, the bracket tag of who it was made for and
 * the title (two lines at most each). The tile shows the short's `cover` when it has one (a file under public/: for now each reel's own
 * picture, fetched on 5 December 2026 as a stand-in until the owner sends his own frames). A YouTube Short with no `cover` shows the portrait
 * thumbnail that YouTube serves for it, loaded from YouTube when the tile is viewed (shortCover); with neither the tile is plain.
 * Either way two letters in its corner say where it opens (IG, YT). The picture has no alt text: the title is in the same link.
 */
export function ShortCell({ video }: { video: WorkVideo }) {
  const mark = SHORT_MARK[video.source];
  const name = [video.title, video.for, SHORT_KIND[video.source], "opens in a new tab"].join(", ");
  const cover = shortCover(video);
  return (
    <a className="work-short" href={video.url} {...OUTSIDE} aria-label={name}>
      <span className="work-tile">
        {cover ? <img className="work-tile-pic" src={cover} width={180} height={320} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" /> : null}
        {mark ? <span className="work-tile-src">{mark}</span> : null}
      </span>
      <span className="work-short-tag">[{channelTag(video.for)}]</span>
      <span className="work-st">{video.title}</span>
    </a>
  );
}

/**
 * The showreel, first in the long form grid and twice as wide and tall as a video. Until the reel is delivered
 * (no `url`) it is a frame saying so: not a link, with no play button. With a `url` it is a link to the reel in a new
 * tab, showing the `poster` if there is one.
 */
export function ShowreelCell({ showreel }: { showreel: SiteWork["showreel"] }) {
  const frame = (
    <span className="work-reel-frame" data-poster={showreel.poster ? "" : undefined}>
      {showreel.poster ? (
        <img className="work-pic" src={showreel.poster} width={640} height={360} alt="" decoding="async" />
      ) : (
        <>
          <span className="work-reel-word">Showreel</span>
          {showreel.url ? null : <span className="work-reel-soon">Coming soon</span>}
        </>
      )}
    </span>
  );
  const text = (
    <>
      <span className="work-tags">[SHOWREEL] [{showreel.length.toUpperCase()}]</span>
      <span className="work-rl">One minute of the best of it.</span>
    </>
  );
  if (showreel.url) {
    return (
      <a className="work-vid work-reel" href={showreel.url} {...OUTSIDE} aria-label={`Showreel, ${showreel.length}, opens in a new tab`}>
        {frame}
        {text}
      </a>
    );
  }
  return (
    <div className="work-vid work-reel">
      {frame}
      {text}
    </div>
  );
}
