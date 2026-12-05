import { SEO_FILE_CACHE, sitemapXml } from "../lib/seo-files";

// /sitemap.xml: the three pages (lib/seo-files.ts), at the address set in lib/site.ts.
export function loader() {
  return new Response(sitemapXml(), {
    headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": SEO_FILE_CACHE, "X-Content-Type-Options": "nosniff" },
  });
}
