/**
 * The work page's opening, in the browser: a transparent WebGL canvas inside the cover that draws the black with a hole in it, growing
 * from the centre with home's liquid-glass edge (the shader, work-glass-shader.ts). Framework free: the only DOM it touches is the cover
 * it is given and the canvas it makes.
 *
 * The canvas is made, and its shader compiled and first frame drawn, as soon as the loader is joined (during the name), so that it is ready at
 * the cue. That first frame is the whole canvas in the cover's own black, so the canvas lies invisibly over the cover until the cue. At the
 * cue `start` makes the cover's own background transparent (the class `opening`), in the same frame as the first frame of the opening, and from
 * then on the canvas is the black. It is a premultiplied canvas (see the shader).
 *
 * It returns null where WebGL is not to be had or the shader does not build. Where the first frame could not be drawn (the context was lost on
 * the way in, or the canvas has no size) it returns a canvas that is not `ready` and never will be. Either way the loader ends in the plain
 * fade. It never throws.
 */

import type { Glass } from "./work-loader-run";
import { glassProgress, glassSize } from "./work-glass-math";
import { FRAGMENT_SRC, VERTEX_SRC } from "./work-glass-shader";

/** The cover's class that gives its own background up to the canvas (work-loader.css). */
export const OPENING_CLASS = "opening";

export function createGlass(cover: HTMLElement): Glass | null {
  const canvas = document.createElement("canvas");
  canvas.className = "glass";
  canvas.setAttribute("aria-hidden", "true");
  const attrs: WebGLContextAttributes = {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    preserveDrawingBuffer: false,
  };
  let glOrNull: WebGLRenderingContext | null = null;
  try {
    glOrNull = canvas.getContext("webgl2", attrs) ?? canvas.getContext("webgl", attrs);
  } catch {
    glOrNull = null;
  }
  if (!glOrNull) return null;
  const gl: WebGLRenderingContext = glOrNull;
  const giveBack = () => {
    try {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {
      /* the canvas is thrown away either way */
    }
  };

  const compile = (type: number, src: string): WebGLShader | null => {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.error(gl.getShaderInfoLog(shader));
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  };
  const vsh = compile(gl.VERTEX_SHADER, VERTEX_SRC);
  const fsh = compile(gl.FRAGMENT_SHADER, FRAGMENT_SRC);
  const program = gl.createProgram();
  const buffer = gl.createBuffer();
  const free = () => {
    if (program) gl.deleteProgram(program);
    if (vsh) gl.deleteShader(vsh);
    if (fsh) gl.deleteShader(fsh);
    if (buffer) gl.deleteBuffer(buffer);
  };
  if (!vsh || !fsh || !program || !buffer) {
    free();
    giveBack();
    return null;
  }
  gl.attachShader(program, vsh);
  gl.attachShader(program, fsh);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error(gl.getProgramInfoLog(program));
    free();
    giveBack();
    return null;
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const uRes = gl.getUniformLocation(program, "uRes");
  const uP = gl.getUniformLocation(program, "uP");
  const uT = gl.getUniformLocation(program, "uT");

  let lost = false;
  let disposed = false;
  let drawn = false;
  /** The opening has drawn its first frame (and given the cover's black up): false in a hidden tab, where no frame is ever run. */
  let showing = false;
  let frame = 0;
  const onLost = (event: Event) => {
    event.preventDefault(); // it is not restored: the loader falls back to the plain fade, or ends if the opening is under way
    lost = true;
  };
  canvas.addEventListener("webglcontextlost", onLost);
  // first in the cover, so the name and the logo (later in it) lie over it
  cover.insertBefore(canvas, cover.firstChild);

  /** Draws the front at progress `p` and time `now`, at the viewport's size. Returns false when nothing could be drawn (no size, or the context is gone). */
  const draw = (p: number, now: number): boolean => {
    if (disposed || lost || gl.isContextLost()) return false;
    const size = glassSize(canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight, window.devicePixelRatio);
    if (size.width === 0) return false;
    if (canvas.width !== size.width || canvas.height !== size.height) {
      canvas.width = size.width;
      canvas.height = size.height;
    }
    gl.viewport(0, 0, size.width, size.height);
    gl.uniform2f(uRes, size.width, size.height);
    gl.uniform1f(uP, p);
    gl.uniform1f(uT, now / 1000);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    return true;
  };

  drawn = draw(0, performance.now());

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    canvas.removeEventListener("webglcontextlost", onLost);
    free();
    giveBack();
    canvas.remove();
  };

  return {
    ready: () => drawn && !lost && !disposed && !gl.isContextLost(),
    lost: () => lost || (!disposed && gl.isContextLost()),
    drew: () => showing,
    start(ms, onEnd) {
      if (disposed) return;
      const t0 = performance.now();
      const step = (now: number) => {
        frame = 0;
        if (disposed) return;
        const p = glassProgress(now, t0, ms);
        if (!draw(p, now)) {
          // lost on the way: a blank canvas would show the page whole, so the loader ends here (the cover fades out, with what is left of the logo)
          onEnd(false);
          return;
        }
        if (!showing) {
          // the same frame as the first one drawn: the black is the canvas's from here
          cover.classList.add(OPENING_CLASS);
          showing = true;
        }
        if (p >= 1) {
          onEnd(true);
          return;
        }
        frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    },
    dispose,
  };
}
