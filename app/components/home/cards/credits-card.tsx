import { useEffect, useRef, useState } from "react";
import type { SiteCredits, SiteCreditsPerson } from "../../../types";
import { creditLinkLabel, creditLinkValue } from "./credit-link";
import { imageFailed } from "../brain/fact-mark";
import { inertProps } from "../../../utils/inert";
import { cardClass, type CardShellProps } from "./card-shell";

type CreditsCardProps = CardShellProps & { credits: SiteCredits };

/**
 * One person: a small square photo (or, with no photo or one that does not load, a tile with the first letter of the name, the same
 * size so the entries line up), the name on one line, the role, a paragraph and the links in one row.
 */
function CreditsPerson({ person }: { person: SiteCreditsPerson }) {
  const [broken, setBroken] = useState(false);
  const picture = person.image && !broken ? person.image : null;
  // an error that came before hydration was never heard by `onError`: a picture that has finished loading with no width has failed
  const img = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const el = img.current;
    if (el && imageFailed(el)) setBroken(true);
  }, [picture]);
  return (
    <section className="cr-person">
      <div className="cr-head">
        {picture ? (
          <img
            ref={img}
            className="cr-ph"
            src={picture}
            width={52}
            height={52}
            alt=""
            decoding="async"
            onError={() => setBroken(true)}
          />
        ) : (
          <span className="cr-ph cr-tile" aria-hidden="true">
            {[...person.name][0]?.toUpperCase()}
          </span>
        )}
        <div>
          <h2 className="display cr-name">{person.name}</h2>
          <div className="cr-role">{person.role}</div>
        </div>
      </div>
      <p className="cr-blurb">{person.blurb}</p>
      {person.links.length > 0 && (
        <div className="cr-links">
          {person.links.map((link, i) => (
            <a key={`${i}-${link.url}`} href={link.url} target="_blank" rel="noopener noreferrer">
              <span>{creditLinkLabel(link.type)}</span>
              <span>{creditLinkValue(link)}</span>
            </a>
          ))}
        </div>
      )}
    </section>
  );
}

/** The left card, "credits". Ported from the mockup's #cardL. */
export default function CreditsCard({ credits, cardRef, mode, hot }: CreditsCardProps) {
  const open = mode === "open";
  return (
    <aside
      ref={cardRef}
      className={cardClass("left", { mode, hot })}
      aria-label="Credits"
      {...inertProps(mode === "hidden")}
    >
      <button
        type="button"
        className="rail"
        aria-label={open ? "Close credits" : "Open credits"}
        aria-expanded={open}
      >
        <span>credits</span>
      </button>
      <div
        className="card-body card-scroll"
        tabIndex={-1}
        aria-hidden={!open}
        {...inertProps(!open)}
      >
        {credits.people.map((person, i) => (
          <CreditsPerson key={`${i}-${person.name}`} person={person} />
        ))}
        <dl className="cr-facts">
          {credits.facts.map((fact) => (
            <div key={fact.label} className="cr-fact">
              <dt>{fact.label}</dt>
              <dd>{fact.value}</dd>
            </div>
          ))}
        </dl>
        {credits.thanks ? <p className="cr-thanks">{credits.thanks}</p> : null}
      </div>
    </aside>
  );
}
