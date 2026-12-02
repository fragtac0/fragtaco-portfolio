import { describe, expect, it } from "vitest";
import { isIntent } from "./intent";

describe("isIntent (a box's 3D scene is prepared on intent, not on nearness)", () => {
  it("is a mouse or a pen entering the box", () => {
    expect(isIntent({ type: "pointerenter", pointerType: "mouse" })).toBe(true);
    expect(isIntent({ type: "pointerenter", pointerType: "pen" })).toBe(true);
  });

  it("is not a finger touching down on the box as it scrolls: the press is the signal for touch", () => {
    expect(isIntent({ type: "pointerenter", pointerType: "touch" })).toBe(false);
    expect(isIntent({ type: "pointerdown", pointerType: "touch" })).toBe(true);
  });

  it("is the box taking keyboard focus", () => {
    expect(isIntent({ type: "focus" })).toBe(true);
  });

  it("is a press with any pointer", () => {
    for (const pointerType of ["mouse", "pen", "touch", undefined]) expect(isIntent({ type: "pointerdown", pointerType })).toBe(true);
  });
});
