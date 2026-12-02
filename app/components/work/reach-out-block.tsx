import { externalLinkProps } from "../../utils/link";
import { Marker } from "./marks";
import { linkLabel, type ReachOutLinks } from "./reach-out";
import Rule from "./rule";

interface ReachOutProps {
  title: string;
  line: string;
  links: ReachOutLinks;
}

/**
 * The closing block of the work page: a heading and one comment line on the left, two buttons on the right ("Book a call" filled,
 * "Email me" outlined), stacked under the words on a phone. A button with no address is left out; with neither, nothing is drawn
 * (not even the rule under it). It sits inside the work section, so the sandpile stays behind it as behind the grids.
 */
export default function ReachOut({ title, line, links }: ReachOutProps) {
  if (links.call === null && links.email === null) return null;
  return (
    <>
      <div className="work-col work-pad work-reach">
        <div className="work-reach-text">
          <h2 id="work-reach" className="work-fh">
            {title}
          </h2>
          <p className="work-cmt">
            <Marker>{"// "}</Marker>
            {line}
          </p>
        </div>
        <div className="work-reach-acts">
          {links.call !== null ? (
            <a className="work-pill work-pill-solid" href={links.call} {...externalLinkProps(links.call)} aria-label={linkLabel("Book a call", links.call)}>
              Book a call
            </a>
          ) : null}
          {links.email !== null ? (
            <a className="work-pill" href={links.email} {...externalLinkProps(links.email)} aria-label={linkLabel("Email me", links.email)}>
              Email me
            </a>
          ) : null}
        </div>
      </div>
      <Rule />
    </>
  );
}
