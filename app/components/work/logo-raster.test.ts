import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { LOGO_NODES } from "../home/hero/logo-nodes";
import { LOGO_BOX, LOGO_VIEW_BOX, paintLogo, type MakeLayer } from "./logo-raster";
import { logoNodes } from "./logo-mask";

interface Op {
  on: string;
  what: "fill" | "fillRect" | "drawImage";
  op: string;
  at: [number, number];
  d?: string;
  from?: string;
}

/** A recording stand-in for a 2D context: it keeps the origin the translates add up to, and logs what is painted and how. */
class Fake {
  ops: Op[];
  canvas: { name: string };
  globalCompositeOperation = "source-over";
  fillStyle = "";
  private ox = 0;
  private oy = 0;
  private stack: Array<[number, number, string]> = [];
  constructor(public name: string, ops: Op[]) {
    this.ops = ops;
    this.canvas = { name };
  }
  save() {
    this.stack.push([this.ox, this.oy, this.globalCompositeOperation]);
  }
  restore() {
    const top = this.stack.pop();
    if (top) [this.ox, this.oy, this.globalCompositeOperation] = top;
  }
  translate(x: number, y: number) {
    this.ox += x;
    this.oy += y;
  }
  getTransform() {
    return { ox: this.ox, oy: this.oy };
  }
  setTransform(a: number | { ox: number; oy: number }) {
    if (typeof a === "object") [this.ox, this.oy] = [a.ox, a.oy];
    else [this.ox, this.oy] = [0, 0];
  }
  fill(path: { d: string }) {
    this.ops.push({ on: this.name, what: "fill", op: this.globalCompositeOperation, at: [this.ox, this.oy], d: path.d });
  }
  fillRect(x: number, y: number) {
    this.ops.push({ on: this.name, what: "fillRect", op: this.globalCompositeOperation, at: [this.ox + x, this.oy + y] });
  }
  drawImage(from: { name: string }) {
    this.ops.push({ on: this.name, what: "drawImage", op: this.globalCompositeOperation, at: [this.ox, this.oy], from: from.name });
  }
}

const asCtx = (f: Fake) => f as unknown as CanvasRenderingContext2D;

function paintRecorded(nodes: ReturnType<typeof logoNodes>) {
  const ops: Op[] = [];
  const main = new Fake("main", ops);
  let n = 0;
  const makeLayer: MakeLayer = () => asCtx(new Fake(`layer${++n}`, ops));
  paintLogo(asCtx(main), nodes, makeLayer);
  return ops;
}

// node has no Path2D: a stand-in that keeps the path data it was made from
(globalThis as { Path2D?: unknown }).Path2D = class {
  constructor(public d: string) {}
};

describe("the logo's box", () => {
  it("is the SVG file's viewBox", () => {
    expect(LOGO_VIEW_BOX).toBe("465 227 1228 296");
    expect(LOGO_BOX).toEqual({ x: 465, y: 227, w: 1228, h: 296 });
  });
});

describe("paintLogo", () => {
  const ops = paintRecorded(logoNodes());
  const fills = (on: string, op?: string) => ops.filter((o) => o.on === on && o.what === "fill" && (!op || o.op === op));

  it("paints the masked word on a layer, cut by a second layer holding the mask, then lays the result on the picture", () => {
    expect(fills("layer1").map((o) => o.op)).toEqual(["source-over", "source-over", "source-over"]);
    const [x, y] = [462, 187];
    expect(fills("layer1").map((o) => o.at.map((v) => Math.round(v * 1000) / 1000))).toEqual([
      [x + 30.191262, y + 322.855243],
      [x + 210.21373, y + 321.632647],
      [x + 307.346367, y + 322.855243],
    ].map((p) => p.map((v) => Math.round(v * 1000) / 1000)));
    // the mask: a white rectangle over its region, then the three black shapes cut out of it, at the same origin
    const mask = ops.filter((o) => o.on === "layer2");
    expect(mask[0]).toMatchObject({ what: "fillRect", op: "source-over", at: [x - 60, y - 60] });
    expect(mask.slice(1).map((o) => [o.what, o.op])).toEqual([["fill", "destination-out"], ["fill", "destination-out"], ["fill", "destination-out"]]);
    // the word keeps only what the mask keeps, and goes onto the picture at the picture's own origin
    const keep = ops.find((o) => o.on === "layer1" && o.what === "drawImage");
    expect(keep).toMatchObject({ from: "layer2", op: "destination-in", at: [0, 0] });
    const lay = ops.find((o) => o.on === "main" && o.what === "drawImage");
    expect(lay).toMatchObject({ from: "layer1", at: [0, 0] });
  });

  it("then paints the four Hindi letters straight onto the picture, in the order of the file", () => {
    const main = fills("main");
    expect(main).toHaveLength(4);
    expect(main.every((o) => o.op === "source-over")).toBe(true);
    expect(main[0].at[0]).toBeCloseTo(995 + 0.971737, 5);
    expect(main[0].at[1]).toBeCloseTo(308 + 204.960321, 5);
    expect(main[3].at[0]).toBeCloseTo(995 + 505.63305, 5);
    // the word comes before them in the file, so it is on the picture first
    const order = ops.filter((o) => o.on === "main").map((o) => o.what);
    expect(order[0]).toBe("drawImage");
  });

  it("uses the path data of the file", () => {
    expect(fills("layer1").every((o) => (o.d ?? "").startsWith("M "))).toBe(true);
  });

  it("paints the home page's copy of the logo (its mask has the other id) the same", () => {
    const home = paintRecorded(LOGO_NODES);
    expect(home).toEqual(ops);
  });

  it("throws on what it does not know instead of drawing it wrong", () => {
    const bad = (el: ReturnType<typeof createElement>) => () => paintRecorded([el]);
    expect(bad(createElement("circle", { r: 1 }))).toThrow(/circle/);
    expect(bad(createElement("g", { transform: "rotate(10)" }))).toThrow(/not a translate/);
    expect(bad(createElement("g", { mask: "url(#nope)" }))).toThrow(/not defined/);
  });
});
