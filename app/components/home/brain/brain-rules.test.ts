import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";

const dir = new URL("./", import.meta.url);
const files = readdirSync(dir).filter((f) => !f.endsWith(".test.ts"));
const read = (f: string) => readFileSync(new URL(f, dir), "utf8");
const code = files.filter((f) => /\.(ts|tsx)$/.test(f));
const stripComments = (src: string) => src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const css = stripComments(read("brain.css"));
/** The modules with no DOM at all. */
const pure = ["brain-box.ts", "brain-branches.ts", "box-pictures.ts", "fact-mark.ts", "stage-fit.ts", "video-rule.ts"];

describe("the brain section's rules", () => {
  it("uses no blur behind, no mask and no WebGL, and one blend mode only: `lighten` on the brain's video, which lets the page's ground win over a decoder's darker one", () => {
    expect(css).not.toMatch(/backdrop-filter|mask/);
    expect([...css.matchAll(/mix-blend-mode:\s*([^;]+);/g)].map((m) => m[1])).toEqual(["lighten"]);
    expect(css).toMatch(/\.brain-art video \{[^}]*mix-blend-mode: lighten;/);
    for (const f of code) expect(stripComments(read(f)), f).not.toMatch(/webgl|getContext\("webgl|THREE|three/i);
  });

  it("sets each fact in a tinted glass box: padding, a radius, a tint of its own on each of the four nodes, no blur behind and no movement", () => {
    const rule = css.match(/\.home-brain \.fact \{([^}]*)\}/)![1];
    expect(rule).toMatch(/padding:\s*\d+px \d+px \d+px \d+px;/);
    expect(rule).toMatch(/border-radius:\s*\d+px;/);
    expect(rule).toMatch(/--tint:\s*var\(--ink-rgb\);/);
    expect(rule).not.toMatch(/backdrop-filter|filter:|animation|transition/);
    for (const id of ["rank", "chess", "cat", "team"]) {
      expect(css, id).toMatch(new RegExp(`\\.home-brain \\.n-${id} \\.fact \\{\\s*--tint:`));
    }
    expect(css).not.toMatch(/\.fact:hover/);
  });

  it("sets the two boxes in the same tinted glass, each with a tint of its own, on the opaque ground the wall fades into", () => {
    const rule = css.match(/\.home-brain \.box \{([^}]*)\}/)![1];
    expect(rule).toMatch(/--tint:\s*var\(--ink-rgb\);/);
    expect(rule).toMatch(/border-radius:\s*18px;/);
    expect(css.match(/\.home-brain \.fact \{([^}]*)\}/)![1]).toMatch(/border-radius:\s*18px;/);
    // the tint is pooled at the left, and the ground under it stays --surface-1: the wall's fades are in that colour
    expect(rule).toMatch(/background:\s*radial-gradient\(220px 190px at 0% 50%, rgb\(var\(--tint\) \/ 0\.22\), transparent 70%\),\s*var\(--surface-1\);/);
    expect(rule).toMatch(/border:\s*1px solid rgb\(var\(--tint\) \/ 0\.22\);/);
    expect(rule).toMatch(/inset 0 1px 0 rgb\(var\(--ink-rgb\) \/ 0\.24\)/);
    for (const id of ["read", "watch"]) expect(css, id).toMatch(new RegExp(`\\.home-brain \\.n-${id} \\.box \\{\\s*--tint:\\s*\\d+ \\d+ \\d+;`));
  });

  it("moves only transform, opacity and colours in a transition", () => {
    const transitions = [...css.matchAll(/transition:([^;]+);/g)].map((m) => m[1]);
    expect(transitions.length).toBeGreaterThan(0);
    for (const t of transitions.filter((t) => t.trim() !== "none")) expect(t.replace(/\s+/g, " ")).toMatch(/^\s*(?:(?:border-color|transform|opacity|color|background-color)\s+[\d.]+m?s(?:\s+[^,]+)?,?\s*)+$/);
  });

  it("takes its colours from the tokens and its fonts from the interface three, with no serif", () => {
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(css).not.toMatch(/rgba?\(\s*\d/);
    const families = [...css.matchAll(/font(?:-family)?:[^;]*?(Doto|"Space Mono"|"IBM Plex Mono"|serif|Georgia|Times)/g)].map((m) => m[1]);
    expect(families.length).toBeGreaterThan(0);
    for (const f of families) expect(["Doto", '"Space Mono"', '"IBM Plex Mono"']).toContain(f);
  });

  it("keeps the pure modules (the boxes' pictures, the video rule, the geometry) free of the DOM and of Math.random", () => {
    for (const f of pure) {
      const src = stripComments(read(f));
      expect(src, f).not.toMatch(/\b(document|window|navigator|HTMLElement|getContext|requestAnimationFrame)\b/);
      expect(src, f).not.toMatch(/Math\.random/);
    }
  });

  it("writes no dash as punctuation, no Vercel address and no local path", () => {
    for (const f of files) {
      const src = read(f);
      expect(src, f).not.toMatch(/[–—]/);
      expect(src, f).not.toMatch(/vercel\.app|\/Users\//);
    }
  });

  it("computes nothing in the browser: no canvas, no pixels, no frame loop, no particles", () => {
    for (const f of code) {
      expect(stripComments(read(f)), f).not.toMatch(/getContext|putImageData|createImageData|requestAnimationFrame|Float32Array|Uint32Array/);
    }
    expect(files.filter((f) => /canvas|driver|particles|waves|paint|shape/.test(f))).toEqual([]);
  });

  it("makes the video a muted, looping, inline one that loads nothing until asked, with no controls and no sound, and its poster as a lazy image under it (not the poster attribute, which every page load would fetch)", () => {
    const src = read("brain-video.tsx");
    expect(src).toMatch(/<video[^>]*\bmuted\b/);
    expect(src).toMatch(/\bloop\b/);
    expect(src).toMatch(/\bplaysInline\b/);
    expect(src).toMatch(/preload="none"/);
    expect(src).not.toMatch(/<video[^>]*\sposter=/);
    expect(src).toMatch(/<img className="poster"[^>]*width=\{1216\}[^>]*height=\{970\}[^>]*loading="lazy"[^>]*decoding="async"/);
    expect(src).toMatch(/BRAIN_FILES\.poster/);
    expect(src).toMatch(/onPlaying/);
    expect(src).not.toMatch(/\bcontrols\b/);
    // the MP4 first: Safari took the WebM when it came first and never played it
    expect(src.indexOf("BRAIN_FILES.mp4")).toBeLessThan(src.indexOf("BRAIN_FILES.webm"));
  });
});
