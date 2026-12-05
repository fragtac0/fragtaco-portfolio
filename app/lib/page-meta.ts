import type { MetaDescriptor } from "@remix-run/node";
import { SITE, type PageSeo } from "./site";

/**
 * The address of `path` on this site, absolute. The query and the hash are dropped, and the trailing slash too (except the root's).
 * `path` may also be a full address of this site's own; anything else is read as a path.
 */
export function absoluteUrl(path: string): string {
  const bare = path.startsWith(SITE.origin) ? path.slice(SITE.origin.length) : path;
  const clean = bare.split(/[?#]/)[0] ?? "";
  const rooted = clean.startsWith("/") ? clean : `/${clean}`;
  return SITE.origin + (rooted === "/" ? "/" : rooted.replace(/\/+$/, ""));
}

/** The canonical address of a page: its own address, with no query or hash and no trailing slash (the root keeps its one). */
export const canonicalUrl = absoluteUrl;

/** The share picture's absolute address. */
export const shareImageUrl = () => absoluteUrl(SITE.share.path);

/**
 * Every tag a page's `meta` needs: title, description, canonical, Open Graph and Twitter. A Remix v2 route's `meta` replaces its parent's,
 * so each route returns this in full (root.tsx keeps its own small fallback for the pages that have no meta).
 */
export function pageMeta({ title, description, path }: PageSeo): MetaDescriptor[] {
  const url = canonicalUrl(path);
  const image = shareImageUrl();
  return [
    { title },
    { name: "description", content: description },
    { tagName: "link", rel: "canonical", href: url },
    { property: "og:type", content: "website" },
    { property: "og:site_name", content: SITE.name },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:url", content: url },
    { property: "og:image", content: image },
    { property: "og:image:width", content: String(SITE.share.width) },
    { property: "og:image:height", content: String(SITE.share.height) },
    { property: "og:image:alt", content: SITE.share.alt },
    { property: "og:locale", content: SITE.locale },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: title },
    { name: "twitter:description", content: description },
    { name: "twitter:image", content: image },
  ];
}
