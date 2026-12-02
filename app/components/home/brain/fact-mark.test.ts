import { describe, expect, it } from "vitest";
import { factMark, imageFailed } from "./fact-mark";

describe("factMark", () => {
  it("is the first character of the first two words, in capitals", () => {
    expect(factMark("Ascendant 1")).toBe("A1");
    expect(factMark("Cat dad")).toBe("CD");
    expect(factMark("Full time at home")).toBe("FT");
  });

  it("copes with one word, spaces and nothing", () => {
    expect(factMark("Radiant")).toBe("R");
    expect(factMark("  spaced   out ")).toBe("SO");
    expect(factMark("")).toBe("");
  });
});

describe("imageFailed", () => {
  it("is true for a picture that has finished with no width, and false while it loads or when it has one", () => {
    expect(imageFailed({ complete: true, naturalWidth: 0 })).toBe(true);
    expect(imageFailed({ complete: false, naturalWidth: 0 })).toBe(false);
    expect(imageFailed({ complete: true, naturalWidth: 104 })).toBe(false);
  });
});
