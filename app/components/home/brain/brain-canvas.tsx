import { useEffect, useRef } from "react";
import { usePageSettled } from "../../../lib/use-page-settled";
import { useReducedMotion } from "../../../utils/use-reduced-motion";
import { createBrainDriver, type BrainDriver } from "./brain-driver";

type BrainCanvasProps = {
  /** A layer covers the page: nothing is drawn under it. */
  covered: boolean;
};

/**
 * The brain, drawn in particles on one canvas (brain-driver.ts holds the rules; the shape, the particles, the waves and the pixels are the
 * pure modules beside it). Client only: the server renders it empty and the section is whole without it. It draws nothing during a page
 * change or under a layer, one still frame otherwise, and a short loop only while the pointer's waves are alive. It fills its parent (the
 * brain's box) and a little more, so a wave at the edge is not cut. The picture is the one thing here with a label.
 */
export default function BrainCanvas({ covered }: BrainCanvasProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const driver = useRef<BrainDriver | null>(null);
  const settled = usePageSettled();
  const reduced = useReducedMotion();
  // what the gate reads now, kept for a driver that is made later (a change of the reduced-motion setting)
  const gate = useRef({ settled, covered });
  useEffect(() => {
    gate.current = { settled, covered };
    driver.current?.setGate({ settled, covered });
  }, [settled, covered]);

  useEffect(() => {
    const canvas = ref.current;
    const host = canvas?.parentElement;
    if (!canvas || !host) return;
    const made = createBrainDriver(canvas, host, reduced);
    driver.current = made;
    made?.setGate(gate.current);
    return () => {
      made?.dispose();
      driver.current = null;
    };
  }, [reduced]);

  return <canvas ref={ref} className="brain-canvas" role="img" aria-label="A brain drawn in particles" />;
}
