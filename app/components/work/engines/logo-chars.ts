/**
 * The FragTaco logo drawn in characters: sampling a picture's alpha into per-cell coverage, and turning
 * coverage into a character from a ramp. Pure arithmetic: the caller rasterises the logo and draws.
 */

/** The characters from nothing to the heaviest mark. */
export const RAMP = " .:-=+*#%@";

/** Coverage below this is left blank. */
const FLOOR = 0.06;
/** The reveal climbs the ramp in this many steps. */
const CLIMB_STEPS = 6;

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

/** The ramp position (0 to 9) a coverage settles at; 0 means blank. */
function settledIndex(coverage: number): number {
  const v = clamp01(coverage);
  if (v < FLOOR) return 0;
  return Math.max(1, Math.round(v * (RAMP.length - 1)));
}

/** The character for a cell covered `c` (0 to 1): blank when almost empty, heavier as it fills. */
export function coverageToChar(c: number): string {
  return RAMP.charAt(settledIndex(c));
}

/**
 * The average alpha (0 to 1) of the pixels under each of `cols` by `rows` cells, row by row. `alpha` is one
 * byte per pixel, or RGBA bytes (length of four per pixel), in which case the fourth byte of each is used.
 * A thin stroke whose average falls between 0.03 and 0.3 is lifted to half its brightest pixel so it does not vanish.
 */
export function sampleCoverage(
  alpha: Uint8ClampedArray,
  width: number,
  height: number,
  cols: number,
  rows: number,
): Float32Array {
  const out = new Float32Array(Math.max(0, cols) * Math.max(0, rows));
  if (!out.length || width <= 0 || height <= 0) return out;
  const rgba = alpha.length >= width * height * 4;
  const stride = rgba ? 4 : 1;
  const offset = rgba ? 3 : 0;
  for (let j = 0; j < rows; j++) {
    const y0 = Math.min(height - 1, Math.floor((j * height) / rows));
    const y1 = Math.max(y0 + 1, Math.min(height, Math.floor(((j + 1) * height) / rows)));
    for (let i = 0; i < cols; i++) {
      const x0 = Math.min(width - 1, Math.floor((i * width) / cols));
      const x1 = Math.max(x0 + 1, Math.min(width, Math.floor(((i + 1) * width) / cols)));
      let sum = 0;
      let max = 0;
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const a = alpha[(y * width + x) * stride + offset];
          sum += a;
          if (a > max) max = a;
        }
      }
      const avg = sum / (255 * (x1 - x0) * (y1 - y0));
      out[j * cols + i] = avg >= 0.03 && avg <= 0.3 ? Math.max(avg, (max / 255) * 0.5) : avg;
    }
  }
  return out;
}

/**
 * The character a cell shows when `progress` (0 to 1) of its reveal climb is done: blank at 0, the
 * ramp's steps in between, the settled character at 1. An empty cell stays blank throughout.
 */
export function charAt(coverage: number, progress: number): string {
  const own = settledIndex(coverage);
  if (!own) return " ";
  const step = Math.floor(clamp01(progress) * CLIMB_STEPS);
  const idx = Math.round((own * step) / CLIMB_STEPS);
  return idx < 1 ? " " : RAMP.charAt(idx);
}

/** How opaque to draw a cell's character (0 to 1); 0 when blank. `floor` lifts faint cells, as the mockup does on the logo's left. */
export function alphaFor(coverage: number, floor = 0): number {
  const v = clamp01(coverage);
  if (v < FLOOR) return 0;
  const a = v > 0.5 ? 0.95 : 0.45 + ((v - FLOOR) / 0.44) * 0.5;
  return Math.max(a, floor);
}
