import { Children, isValidElement, type ReactElement, type ReactNode } from "react";

/**
 * The logo's drawing, painted straight onto a canvas with `Path2D`, so the coverage of every character cell can be read at once (no
 * image to decode, nothing to wait for). It paints the same elements the page's SVG is made of (`logoNodes()` in logo-mask.ts), and
 * knows only what that file holds: <defs>, <g> (with a translate and perhaps a mask), <path>, and inside the mask a white <rect>
 * and black shapes. Anything else throws, so a change to the file fails its test instead of being drawn wrong.
 *
 * Only the alpha of the result is used, so every shape is filled with an opaque colour; the mask is a plain cut (white keeps,
 * black removes), which is what a luminance mask of pure white and pure black is.
 */

/** The logo's own box: where its drawing starts and how big it is (the SVG's viewBox). */
export const LOGO_BOX = { x: 465, y: 227, w: 1228, h: 296 } as const;
/** The same, as the SVG's `viewBox` attribute. */
export const LOGO_VIEW_BOX = `${LOGO_BOX.x} ${LOGO_BOX.y} ${LOGO_BOX.w} ${LOGO_BOX.h}`;

type Props = Record<string, unknown>;
interface Item {
  tag: string;
  props: Props;
  kids: Item[];
}

/** A scratch picture of the size of `like`, for a masked group; tests give their own. */
export type MakeLayer = (like: CanvasRenderingContext2D) => CanvasRenderingContext2D;

const defaultLayer: MakeLayer = (like) => {
  const canvas = document.createElement("canvas");
  canvas.width = like.canvas.width;
  canvas.height = like.canvas.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("logo: no 2D context for a layer");
  return ctx;
};

function items(node: ReactNode): Item[] {
  const out: Item[] = [];
  Children.forEach(node, (child) => {
    if (!isValidElement(child)) return;
    const element = child as ReactElement<Props>;
    out.push({ tag: String(element.type), props: element.props, kids: items(element.props.children as ReactNode) });
  });
  return out;
}

/** An attribute's text (the file's attributes are all strings; an element made some other way gets "", which nothing accepts). */
const text = (value: unknown): string => (typeof value === "string" || typeof value === "number" ? String(value) : "");

const TRANSLATE = /^\s*translate\(\s*(-?[\d.]+)(?:\s*,\s*|\s+)(-?[\d.]+)\s*\)\s*$/;

/** Moves the context's origin as the element's `transform` says (only translate is known). */
function place(ctx: CanvasRenderingContext2D, transform: unknown): void {
  if (transform === undefined) return;
  const m = TRANSLATE.exec(text(transform));
  if (!m) throw new Error(`logo: transform "${text(transform)}" is not a translate`);
  ctx.translate(Number(m[1]), Number(m[2]));
}

/** The mask an element names with `url(#id)`, or null. */
function maskOf(value: unknown, masks: Map<string, Item>): Item | null {
  if (value === undefined) return null;
  const m = /^url\(#([^)]+)\)$/.exec(text(value));
  const mask = m ? masks.get(m[1]) : undefined;
  if (!mask) throw new Error(`logo: mask "${text(value)}" is not defined`);
  return mask;
}

function collectMasks(list: Item[], into: Map<string, Item>): void {
  for (const it of list) {
    if (it.tag === "mask") into.set(text(it.props.id), it);
    collectMasks(it.kids, into);
  }
}

const WHITE = /^(#fff|#ffffff|white)$/i;
const BLACK = /^(#000|#000000|black)$/i;

/** Paints a mask's content: white shapes are kept, black ones cut out what is already there. */
function paintMask(ctx: CanvasRenderingContext2D, list: Item[], fill: string): void {
  for (const it of list) {
    const own = typeof it.props.fill === "string" ? it.props.fill : fill;
    if (it.tag === "g") {
      ctx.save();
      place(ctx, it.props.transform);
      paintMask(ctx, it.kids, own);
      ctx.restore();
      continue;
    }
    if (it.tag !== "rect" && it.tag !== "path") throw new Error(`logo: <${it.tag}> is not one the mask reader knows`);
    if (!WHITE.test(own) && !BLACK.test(own)) throw new Error(`logo: mask fill "${own}" is neither white nor black`);
    ctx.globalCompositeOperation = WHITE.test(own) ? "source-over" : "destination-out";
    ctx.fillStyle = "#000";
    ctx.save();
    place(ctx, it.props.transform);
    if (it.tag === "rect") ctx.fillRect(Number(text(it.props.x)), Number(text(it.props.y)), Number(text(it.props.width)), Number(text(it.props.height)));
    else ctx.fill(new Path2D(text(it.props.d)));
    ctx.restore();
  }
  ctx.globalCompositeOperation = "source-over";
}

function paint(ctx: CanvasRenderingContext2D, list: Item[], masks: Map<string, Item>, makeLayer: MakeLayer): void {
  for (const it of list) {
    if (it.tag === "defs") continue;
    ctx.save();
    place(ctx, it.props.transform);
    if (it.tag === "path") {
      ctx.fillStyle = "#000";
      ctx.fill(new Path2D(text(it.props.d)));
    } else if (it.tag === "g") {
      const mask = maskOf(it.props.mask, masks);
      if (!mask) paint(ctx, it.kids, masks, makeLayer);
      else {
        // the group on a layer of its own, the mask's shape on another; the group keeps only what the mask keeps
        const base = ctx.getTransform();
        const content = makeLayer(ctx);
        content.setTransform(base);
        paint(content, it.kids, masks, makeLayer);
        const keep = makeLayer(ctx);
        keep.setTransform(base);
        paintMask(keep, mask.kids, "#000");
        content.setTransform(1, 0, 0, 1, 0, 0);
        content.globalCompositeOperation = "destination-in";
        content.drawImage(keep.canvas, 0, 0);
        content.globalCompositeOperation = "source-over";
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(content.canvas, 0, 0);
      }
    } else {
      throw new Error(`logo: <${it.tag}> is not one the logo painter knows`);
    }
    ctx.restore();
  }
}

/**
 * Paints the logo's elements onto `ctx`, in the logo's own coordinates: the caller sets the transform that maps the viewBox
 * to the canvas (see `logoAlpha`). `makeLayer` is only for tests.
 */
export function paintLogo(ctx: CanvasRenderingContext2D, nodes: ReactNode[], makeLayer: MakeLayer = defaultLayer): void {
  const list = items(nodes);
  const masks = new Map<string, Item>();
  collectMasks(list, masks);
  paint(ctx, list, masks, makeLayer);
}

/**
 * The logo's alpha as a `width` by `height` picture (RGBA bytes, the alpha in each fourth), drawn at once: for `sampleCoverage`.
 * Null if there is no canvas to draw on.
 */
export function logoAlpha(nodes: ReactNode[], width: number, height: number): Uint8ClampedArray | null {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  const sx = width / LOGO_BOX.w;
  const sy = height / LOGO_BOX.h;
  ctx.setTransform(sx, 0, 0, sy, -LOGO_BOX.x * sx, -LOGO_BOX.y * sy);
  paintLogo(ctx, nodes);
  return ctx.getImageData(0, 0, width, height).data;
}
