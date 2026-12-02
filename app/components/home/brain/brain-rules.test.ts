import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";

const dir = new URL("./", import.meta.url);
const files = readdirSync(dir).filter((f) => !f.endsWith(".test.ts"));
const read = (f: string) => readFileSync(new URL(f, dir), "utf8");
const code = files.filter((f) => /\.(ts|tsx)$/.test(f));
const stripComments = (src: string) => src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const css = stripComments(read("brain.css"));
/** The modules with no DOM at all. */
const pure = ["brain-shape.ts", "brain-particles.ts", "brain-waves.ts", "brain-paint.ts", "brain-plan.ts", "brain-branches.ts", "box-pictures.ts", "fact-mark.ts", "seeded.ts"];

describe("the brain section's rules", () => {
  it("uses no blur behind, no blend mode, no mask and no WebGL", () => {
    expect(css).not.toMatch(/backdrop-filter|mix-blend-mode|mask/);
    for (const f of code) expect(stripComments(read(f)), f).not.toMatch(/webgl|getContext\("webgl|THREE|three/i);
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

  it("keeps the shape, the particles, the waves and the pixels free of the DOM and of Math.random", () => {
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

  it("draws the picture only through the pure paint and the driver: the component holds no drawing", () => {
    const src = read("brain-canvas.tsx");
    expect(src).not.toMatch(/putImageData|createImageData|fillRect/);
  });
});
