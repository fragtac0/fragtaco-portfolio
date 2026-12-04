import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { LOADER } from "../home/hero/loader-timeline";
import { OPENING_CLASS } from "./work-glass";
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
const glassTs = read("./work-glass.ts");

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
  it("its ease is the home page's, and the logo's flight (work-logo-travel.ts, which cannot read a custom property) uses the same curve", () => {
    const homePage = /\.home-page\s*\{([^}]*)\}/.exec(strip(tokens))?.[1] ?? "";
    expect(prop(rule(work, ".work-loader"), "--ease")).toBe(prop(homePage.replace(/\s+/g, " ").trim(), "--ease"));
    expect(prop(rule(work, ".work-loader"), "--ease")).toBe(FLIGHT_EASE);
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
  it("switches every animation off under reduced motion, belt and braces", () => {
    expect(work).toMatch(
      /@media \(prefers-reduced-motion: reduce\) \{[^@]*html\.intro \.work-loader \.name-big,[^@]*html\.intro \.work-loader \.name-big span,[^@]*html\.intro \.work-loader \.logo \.gw,[^@]*html\.intro \.work-loader \.logo \.gl \{\s*animation: none !important;/,
    );
  });
});

describe("work-loader.css and the lift", () => {
  it("has the logo's last group faded in before the solid logo sets off (its delay and its 0.6 s fade are within the opening's cue and the logo's)", () => {
    const last = /--rise:\s*(\d+)ms/.exec(rule(work, ".work-loader .logo .gl:nth-child(4)"));
    expect(last).not.toBeNull();
    const fade = /logo-rise-fade\s+([\d.]+)s/.exec(rule(work, "html.intro .work-loader .logo .gw, html.intro .work-loader .logo .gl"));
    expect(fade).not.toBeNull();
    const faded = Number(last?.[1]) + Number(fade?.[1]) * 1000;
    expect(faded).toBeLessThanOrEqual(WORK_LOADER.lift);
    expect(faded).toBeLessThanOrEqual(WORK_LOADER.open + WORK_LOADER.logoAt);
  });
});

describe("work-loader.css: the opening's canvas", () => {
  it("is the cover's first child, fixed over the whole screen, deaf to the pointer, under the name and the logo", () => {
    const glass = rule(work, ".work-loader .glass");
    expect(prop(glass, "position")).toBe("fixed");
    expect(prop(glass, "inset")).toBe("0");
    expect(prop(glass, "pointer-events")).toBe("none");
    expect(prop(glass, "width")).toBe("100%");
    expect(prop(glass, "height")).toBe("100%");
    // it is made by script, never in the server's markup, and put before the slot; the slot is positioned, so it is painted over a canvas that comes before it
    expect(loaderTsx).not.toContain("canvas");
    expect(glassTs).toContain("cover.insertBefore(canvas, cover.firstChild)");
    expect(glassTs).toContain('canvas.className = "glass"');
    expect(prop(rule(work, ".work-loader .slot"), "position")).toBe("relative");
    expect(work).not.toMatch(/\.glass[^{]*\{[^}]*z-index/);
  });
  it("gives the cover's own background up to it with the class the script adds, which is not under html.intro (it must stay when intro comes off, or black would flash back over the page as the cover fades)", () => {
    expect(OPENING_CLASS).toBe("opening");
    expect(prop(rule(work, ".work-loader.opening"), "background")).toBe("transparent");
    expect(work).not.toMatch(/html\.intro[^{]*\.opening/);
  });
});

describe("work-loader.css: the page's own logo while the solid one is on screen", () => {
  // every rule that names the page's logo box, as [selector, declarations]
  const rules = Array.from(work.matchAll(/([^{}]*\.work-logo[^{}]*)\{([^}]*)\}/g), (m) => [m[1].replace(/\s+/g, " ").trim(), m[2].replace(/\s+/g, " ").trim()] as const);
  it("has the two rules, and every one of them hangs off html.intro (so when the failsafe takes intro off, the page's logo is simply there)", () => {
    expect(rules.map(([selector]) => selector)).toEqual(["html.intro:not(.intro-landed) .work-logo", "html.intro .work-logo"]);
    for (const [selector] of rules) expect(selector.startsWith("html.intro"), selector).toBe(true);
  });
  it("hides the box until the solid logo has landed, and lets it fade in over the dissolve's length", () => {
    expect(prop(rule(work, "html.intro:not(.intro-landed) .work-logo"), "opacity")).toBe("0");
    expect(prop(rule(work, "html.intro .work-logo"), "transition")).toBe(`opacity ${WORK_LOADER.dissolveMs}ms ease`);
  });
  it("names no other property of the box (it only fades; its size and place are the page's, where the solid logo lands)", () => {
    expect(rules[0][1].split(";").filter(Boolean)).toHaveLength(1);
    expect(rules[1][1].split(";").filter(Boolean)).toHaveLength(1);
  });
  it("hides the box, not its canvas: the canvas has its own inline fade-in on a hard load, and nothing else on the page sets the box's opacity", () => {
    expect(work).not.toMatch(/\.work-logo canvas/);
    expect(workCss).not.toMatch(/\.work-logo[^{]*\{[^}]*opacity/);
    expect(logoArtTsx).toContain("art.style.opacity");
    expect(logoArtTsx).not.toMatch(/host\.style|box\.current\.style/);
  });
  it("is the box LogoArt draws, which the flight measures", () => {
    expect(logoArtTsx).toContain('className="work-logo"');
    expect(read("./work-logo-travel.ts")).toContain('const PAGE_LOGO = ".work-logo";');
  });
  it("is in the same file as the cover, so it is loaded when the cover is (a first visit to /work)", () => {
    expect(loaderTsx).toContain('import "./work-loader.css";');
  });
});
