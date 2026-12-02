import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (rel: string) => readFileSync(new URL(rel, import.meta.url), "utf8");

describe("the 3D scenes are prepared on intent, not on nearness", () => {
  const engines = read("./use-scene-engines.ts");

  it("loads each engine's code with a dynamic import, so the home page's first load carries none of it", () => {
    expect(engines).toMatch(/import\("\.\/reading\/shelf-engine"\)/);
    expect(engines).toMatch(/import\("\.\/watching\/wall-engine"\)/);
    expect(engines).not.toMatch(/^import (?!type )[^"]*from "\.\/(reading\/shelf-engine|watching\/wall-engine)"/m);
  });

  it("makes nothing when it is mounted: the engines are made by `prepare`, which the box's intent and an opened layer call", () => {
    expect(engines).toMatch(/const prepare = useCallback/);
    expect(engines).not.toMatch(/useState<ShelfEngine \| null>\(\(\) =>/);
    expect(engines).not.toMatch(/useState<WallEngine \| null>\(\(\) =>/);
    const page = read("./home-page.tsx");
    expect(page).toMatch(/onIntent=\{prepare\}/);
    expect(page).toMatch(/prepare\(layer\.kind\)/);
  });

  it("has no near-observer left: the section does not watch for a box coming near", () => {
    const section = read("./brain/brain-section.tsx");
    expect(section).not.toMatch(/useNear|onNear|IntersectionObserver/);
  });

  it("the boxes show intent by a pointer entering, by focus and by a press", () => {
    const box = read("./brain/interest-box.tsx");
    expect(box).toMatch(/onPointerEnter/);
    expect(box).toMatch(/onPointerDown/);
    expect(box).toMatch(/onFocus/);
    expect(box).toMatch(/isIntent/);
  });

  it("shows a quiet line on the layer until the scene has drawn", () => {
    expect(read("./layer/interest-layer.tsx")).toMatch(/!shown && \(\s*<p className="layer-wait"/);
    const css = read("./layer/layer.css");
    expect(css).toMatch(/\.layer-wait \{[^}]*animation: layer-wait-in/);
    expect(css).toMatch(/@keyframes layer-wait-in \{\s*to \{\s*opacity: 1;/);
  });
});
