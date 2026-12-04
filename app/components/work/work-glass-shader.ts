/**
 * The shader of the work page's opening: home's liquid-glass front, drawn as a black cover with a hole in it that grows from the centre,
 * on a transparent canvas over the live page (see work-glass.ts). It is the radial mode of the home painting's shader
 * (home/hero/paint-shaders.ts, `uMode<.5`) with the same front, the same noise-wobbled edge, the same time-driven motion, the same
 * glint and the same warm rim. What it leaves out is everything that needs a picture: the page behind the edge is live DOM, so the edge
 * cannot bend what is behind it (no refraction), and there is no texture to sample, no dot screen and no grain: the black is flat, the
 * ground of the cover, so that the cover's own background can give way to the canvas's first frame without a visible change.
 *
 * Every piece of the front's maths is a string below that is copied from home's shader character for character, and
 * work-glass-shader.test.ts checks that each one is in home's source, so the two cannot drift.
 */

import { GROUND, glslVec3 } from "../../styles/tokens";
import { VERTEX_SRC } from "../home/hero/paint-shaders";

export { VERTEX_SRC };

/** Home's noise, line for line: a hash, a smooth value noise and three octaves of it. */
export const NOISE_LINES = [
  "float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}",
  "float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}",
  "float fbm(vec2 p){return n(p)*.55+n(p*2.03+7.1)*.3+n(p*4.07-3.7)*.15;}",
] as const;

/** The radial distance from the centre, 0 there and 1 at a corner (home's, for `uMode<.5`). */
export const RADIAL_D = "length(pa)/(.5*length(vec2(ca,1.)))";

/** The front's lines in home's shader, in order, with the pieces that are the front's constants: the wobble (2.4, .06, .34), the front's travel (-.25 to 1.32) and half its width (.07). */
export const FRONT_LINES = [
  "float ca=uRes.x/uRes.y;vec2 pa=(uv-.5)*vec2(ca,1.);",
  "d+=(fbm(pa*2.4+uT*.06)-.5)*.34;",
  "float f=mix(-.25,1.32,uP),w=.07;",
  "float mB=1.-smoothstep(f-w,f+w,d);",
  "float band=1.-abs(mB*2.-1.);",
  "float wake=smoothstep(f-.55,f,d)*mB;",
  "float s=(band+wake*.6+.1*sin(3.14159*uP))*(1.-smoothstep(.8,1.,uP));",
  "vec2 q=pa*3.1+vec2(uT*.07,-uT*.04);",
  "float e=.02,c=fbm(q);",
  "vec2 nrm=vec2(fbm(q+vec2(e,0.))-c,fbm(q+vec2(0.,e))-c)/e;",
] as const;

/** The light at the edge, as home adds it to the picture: the glint (a specular term on the noise's normal) and the warm rim. */
export const NORMAL = "vec3 N=normalize(vec3(-nrm*s*1.3,1.));";
export const GLINT = "pow(max(dot(N,normalize(vec3(-.4,.5,1.))),0.),70.)*s*.55*vec3(1.,.97,.9)";
export const RIM = "band*.045*vec3(1.,.62,.38)";

/**
 * The cover's ground (tokens.css `--ground`): what the cover's CSS background is, so the canvas's black and the CSS black are the same
 * colour and the one can give way to the other unseen.
 */
const GROUND_VEC3 = glslVec3(GROUND);

/**
 * The fragment shader. Premultiplied alpha is what the canvas is given (work-glass.ts asks for `premultipliedAlpha: true`), and this
 * writes premultiplied colour: the black is the ground at the coverage `1-mB` (1 outside the front, 0 inside it, soft across the band),
 * and the light is laid over it as a layer of its own whose coverage is its own strength, `la`. A premultiplied colour must never be
 * brighter than its alpha (browsers disagree about what that means), and this keeps to it: the light's channels are at most `la`, and
 * the black below it shows through by `1-la`.
 * Home adds the light to the picture instead of laying it over it. On the ground that is the same to within the ground's own
 * brightness, which is about 5%, and on the live page behind the hole the light takes at most its own strength from what lies under it.
 * The light's size is home's (the glint's .55 and the rim's .045), unscaled.
 */
export const FRAGMENT_SRC = `precision highp float;varying vec2 v;
uniform vec2 uRes;uniform float uP,uT;
${NOISE_LINES.join("\n")}
void main(){
vec2 uv=vec2(v.x,1.-v.y);
${FRONT_LINES[0]}
float d=${RADIAL_D};
${FRONT_LINES.slice(1).join("\n")}
${NORMAL}
vec3 L=${GLINT}+${RIM};
float la=min(max(L.r,max(L.g,L.b)),1.);
float a=1.-mB;
gl_FragColor=vec4(L+(1.-la)*${GROUND_VEC3}*a,la+(1.-la)*a);
}`;
