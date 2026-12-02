import { describe, expect, it } from "vitest";
import { LINES_NARROW, LINES_WIDE } from "./brain-particles";
import { COLUMN_BELOW, MAX_DPR, PAD_COLUMN, PAD_WIDE, brainPlan, canSpawnAt, isColumn, onBrain } from "./brain-plan";

describe("isColumn", () => {
  it("is the layout under 900 px", () => {
    expect(isColumn(COLUMN_BELOW - 1)).toBe(true);
    expect(isColumn(COLUMN_BELOW)).toBe(false);
    expect(isColumn(320)).toBe(true);
  });
});

describe("brainPlan", () => {
  it("makes the canvas the brain's box and the room round it, at the pixel ratio", () => {
    const plan = brainPlan(560, 1440, 1.5)!;
    expect(plan.pad).toBe(PAD_WIDE);
    expect(plan.cssWidth).toBe(560 + 2 * PAD_WIDE);
    expect(plan.cssHeight).toBeCloseTo(560 * 0.78 + 2 * PAD_WIDE, 6);
    expect(plan.width).toBe(Math.round(plan.cssWidth * 1.5));
    expect(plan.height).toBe(Math.round(plan.cssHeight * 1.5));
    expect(plan.lines).toBe(LINES_WIDE);
    expect(plan.k).toBe(1);
    expect(plan.scale).toBeCloseTo(0.56, 6);
  });

  it("never draws at more than two device pixels per CSS pixel", () => {
    expect(brainPlan(560, 1440, 3)!.dpr).toBe(MAX_DPR);
    expect(brainPlan(560, 1440, 1)!.dpr).toBe(1);
    expect(brainPlan(560, 1440, 0)!.dpr).toBe(1);
  });

  it("uses fewer particles and less room in the column", () => {
    const plan = brainPlan(300, 360, 2)!;
    expect(plan.lines).toBe(LINES_NARROW);
    expect(plan.pad).toBe(PAD_COLUMN);
  });

  it("is nothing while the brain's box has no width", () => {
    expect(brainPlan(0, 1440, 2)).toBeNull();
    expect(brainPlan(Number.NaN, 1440, 2)).toBeNull();
  });
});

describe("where a wave may start", () => {
  const plan = brainPlan(560, 1440, 1)!;
  const at = (ux: number, uy: number, dx = 0) => [plan.pad + ux * plan.scale + dx, plan.pad + uy * plan.scale] as const;

  it("is anywhere inside the cerebrum", () => {
    expect(canSpawnAt(plan, ...at(500, 300))).toBe(true);
  });

  it("is within 20 pixels outside its outline, and not beyond", () => {
    expect(canSpawnAt(plan, ...at(80, 400, -15))).toBe(true);
    expect(canSpawnAt(plan, ...at(80, 400, -40))).toBe(false);
  });

  it("is not in the room round the brain, nor on the stem's foot", () => {
    expect(canSpawnAt(plan, 2, 2)).toBe(false);
    expect(onBrain(plan, 2, 2)).toBe(false);
    expect(onBrain(plan, plan.pad + 100, plan.pad + 100)).toBe(true);
    expect(canSpawnAt(plan, ...at(610, 745, 80))).toBe(false);
  });
});
