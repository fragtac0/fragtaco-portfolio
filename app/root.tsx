import type { LinksFunction, MetaFunction } from "@remix-run/node";
import {
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  isRouteErrorResponse,
  useLocation,
  useNavigate,
  useRouteError,
  useRouteLoaderData,
} from "@remix-run/react";
import { useEffect, useLayoutEffect, useState, type PropsWithChildren } from "react";
import { ErrorPage } from "./components/error-page";
import SpineFonts from "./components/spine-fonts";
import PageViewTracker from "./components/page-view-tracker";
import { preloadImage } from "./components/home/hero/painting-cycle";
import { recallPainting } from "./components/home/hero/painting-memory";
import { introScriptFor, keepIntroScript } from "./lib/intro-session";
import { useNonce } from "./lib/nonce";
import { FALLBACK, SITE } from "./lib/site";
import { structuredDataText } from "./lib/structured-data";
import { watchPresses } from "./lib/change-press";
import { watchHistory } from "./lib/history-change";
import { warmHomeInBrowser } from "./lib/home-data";
import { changePage, guardViewTransitions, isPageSettled, pageCommitted } from "./lib/page-change";
import pageTransitionHref from "./components/page-transition.css?url";
import { FONT_PRELOADS, INTERFACE_FONT_SHEETS } from "./styles/fonts";
import appStylesHref from "./styles/tailwind.css?url";
import tokensHref from "./styles/tokens.css?url";
import socialLinks from "../content/site/social-links.json";
import type { loader as homeLoader } from "./routes/_index";

export const links: LinksFunction = () => [
  // fonts from the site's own origin (styles/fonts.ts); a preloaded font file (none today, see FONT_PRELOADS) needs crossorigin even here
  ...FONT_PRELOADS.map((href) => ({ rel: "preload", href, as: "font", type: "font/woff2", crossOrigin: "anonymous" as const })),
  ...INTERFACE_FONT_SHEETS.map((href) => ({ rel: "stylesheet", href })),
  { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
  { rel: "icon", type: "image/png", sizes: "64x64", href: "/favicon.png" },
  { rel: "shortcut icon", href: "/favicon.ico" },
  { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
  { rel: "stylesheet", href: appStylesHref },
  { rel: "stylesheet", href: tokensHref },
  { rel: "stylesheet", href: pageTransitionHref },
];

// Every page returns its own full `meta` (a Remix v2 child route's meta replaces this one: lib/page-meta.ts), so this one is what a page with none
// gets, and what an error page gets. An error page (an unknown address, a failed request) is not for search: noindex, no canonical.
/**
 * Who the site is about, for search engines (lib/structured-data.ts): made once, from the content file, so the server and the browser hold the same text.
 */
const STRUCTURED_DATA = structuredDataText(socialLinks);

export const meta: MetaFunction = ({ error }) =>
  error
    ? [{ title: `${isRouteErrorResponse(error) && error.status === 404 ? "Page not found" : "Something went wrong"} - ${SITE.name}` }, { name: "robots", content: "noindex" }]
    : [{ title: FALLBACK.title }, { name: "description", content: FALLBACK.description }];

export function Layout({ children }: PropsWithChildren) {
  // The loader lock (`intro` on <html>) is only ever removed by the page's own loader script (the hero on "/", the work loader on "/work"), so the
  // head script that adds it before first paint is rendered on those two routes alone, each with its own failsafe length.
  // <html> carries suppressHydrationWarning because that script adds `intro` before hydration.
  const { pathname } = useLocation();
  const isHome = pathname === "/";
  // The content policy gives every script of the server's HTML the response's nonce (null in the browser, where the scripts have run).
  const nonce = useNonce();
  // The intro script is the server's alone. A script element that React makes in the browser never runs (React makes it through innerHTML
  // so that it stays inert), and writing its text is the one thing Trusted Types would refuse: so after the first render, which adopts the
  // server's element, it is never made again. It is dropped for good the first time the visitor leaves the path the document was loaded on (a later
  // return to "/" or "/work" is a client-side page change, which the page's loader treats as "late": joinLoader in lib/intro-session.ts).
  // The state holds that path (null for a document loaded on a page with no loader).
  // An error page gets no script: it has no loader to take the class off again, so the page would stay locked until the failsafe.
  // (The hook answers null, not undefined, where there is no error.)
  const failed = useRouteError() != null;
  const [scriptPath, setScriptPath] = useState<string | null>(() => (failed || introScriptFor(pathname) === null ? null : pathname));
  if (scriptPath !== null && (failed || keepIntroScript(scriptPath, pathname) !== scriptPath)) setScriptPath(null);
  const introScript = scriptPath === null ? null : introScriptFor(scriptPath);
  // The painting the home loader picked, preloaded from the HTML with high priority. When the hero
  // already remembers a painting (a client-side return to "/") that one is shown instead, so the
  // pick is not fetched for nothing. On the server and during hydration nothing is remembered yet,
  // so both render the link.
  const home = useRouteLoaderData<typeof homeLoader>("routes/_index");
  const firstPainting = isHome
    ? home?.heroPaintings.find((p) => p.id === home.firstPaintingId)
    : undefined;
  const preload = firstPainting && !recallPainting() ? preloadImage(firstPainting.file) : null;

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {introScript ? <script nonce={nonce} dangerouslySetInnerHTML={{ __html: introScript }} /> : null}
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        {/* The structured data, on every page and never on an error page. It is a data block (the browser never runs it), but it sits here and not in a
            route's `meta` for two reasons: here it carries the response's nonce, as every script of the document must, and it is rendered once and
            adopted at hydration, where a `meta` script is made again in the browser on every return to its page (React makes a script through innerHTML,
            which Trusted Types reports). An error page makes the Layout again in the browser, so it gets none. */}
        {failed ? null : <script type="application/ld+json" nonce={nonce} dangerouslySetInnerHTML={{ __html: STRUCTURED_DATA }} />}
        {preload ? <link {...preload} /> : null}
        <Links />
        <SpineFonts />
      </head>
      <body>
        {children}
        <ScrollRestoration nonce={nonce} />
        <Scripts nonce={nonce} />
      </body>
    </html>
  );
}

/**
 * Every error the routes do not catch (an unknown address, a failed data request, a render error): the page Remix's default boundary showed,
 * without its script. The default boundary's inline script has no nonce (the content policy blocks it and reports it on every 404), and the
 * Layout it sits in is made again in the browser, where React writes a script element through innerHTML.
 */
export function ErrorBoundary() {
  return <ErrorPage error={useRouteError()} />;
}

export default function App() {
  // The page change (app/lib/page-change.ts) waits for the new page to be in the DOM: tell it when it is.
  const { key, pathname } = useLocation();
  useLayoutEffect(() => pageCommitted(pathname), [key, pathname]);
  // On every page but home: once it has settled and the browser is idle, the home content and its first painting's picture are fetched, so a move to home
  // commits from memory (lib/home-data.ts). The other dock tabs are prefetched the same way (site-nav.tsx).
  useEffect(() => (pathname === "/" ? undefined : warmHomeInBrowser()), [pathname]);
  // Every view transition gets handlers on its promises, so a skipped one never reports an uncaught AbortError (change-state.ts `guardViewTransitions`).
  useEffect(() => guardViewTransitions(), []);
  // Back and Forward get the same change as a click.
  useEffect(() => watchHistory(), []);
  // A press on the dock during the fade is lost by the browser (the dock is captured under its own name): give it back (change-press.ts).
  useEffect(() => watchPresses(), []);
  // A test hook for the audit scripts (set sessionStorage "ft:debug-change" to "1"): runs a page change.
  const navigate = useNavigate();
  useEffect(() => {
    try {
      if (sessionStorage.getItem("ft:debug-change") !== "1") return;
    } catch {
      return;
    }
    const w = window as {
      __ftChange?: (to: string) => Promise<void>;
      __ftSettled?: () => boolean;
    };
    // only this site's own paths
    w.__ftChange = (to) => (to.startsWith("/") && !to.startsWith("//") ? changePage(navigate, to) : Promise.resolve());
    w.__ftSettled = isPageSettled;
    return () => {
      delete w.__ftChange;
      delete w.__ftSettled;
    };
  }, [navigate]);

  return (
    <>
      <PageViewTracker />
      <Outlet />
    </>
  );
}
