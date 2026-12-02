import { useEffect, useState } from "react";
import { FRAME_MS, article, decodeFrames } from "./engines/decode";
import { useReducedMotion } from "../../utils/use-reduced-motion";
import { designationSentence } from "./work-grid";

/** How long a word stays before the next one begins to decode. */
const HOLD_MS = 2100;
/** The same under reduced motion, where the word changes with no scramble. */
const HOLD_REDUCED_MS = 4000;
/** Coming back to a tab that was hidden: the word is shown and the next change comes after this. */
const RESUME_MS = 1500;

interface HeyLineProps {
  designations: string[];
}

interface View {
  art: string;
  word: string;
}

const viewOf = (word: string): View => ({ art: article(word), word });

/**
 * "I am a video editor." in Doto capitals (the owner, 2 December: no "Hey", no name, "just keep the designations and I am
 * prefix"). The words after "a" change through the designations about every
 * 2.8 seconds by decoding: 700ms of scrambled glyphs settling from left to right. The server renders the first
 * designation and the change starts only after hydration. The animated text is hidden from assistive technology,
 * which reads one sentence that lists every designation. Under reduced motion the word changes every 4 seconds with
 * no scramble. The timers stop while the tab is hidden and when the page goes.
 */
export default function HeyLine({ designations }: HeyLineProps) {
  const first = designations[0] ?? "";
  const [view, setView] = useState<View>(() => viewOf(first));
  const reduced = useReducedMotion();
  const list = designations.join("\u0000");

  useEffect(() => {
    const words = list === "" ? [] : list.split("\u0000");
    if (words.length < 2) return;
    let at = 0; // the word on show
    let timer = 0;
    const clear = () => {
      window.clearTimeout(timer);
      timer = 0;
    };

    const next = () => {
      timer = 0;
      const from = words[at];
      at = (at + 1) % words.length;
      const to = words[at];
      if (reduced) {
        setView(viewOf(to));
        timer = window.setTimeout(next, HOLD_REDUCED_MS);
        return;
      }
      const frames = decodeFrames(from, to, Math.random);
      let n = 0;
      setView({ art: article(to), word: from });
      const play = () => {
        const word = frames[n]; // read now: the updater below runs later, after `n` has moved on
        setView((v) => ({ art: v.art, word }));
        n++;
        timer = window.setTimeout(n < frames.length ? play : next, n < frames.length ? FRAME_MS : HOLD_MS);
      };
      timer = window.setTimeout(play, FRAME_MS);
    };

    const begin = (wait: number) => {
      clear();
      setView(viewOf(words[at]));
      timer = window.setTimeout(next, wait);
    };

    const onVisibility = () => {
      if (document.hidden) clear();
      else begin(RESUME_MS);
    };
    begin(reduced ? HOLD_REDUCED_MS : HOLD_MS);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      clear();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [list, reduced]);

  // with no designation there is nothing to say
  if (first === "") return null;
  return (
    <p className="work-hey">
      <span className="work-plate">
        <span aria-hidden="true">
          <span className="work-hey-fx">I am</span>{" "}
          <span className="work-hey-word">
            <span className="work-hey-art">{view.art}</span> <span className="work-hey-chg">{view.word}</span>
          </span>
        </span>
        <span className="work-sr">{designationSentence(designations)}</span>
      </span>
    </p>
  );
}
