import { RAMP } from "../components/work/engines/logo-chars";

/**
 * The face the work page's logo characters are drawn with (Space Mono Bold, declared in styles/fonts-interface.css). A canvas
 * cannot draw with a face the browser has not loaded, and never draws with a fallback in its place, so the page asks for this face
 * early: see `warmCharacterFont`.
 */
export const CHARACTER_FONT = '700 16px "Space Mono"';
/** The characters the logo draws: the browser then loads only the file that holds them (the Latin one). */
export const CHARACTER_TEXT = RAMP;

/** Whether the face is loaded and the characters can be drawn now (true too where the browser has no font API). */
export function characterFontReady(fonts: Pick<FontFaceSet, "check"> | undefined): boolean {
  if (!fonts) return true;
  try {
    return fonts.check(CHARACTER_FONT, CHARACTER_TEXT);
  } catch {
    return false;
  }
}

/** How long the browser may take to find an idle moment before the face is asked for anyway. */
const IDLE_TIMEOUT_MS = 3000;
const FALLBACK_DELAY_MS = 1500;

/**
 * Asks for the logo's face in an idle moment once the page is up, on every page, so that it is already loaded when the work page
 * is opened from another page (no visible wait for the font, and no wait that holds up the first paint: a preload would go ahead
 * of the stylesheets, which the round 7 measurements in styles/fonts.ts ruled out). The font file is on the site's own origin,
 * which the content policy's font-src allows. Returns the function that cancels the request.
 */
export function warmCharacterFont(env: {
  fonts?: Pick<FontFaceSet, "load" | "check">;
  requestIdleCallback?: (cb: () => void, options?: { timeout: number }) => number;
  cancelIdleCallback?: (id: number) => void;
  setTimeout: (cb: () => void, ms: number) => number;
  clearTimeout: (id: number) => void;
}): () => void {
  const { fonts } = env;
  if (!fonts || characterFontReady(fonts)) return () => undefined;
  const ask = () => {
    fonts.load(CHARACTER_FONT, CHARACTER_TEXT).catch(() => undefined); // a font that will not load is the logo's business, later
  };
  if (env.requestIdleCallback) {
    const id = env.requestIdleCallback(ask, { timeout: IDLE_TIMEOUT_MS });
    return () => env.cancelIdleCallback?.(id);
  }
  const id = env.setTimeout(ask, FALLBACK_DELAY_MS);
  return () => env.clearTimeout(id);
}

/** `warmCharacterFont` with the browser's own window and document. */
export function warmCharacterFontInBrowser(): () => void {
  return warmCharacterFont({
    fonts: "fonts" in document ? document.fonts : undefined,
    requestIdleCallback: typeof window.requestIdleCallback === "function" ? window.requestIdleCallback.bind(window) : undefined,
    cancelIdleCallback: typeof window.cancelIdleCallback === "function" ? window.cancelIdleCallback.bind(window) : undefined,
    setTimeout: (cb, ms) => window.setTimeout(cb, ms),
    clearTimeout: (id) => window.clearTimeout(id),
  });
}
