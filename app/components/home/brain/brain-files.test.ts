import { existsSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { BRAIN_FILES, BRAIN_VERSION, brainUrl } from "./brain-files";

const dir = path.join(process.cwd(), "public", "brain");

describe("the brain loop's files", () => {
  it("carry the version in their names", () => {
    expect(BRAIN_VERSION).toMatch(/^v\d+$/);
    for (const file of Object.values(BRAIN_FILES)) expect(file).toContain(`-${BRAIN_VERSION}.`);
  });

  it("all three exist in public/brain/ and are not empty", () => {
    for (const file of Object.values(BRAIN_FILES)) {
      expect(existsSync(path.join(dir, file)), file).toBe(true);
      expect(statSync(path.join(dir, file)).size, file).toBeGreaterThan(10_000);
    }
  });

  it("are the only loop files there: a file of an old version is not left behind", () => {
    const loopFiles = readdirSync(dir).filter((f) => /^brain-(loop|poster)/.test(f));
    expect(loopFiles.sort()).toEqual(Object.values(BRAIN_FILES).sort());
  });

  it("are served from /brain/", () => {
    expect(brainUrl(BRAIN_FILES.mp4)).toBe(`/brain/brain-loop-${BRAIN_VERSION}.mp4`);
  });
});
