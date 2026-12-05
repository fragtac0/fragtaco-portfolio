// Why the document is not cached and the client-side arrival is. The server picks the first painting per visit and puts its preload in <head>, so the
// document's response must never be reused (`no-store` below). But a move to home inside the running page needs none of that: the content is the same
// for every visitor and only the first painting differs. So the `clientLoader` keeps the first copy of the content in memory (lib/home-cache.ts, filled by
// the document itself, by a warm-up on the other pages, or by the router's first fetch) and answers every later arrival at once, with a first painting
// picked in the browser by the server's rule minus the paintings shown lately. Without it each move to home waited for the server (0.4 to 2 s) before
// the page change could begin.
import { json, type HeadersFunction, type MetaFunction } from "@remix-run/node";
import { useLoaderData, type ClientLoaderFunctionArgs, type ShouldRevalidateFunction } from "@remix-run/react";
import { useEffect } from "react";
import { getHomePageContent } from "../content/loaders.server";
import HomePage from "../components/home/home-page";
import { homeCache, type HomeData } from "../lib/home-data";
import { pageMeta } from "../lib/page-meta";
import { isHashOnlyMove } from "../lib/revalidate";
import { PAGES } from "../lib/site";
import { homeStructuredData } from "../lib/structured-data";

// The HTML carries the server's painting pick and its preload, so a shared cache must not reuse it;
// `no-cache` (not `no-store`) keeps the back/forward cache.
export const headers: HeadersFunction = () => ({ "Cache-Control": "private, no-cache" });

// The home page's tags, and its structured data (a Person and the WebSite, lib/structured-data.ts). The social links come from the loader's data.
export const meta: MetaFunction<typeof loader> = ({ data }) => [
  ...pageMeta(PAGES.home),
  { "script:ld+json": homeStructuredData(data?.socialLinks) },
];

// Hash-only history moves (the reading / watching layer's /#reading and /#watching) must not
// re-run this loader.
export const shouldRevalidate: ShouldRevalidateFunction = ({
  currentUrl,
  nextUrl,
  defaultShouldRevalidate,
}) => (isHashOnlyMove(currentUrl, nextUrl) ? false : defaultShouldRevalidate);

// `no-store` because the first painting is picked per visit: a cached response would repeat it.
// root.tsx's Layout reads this route's data to preload that painting in <head>.
export async function loader() {
  const homePageContent = await getHomePageContent();

  return json(
    {
      ...homePageContent,
    },
    {
      headers: {
        "Cache-Control": "private, no-store",
      },
    },
  );
}

// Not run when the page hydrates (the document's own data is used and seeds the cache below), only on a client-side move to home.
export async function clientLoader({ serverLoader }: ClientLoaderFunctionArgs): Promise<HomeData> {
  return homeCache.arrive(() => serverLoader<typeof loader>());
}

export default function Index() {
  const data = useLoaderData<typeof clientLoader>();

  // a visitor who landed on home gives the cache its first copy
  useEffect(() => homeCache.seed(data), [data]);

  return <HomePage {...data} />;
}
