import { youtubeId } from "../../content/work-media";
import type { WorkVideo } from "../../types";

const viewsOf = (video: WorkVideo): number => video.views ?? 0;

/** The videos with the most views first. A missing count is 0, and equal counts keep their file order. */
export function orderByViews(videos: WorkVideo[]): WorkVideo[] {
  return videos
    .map((video, index) => ({ video, index }))
    .sort((a, b) => viewsOf(b.video) - viewsOf(a.video) || a.index - b.index)
    .map((entry) => entry.video);
}

/**
 * The order of the long form grid: the newest year first (all of 2026, then 2025, and so on), and inside one year the channels spread so that
 * two videos made for the same channel are never next to each other when that can be avoided, and are two apart when that costs nothing.
 *
 * For one year, each channel's videos are queued by views (most first, a missing count is 0, ties in the file's order). Then, until none is
 * left, with `prev` the channel just placed and `prev2` the one before it, and `remaining` the number of videos not yet placed:
 * - forced: a channel other than `prev` that has more than half of what remains (more than floor(remaining / 2)) goes next, or it could not
 *   be kept apart from itself later;
 * - otherwise, of the channels other than `prev`, those other than `prev2` if there are any, and of those the one whose next video has the most views;
 * - if only `prev`'s channel is left, it goes next (unavoidable).
 * Pure, and it does not change the list it is given.
 */
export function orderLong(videos: WorkVideo[]): WorkVideo[] {
  const position = new Map(videos.map((video, index) => [video, index]));
  const years = [...new Set(videos.map((video) => video.year))].sort((a, b) => b - a);
  return years.flatMap((year) => spreadChannels(orderByViews(videos.filter((video) => video.year === year)), position));
}

/** One year's videos, already by views, with the channels spread (see orderLong). `position` is each video's place in the file, for ties. */
function spreadChannels(byViews: WorkVideo[], position: Map<WorkVideo, number>): WorkVideo[] {
  const queues = new Map<string, WorkVideo[]>();
  for (const video of byViews) queues.set(video.for, [...(queues.get(video.for) ?? []), video]);
  const next = (channel: string): WorkVideo => queues.get(channel)![0];
  // above 0 when `a`'s next video comes before `b`'s: it has more views, or the same and is earlier in the file
  const lead = (a: string, b: string): number => viewsOf(next(a)) - viewsOf(next(b)) || position.get(next(b))! - position.get(next(a))!;
  const out: WorkVideo[] = [];
  let prev: string | null = null;
  let prev2: string | null = null;
  while (out.length < byViews.length) {
    const remaining = byViews.length - out.length;
    const others = [...queues.keys()].filter((channel) => channel !== prev && queues.get(channel)!.length > 0);
    const forced = others.find((channel) => queues.get(channel)!.length > Math.floor(remaining / 2));
    const apart = others.filter((channel) => channel !== prev2);
    const pool = apart.length > 0 ? apart : others;
    // `others` is empty only when `prev`'s own channel is all that is left
    const channel: string = forced ?? (pool.length > 0 ? pool.reduce((a, b) => (lead(a, b) >= 0 ? a : b)) : (prev as string));
    out.push(queues.get(channel)!.shift()!);
    prev2 = prev;
    prev = channel;
  }
  return out;
}

/**
 * The long videos of the featured grid, from the grid's order (orderLong): those marked `featured`, in that order, or with none marked the first `count`.
 * The rest are what "Show all" adds, in the same order. Six is what finishes every row beside the reel at each column count: 2 beside it and 4 below at 4 columns, 3 and 3 at 3 columns, three rows of 2 at 2.
 */
export function featuredLong(ordered: WorkVideo[], count = 6): WorkVideo[] {
  const marked = ordered.filter((video) => video.featured === true);
  return marked.length > 0 ? marked : ordered.slice(0, count);
}

/** The shorts of the first view of the short form grid: the first `count` in file order. */
export function featuredShort(videos: WorkVideo[], count = 18): WorkVideo[] {
  return videos.slice(0, count);
}

/**
 * The picture on a short's tile: its own `cover` when it has one; otherwise, for a YouTube Short, the portrait thumbnail that YouTube serves for
 * the video (1080 by 1920), loaded from YouTube when the tile is viewed (i.ytimg.com is allowed by the content security policy); otherwise none.
 */
export function shortCover(video: WorkVideo): string | null {
  if (video.cover) return video.cover;
  const id = video.source === "youtube" ? youtubeId(video.url) : null;
  return id ? `https://i.ytimg.com/vi/${id}/oar2.jpg` : null;
}

const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });

/** A view count in short form: 949, 798.6K, 2.1M. */
export function formatViews(n: number): string {
  return compact.format(n);
}

/** The channel name as it is written in the bracket tag. */
export function channelTag(name: string): string {
  return name.toUpperCase();
}
