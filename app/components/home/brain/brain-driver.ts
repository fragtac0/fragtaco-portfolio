import { REST_T, paintBrain } from "./brain-paint";
import { BRAIN_SEED, buildParticles, placeParticles, type Particles, type Placed } from "./brain-particles";
import { brainPlan, canSpawnAt, onBrain, type BrainPlan } from "./brain-plan";
import { createWaves } from "./brain-waves";
import { seededRandom } from "./seeded";

/**
 * Draws the brain on its canvas. Nothing is drawn unless something changed: one still frame when the section first comes near the
 * screen (and again after a resize), and a frame loop (at most 30 a second) only while a wave is alive, which the pointer starts where
 * it passes over the brain. The loop stops, and the still picture is left, when the last wave has gone, while the section is off screen
 * (80 px margin), while the tab is hidden, while a page change runs and while a layer covers the page. Reduced motion draws the still
 * frame and no waves. Without a 2D context the driver does nothing and the section is whole without the picture. The shape, the
 * particles, the waves and the pixels are the pure modules beside it; this file only holds them to the canvas and the clock.
 */

/** At most this many frames a second while a wave is alive. */
const FRAME_MS = 33;
/** The pointer is looked at no more often than this (seconds). */
const HEAR_S = 0.04;
/** After a resize, wait this long (milliseconds) before drawing the brain again for its new size. */
const RESIZE_WAIT_MS = 100;
/** The section counts as near the screen this far outside it. */
const NEAR_MARGIN = "80px";
/** The seed of the waves' sizes and lengths: the same waves for the same pointer. */
const WAVE_SEED = 29;

/** What stops the brain: all four must be true for it to draw. */
export type BrainGate = { visible: boolean; tab: boolean; settled: boolean; covered: boolean };

export type BrainDriver = {
  /** Sets some of the gate's parts; the driver draws or stops as the new gate allows. */
  setGate(part: Partial<BrainGate>): void;
  dispose(): void;
};

const now = () => performance.now() / 1000;

/** Returns null when the canvas has no 2D context (the section is then whole without the picture). */
export function createBrainDriver(canvas: HTMLCanvasElement, host: HTMLElement, reduced: boolean): BrainDriver | null {
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const g = ctx;

  const gate: BrainGate = { visible: false, tab: !document.hidden, settled: true, covered: false };
  let plan: BrainPlan | null = null;
  let particles: Particles | null = null;
  let placed: Placed | null = null;
  let image: ImageData | null = null;
  let pixels: Uint32Array | null = null;
  let signature = "";
  /** The picture on the canvas is not the one for the current size, or not drawn at all yet. */
  let stale = true;
  let raf = 0;
  let last = 0;
  let lastHeard = -Infinity;
  let resizeTimer = 0;
  let disposed = false;

  const waves = createWaves(seededRandom(WAVE_SEED), (x, y) => (plan ? canSpawnAt(plan, x, y) : false));
  const allowed = () => gate.visible && gate.tab && gate.settled && !gate.covered && !disposed;

  /** Sizes the canvas, builds the particles if the line count changed and places them for the brain's box; false while it has no width. */
  function place(): boolean {
    const next = brainPlan(host.getBoundingClientRect().width, window.innerWidth, window.devicePixelRatio);
    if (!next) return false;
    plan = next;
    if (!particles || particles.lines !== next.lines) particles = buildParticles(seededRandom(BRAIN_SEED), next.lines);
    canvas.width = next.width;
    canvas.height = next.height;
    image = g.createImageData(next.width, next.height);
    pixels = new Uint32Array(image.data.buffer);
    placed = placeParticles(particles, next.scale, next.pad, next.dpr);
    signature = `${next.width}x${next.height}@${next.lines}`;
    waves.clear();
    stale = true;
    return true;
  }

  function paint(t: number) {
    if (!plan || !particles || !placed || !image || !pixels) return;
    waves.step(t, plan.k);
    paintBrain(pixels, { width: plan.width, height: plan.height, dpr: plan.dpr, k: plan.k }, particles, placed, waves.field, REST_T);
    g.putImageData(image, 0, 0);
    stale = false;
  }

  function loop(ts: number) {
    raf = 0;
    if (!allowed()) return;
    const t = now();
    const alive = waves.alive(t);
    // the last frame, with no wave left, is the still picture: drawn at once, however soon after the one before
    if (ts - last >= FRAME_MS || !alive) {
      last = ts;
      paint(t);
    }
    if (alive) raf = requestAnimationFrame(loop);
  }

  /** What the gate now allows: a still picture if there is none for this size, the loop if a wave is alive, nothing otherwise. */
  function apply() {
    if (!allowed()) {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      return;
    }
    if (!plan || !particles) {
      if (!place()) return;
    }
    if (stale) paint(now());
    if (!reduced && !raf && waves.alive(now())) raf = requestAnimationFrame(loop);
  }

  function hear(e: PointerEvent) {
    if (reduced || !allowed() || !plan) return;
    const t = now();
    if (t - lastHeard < HEAR_S) return;
    lastHeard = t;
    const r = canvas.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    if (!onBrain(plan, x, y)) return;
    if (waves.spawn(x, y, t) && !raf) raf = requestAnimationFrame(loop);
  }

  function resized() {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      if (disposed) return;
      // not placed yet (off screen, or it had no width): it is placed, at its size now, when it may draw
      if (!plan) return apply();
      const next = brainPlan(host.getBoundingClientRect().width, window.innerWidth, window.devicePixelRatio);
      if (next && `${next.width}x${next.height}@${next.lines}` === signature) return;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      plan = null; // the next `apply` places the brain again, as soon as it may draw
      stale = true;
      waves.clear();
      apply();
    }, RESIZE_WAIT_MS);
  }

  const onVisibility = () => driver.setGate({ tab: !document.hidden });
  const io =
    typeof IntersectionObserver === "undefined"
      ? null
      : new IntersectionObserver((entries) => driver.setGate({ visible: entries[entries.length - 1]?.isIntersecting ?? false }), {
          rootMargin: NEAR_MARGIN,
        });
  const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(resized);

  const driver: BrainDriver = {
    setGate(part) {
      Object.assign(gate, part);
      apply();
    },
    dispose() {
      disposed = true;
      window.clearTimeout(resizeTimer);
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      io?.disconnect();
      ro?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("resize", resized);
      host.removeEventListener("pointermove", hear);
      host.removeEventListener("pointerdown", hear);
    },
  };

  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("resize", resized);
  if (!reduced) {
    host.addEventListener("pointermove", hear, { passive: true });
    host.addEventListener("pointerdown", hear, { passive: true });
  }
  ro?.observe(host);
  if (io) io.observe(host);
  else gate.visible = true; // no observer: the picture is drawn once, now
  apply();
  return driver;
}
