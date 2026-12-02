/**
 * What the brain loop is made of: its length, its frame rate, the size of a frame and the commands that encode it. Pure, so the numbers
 * and the ffmpeg arguments are tested without ffmpeg.
 */

export const LOOP_SECONDS = 8;
export const FPS = 24;
export const FRAMES = LOOP_SECONDS * FPS;

/** The brain's box at its largest (CSS pixels) and the room round it: what the page shows at 1440 wide and over (brain.css `--brain-w` maximum). */
export const BOX_W = 560;
export const BOX_H = (BOX_W * 780) / 1000;
export const PAD = 24;
/** The frame is this many device pixels per CSS pixel at its biggest, and at most this wide. */
export const DPR = 2;
export const MAX_WIDTH = 1220;

export type FrameSize = {
  /** The frame in device pixels (both even, as H.264 needs) and in CSS pixels. */
  width: number;
  height: number;
  cssWidth: number;
  cssHeight: number;
  /** Device pixels per CSS pixel actually used (`DPR`, lowered when the width would pass `MAX_WIDTH` or `scale` asks for less). */
  dpr: number;
  /** Room round the brain, per side, in CSS pixels. */
  padX: number;
  padY: number;
};

const even = (n: number) => Math.ceil(n / 2) * 2;

/** The frame size: twice the largest displayed size of the brain's box with its padding, capped at `MAX_WIDTH` wide; `scale` lowers it further (0 to 1). */
export function frameSize(scale = 1): FrameSize {
  const cssWidth = BOX_W + 2 * PAD;
  const cssHeight = BOX_H + 2 * PAD;
  const dpr = Math.min(DPR * scale, MAX_WIDTH / cssWidth);
  const width = even(cssWidth * dpr);
  const height = even(cssHeight * dpr);
  // the padding is what is left after the brain's own box, so the brain stays centred when the height is rounded up
  return { width, height, cssWidth, cssHeight, dpr: width / cssWidth, padX: PAD, padY: (height / (width / cssWidth) - BOX_H) / 2 };
}

/** The position in the loop of frame `i`: 0 for the first, never 1 (frame `FRAMES` would be frame 0 again). */
export const uOf = (i: number): number => i / FRAMES;

export type Encoding = { file: string; args: string[] };

/** Colour handling shared by both: RGB in, limited-range BT.709 YUV 4:2:0 out, tagged so a browser decodes it the way it was made. */
const COLOUR = ["-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv"];

/** The ffmpeg arguments that read raw RGB frames on stdin and write `file`. */
export function encodeArgs(kind: "mp4" | "webm", file: string, size: { width: number; height: number }, quality: { crf: number; kbps: number }): string[] {
  const input = ["-y", "-hide_banner", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", `${size.width}x${size.height}`, "-framerate", String(FPS), "-i", "-"];
  if (kind === "mp4") {
    return [...input, ...COLOUR, "-c:v", "libx264", "-preset", "slow", "-profile:v", "high", "-crf", String(quality.crf), "-g", String(FPS * 2), "-an", "-movflags", "+faststart", file];
  }
  return [...input, ...COLOUR, "-c:v", "libvpx-vp9", "-b:v", `${quality.kbps}k`, "-row-mt", "1", "-deadline", "good", "-cpu-used", "1", "-g", String(FPS * 4), "-an", file];
}

/** The most each file may weigh, in bytes. */
export const BUDGET = { mp4: 1_600_000, webm: 1_200_000 } as const;

export type Options = { scale: number; crfMp4: number; kbpsWebm: number; out: string };

/** The defaults the committed files were made with. */
export const DEFAULTS: Options = { scale: 1, crfMp4: 38, kbpsWebm: 450, out: "public/brain" };

/** Reads `--scale 0.9 --crf-mp4 38 --kbps-webm 450 --out dir`; anything else is an error naming it. */
export function parseOptions(argv: readonly string[]): Options {
  const o = { ...DEFAULTS };
  for (let i = 0; i < argv.length; i += 2) {
    const flag = argv[i];
    const value = argv[i + 1];
    if (value === undefined) throw new Error(`${flag} needs a value`);
    if (flag === "--out") o.out = value;
    else if (flag === "--scale" || flag === "--crf-mp4" || flag === "--kbps-webm") {
      const n = Number(value);
      if (!Number.isFinite(n) || n <= 0) throw new Error(`${flag} needs a positive number, got ${value}`);
      if (flag === "--scale") {
        if (n > 1) throw new Error("--scale is at most 1 (the frame is never made larger than twice the displayed size)");
        o.scale = n;
      } else if (flag === "--crf-mp4") o.crfMp4 = n;
      else o.kbpsWebm = n;
    } else throw new Error(`Unknown option ${flag}`);
  }
  return o;
}
