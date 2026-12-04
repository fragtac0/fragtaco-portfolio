/**
 * The solid logo's flight to the page's logo, in the browser: the cover's logo (a svg with two drop-shadow filters) moves by a transform
 * alone, which a browser can run on the compositor, from its place in the middle of the screen to exactly over the page's logo box
 * (LogoArt's `.work-logo`), and then dissolves. The measuring and the maths are work-loader-flip.ts.
 *
 * Nothing here is needed for the page to work: if anything cannot be measured or animated, `fly` says no and the loader fades the solid logo out instead
 * (by a transition where there is no Web Animations API).
 */

import type { LogoTravel } from "./work-loader-run";
import { FLIGHT_EASE, flightBetween, flightTransform } from "./work-loader-flip";

/** The cover's solid logo, and the box of the logo in characters that the page's LogoArt draws. */
const SOLID = ".work-loader .logo";
const PAGE_LOGO = ".work-logo";

const rectOf = (el: Element) => {
  const r = el.getBoundingClientRect();
  return { left: r.left, top: r.top, width: r.width, height: r.height };
};

export function createLogoTravel(): LogoTravel {
  const animations: Animation[] = [];
  let solid: SVGElement | null = null;

  return {
    fly(ms) {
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
      // fill: forwards keeps it gone while the cover fades out after it; the cover is hidden at the end of that
      animations.push(el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, easing: "ease", fill: "forwards" }));
    },
    reset() {
      for (const a of animations) a.cancel();
      animations.length = 0;
      if (!solid) return;
      solid.style.willChange = "";
      solid.style.transition = "";
      solid.style.opacity = "";
    },
  };
}
