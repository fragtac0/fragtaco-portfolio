import { robotsTxt, SEO_FILE_CACHE } from "../lib/seo-files";

// /robots.txt: everything may be read except the site's own endpoints, and the sitemap is named with its absolute address (lib/site.ts).
export function loader() {
  return new Response(robotsTxt(), {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": SEO_FILE_CACHE, "X-Content-Type-Options": "nosniff" },
  });
}
