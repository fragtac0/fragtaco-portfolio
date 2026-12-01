import type { WorkVideo } from "../../types";

const viewsOf = (video: WorkVideo): number => video.views ?? 0;

/** The videos with the most views first. A missing count is 0, and equal counts keep their file order. */
export function orderByViews(videos: WorkVideo[]): WorkVideo[] {
  return videos
    .map((video, index) => ({ video, index }))
    .sort((a, b) => viewsOf(b.video) - viewsOf(a.video) || a.index - b.index)
    .map((entry) => entry.video);
}

/** The long videos of the featured grid: those marked `featured` in file order, or with none marked the `count` most viewed. */
export function featuredLong(videos: WorkVideo[], count = 8): WorkVideo[] {
  const marked = videos.filter((video) => video.featured === true);
  return marked.length > 0 ? marked : orderByViews(videos).slice(0, count);
}

/** The shorts of the first view of the short form grid: the first `count` in file order. */
export function featuredShort(videos: WorkVideo[], count = 18): WorkVideo[] {
  return videos.slice(0, count);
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
