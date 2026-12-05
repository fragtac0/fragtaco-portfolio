import { useEffect, useRef, useState } from "react";
import type { SiteBrainFact } from "../../../types";
import { factMark, imageFailed } from "./fact-mark";

type BrainFactProps = {
  fact: SiteBrainFact;
  /** What stands in for the picture until there is one, or when it does not load: a two-character chip (the rank, the chess and the team), or the cat's outline. */
  standIn: "chip" | "cat";
};

/** The cat's face in outline, the stand-in until its cut-out arrives (the mockup's drawing, in the cream and the surface greys). */
function CatOutline() {
  return (
    <svg className="mark" viewBox="0 0 52 52" width="52" height="52" aria-hidden="true" focusable="false">
      <path className="face" d="M9 9 L21 15.5 Q26 14.5 31 15.5 L43 9 L45 27 Q48 34 42 41 Q35 47.5 26 47.5 Q17 47.5 10 41 Q4 34 7 27 Z" />
      <ellipse className="eye" cx="19" cy="28" rx="2" ry="2.6" />
      <ellipse className="eye" cx="33" cy="28" rx="2" ry="2.6" />
      <path className="eye" d="M24 34 H28 L26 36.5 Z" />
    </svg>
  );
}

/**
 * A fact on the brain, in a tinted glass box (brain.css `.fact`): a picture at the left (52 px) and the title and its note at the right. The picture is the fact's own image when
 * it has one (and it loads), else a stand-in; it is decoration, so the text beside it is what is read.
 */
export default function BrainFact({ fact, standIn }: BrainFactProps) {
  const [broken, setBroken] = useState(false);
  const picture = fact.image && !broken ? fact.image : null;
  // an error that came before hydration was never heard by `onError`: a picture that has finished loading with no width has failed
  const img = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const el = img.current;
    if (el && imageFailed(el)) setBroken(true);
  }, [picture]);
  return (
    <div className="fact">
      <span className="ic" aria-hidden="true">
        {picture ? (
          <img ref={img} src={picture} width={52} height={52} alt="" decoding="async" onError={() => setBroken(true)} />
        ) : standIn === "cat" ? (
          <CatOutline />
        ) : (
          <span className="chip">{factMark(fact.title)}</span>
        )}
      </span>
      <span className="txt">
        <b>{fact.title}</b>
        <small>{fact.note}</small>
      </span>
    </div>
  );
}
