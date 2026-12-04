import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { LOADER } from "../home/hero/loader-timeline";
import { FLIGHT_EASE } from "./work-loader-flip";
import { WORK_LOADER } from "./work-loader-timeline";

const read = (rel: string) => readFileSync(new URL(rel, import.meta.url), "utf8");
/** A stylesheet without its comments. */
const strip = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, "");

const work = strip(read("./work-loader.css"));
const home = strip(read("../home/hero/loader.css"));
const keyframes = strip(read("../home/hero/name-keyframes.css"));
const tokens = read("../../styles/tokens.css");
const lockupTsx = read("../home/hero/lockup.tsx");
const loaderTsx = read("./work-loader.tsx");
const workCss = strip(read("./work.css"));
const logoArtTsx = read("./logo-art.tsx");

/** The declarations of the rule whose selector is exactly `selector` (the first one). */
function rule(css: string, selector: string): string {
  const esc = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = new RegExp(`(?:^|\\})\\s*${esc}\\s*\\{([^}]*)\\}`).exec(css.replace(/\s+/g, " "));
  if (!m) throw new Error(`no rule for ${selector}`);
  return m[1].replace(/\s+/g, " ").trim();
}
/** One property's value in a rule's declarations. */
function prop(decls: string, name: string): string {
  const m = new RegExp(`(?:^|;|\\s)${name}:\\s*([^;]*);?`).exec(decls);
  if (!m) throw new Error(`no ${name} in ${decls}`);
  return m[1].trim();
}
const ms = (n: number) => `${n}ms`;

describe("work-loader.css: the name is home's, from first paint", () => {
  it("animates the whole name and each letter with the very declarations home's loader.css has", () => {
    expect(rule(work, "html.intro .work-loader .name-big")).toBe(rule(home, "html.intro .home-hero .name-big"));
    expect(rule(work, "html.intro .work-loader .name-big span")).toBe(rule(home, "html.intro .home-hero .name-big span"));
  });
  it("sets the letters up as home does (hidden, below the line, blurred; the same box, face, size and colour)", () => {
    expect(rule(work, ".work-loader .name-big")).toBe(rule(home, ".home-hero .name-big"));
    expect(rule(work, ".work-loader .name-big span")).toBe(rule(home, ".home-hero .name-big span"));
  });
  it("runs the times of LOADER: grow at 60 ms, each letter in at 160 ms + 58 ms per letter, out at 1750 ms + 24 ms per letter", () => {
    const whole = rule(work, "html.intro .work-loader .name-big");
    expect(prop(whole, "animation")).toContain(` ${ms(LOADER.grow)} both`);
    const span = rule(work, "html.intro .work-loader .name-big span");
    expect(span).toContain(`--in: calc(${ms(LOADER.lettersIn)} + var(--i) * ${ms(LOADER.letterStep)})`);
    expect(span).toContain(`--out: calc(${ms(LOADER.lettersOut)} + var(--i) * ${ms(LOADER.letterOutStep)})`);
  });
  it("uses the keyframes of name-keyframes.css, which home's loader.css no longer defines itself (one source for both)", () => {
    for (const name of ["name-grow", "name-in", "name-in-move", "name-in-blur", "name-out", "name-out-move", "name-out-blur"]) {
      expect(keyframes, name).toContain(`@keyframes ${name} `);
      expect(home, name).not.toContain(`@keyframes ${name}`);
      expect(work, name).not.toContain(`@keyframes ${name}`);
      expect(work, name).toContain(`${name} `);
    }
    expect(lockupTsx).toContain('import "./name-keyframes.css";');
    expect(loaderTsx).toContain('import "../home/hero/name-keyframes.css";');
  });
});

describe("work-loader.css: every value it names exists on the work page", () => {
  // tokens.css gives some values to the home page alone (`.home-page { --ease: ... }`). A custom property that is not set where it is
  // used makes the whole declaration invalid, so the letters' animation was dropped and the name never showed. Each name used here
  // must be set on :root or in this file.
  const rootBlock = /:root\s*\{([\s\S]*?)\n\}/.exec(strip(tokens))?.[1] ?? "";
  const defined = (name: string) => new RegExp(`(?:^|[;{\\s])${name}\\s*:`).test(rootBlock) || new RegExp(`(?:^|[;{\\s])${name}\\s*:`).test(work);
  // `--i` is each letter's index, set on the letter itself in the markup
  const used = Array.from(new Set(Array.from(work.matchAll(/var\((--[a-z0-9-]+)/g), (m) => m[1]))).filter((name) => name !== "--i");
  it("sets --i on each letter in the markup", () => {
    expect(loaderTsx).toContain('style={{ "--i": i } as CSSProperties}');
  });
  it("names some custom properties (the check below is not empty)", () => {
    expect(used).toContain("--ease");
    expect(used).toContain("--ground");
  });
  it.each(used)("%s is set on :root or in the file", (name) => {
    expect(defined(name), name).toBe(true);
  });
  it("its ease is the home page's (the name's and the logo's rise); the logo's flight (work-logo-travel.ts) has a gentler in-out curve of its own, which is not in this file", () => {
    const homePage = /\.home-page\s*\{([^}]*)\}/.exec(strip(tokens))?.[1] ?? "";
    expect(prop(rule(work, ".work-loader"), "--ease")).toBe(prop(homePage.replace(/\s+/g, " ").trim(), "--ease"));
    expect(prop(rule(work, ".work-loader"), "--ease")).not.toBe(FLIGHT_EASE);
    expect(work).not.toContain(FLIGHT_EASE);
  });
});

describe("work-loader.css: the logo rises as home's does", () => {
  const delays = [0, LOADER.logoFirstLetter, LOADER.logoFirstLetter + LOADER.logoLetterStep, LOADER.logoFirstLetter + 2 * LOADER.logoLetterStep, LOADER.logoFirstLetter + 3 * LOADER.logoLetterStep];
  it("starts the first group at LOADER.logo and the four letters at 200, 280, 360 and 440 ms after it", () => {
    expect(delays).toEqual([0, 200, 280, 360, 440]);
    expect(prop(rule(work, ".work-loader .logo .gw"), "--rise")).toBe(ms(LOADER.logo + delays[0]));
    for (let i = 1; i <= 4; i++) {
      expect(prop(rule(work, `.work-loader .logo .gl:nth-child(${i})`), "--rise")).toBe(ms(LOADER.logo + delays[i]));
    }
  });
  it("uses the movement and fade home's transition has: 1.15 s on its curve, 0.6 s ease", () => {
    const homeMove = prop(rule(home, ".home-hero .logo .gw, .home-hero .logo .gl"), "transition");
    expect(homeMove).toContain("transform 1.15s cubic-bezier(0.2, 1.05, 0.3, 1)");
    expect(homeMove).toContain("opacity 0.6s ease");
    const anim = prop(rule(work, "html.intro .work-loader .logo .gw, html.intro .work-loader .logo .gl"), "animation");
    expect(anim).toContain("logo-rise-move 1.15s cubic-bezier(0.2, 1.05, 0.3, 1) var(--rise) both");
    expect(anim).toContain("logo-rise-fade 0.6s ease var(--rise) both");
  });
  it("starts below the line, as home does (translateY(320px)), and ends in place", () => {
    expect(work).toMatch(/@keyframes logo-rise-move \{\s*from \{\s*transform: translateY\(320px\);\s*\}\s*to \{\s*transform: none;/);
    expect(work).toMatch(/@keyframes logo-rise-fade \{\s*from \{\s*opacity: 0;\s*\}\s*to \{\s*opacity: 1;/);
    expect(home).toContain("transform: translateY(320px);");
  });
  it("leaves the groups in place and visible at rest, so the logo stays while the cover fades out", () => {
    // no rule outside html.intro hides them: the only mention of translateY(320px) is the animation's own start
    expect(work.match(/translateY\(320px\)/g)).toHaveLength(1);
    expect(work).not.toMatch(/\.gw[^{]*\{[^}]*opacity:\s*0/);
    expect(work).not.toMatch(/\.gl[^{]*\{[^}]*opacity:\s*0/);
  });
  it("has the logo's glow, box and fill of home's", () => {
    expect(rule(work, ".work-loader .logo")).toBe(rule(home, ".home-hero .logo"));
  });
});

describe("work-loader.css: the slot is home's lockup", () => {
  it("is the same width and proportions, centred with the same padding below", () => {
    const slot = rule(work, ".work-loader .slot");
    const homeSlot = rule(home, ".home-hero .slot");
    expect(prop(slot, "width")).toBe(prop(homeSlot, "width"));
    expect(prop(slot, "width")).toBe("clamp(280px, 50vw, 820px)");
    expect(prop(slot, "aspect-ratio")).toBe(prop(homeSlot, "aspect-ratio"));
    const cover = rule(work, ".work-loader");
    const lockup = rule(home, ".home-hero .lockup");
    expect(prop(cover, "padding-bottom")).toBe(prop(lockup, "padding-bottom"));
    expect(prop(cover, "display")).toBe(prop(lockup, "display"));
    expect(prop(cover, "place-items")).toBe(prop(lockup, "place-items"));
  });
  it("draws the logo in a box with the lockup's view box", () => {
    expect(read("../home/hero/lockup.tsx")).toContain('viewBox="465 227 1228 296"');
  });
});

describe("work-loader.css: the cover", () => {
  it("is fixed over the whole viewport on the --ground the home loader starts from", () => {
    const cover = rule(work, ".work-loader");
    expect(prop(cover, "position")).toBe("fixed");
    expect(prop(cover, "inset")).toBe("0");
    expect(prop(cover, "background")).toBe("var(--ground)");
    expect(rule(strip(read("../home/hero/hero.css")), ".home-hero")).toContain("background: var(--ground)");
  });
  it("is above the dock and everything else, by a token (no raw z-index)", () => {
    expect(prop(rule(work, ".work-loader"), "z-index")).toBe("var(--z-loader)");
    expect(work).not.toMatch(/z-index:\s*\d/);
    const z = (name: string) => Number(new RegExp(`--${name}:\\s*(\\d+);`).exec(tokens)?.[1]);
    expect(z("z-loader")).toBeGreaterThan(z("z-transition"));
    expect(z("z-loader")).toBeGreaterThan(z("z-detail"));
    expect(z("z-loader")).toBeGreaterThan(z("z-layer"));
    expect(z("z-loader")).toBeGreaterThan(z("z-dock"));
    expect(z("z-loader")).toBeGreaterThan(z("z-transition"));
    expect(z("z-dock")).toBe(30); // the dock's own class, z-30 in site-nav.tsx
  });
  it("is invisible and inert at rest, and opaque and in charge of the clicks, with no transition, under html.intro", () => {
    const rest = rule(work, ".work-loader");
    expect(prop(rest, "opacity")).toBe("0");
    expect(prop(rest, "visibility")).toBe("hidden");
    expect(prop(rest, "pointer-events")).toBe("none");
    const up = rule(work, "html.intro .work-loader");
    expect(prop(up, "opacity")).toBe("1");
    expect(prop(up, "visibility")).toBe("visible");
    expect(prop(up, "pointer-events")).toBe("auto");
    expect(prop(up, "transition")).toBe("none");
  });
  it("fades out over WORK_LOADER.fadeMs when html.intro comes off, and turns hidden only when the fade ends", () => {
    const transition = prop(rule(work, ".work-loader"), "transition");
    expect(transition).toContain(`opacity ${ms(WORK_LOADER.fadeMs)}`);
    expect(transition).toContain(`visibility 0s linear ${ms(WORK_LOADER.fadeMs)}`);
  });
  it("unlocks scrolling the way home's loader.css does, because that file is not loaded on a first visit to /work", () => {
    const lock = /html\.intro,\s*html\.intro body \{\s*overflow: hidden;\s*\}/;
    expect(work).toMatch(lock);
    expect(home).toMatch(lock);
  });
  it("shows nothing without html.intro: every rule that animates or reveals is under it", () => {
    const withoutIntro = work.replace(/html\.intro[^{]*\{[^}]*\}/g, "").replace(/@keyframes[^{]*\{(?:[^{}]*\{[^}]*\})*[^}]*\}/g, "");
    expect(withoutIntro).not.toMatch(/animation:\s*(?!none)/);
    expect(withoutIntro).not.toMatch(/visibility:\s*visible/);
  });
  it("has none of home's intro-timeout rules (the work page is simply there once the failsafe fires)", () => {
    expect(work).not.toContain("intro-timeout");
    expect(work).not.toContain(".home-hero");
    // and home's are all scoped to the hero, so none can reach /work
    for (const selector of home.match(/html\.intro-timeout[^{]*/g) ?? []) expect(selector).toContain(".home-hero");
  });
  it("switches every animation off under reduced motion, belt and braces (the page's wipe too)", () => {
    const block = /@media \(prefers-reduced-motion: reduce\) \{([^@]*)\}\s*(?=@|$)/.exec(work)?.[1] ?? "";
    expect(block).toMatch(/\{\s*animation: none !important;/);
    for (const selector of [
      "html.intro .work-loader .name-big",
      "html.intro .work-loader .name-big span",
      "html.intro .work-loader .logo .gw",
      "html.intro .work-loader .logo .gl",
      "html.intro.intro-landed .work-loader",
    ]) {
      expect(block, selector).toContain(`${selector}`);
    }
  });
});

describe("work-loader.css and the cue", () => {
  it("has the logo's last group faded in before the solid logo sets off (its delay and its 0.6 s fade are within the cue)", () => {
    const last = /--rise:\s*(\d+)ms/.exec(rule(work, ".work-loader .logo .gl:nth-child(4)"));
    expect(last).not.toBeNull();
    const fade = /logo-rise-fade\s+([\d.]+)s/.exec(rule(work, "html.intro .work-loader .logo .gw, html.intro .work-loader .logo .gl"));
    expect(fade).not.toBeNull();
    const faded = Number(last?.[1]) + Number(fade?.[1]) * 1000;
    expect(faded).toBeLessThanOrEqual(WORK_LOADER.cue);
  });
});

describe("work-loader.css: no canvas, no glass opening", () => {
  it("has nothing left of the glass opening: no canvas rule, no `opening` class, and the markup has no canvas", () => {
    expect(work).not.toMatch(/\.glass\b/);
    expect(work).not.toMatch(/\.opening\b/);
    expect(loaderTsx).not.toContain("canvas");
    expect(loaderTsx).not.toContain("glass");
  });
  it("keeps the cover's own black for the whole sequence: its background is never given up to anything", () => {
    expect(work).not.toMatch(/\.work-loader[^{]*\{[^}]*background:\s*transparent/);
  });
});

describe("work-loader.css: the page is not hidden under the cover", () => {
  it("hides neither the page's logo nor the top block's lines: the cover is opaque over them and the wipe shows them all at once", () => {
    expect(work).not.toMatch(/\.work-logo/);
    expect(work).not.toMatch(/\.work-(?:hey|cmt|top)\b/);
    expect(work).not.toContain("intro-landed) ");
  });
  it("the page's logo is still the box LogoArt draws, which the flight measures", () => {
    expect(logoArtTsx).toContain('className="work-logo"');
    expect(read("./work-logo-travel.ts")).toContain('const PAGE_LOGO = ".work-logo";');
  });
  it("has nothing in work.css or logo-art.tsx that sets the box's opacity either", () => {
    expect(workCss).not.toMatch(/\.work-logo[^{]*\{[^}]*(?<![-\w])opacity:/);
    expect(logoArtTsx).not.toMatch(/host\.style|box\.current\.style/);
  });
  it("is in the same file as the cover, so it is loaded when the cover is (a first visit to /work)", () => {
    expect(loaderTsx).toContain('import "./work-loader.css";');
  });
});

describe("work-loader.css: the page's wipe, one soft line down the whole screen", () => {
  const WIPE = "html.intro.intro-landed .work-loader";
  const gradient = (decls: string) => /(?:^|[;\s])mask-image:\s*(linear-gradient\([^;]*\));/.exec(decls)?.[1] ?? "";
  /** A gradient's stops as [colour, position%]. */
  const stops = (g: string) => Array.from(g.matchAll(/(#000|transparent)\s+(\d+)(%?)/g), (m) => [m[1] as "#000" | "transparent", Number(m[2])] as const);

  it("is started by the one class, intro-landed, on the cover itself, and neither plays without html.intro", () => {
    expect(rule(work, WIPE)).toContain("animation:");
    expect(work.match(/work-page-wipe/g)).toHaveLength(2); // the rule's and the keyframes'
    expect(work).not.toMatch(/work-logo-wipe-in|work-solid-wipe-out|work-logo-fade-in|work-solid-fade-out/);
  });
  it("is linear and as long as WORK_LOADER.wipeMs, held at both ends (fill both, so the first frame is already masked)", () => {
    expect(prop(rule(work, WIPE), "animation")).toBe(`work-page-wipe ${ms(WORK_LOADER.wipeMs)} linear both`);
    expect(WORK_LOADER.wipeMs).toBe(900);
  });
  it("mirrors WORK_LOADER.wipeMs in the fallback too, and in nothing else", () => {
    const fallback = /@supports not[^{]*\{([\s\S]*?\n\})\n/.exec(work)?.[1] ?? "";
    expect(fallback.match(/\d+ms/g)).toEqual([ms(WORK_LOADER.wipeMs)]);
    expect(work.match(/\b\d+ms linear both/g)).toEqual([`${ms(WORK_LOADER.wipeMs)} linear both`, `${ms(WORK_LOADER.wipeMs)} linear both`]);
  });
  it("masks with a gradient three times the cover's height, no repeat, with the -webkit- properties written too", () => {
    const decls = rule(work, WIPE);
    for (const [name, value] of [
      ["mask-size", "100% 300%"],
      ["mask-repeat", "no-repeat"],
    ]) {
      expect(prop(decls, name), name).toBe(value);
      expect(prop(decls, `-webkit-${name}`), `-webkit-${name}`).toBe(value);
    }
    expect(prop(decls, "-webkit-mask-image")).toBe(prop(decls, "mask-image"));
  });
  it("is clear above the line (the page shows) and black below it: clear to 48%, black from 52%", () => {
    expect(gradient(rule(work, WIPE))).toBe("linear-gradient(to bottom, transparent 0, transparent 48%, #000 52%, #000 100%)");
    const s = stops(gradient(rule(work, WIPE)));
    expect(s).toHaveLength(4);
    expect(s[0][0]).toBe("transparent");
    expect(s[3][0]).toBe("#000");
    // the band between 48% and 52% of a mask three boxes tall is 12% of the viewport's height
    expect(((s[2][1] - s[1][1]) / 100) * 3).toBeCloseTo(0.12, 6);
  });
  it("slides between the two positions where the soft band is on the screen (78% down to 22%), for both prefixes, so the line moves from the top down for the whole of the wipe", () => {
    // the gradient is 3 boxes tall, so the window (one box) shows it from 2p/3 to 2p/3 + 1/3 of its length; the band is 48% to 52% of it
    const percent = (fraction: number) => Number((fraction * 100).toFixed(6));
    const s = stops(gradient(rule(work, WIPE)));
    const [bandFrom, bandTo] = [s[1][1] / 100, s[2][1] / 100];
    const first = 1.5 * bandTo; // the window's top is on the band's far edge: the band is about to enter at the screen's top
    const last = 1.5 * (bandFrom - 1 / 3); // the window's end is on the band's near edge: the band has just left at the screen's bottom
    expect(first).toBeCloseTo(0.78, 9);
    expect(last).toBeCloseTo(0.22, 9);
    const body = /@keyframes work-page-wipe \{\s*from \{([^}]*)\}\s*to \{([^}]*)\}/.exec(work);
    expect(body).not.toBeNull();
    const from = (body?.[1] ?? "").replace(/\s+/g, " ").trim();
    const to = (body?.[2] ?? "").replace(/\s+/g, " ").trim();
    for (const name of ["mask-position", "-webkit-mask-position"]) {
      expect(prop(from, name), `from ${name}`).toBe(`0 ${percent(first)}%`);
      expect(prop(to, name), `to ${name}`).toBe(`0 ${percent(last)}%`);
    }
  });
  it("falls back, where masks are not supported, to the cover fading out by opacity over the same time, under the same class", () => {
    expect(work).toContain("@supports not ((mask-image: linear-gradient(#000, #000)) or (-webkit-mask-image: linear-gradient(#000, #000))) {");
    expect(work).toMatch(new RegExp(`html\\.intro\\.intro-landed \\.work-loader \\{\\s*animation: work-cover-fade-out ${WORK_LOADER.wipeMs}ms linear both;`));
    expect(work).toMatch(/@keyframes work-cover-fade-out \{\s*from \{\s*opacity: 1;\s*\}\s*to \{\s*opacity: 0;/);
    // the fallback comes after the masked rule, at the same specificity, so it wins where it applies
    expect(work.indexOf("@supports not")).toBeGreaterThan(work.indexOf(`${WIPE} {`));
  });
  it("puts the wipe on the cover, not on the solid logo: the logo goes with the black, by being its child", () => {
    expect(work).not.toMatch(/intro-landed[^{]*\.logo/);
    expect(loaderTsx).toContain('<svg className="logo"');
    expect(loaderTsx.indexOf('<div className="work-loader"')).toBeLessThan(loaderTsx.indexOf('<svg className="logo"'));
  });
});

describe("work-loader.css: no flash of black at the end (the `wiped` cover)", () => {
  it("has a rule for a wiped cover that takes the transition off and does nothing else", () => {
    expect(rule(work, ".work-loader.wiped")).toBe("transition: none;");
  });
  it("comes after the rest rule (which has one class to its two), so it wins over the 450 ms transition when intro comes off", () => {
    const rest = work.indexOf("\n.work-loader {");
    expect(rest).toBeGreaterThan(-1);
    expect(work.indexOf(".work-loader.wiped {")).toBeGreaterThan(rest);
  });
  it("leaves the plain fade's 450 ms transition on a cover that is not wiped", () => {
    expect(prop(rule(work, ".work-loader"), "transition")).toContain(`opacity ${ms(WORK_LOADER.fadeMs)}`);
  });
  it("has no rule that could bring a wiped cover's black back without html.intro: every rule that names `wiped` only sets its transition, and nothing sets opacity 1 or visibility visible outside html.intro", () => {
    const selectors = Array.from(work.matchAll(/([^{}]*\.wiped[^{}]*)\{([^}]*)\}/g), (m) => [m[1].replace(/\s+/g, " ").trim(), m[2].replace(/\s+/g, " ").trim()] as const);
    expect(selectors.length).toBeGreaterThan(0);
    for (const [selector, decls] of selectors) {
      expect(selector, selector).toBe(".work-loader.wiped");
      expect(decls, selector).not.toMatch(/opacity|visibility|background|mask|animation/);
    }
    const outsideIntro = work.replace(/html\.intro[^{]*\{[^}]*\}/g, "").replace(/@keyframes[^{]*\{(?:[^{}]*\{[^}]*\})*[^}]*\}/g, "");
    expect(outsideIntro).not.toMatch(/opacity:\s*1\b/);
    expect(outsideIntro).not.toMatch(/visibility:\s*visible/);
  });
  it("is the class the script adds: use-work-loader.ts marks the cover with `wiped`", () => {
    expect(read("./use-work-loader.ts")).toContain('classList.add("wiped")');
  });
});

describe("work-loader.css: the cover's mask is not in the plain fade", () => {
  it("puts no mask on the cover or its logo at rest, under html.intro alone, or when wiped: only the intro-landed rule has one", () => {
    for (const selector of [".work-loader", "html.intro .work-loader", ".work-loader .logo", ".work-loader.wiped"]) {
      expect(rule(work, selector), selector).not.toContain("mask");
    }
    expect(work.match(/mask-image: linear-gradient\(to bottom/g)).toHaveLength(2); // the one rule, its -webkit- twin (the @supports test is not a mask)
  });
});
