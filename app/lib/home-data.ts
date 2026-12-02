/**
 * The one home-content cache of this document (home-cache.ts), and the fetch that fills it ahead of a visit. Its recent paintings are the hero's
 * own session entry, so the arrival's first painting avoids what was shown lately.
 */
import type { SerializeFrom } from "@remix-run/node";
import { firstPaintingSrc, readRecentPaintings } from "../components/home/hero/painting-cycle";
import { recallPainting } from "../components/home/hero/painting-memory";
import type { loader } from "../routes/_index";
import { loadImage, whenWebpKnown } from "../utils/load-image";
import { createHomeCache } from "./home-cache";
import { warmHome, warmWhenSettled } from "./warm-up";

export type HomeData = SerializeFrom<typeof loader>;

export const homeCache = createHomeCache<HomeData>({ recent: readRecentPaintings });

/** The route's own data request (the document's response is not what is cached: this is the data the router asks for on a client-side move). */
export const HOME_DATA_URL = "/?_data=routes%2F_index";

/** Fetches the home content from the server, for the warm-up (the router's own fetch goes through `serverLoader`). */
export async function fetchHomeData(fetcher: typeof fetch = fetch): Promise<HomeData> {
  const response = await fetcher(HOME_DATA_URL, { headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error(`home content: ${response.status}`);
  const data = (await response.json()) as Partial<HomeData> | null;
  if (!data || !Array.isArray(data.heroPaintings) || typeof data.firstPaintingId !== "string") throw new Error("home content: unexpected answer");
  return data as HomeData;
}

const warmedPictures = new Set<string>();

/**
 * On a page that is not home: once it has settled and the browser is idle, loads the home content (once per session, a click that comes first joins
 * the request) and starts loading the picture of the first painting the next arrival will show, the very file the hero asks for (`firstPaintingSrc`).
 * Returns the function that cancels it.
 */
export function warmHomeInBrowser(): () => void {
  return warmWhenSettled(() => {
    if (homeCache.has() && homeCache.nextPick() === null) return;
    void warmHome({
      cache: homeCache,
      fetchHome: () => fetchHomeData(),
      remembered: () => recallPainting() !== null,
      loaded: warmedPictures,
      loadPicture: (file) =>
        void whenWebpKnown().then((webp) => loadImage(firstPaintingSrc(file, window.innerWidth, window.devicePixelRatio || 1, webp))),
    });
  });
}
