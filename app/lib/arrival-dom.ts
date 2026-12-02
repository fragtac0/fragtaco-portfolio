/**
 * The page's side of an arrival: how a picture that is not there yet when a page is made during a change comes in. Nothing waits
 * for the arriving page (the fade begins as soon as the pictures are up: page-change.ts), so a picture that comes after the page
 * is on screen fades in by itself over `LATE_FADE_MS`, opacity only, and never pops. Browser only (it reads images); call it from a layout
 * effect, never while rendering.
 */

/** How long a picture that comes after the page is made takes to fade in. */
export const LATE_FADE_MS = 200;

/**
 * Resolves when the picture is in and decoded (so it paints with no work left), or when it has failed (a picture that did
 * not come must not keep the page from showing what it shows for a failed one). Never rejects.
 */
export function imageReady(img: HTMLImageElement): Promise<void> {
  const decoded = () => img.decode().then(
    () => undefined,
    () => undefined,
  );
  if (img.complete) return img.naturalWidth > 0 ? decoded() : Promise.resolve();
  return new Promise<void>((resolve) => {
    img.addEventListener("load", () => void decoded().then(resolve), { once: true });
    img.addEventListener("error", () => resolve(), { once: true });
  });
}

const FADE_FRAMES = [{ opacity: 0 }, { opacity: 1 }];
const FADE_TIMING = { duration: LATE_FADE_MS, easing: "ease-out" } as const;

/**
 * Fades an element in over `LATE_FADE_MS`, with nothing else moving (opacity only). With a `veil` (see `veilPicture`) it plays that
 * one, which has held the picture at opacity 0 since before it came, so the picture is never painted whole in the frames before its fade starts.
 */
export function fadeLate(el: Element, veil?: Animation | null): void {
  if (typeof el.animate !== "function") return;
  if (veil) {
    veil.onfinish = () => veil.cancel(); // the element is at its own opacity again (1)
    veil.play();
  } else el.animate(FADE_FRAMES, FADE_TIMING);
}

/**
 * Holds a picture that is still on its way at opacity 0 (a paused animation at its first frame) until `fadeLate` plays it. A picture that
 * comes after the page is up is painted by the browser as soon as it is decoded, which can be a frame or two before the page hears of
 * it; without this it would show whole for those frames and then fade from 0.
 */
export function veilPicture(img: HTMLImageElement): Animation | null {
  if (typeof img.animate !== "function") return null;
  const veil = img.animate(FADE_FRAMES, { ...FADE_TIMING, fill: "both" });
  veil.pause();
  return veil;
}

/**
 * Fades in each of these pictures that is still on its way, once it is in and decoded, however long after the page is made it comes
 * (it is veiled at opacity 0 meanwhile). A picture that is already in is left alone: it is simply there.
 */
export function fadeInWhenReady(images: Iterable<HTMLImageElement>): void {
  for (const img of images) {
    if (img.complete) continue;
    const veil = veilPicture(img);
    void imageReady(img).then(() => fadeLate(img, veil));
  }
}
