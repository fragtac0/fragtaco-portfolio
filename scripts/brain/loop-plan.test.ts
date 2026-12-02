import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BRAIN_H as APP_H, BRAIN_W as APP_W } from "../../app/components/home/brain/brain-box";
import { BRAIN_H, BRAIN_W } from "./brain-shape";
import { BOX_H, BOX_W, BUDGET, DEFAULTS, FPS, FRAMES, LOOP_SECONDS, MAX_WIDTH, PAD, encodeArgs, frameSize, parseOptions, uOf } from "./loop-plan";

describe("the loop's numbers", () => {
  it("is 8 seconds at 24 frames a second", () => {
    expect(LOOP_SECONDS).toBe(8);
    expect(FPS).toBe(24);
    expect(FRAMES).toBe(192);
  });

  it("gives frame i the position i of 192 in the loop, never 1 (frame 192 would be frame 0 again)", () => {
    expect(uOf(0)).toBe(0);
    expect(uOf(96)).toBe(0.5);
    expect(uOf(FRAMES - 1)).toBeLessThan(1);
  });

  it("keeps the app's brain box and the drawing the same shape", () => {
    expect([BRAIN_W, BRAIN_H]).toEqual([APP_W, APP_H]);
    expect(BOX_H).toBeCloseTo((BOX_W * BRAIN_H) / BRAIN_W, 9);
  });
});

describe("the frame's size", () => {
  it("is twice the largest displayed size of the box with its padding, capped at 1220 wide, with even sides", () => {
    const s = frameSize();
    expect(s.width).toBeLessThanOrEqual(MAX_WIDTH);
    expect(s.width).toBe(2 * (BOX_W + 2 * PAD));
    expect(s.height).toBe(970);
    expect(s.width % 2).toBe(0);
    expect(s.height % 2).toBe(0);
    expect(s.dpr).toBe(2);
  });

  it("is lowered by a scale, still with even sides, and the brain stays centred in the height", () => {
    const s = frameSize(0.8);
    expect(s.width).toBeLessThan(frameSize().width);
    expect(s.width % 2).toBe(0);
    expect(s.height % 2).toBe(0);
    expect(s.padY * 2 + BOX_H).toBeCloseTo(s.height / s.dpr, 6);
  });

  it("has the same aspect ratio as the box and its margin on the page (brain.css: 5.49% and 4.29% round the box)", () => {
    const s = frameSize();
    expect(s.cssWidth / (BOX_W * (1 + 2 * 0.0429))).toBeCloseTo(1, 2);
    expect(s.cssHeight / (BOX_H * (1 + 2 * 0.0549))).toBeCloseTo(1, 2);
  });
});

describe("the encoders", () => {
  const size = { width: 1216, height: 970 };

  it("make an H.264 mp4 that every browser plays: yuv420p, faststart, no audio, BT.709 tagged", () => {
    const args = encodeArgs("mp4", "out.mp4", size, { crf: 39, kbps: 350 });
    expect(args).toContain("libx264");
    expect(args.join(" ")).toContain("format=yuv420p");
    expect(args).toContain("+faststart");
    expect(args).toContain("-an");
    expect(args[args.indexOf("-colorspace") + 1]).toBe("bt709");
    expect(args[args.indexOf("-crf") + 1]).toBe("39");
    expect(args.at(-1)).toBe("out.mp4");
    expect(args[args.indexOf("-s") + 1]).toBe("1216x970");
  });

  it("make a VP9 webm at its own bitrate, with no audio", () => {
    const args = encodeArgs("webm", "out.webm", size, { crf: 39, kbps: 350 });
    expect(args).toContain("libvpx-vp9");
    expect(args[args.indexOf("-b:v") + 1]).toBe("350k");
    expect(args).toContain("-an");
    expect(args.join(" ")).toContain("format=yuv420p");
  });

  it("read raw frames on stdin at 24 a second", () => {
    for (const kind of ["mp4", "webm"] as const) {
      const args = encodeArgs(kind, "f", size, { crf: 30, kbps: 300 });
      expect(args.slice(args.indexOf("-f"), args.indexOf("-f") + 2)).toEqual(["-f", "rawvideo"]);
      expect(args[args.indexOf("-i") + 1]).toBe("-");
      expect(args[args.indexOf("-framerate") + 1]).toBe("24");
    }
  });

  it("have budgets of 1.6 MB and 1.2 MB", () => {
    expect(BUDGET).toEqual({ mp4: 1_600_000, webm: 1_200_000 });
  });
});

describe("parseOptions", () => {
  it("has the defaults the committed files were made with", () => {
    expect(parseOptions([])).toEqual(DEFAULTS);
    expect(DEFAULTS.out).toBe("public/brain");
  });

  it("reads each flag", () => {
    expect(parseOptions(["--scale", "0.8", "--crf-mp4", "40", "--kbps-webm", "300", "--out", "x"])).toEqual({ scale: 0.8, crfMp4: 40, kbpsWebm: 300, out: "x" });
  });

  it("names a flag it does not know, a missing value, a bad number and a scale over 1", () => {
    expect(() => parseOptions(["--fast", "1"])).toThrow("Unknown option --fast");
    expect(() => parseOptions(["--scale"])).toThrow("needs a value");
    expect(() => parseOptions(["--crf-mp4", "abc"])).toThrow("positive number");
    expect(() => parseOptions(["--scale", "1.5"])).toThrow("at most 1");
  });
});

describe("the script's modules", () => {
  const dir = new URL("./", import.meta.url);
  const modules = readdirSync(dir).filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts") && f !== "make-brain-loop.ts");
  const strip = (src: string) => src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

  it("use no Math.random, no DOM and no canvas: only a seeded random source", () => {
    expect(modules.length).toBeGreaterThanOrEqual(6);
    for (const f of modules) {
      const src = strip(readFileSync(new URL(f, dir), "utf8"));
      expect(src, f).not.toMatch(/Math\.random|\bdocument\b|\bwindow\b|getContext|createElementNS/);
    }
  });

  it("write no dash as punctuation and no local path", () => {
    for (const f of [...modules, "make-brain-loop.ts"]) {
      const src = readFileSync(new URL(f, dir), "utf8");
      expect(src, f).not.toMatch(/[–—]/);
      expect(src, f).not.toMatch(/\/Users\//);
    }
  });
});
