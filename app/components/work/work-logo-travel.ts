/**
 * The solid logo's flight to the page's logo, in the browser: the cover's logo (a svg with two drop-shadow filters) moves by a transform
 * alone, which a browser can run on the compositor, from its place in the middle of the screen to exactly over the page's logo box
 * (LogoArt's `.work-logo`) on a slow in-out ease, and the CSS wipe (work-loader.css) then turns it into the page's logo. The measuring and the maths are work-loader-flip.ts.
 *
 * Nothing here is needed for the page to work: if anything cannot be measured or animated, `fly` says no and the loader fades the solid logo out instead
 * (by a transition where there is no Web Animations API).
 */

import type { LogoTravel } from "./work-loader-run";
import { FLIGHT_EASE, flightBetween, flightTransform } from "./work-loader-flip";

/** The cover's solid logo, and the box of the logo in characters that the page's LogoArt draws. */
const SOLID = ".work-loader .logo";
const PAGE_LOGO = ".work-logo";

/** The cover's logo's filter (work-loader.css) with both shadows fully transparent. */
export const GLOW_GONE = "drop-shadow(0 6px 26px rgba(0, 0, 0, 0)) drop-shadow(0 0 22px rgba(253, 252, 230, 0))";

const rectOf = (el: Element) => {
  const r = el.getBoundingClientRect();
  return { left: r.left, top: r.top, width: r.width, height: r.height };
};

export function createLogoTravel(): LogoTravel {
  const animations: Animation[] = [];
  let solid: SVGElement | null = null;

  return {
    fly(ms, glowMs) {
      const el = document.querySelector<SVGElement>(SOLID);
      const page = document.querySelector<HTMLElement>(PAGE_LOGO);
      if (!el || !page || typeof el.animate !== "function") return false;
      const flight = flightBetween(rectOf(el), rectOf(page), { width: window.innerWidth, height: window.innerHeight });
      if (!flight) return false;
      solid = el;
      // The transform alone moves, about the logo's centre (the shift in flightBetween is of centres). will-change is on for the flight and not after it.
      el.style.transformOrigin = "50% 50%";
      el.style.willChange = "transform";
      const glide = el.animate([{ transform: "none" }, { transform: flightTransform(flight) }], { duration: ms, easing: FLIGHT_EASE, fill: "forwards" });
      glide.onfinish = () => {
        el.style.willChange = "";
      };
      animations.push(glide);
      // The glow goes on the way (its two shadows fade to nothing, the same list so it can be interpolated): the page's logo has none, and the wipe
      // that follows masks the svg to its own box, which would cut what is left of the glow off in a straight line round the logo. It fades over
      // `glowMs`, the time the wipe begins at, so that none is left by then (over the whole flight it would still be at about a tenth).
      // It is only a finish: a browser that will not animate `filter` keyframes still flies the logo.
      try {
        const glow = typeof getComputedStyle === "function" ? getComputedStyle(el).filter : "";
        if (glow && glow !== "none") animations.push(el.animate([{ filter: glow }, { filter: GLOW_GONE }], { duration: glowMs, easing: "ease-in", fill: "forwards" }));
      } catch {
        /* no glow animation: the glide still goes */
      }
      return true;
    },
    fade(ms) {
      const el = solid ?? document.querySelector<SVGElement>(SOLID);
      if (!el) return;
      solid = el;
      if (typeof el.animate !== "function") {
        // No Web Animations here (so it did not fly either): a transition does the same, or it would sit solid over the page's own logo.
        el.style.transition = `opacity ${ms}ms ease`;
        el.style.opacity = "0";
        return;
      }
      // It starts from what it shows now, not from 1: if the head script's failsafe has already taken html.intro off, the stylesheet has hidden it
      // (html:not(.intro) .work-loader.opening .logo), and a fade from 1 would pop it back to full first.
      const shown = typeof getComputedStyle === "function" ? Number.parseFloat(getComputedStyle(el).opacity) : Number.NaN;
      const from = Number.isFinite(shown) ? shown : 1;
      // fill: forwards keeps it gone while the cover fades out after it; the cover is hidden at the end of that
      animations.push(el.animate([{ opacity: from }, { opacity: 0 }], { duration: ms, easing: "ease", fill: "forwards" }));
    },
    reset() {
      for (const a of animations) a.cancel();
      animations.length = 0;
      if (!solid) return;
      solid.style.willChange = "";
      solid.style.transformOrigin = "";
      solid.style.transition = "";
      solid.style.opacity = "";
    },
  };
}
