import { absoluteUrl } from "./page-meta";
import { PAGES } from "./site";

/** The pages the sitemap lists: only real pages, never a redirect. No lastmod: the pages carry no date that is true. */
export const SITEMAP_PATHS: readonly string[] = [PAGES.home.path, PAGES.work.path, PAGES.experience.path];

/** An hour, in a public cache: the files change only with a deploy. */
export const SEO_FILE_CACHE = "public, max-age=3600";

export function robotsTxt(): string {
  return ["User-agent: *", "Allow: /", "Disallow: /api/", "", `Sitemap: ${absoluteUrl("/sitemap.xml")}`, ""].join("\n");
}

const escapeXml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

export function sitemapXml(): string {
  const urls = SITEMAP_PATHS.map((p) => `  <url>\n    <loc>${escapeXml(absoluteUrl(p))}</loc>\n  </url>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}
