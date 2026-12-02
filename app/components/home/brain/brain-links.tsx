import { useEffect, useState, type RefObject } from "react";
import { MARKER, computeLinks, type BranchId, type Link, type Rect } from "./brain-branches";
import { isColumn } from "./brain-plan";

type BrainLinksProps = {
  stageRef: RefObject<HTMLElement>;
  brainRef: RefObject<HTMLElement>;
};

const rectOf = (el: Element): Rect => {
  const r = el.getBoundingClientRect();
  return { left: r.left, top: r.top, width: r.width, height: r.height };
};

/**
 * The thin lines from the brain to its four items, and the small marker on the brain where each starts (hidden from assistive
 * technology: the items are in the page as plain text and buttons). Measured on the client and measured again whenever the stage, an
 * item or the window changes size and when the fonts arrive; with no measure (the server, no JavaScript) it is empty. The small-screen column draws
 * none: its items carry their own short stem and plus mark (brain.css).
 */
export default function BrainLinks({ stageRef, brainRef }: BrainLinksProps) {
  const [view, setView] = useState<{ width: number; height: number; links: Link[] } | null>(null);

  useEffect(() => {
    const stage = stageRef.current;
    const brain = brainRef.current;
    if (!stage || !brain) return;
    const items = Array.from(stage.querySelectorAll<HTMLElement>("[data-branch]"));
    const measure = () => {
      if (isColumn(window.innerWidth)) {
        setView((prev) => (prev === null || prev.links.length > 0 ? { width: 0, height: 0, links: [] } : prev));
        return;
      }
      const by: Partial<Record<BranchId, Rect>> = {};
      for (const el of items) by[el.dataset.branch as BranchId] = rectOf(el);
      const box = rectOf(stage);
      setView({ width: box.width, height: box.height, links: computeLinks(box, rectOf(brain), by) });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(stage);
    ro.observe(brain);
    for (const el of items) ro.observe(el);
    window.addEventListener("resize", measure);
    let live = true;
    void document.fonts?.ready.then(() => live && measure());
    return () => {
      live = false;
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [stageRef, brainRef]);

  const half = MARKER / 2;
  return (
    <svg
      className="brain-links"
      aria-hidden="true"
      focusable="false"
      viewBox={view ? `0 0 ${view.width} ${view.height}` : undefined}
    >
      {view?.links.map((l) => (
        <g key={l.id}>
          {l.line && <line x1={l.line.x1.toFixed(1)} y1={l.line.y1.toFixed(1)} x2={l.line.x2.toFixed(1)} y2={l.line.y2.toFixed(1)} />}
          <rect className="marker" x={l.x - half} y={l.y - half} width={MARKER} height={MARKER} />
          <path className="plus" d={`M${l.x - 4} ${l.y}H${l.x + 4}M${l.x} ${l.y - 4}V${l.y + 4}`} />
        </g>
      ))}
    </svg>
  );
}
