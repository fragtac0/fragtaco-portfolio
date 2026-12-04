import { describe, expect, it } from "vitest";
import { GROUND, glslVec3 } from "../../styles/tokens";
import { FRAGMENT_SRC as HOME_FRAGMENT, VERTEX_SRC as HOME_VERTEX } from "../home/hero/paint-shaders";
import { FRAGMENT_SRC, FRONT_LINES, GLINT, NOISE_LINES, NORMAL, RADIAL_D, RIM, VERTEX_SRC } from "./work-glass-shader";

describe("the opening's shader borrows home's, character for character", () => {
  it("has home's vertex shader", () => {
    expect(VERTEX_SRC).toBe(HOME_VERTEX);
  });
  it.each(NOISE_LINES.map((l) => [l.slice(0, 22), l]))("has home's noise: %s…", (_name, line) => {
    expect(HOME_FRAGMENT).toContain(line);
    expect(FRAGMENT_SRC).toContain(line);
  });
  it("has the three noise functions, hash, value noise and fbm, in home's order", () => {
    expect(NOISE_LINES).toHaveLength(3);
    const at = NOISE_LINES.map((l) => HOME_FRAGMENT.indexOf(l));
    expect(at).toEqual([...at].sort((a, b) => a - b));
    expect(at.every((i) => i >= 0)).toBe(true);
  });
  it.each(FRONT_LINES.map((l) => [l.slice(0, 28), l]))("has home's front: %s…", (_name, line) => {
    expect(HOME_FRAGMENT).toContain(line);
    expect(FRAGMENT_SRC).toContain(line);
  });
  it("has home's radial distance (the mode that is `uMode<.5`), in a line of its own", () => {
    expect(HOME_FRAGMENT).toContain(`float d=uMode<.5?${RADIAL_D}:`);
    expect(FRAGMENT_SRC).toContain(`float d=${RADIAL_D};`);
  });
  it("has home's glint and warm rim, at home's strength", () => {
    for (const piece of [NORMAL, GLINT, RIM]) {
      expect(HOME_FRAGMENT).toContain(piece);
      expect(FRAGMENT_SRC).toContain(piece);
    }
    expect(HOME_FRAGMENT).toContain(`col+=${GLINT};`);
    expect(HOME_FRAGMENT).toContain(`col+=${RIM};`);
  });
  it("has the six constants of the front, in the work shader and in home's: -.25 to 1.32, .07, .34, 2.4 and .06", () => {
    const constants = ["mix(-.25,1.32,uP)", "w=.07", "*.34;", "pa*2.4+uT*.06"];
    for (const c of constants) {
      expect(HOME_FRAGMENT, c).toContain(c);
      expect(FRAGMENT_SRC, c).toContain(c);
    }
  });
  it("moves the front on the same clock: the noise is offset by uT, which the opening sets to the frame time in seconds, as home does", () => {
    expect(FRAGMENT_SRC).toContain("uT*.06");
    expect(FRAGMENT_SRC).toContain("uT*.07,-uT*.04");
  });
});

describe("the opening's shader is for a transparent overlay", () => {
  it("samples no texture: the page behind is live DOM, so the edge does not bend it", () => {
    expect(FRAGMENT_SRC).not.toMatch(/texture2D|sampler2D|uA|uB/);
  });
  it("has no dot screen and no grain: the black is flat, the cover's ground (tokens.css --ground)", () => {
    expect(FRAGMENT_SRC).not.toContain("finish");
    expect(FRAGMENT_SRC).not.toContain("gl_FragCoord");
    expect(FRAGMENT_SRC).toContain(glslVec3(GROUND));
    expect(glslVec3(GROUND)).toBe("vec3(.055,.055,.051)");
  });
  it("writes premultiplied colour: the ground at the coverage outside the front, the light as a layer of its own, never brighter than its alpha", () => {
    expect(FRAGMENT_SRC).toContain("float a=1.-mB;");
    expect(FRAGMENT_SRC).toContain("float la=min(max(L.r,max(L.g,L.b)),1.);");
    expect(FRAGMENT_SRC).toContain(`gl_FragColor=vec4(L+(1.-la)*${glslVec3(GROUND)}*a,la+(1.-la)*a);`);
    // the same arithmetic for any light and coverage: every channel stays at or under the alpha
    for (const la of [0, 0.045, 0.3, 0.55, 1]) {
      for (const a of [0, 0.4, 1]) {
        const alpha = la + (1 - la) * a;
        for (const ground of [0.055, 0.051]) expect(la + (1 - la) * ground * a).toBeLessThanOrEqual(alpha + 1e-12);
      }
    }
  });
  it("is black everywhere at the start and clear everywhere at the end: the front starts and ends beyond the screen's noise-wobbled range", () => {
    // d runs from -.17 (the centre, noise at its lowest) to 1.17 (a corner, at its highest): the front at 0 is at -.25 with half a width of .07, and at 1 at 1.32
    const wobble = 0.34 / 2;
    const half = 0.07;
    expect(-0.25 + half).toBeLessThan(0 - wobble);
    expect(1.32 - half).toBeGreaterThan(1 + wobble);
  });
  it("is a whole program: balanced, with a main, a precision and the uniforms it uses", () => {
    const count = (c: string) => FRAGMENT_SRC.split(c).length - 1;
    expect(count("{")).toBe(count("}"));
    expect(count("(")).toBe(count(")"));
    expect(FRAGMENT_SRC).toMatch(/^precision highp float;varying vec2 v;/);
    expect(FRAGMENT_SRC).toContain("void main(){");
    expect(FRAGMENT_SRC).toContain("uniform vec2 uRes;uniform float uP,uT;");
    expect(FRAGMENT_SRC.trimEnd().endsWith("}")).toBe(true);
  });
});
