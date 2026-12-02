import { RAMP } from "../components/work/engines/logo-chars";

/**
 * The face the work page's logo characters are drawn with (Space Mono Bold, declared in styles/fonts-interface.css). A canvas
 * cannot draw with a face the browser has not loaded, and never draws with a fallback in its place, so the app asks for this face
 * at once, when it starts: see `warmCharacterFont`.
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

/** How long the work page's logo waits for the face before it shows the solid logo instead, so its box is never left empty. */
export const FACE_WAIT_MS = 1500;

/**
 * Asks for the logo's face at once, when the app starts on any page (entry.client.tsx, before it hydrates), so that it is already loaded when the work
 * page is opened from another page, even a moment after landing: the logo's box then has its characters in the page change's first picture. It is one
 * small file on the site's own origin (the content policy's font-src allows it), and `load` is asynchronous, so it blocks neither the first paint nor
 * the hydration. It is not a `<link rel="preload">`: that would go ahead of the stylesheets, which the round 7 measurements in styles/fonts.ts ruled out;
 * and it is not left to an idle moment, which came up to 3 s after the load.
 */
export function warmCharacterFont(fonts: Pick<FontFaceSet, "load" | "check"> | undefined): void {
  if (!fonts || characterFontReady(fonts)) return;
  fonts.load(CHARACTER_FONT, CHARACTER_TEXT).catch(() => undefined); // a font that will not load is the logo's business, later
}

/** `warmCharacterFont` with the browser's own document. */
export function warmCharacterFontInBrowser(): void {
  warmCharacterFont("fonts" in document ? document.fonts : undefined);
}

/**
 * Resolves true when the face is loaded and the characters can be drawn, and false when it failed or has not come within `ms` (the logo then shows its solid
 * drawing). It settles once and never rejects.
 */
export function awaitCharacterFont(
  fonts: Pick<FontFaceSet, "load" | "check">,
  ms: number = FACE_WAIT_MS,
  env: { setTimeout: (cb: () => void, ms: number) => number; clearTimeout: (id: number) => void } = {
    setTimeout: (cb, delay) => window.setTimeout(cb, delay),
    clearTimeout: (id) => window.clearTimeout(id),
  },
): Promise<boolean> {
  return new Promise<boolean>((resolve) => {
    let done = false;
    const finish = (ok: boolean) => {
      if (done) return;
      done = true;
      env.clearTimeout(timer);
      resolve(ok);
    };
    const timer = env.setTimeout(() => finish(false), ms);
    fonts.load(CHARACTER_FONT, CHARACTER_TEXT).then(
      () => finish(characterFontReady(fonts)),
      () => finish(false),
    );
  });
}
