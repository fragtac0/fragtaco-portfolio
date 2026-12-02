/**
 * Renders the home page's brain as a looping video, once, so the browser computes nothing (round 8, the brain section).
 *
 *   yarn make:brain [--scale 0.9] [--crf-mp4 38] [--kbps-webm 450] [--out public/brain]
 *
 * Draws every frame in Node with the pure modules beside it (the seeded particles, the shape, the periodic bubble field and the paint) into
 * raw RGB buffers, no canvas, and pipes them to ffmpeg for `brain-loop-<version>.mp4` (H.264) and `brain-loop-<version>.webm` (VP9); frame 0 becomes
 * `brain-poster-<version>.webp` with sharp. The files carry the version in their names (app/components/home/brain/brain-files.ts), because
 * /brain/ is cached for a week: BUMP `BRAIN_VERSION` THERE WHENEVER THE LOOP IS REGENERATED, delete the old files, and the page follows. Needs `ffmpeg` on the PATH, with libx264 and libvpx-vp9. Writes only into the output folder. The
 * committed files in public/brain/ are what this wrote.
 */
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { mkdirSync, statSync } from "node:fs";
import { once } from "node:events";
import path from "node:path";
import sharp from "sharp";
import { BRAIN_SEED, LINES, buildParticles, placeParticles } from "./brain-particles";
import { flatten, paintBrain } from "./brain-paint";
import { BUDGET, FRAMES, FPS, BOX_W, encodeArgs, frameSize, parseOptions, uOf } from "./loop-plan";
import { bubblesAt, defaultBubbles, emptyField } from "./bubbles";
import { BRAIN_FILES } from "../../app/components/home/brain/brain-files";
import { seededRandom } from "./seeded";

function needFfmpeg(): void {
  const probe = spawnSync("ffmpeg", ["-hide_banner", "-encoders"], { encoding: "utf8" });
  if (probe.error || probe.status !== 0) {
    console.error("make:brain needs ffmpeg on the PATH (with libx264 and libvpx-vp9). Install it (for example `brew install ffmpeg`) and run it again.");
    process.exit(1);
  }
  for (const encoder of ["libx264", "libvpx-vp9"]) {
    if (!probe.stdout.includes(encoder)) {
      console.error(`make:brain: this ffmpeg has no ${encoder} encoder. Install a build that has it (for example \`brew install ffmpeg\`).`);
      process.exit(1);
    }
  }
}

type Sink = { proc: ChildProcess; done: Promise<void>; file: string };

function startEncoder(kind: "mp4" | "webm", file: string, size: { width: number; height: number }, quality: { crf: number; kbps: number }): Sink {
  const proc = spawn("ffmpeg", encodeArgs(kind, file, size, quality), { stdio: ["pipe", "inherit", "inherit"] });
  const done = new Promise<void>((resolve, reject) => {
    proc.on("error", reject);
    proc.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg (${kind}) exited with ${code}`))));
  });
  // an encoder that dies early must not leave a write waiting for ever
  done.catch(() => undefined);
  return { proc, done, file };
}

async function main() {
  const options = parseOptions(process.argv.slice(2));
  needFfmpeg();
  const out = path.resolve(options.out);
  mkdirSync(out, { recursive: true });

  const size = frameSize(options.scale);
  const particles = buildParticles(seededRandom(BRAIN_SEED), LINES);
  const placed = placeParticles(particles, BOX_W / 1000, size.padX, size.padY, size.dpr);
  const bubbles = defaultBubbles();
  const field = emptyField(bubbles.length);
  const px = new Uint32Array(size.width * size.height);
  const rgb = new Uint8Array(size.width * size.height * 3);
  console.log(`brain loop: ${size.width} by ${size.height}, ${FRAMES} frames at ${FPS} a second, ${bubbles.length} bubbles`);

  const sinks = [
    startEncoder("mp4", path.join(out, BRAIN_FILES.mp4), size, { crf: options.crfMp4, kbps: options.kbpsWebm }),
    startEncoder("webm", path.join(out, BRAIN_FILES.webm), size, { crf: options.crfMp4, kbps: options.kbpsWebm }),
  ];
  let poster: Buffer | null = null;
  for (let i = 0; i < FRAMES; i++) {
    bubblesAt(bubbles, uOf(i), BOX_W / 1000, size.padX, size.padY, field);
    paintBrain(px, size, particles, placed, field, uOf(i));
    flatten(px, rgb);
    const frame = Buffer.from(rgb);
    if (i === 0) poster = frame;
    for (const s of sinks) if (!s.proc.stdin!.write(frame)) await once(s.proc.stdin!, "drain");
    if (i % 24 === 0) console.log(`  frame ${i} of ${FRAMES}`);
  }
  for (const s of sinks) s.proc.stdin!.end();
  await Promise.all(sinks.map((s) => s.done));

  await sharp(poster!, { raw: { width: size.width, height: size.height, channels: 3 } })
    .webp({ quality: 88, effort: 6 })
    .toFile(path.join(out, BRAIN_FILES.poster));

  let over = false;
  for (const [name, limit] of [[BRAIN_FILES.mp4, BUDGET.mp4], [BRAIN_FILES.webm, BUDGET.webm], [BRAIN_FILES.poster, Infinity]] as const) {
    const bytes = statSync(path.join(out, name)).size;
    const flag = bytes > limit ? "  OVER THE BUDGET" : "";
    if (bytes > limit) over = true;
    console.log(`${name}: ${(bytes / 1024).toFixed(0)} KB${flag}`);
  }
  if (over) {
    console.error("make:brain: a file is over its budget. Lower --scale first, then raise --crf-mp4 or lower --kbps-webm.");
    process.exit(2);
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
