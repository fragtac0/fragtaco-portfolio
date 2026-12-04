import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { FRAGMENT_SRC, VERTEX_SRC } from "./paint-shaders";

const sha = (s: string) => createHash("sha256").update(s).digest("hex");

describe("the home painting's shaders", () => {
  // The work page's opening borrows the front's maths from this shader (work/work-glass-shader.ts, which has its own test that reads these
  // strings). Home's own output must not move when that is built, so the sources are pinned: a change here is a change to what home draws.
  it("are exactly the sources that were shipped (pinned by hash)", () => {
    expect(sha(VERTEX_SRC)).toBe("7c18c1840e81d716fe2a587cc8c64038a6610a570913002accc9c3fcabb434ef");
    expect(sha(FRAGMENT_SRC)).toBe("69f2001d1dea659dd6e625ff79fc37fe1a0bedc27f9e05236326cf1a69969a67");
  });
});
