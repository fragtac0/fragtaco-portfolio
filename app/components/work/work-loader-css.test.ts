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
  it("switches every animation off under reduced motion, belt and braces (the wipes too)", () => {
    const block = /@media \(prefers-reduced-motion: reduce\) \{([^@]*)\}\s*(?=@|$)/.exec(work)?.[1] ?? "";
    expect(block).toMatch(/\{\s*animation: none !important;/);
    for (const selector of [
      "html.intro .work-loader .name-big",
      "html.intro .work-loader .name-big span",
      "html.intro .work-loader .logo .gw",
      "html.intro .work-loader .logo .gl",
      "html.intro.intro-landed .work-logo",
      "html.intro.intro-landed .work-loader .logo",
    ]) {
      expect(block, selector).toContain(`${selector}`);
    }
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
  it("is hidden until the solid logo has landed (intro-landed), by opacity alone, and every rule that names the box hangs off html.intro (so when the failsafe takes intro off, it is simply there)", () => {
    expect(prop(rule(work, "html.intro:not(.intro-landed) .work-logo"), "opacity")).toBe("0");
    expect(rule(work, "html.intro:not(.intro-landed) .work-logo").split(";").filter(Boolean)).toHaveLength(1);
    const selectors = Array.from(work.matchAll(/([^{}]*\.work-logo[^{}]*)\{/g), (m) => m[1].replace(/\s+/g, " ").trim());
    expect(selectors.length).toBeGreaterThan(0);
    for (const selector of selectors) expect(selector.startsWith("html.intro"), selector).toBe(true);
  });
  it("has no opacity transition on the box any more: the wipe brings the logo in, not a fade", () => {
    expect(work).not.toMatch(/\.work-logo\s*\{[^}]*transition/);
    expect(work).not.toMatch(/html\.intro \.work-logo/);
  });
  it("hides the box, not its canvas: the canvas has its own inline fade-in on a hard load, and nothing else on the page sets the box's opacity", () => {
    expect(work).not.toMatch(/\.work-logo canvas/);
    expect(workCss).not.toMatch(/\.work-logo[^{]*\{[^}]*(?<![-\w])opacity:/);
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

describe("work-loader.css: the soft wipe from the solid logo to the page's logo", () => {
  const PAGE = "html.intro.intro-landed .work-logo";
  const SOLID = "html.intro.intro-landed .work-loader .logo";
  const gradient = (decls: string) => /(?:^|[;\s])mask-image:\s*(linear-gradient\([^;]*\));/.exec(decls)?.[1] ?? "";
  /** A gradient's stops as [colour, position%]. */
  const stops = (g: string) =>
    Array.from(g.matchAll(/(#000|transparent)\s+(\d+)(%?)/g), (m) => [m[1] as "#000" | "transparent", Number(m[2])] as const);

  it("is started by the one class, intro-landed, on both: they are in step, and neither plays without html.intro", () => {
    expect(rule(work, PAGE)).toContain("animation:");
    expect(rule(work, SOLID)).toContain("animation:");
    // each animation is named by its rule and its keyframes alone
    expect(work.match(/work-logo-wipe-in/g)).toHaveLength(2);
    expect(work.match(/work-solid-wipe-out/g)).toHaveLength(2);
  });
  it("is linear, and as long as WORK_LOADER.wipeMs, for both (and both end held: fill both, so the first frame is already masked)", () => {
    for (const [selector, name] of [
      [PAGE, "work-logo-wipe-in"],
      [SOLID, "work-solid-wipe-out"],
    ] as const) {
      expect(prop(rule(work, selector), "animation"), selector).toBe(`${name} ${ms(WORK_LOADER.wipeMs)} linear both`);
    }
    expect(WORK_LOADER.wipeMs).toBe(800);
  });
  it("mirrors WORK_LOADER.wipeMs in the fallback too, and in nothing else of the page's logo", () => {
    const fallback = /@supports not[^{]*\{([\s\S]*?\n\})\n/.exec(work)?.[1] ?? "";
    expect(fallback.match(/\d+ms/g)).toEqual([ms(WORK_LOADER.wipeMs), ms(WORK_LOADER.wipeMs)]);
    expect(work.match(/\b\d+ms linear both/g)).toHaveLength(4);
    for (const t of work.match(/\b(\d+)ms linear both/g) ?? []) expect(t).toBe(`${ms(WORK_LOADER.wipeMs)} linear both`);
  });
  it("masks with a gradient three times the box's height, no repeat, with the -webkit- properties written too", () => {
    for (const selector of [PAGE, SOLID]) {
      const decls = rule(work, selector);
      for (const [name, value] of [
        ["mask-size", "100% 300%"],
        ["mask-repeat", "no-repeat"],
      ]) {
        expect(prop(decls, name), `${selector} ${name}`).toBe(value);
        expect(prop(decls, `-webkit-${name}`), `${selector} -webkit-${name}`).toBe(value);
      }
      expect(prop(decls, "-webkit-mask-image")).toBe(prop(decls, "mask-image"));
    }
  });
  it("shows the page's logo by a black-to-clear gradient (black to 45%, clear from 55%) and hides the solid logo by its complement", () => {
    expect(gradient(rule(work, PAGE))).toBe("linear-gradient(to bottom, #000 0, #000 45%, transparent 55%, transparent 100%)");
    expect(gradient(rule(work, SOLID))).toBe("linear-gradient(to bottom, transparent 0, transparent 45%, #000 55%, #000 100%)");
  });
  it("has the two gradients complementary: the same stops, black and clear swapped, so the two alphas add up to one along the soft band", () => {
    const a = stops(gradient(rule(work, PAGE)));
    const b = stops(gradient(rule(work, SOLID)));
    expect(a).toHaveLength(4);
    expect(b.map(([, at]) => at)).toEqual(a.map(([, at]) => at));
    expect(b.map(([colour]) => colour)).toEqual(a.map(([colour]) => (colour === "#000" ? "transparent" : "#000")));
    // the band between 45% and 55% of a mask three boxes tall is 30% of the logo's height
    const from = a[1][1];
    const to = a[2][1];
    expect(((to - from) / 100) * 3).toBeCloseTo(0.3, 6);
  });
  it("slides each between the two positions where the soft band is inside the box (82.5% down to 17.5%), for both prefixes, so the line moves from the top down for the whole of the wipe", () => {
    // the gradient is 3 boxes tall, so the window (one box) shows it from 2p/3 to 2p/3 + 1/3 of its length; the band is 45% to 55% of it
    const percent = (fraction: number) => Number((fraction * 100).toFixed(6));
    const [bandFrom, bandTo] = [0.45, 0.55];
    const first = 1.5 * bandTo; // the window's top is on the band's far edge: the band is about to enter at the box's top
    const last = 1.5 * (bandFrom - 1 / 3); // the window's end is on the band's near edge: the band has just left at the box's bottom
    expect(first).toBeCloseTo(0.825, 9);
    expect(last).toBeCloseTo(0.175, 9);
    for (const name of ["work-logo-wipe-in", "work-solid-wipe-out"]) {
      const body = new RegExp(`@keyframes ${name} \\{\\s*from \\{([^}]*)\\}\\s*to \\{([^}]*)\\}`).exec(work);
      expect(body, name).not.toBeNull();
      const from = (body?.[1] ?? "").replace(/\s+/g, " ").trim();
      const to = (body?.[2] ?? "").replace(/\s+/g, " ").trim();
      for (const name2 of ["mask-position", "-webkit-mask-position"]) {
        expect(prop(from, name2), `${name} from ${name2}`).toBe(`0 ${percent(first)}%`);
        expect(prop(to, name2), `${name} to ${name2}`).toBe(`0 ${percent(last)}%`);
      }
    }
  });
  it("falls back, where masks are not supported, to a plain cross-fade by opacity under the same class", () => {
    expect(work).toContain("@supports not ((mask-image: linear-gradient(#000, #000)) or (-webkit-mask-image: linear-gradient(#000, #000))) {");
    expect(work).toMatch(/html\.intro\.intro-landed \.work-logo \{\s*animation: work-logo-fade-in 800ms linear both;/);
    expect(work).toMatch(/html\.intro\.intro-landed \.work-loader \.logo \{\s*animation: work-solid-fade-out 800ms linear both;/);
    expect(work).toMatch(/@keyframes work-logo-fade-in \{\s*from \{\s*opacity: 0;\s*\}\s*to \{\s*opacity: 1;/);
    expect(work).toMatch(/@keyframes work-solid-fade-out \{\s*from \{\s*opacity: 1;\s*\}\s*to \{\s*opacity: 0;/);
    // the fallback comes after the masked rules, at the same specificity, so it wins where it applies
    expect(work.indexOf("@supports not")).toBeGreaterThan(work.indexOf(`${PAGE} {`));
  });
  it("keeps the solid logo hidden when intro comes off while the cover fades out over the page, but only for a cover that opened (the plain fade's logo goes with the cover)", () => {
    expect(prop(rule(work, "html:not(.intro) .work-loader.opening .logo"), "opacity")).toBe("0");
    expect(work).not.toMatch(/html:not\(\.intro\) \.work-loader \.logo/);
  });
});

describe("work-loader.css: the top block's lines wait for the logo", () => {
  it("hides the 'I am a ...' line and the quiet line under it until intro-landed, by opacity alone (they keep their place)", () => {
    expect(work).toMatch(/html\.intro:not\(\.intro-landed\) \.work-top \.work-hey,\s*html\.intro:not\(\.intro-landed\) \.work-top \.work-cmt \{\s*opacity: 0;\s*\}/);
  });
  it("brings them in over 600 ms by a transition declared under html.intro, so with no loader they are simply there", () => {
    expect(work).toMatch(/html\.intro \.work-top \.work-hey,\s*html\.intro \.work-top \.work-cmt \{\s*transition: opacity 600ms ease;\s*\}/);
  });
  it("names classes the page uses, inside the top block's section (and the closing block's own `.work-cmt` is outside it, so the rules do not reach it)", () => {
    expect(read("./hey-line.tsx")).toContain('className="work-hey"');
    const page = read("./work-page.tsx");
    expect(page).toContain('className="work-cmt"');
    const top = page.slice(page.indexOf('<section className="work-top"'), page.indexOf("</section>", page.indexOf('<section className="work-top"')));
    expect(top).toContain('className="work-cmt"');
    expect(top).toContain("<HeyLine");
    expect(read("./reach-out-block.tsx")).toContain('className="work-cmt"');
    expect(top).not.toContain("<ReachOut");
    expect(page.slice(page.indexOf("</section>", page.indexOf('<section className="work-top"')))).toContain("<ReachOut");
  });
  it("scopes every rule that names them to the top block, so the closing block's `.work-cmt` is never hidden", () => {
    const selectors = Array.from(work.matchAll(/([^{}]*\.work-(?:hey|cmt)\b[^{}]*)\{/g), (m) => m[1].replace(/\s+/g, " ").trim());
    expect(selectors.length).toBeGreaterThan(0);
    for (const selector of selectors.flatMap((s2) => s2.split(","))) expect(selector, selector).toContain(".work-top ");
  });
  it("every rule that names them hangs off html.intro", () => {
    const selectors = Array.from(work.matchAll(/([^{}]*\.work-(?:hey|cmt)\b[^{}]*)\{/g), (m) => m[1].replace(/\s+/g, " ").trim());
    for (const selector of selectors.flatMap((s2) => s2.split(","))) expect(selector.trim().startsWith("html.intro"), selector).toBe(true);
  });
});

describe("work-loader.css: the cover's mask is not in the plain fade", () => {
  it("puts no mask on the cover or its logo at rest or under html.intro alone: only the intro-landed rules have one", () => {
    for (const selector of [".work-loader", "html.intro .work-loader", ".work-loader .logo", "html:not(.intro) .work-loader.opening .logo"]) {
      expect(rule(work, selector), selector).not.toContain("mask");
    }
    expect(rule(work, "html.intro:not(.intro-landed) .work-logo")).not.toContain("mask");
  });
});
