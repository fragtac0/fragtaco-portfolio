/**
 * The brain's drawing: the outline of the cerebrum, the cerebellum, the stem, the two sulci and the folds, as SVG path data in a
 * 1000 by 780 space (the mockup's), and what the particles need of it: each stroke's length, a point at a distance along it, and
 * whether a point is inside the outline. Pure: the paths are measured here (flattened cubics), never through the DOM.
 */

/** The drawing's space. The brain's box has this aspect ratio. */
export const BRAIN_W = 1000;
export const BRAIN_H = 780;

export type Point = { x: number; y: number };

/** One stroke of the drawing: its path, its weight (how many particles it gets, by length times weight) and how far it wanders sideways. */
export type StrokeDef = { d: string; w: number; wig: number };

const OUTLINE = [
  "M 80 400 C 58 330 90 230 170 160 C 250 90 380 48 500 46 C 640 44 780 78 860 158 C 940 238 962 340 932 420 C 916 464 880 490 840 496 C 760 506 650 516 590 530 C 520 560 400 578 330 562 C 280 550 245 532 240 506 C 238 486 252 472 268 462 C 232 466 150 462 120 442 C 100 432 85 418 80 400 Z",
];
const CEREBELLUM = [
  "M 662 512 C 645 585 705 646 792 642 C 858 638 892 586 880 512",
  "M 672 548 C 725 566 820 566 874 544",
  "M 666 570 C 725 592 832 592 878 568",
  "M 672 592 C 728 614 828 614 868 590",
  "M 690 612 C 742 632 822 632 856 612",
  "M 716 630 C 752 640 800 640 832 630",
];
const STEM = ["M 566 532 C 580 600 592 670 598 738 C 608 746 620 742 628 732 C 632 660 630 590 626 524"];
const SULCUS = [
  "M 268 462 C 330 408 420 386 505 356 C 590 328 650 296 722 246 C 735 238 748 228 760 214",
  "M 640 306 C 676 300 710 318 744 346 C 770 366 786 372 800 384",
];
const FOLDS = [
  "M 566 56 C 536 108 592 146 546 198 C 504 244 524 290 472 340",
  "M 498 52 C 468 108 524 148 474 204 C 432 250 448 292 410 346",
  "M 634 62 C 606 118 664 160 614 214 C 578 254 596 296 550 334",
  "M 112 338 C 108 244 200 152 330 112 C 400 92 460 84 520 86",
  "M 160 384 C 146 296 232 204 330 172 C 392 152 450 150 500 160",
  "M 122 418 C 142 384 204 364 252 354 C 300 346 346 364 404 352",
  "M 186 452 C 226 420 262 402 306 414 C 346 424 384 408 424 412",
  "M 296 500 C 384 472 480 462 560 474 C 640 482 724 474 806 452",
  "M 336 544 C 406 526 484 520 566 500 C 640 484 700 490 770 476",
  "M 700 98 C 802 138 868 218 886 306 C 892 346 884 372 872 392",
  "M 650 162 C 742 192 804 262 826 346 C 832 372 826 392 812 412",
  "M 700 300 C 760 330 812 350 850 410 C 866 436 850 452 820 460",
  "M 590 168 C 612 196 648 196 668 168 C 684 148 706 150 722 166",
  "M 250 250 C 300 232 330 252 372 244 C 410 236 430 214 470 220",
  "M 300 300 C 340 286 372 306 410 296",
  "M 590 232 C 570 262 600 286 580 316",
  "M 760 420 C 730 396 702 404 676 384 C 650 366 628 372 600 392 C 570 410 540 404 510 420",
];

/** Every stroke, in the order the particles are shared out: the outline, the cerebellum (its first line heavier), the stem, the sulci, the folds. */
export const STROKES: readonly StrokeDef[] = [
  ...OUTLINE.map((d) => ({ d, w: 3.6, wig: 0 })),
  ...CEREBELLUM.map((d, i) => ({ d, w: i ? 0.9 : 1.8, wig: 0 })),
  ...STEM.map((d) => ({ d, w: 2.2, wig: 0 })),
  ...SULCUS.map((d, i) => ({ d, w: i ? 1.6 : 3.2, wig: 3 })),
  ...FOLDS.map((d) => ({ d, w: 1.3, wig: 6 })),
];

/** The cerebrum's outline: what the soft fill sits inside and what a wave may start near. */
export const OUTLINE_PATH = OUTLINE[0];

/** Straight pieces per cubic: fine enough that a length or an inside test is off by less than a pixel at the drawing's size. */
const STEPS = 48;

const tokens = (d: string): string[] => d.match(/[MCZ]|-?\d*\.?\d+/g) ?? [];

/** A path of `M`, `C` and `Z` (absolute) as polylines, one per sub-path, the cubics flattened. */
export function flatten(d: string): Point[][] {
  const t = tokens(d);
  const out: Point[][] = [];
  let line: Point[] = [];
  let at: Point = { x: 0, y: 0 };
  let i = 0;
  while (i < t.length) {
    const c = t[i++];
    if (c === "M") {
      if (line.length > 1) out.push(line);
      at = { x: Number(t[i++]), y: Number(t[i++]) };
      line = [at];
    } else if (c === "C") {
      while (i < t.length && !/^[MCZ]$/.test(t[i])) {
        const p1 = { x: Number(t[i++]), y: Number(t[i++]) };
        const p2 = { x: Number(t[i++]), y: Number(t[i++]) };
        const p3 = { x: Number(t[i++]), y: Number(t[i++]) };
        for (let k = 1; k <= STEPS; k++) {
          const u = k / STEPS;
          const v = 1 - u;
          line.push({
            x: v * v * v * at.x + 3 * v * v * u * p1.x + 3 * v * u * u * p2.x + u * u * u * p3.x,
            y: v * v * v * at.y + 3 * v * v * u * p1.y + 3 * v * u * u * p2.y + u * u * u * p3.y,
          });
        }
        at = p3;
      }
    } else if (c === "Z" && line.length > 0) {
      line.push(line[0]);
      at = line[0];
    }
  }
  if (line.length > 1) out.push(line);
  return out;
}

export type Measured = {
  /** The path's whole length. */
  length: number;
  /** The point `s` along the path (clamped to its ends). */
  at(s: number): Point;
};

/** A stroke measured: its length, and a point at a distance along it (the browser's getPointAtLength, without the browser). */
export function measure(d: string): Measured {
  const pts = flatten(d).flat();
  const cum: number[] = [0];
  for (let i = 1; i < pts.length; i++) {
    cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  }
  const length = cum[cum.length - 1] ?? 0;
  return {
    length,
    at(s) {
      if (pts.length === 0) return { x: 0, y: 0 };
      if (s <= 0) return pts[0];
      if (s >= length) return pts[pts.length - 1];
      let lo = 0;
      let hi = cum.length - 1;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (cum[mid] <= s) lo = mid;
        else hi = mid;
      }
      const span = cum[hi] - cum[lo] || 1;
      const k = (s - cum[lo]) / span;
      return { x: pts[lo].x + (pts[hi].x - pts[lo].x) * k, y: pts[lo].y + (pts[hi].y - pts[lo].y) * k };
    },
  };
}

/** The outline as a closed polygon, made once: what `insideOutline` and `nearOutline` read. */
const POLYGON: Point[] = flatten(OUTLINE_PATH)[0];

/** Whether (x, y), in the drawing's space, is inside the cerebrum's outline (even-odd). */
export function insideOutline(x: number, y: number): boolean {
  let inside = false;
  for (let i = 0, j = POLYGON.length - 1; i < POLYGON.length; j = i++) {
    const a = POLYGON[i];
    const b = POLYGON[j];
    if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

/** The distance from (x, y) to the outline's line, in the drawing's space. */
export function distanceToOutline(x: number, y: number): number {
  let best = Infinity;
  for (let i = 1; i < POLYGON.length; i++) {
    const a = POLYGON[i - 1];
    const b = POLYGON[i];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len2 = dx * dx + dy * dy;
    const k = len2 === 0 ? 0 : Math.min(1, Math.max(0, ((x - a.x) * dx + (y - a.y) * dy) / len2));
    best = Math.min(best, Math.hypot(x - (a.x + dx * k), y - (a.y + dy * k)));
  }
  return best;
}
