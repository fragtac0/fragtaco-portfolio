/**
 * The decoding word on the work page's top line: the frames of a word turning into another, each letter
 * passing through a few random glyphs and settling from left to right. Pure: the caller owns the timer
 * and the random source.
 */

/** The glyphs a letter scrambles through. */
export const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&/<>*+=";

/** How long each frame is shown, in milliseconds. */
export const FRAME_MS = 40;

/** Frames over which the first and last letters start scrambling, as in the mockup. */
const SPAN = 12;

/** "an" before a vowel, otherwise "a". */
export function article(word: string): "a" | "an" {
  return /^[aeiou]/i.test(word) ? "an" : "a";
}

/**
 * The strings to show, one per FRAME_MS, to turn `from` into `to`; the last is exactly `to`. The length
 * changes by one character at most per frame, each position shows 2 to 4 random glyphs before it settles,
 * and positions settle left to right, so a settled front never changes again.
 */
export function decodeFrames(from: string, to: string, random: () => number): string[] {
  const m = Math.max(from.length, to.length);
  if (m === 0) return [to];
  const pick = (n: number): number => Math.min(n - 1, Math.floor(random() * n));

  // Per position: the frame it starts scrambling (s) and the frame it settles (e).
  const start: number[] = [];
  const end: number[] = [];
  let prevS = 0;
  let prevE = 0;
  for (let i = 0; i < m; i++) {
    const growing = i >= from.length; // a position the old word did not have appears one at a time
    const shrinking = i >= to.length; // a position the new word does not have vanishes one at a time
    const minE = prevE + (shrinking ? 1 : 0);
    // frames are numbered from 1, so a start of 1 shows all of a position's glyphs
    const s = Math.max(1 + Math.round((i * SPAN) / Math.max(1, m - 1)), growing ? prevS + 1 : 1, minE - 4);
    const lo = Math.max(2, minE - s);
    const k = lo + pick(5 - lo);
    start.push(s);
    end.push(s + k);
    prevS = s;
    prevE = s + k;
  }

  const frames: string[] = [];
  const last = end[m - 1];
  for (let t = 1; t <= last; t++) {
    let out = "";
    for (let i = 0; i < m; i++) {
      if (t < start[i]) {
        if (i < from.length) out += from.charAt(i);
      } else if (t < end[i]) {
        let g = pick(GLYPHS.length);
        // a glyph that already is the final letter would look settled, then scramble away
        if (i < to.length && GLYPHS.charAt(g) === to.charAt(i).toUpperCase()) g = (g + 1) % GLYPHS.length;
        out += GLYPHS.charAt(g);
      } else if (i < to.length) {
        out += to.charAt(i);
      }
    }
    frames.push(out);
  }
  return frames;
}
