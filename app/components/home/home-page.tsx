import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import type { getHomePageContent } from "../../content/loaders.server";
import { commitCount } from "../../lib/change-state";
import { arrivedByChange } from "../../lib/dock-start";
import SiteNav from "../site-nav";
import BrainSection from "./brain/brain-section";
import HeroCards from "./cards/hero-cards";
import { heroNav, initialNav, type NavContext, type NavInput, type NavState } from "./cards/hero-nav";
import Hero, { type HeroHandle } from "./hero/hero";
import InterestLayer from "./layer/interest-layer";
import { LayerControlContext } from "./layer/layer-context";
import { countLabel } from "../../utils/count-label";
import { layerFromHash, type LayerKind } from "./layer/layer-state";
import { useLayerHistory } from "./layer/use-layer-history";
import ReadingScene from "./reading/reading-scene";
import { useLayerScene } from "./use-layer-scene";
import { useSceneEngines } from "./use-scene-engines";
import { wallOrder } from "./watching/wall-block";
import WatchingScene from "./watching/watching-scene";

/** What the home route's loader sends, which is exactly what the page takes. */
type HomePageProps = Awaited<ReturnType<typeof getHomePageContent>>;

const LAYER_TITLE: Record<LayerKind, string> = {
  reading: "What I'm reading",
  watching: "What I'm watching",
};

/** Each dispatch carries the context it was made in, so the reducer stays pure. */
type NavAction = { input: NavInput; ctx: NavContext };
const navReducer = (state: NavState, { input, ctx }: NavAction): NavState =>
  heroNav(state, input, ctx);

export default function HomePage({
  home,
  heroPaintings,
  firstPaintingId,
  books,
  videos: playlist,
  navigationItems,
  socialLinks,
}: HomePageProps) {
  // the playlist, shuffled once with a fixed seed: the wall, its plain grid and the box's picture all
  // show this order, so it is the same on every visit and on the server
  const videos = useMemo(() => wallOrder(playlist), [playlist]);
  const heroRef = useRef<HeroHandle>(null);
  // The cards come in from outside once the hero is ready, on the document's first page only. A home page reached by a page change starts with them in
  // their resting place and nothing moves (cards/hero-nav.ts `initialNav`; the dock follows the same rule, lib/dock-start.ts).
  const [nav, dispatchNav] = useReducer(navReducer, undefined, () => initialNav(arrivedByChange(commitCount())));
  // The gesture gate: the cards hook keeps heroVisible current; `setLayerOpen` (the layer's history hook) sets layerOpen.
  const navCtx = useRef<NavContext>({ heroVisible: true, layerOpen: false });
  const dispatch = useCallback(
    (input: NavInput) => dispatchNav({ input, ctx: { ...navCtx.current } }),
    [],
  );
  const setLayerOpen = useCallback((open: boolean) => {
    navCtx.current.layerOpen = open;
  }, []);
  // The dock rises with the cards, the first time the hero leaves "hidden".
  const [revealed, setRevealed] = useState(false);
  if (!revealed && nav !== "hidden") setRevealed(true);

  // ---- the reading / watching layer (slides up over the page, see layer/)
  const {
    layer,
    layerFrom,
    layerInstant,
    layerActive,
    layerControl,
    headerHidden,
    openLayer,
    closeLayer,
    dispatchLayer,
    openFromHash,
    closeDetail,
  } = useLayerHistory({ heroRef, setLayerOpen });

  // The dock's home tab: close a card, close a layer (the same path Esc takes, so the URL hash and
  // history stay right), then scroll to the top. A closing layer slides down over the page, so
  // the scroll waits until the layer is gone rather than moving the page under it. The dock is
  // down while a layer is active, so this is mostly the card case; the layer branch keeps the tab
  // correct if it is ever reached.
  const scrollAfterLayer = useRef(false);
  const scrollToTop = useCallback(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
  }, []);
  const onHome = useCallback(() => {
    dispatch({ kind: "go", to: "hero" });
    if (layerActive) {
      closeLayer();
      scrollAfterLayer.current = true;
    } else {
      scrollToTop();
    }
  }, [dispatch, layerActive, closeLayer, scrollToTop]);
  useEffect(() => {
    if (layerActive || !scrollAfterLayer.current) return;
    scrollAfterLayer.current = false;
    scrollToTop();
  }, [layerActive, scrollToTop]);

  // The shelf and wall engines: nothing of the 3D is loaded or built until the visitor shows intent on a box or opens a layer (use-scene-engines.ts).
  const { shelf, wall, wallPicks, prepare } = useSceneEngines(books, videos);
  // what the open layer's scene reports: drawn its first frame, plain for good, or gave up for this opening (use-layer-scene.ts)
  const scene = useLayerScene(layer);
  const { onDrawn, onPlain } = scene;
  const onDrawnReading = useCallback(() => onDrawn("reading"), [onDrawn]);
  const onDrawnWatching = useCallback(() => onDrawn("watching"), [onDrawn]);
  // a layer opened without any intent shown on its box first (a deep link, a click the keyboard or a script made): its scene is prepared now
  useEffect(() => {
    if (layer.kind !== null && layer.phase !== "closed") prepare(layer.kind);
  }, [layer.kind, layer.phase, prepare]);
  const onPlainReading = useCallback(() => onPlain("reading"), [onPlain]);
  const onPlainWatching = useCallback(() => onPlain("watching"), [onPlain]);
  // a click on a box opens its layer, from that box
  const onOpenBox = useCallback(
    (kind: LayerKind, from: HTMLElement) => openLayer(kind, from),
    [openLayer],
  );
  const onOpened = useCallback(() => dispatchLayer({ type: "opened" }), [dispatchLayer]);
  const onClosed = useCallback(() => dispatchLayer({ type: "closed" }), [dispatchLayer]);
  const layerOpen = layer.phase !== "closed";

  const onHeroReady = useCallback(() => {
    dispatch({ kind: "show" });
    // Arriving at /#about (a reload, or an old link): open the intro card, then drop
    // the hash so it does not linger. Remix keeps its bookkeeping in history.state: keep it.
    if (window.location.hash === "#about") {
      dispatch({ kind: "go", to: "right" });
      window.history.replaceState(
        window.history.state,
        "",
        window.location.pathname + window.location.search,
      );
    }
    // Arriving at /#reading or /#watching: open that layer at once (no slide), from its box.
    const kind = layerFromHash(window.location.hash);
    if (kind) openFromHash(kind, true);
  }, [dispatch, openFromHash]);

  const layerMeta: Record<LayerKind, string> = {
    reading: `${countLabel(books.length, "book", "books")} this year`,
    watching: countLabel(videos.length, "video", "videos"),
  };

  const open = nav === "left" || nav === "right";
  useEffect(() => {
    heroRef.current?.setBlur(open ? 1 : 0);
    heroRef.current?.setParked("card", open);
  }, [open]);

  return (
    <LayerControlContext.Provider value={layerControl}>
      <main className="home-page bg-ink text-fog">
        <Hero
          ref={heroRef}
          name={home.hero.name}
          roles={home.hero.roles}
          paintings={heroPaintings}
          firstPaintingId={firstPaintingId}
          softened={open}
          onReady={onHeroReady}
        >
          <HeroCards
            about={home.about}
            credits={home.credits}
            nav={nav}
            dispatch={dispatch}
            hero={heroRef}
            navCtx={navCtx}
          />
        </Hero>
        <BrainSection
          books={books}
          videos={videos}
          brain={home.brain}
          onOpen={onOpenBox}
          onIntent={prepare}
          blocked={open}
          covered={layerActive}
        />
        <SiteNav
          items={navigationItems}
          socialLinks={socialLinks}
          home={{
            revealed,
            hidden: layerActive,
            onHome,
          }}
        />
        {layer.kind !== null && layerActive && (
          <InterestLayer
            state={layer}
            from={layerFrom}
            instant={layerInstant}
            title={LAYER_TITLE[layer.kind]}
            meta={layerMeta[layer.kind]}
            headerHidden={headerHidden}
            shown={scene.drawn || scene.plain}
            plain={scene.plain}
            closeDetail={closeDetail}
            onClose={closeLayer}
            onOpened={onOpened}
            onClosed={onClosed}
          >
            {layer.kind === "reading" ? (
              <ReadingScene
                engine={shelf}
                books={books}
                run
                open={layerOpen}
                settled={layer.phase === "open"}
                onDrawn={onDrawnReading}
                onPlain={onPlainReading}
                gaveUp={scene.gaveUp.reading}
              />
            ) : (
              <WatchingScene
                engine={wall}
                videos={videos}
                picks={wallPicks}
                run
                open={layerOpen}
                onDrawn={onDrawnWatching}
                onPlain={onPlainWatching}
                gaveUp={scene.gaveUp.watching}
              />
            )}
          </InterestLayer>
        )}
      </main>
    </LayerControlContext.Provider>
  );
}
