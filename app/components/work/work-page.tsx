import type { SiteSocialLink, SiteWork } from "../../types";
import PageLink from "../page-link";
import { externalLinkProps } from "../../utils/link";
import FeaturedGrid from "./featured-grid";
import HeyLine from "./hey-line";
import LogoArt from "./logo-art";
import { ConceptLine } from "./marks";
import ReachOut from "./reach-out-block";
import { REACH_OUT_DEFAULTS, reachOutLinks } from "./reach-out";
import Rule from "./rule";
import SandpileCanvas from "./sandpile-canvas";
import { ShortCell, ShowreelCell, VideoCell } from "./work-cells";
import { EAGER_THUMBS, clientTag, remaining } from "./work-grid";
import { featuredLong, featuredShort, orderByViews } from "./work-select";
import "./work.css";

interface WorkPageProps {
  work: SiteWork;
  /** The site's social links: "Email me" goes where the dock's Mail link goes, and "Book a call" does too until the content has a booking link. */
  socialLinks: SiteSocialLink[];
}

/**
 * The work page (`/work`): one scrolling page in a framed column with hairlines. The top section has the breadcrumb
 * and a link to My experience, the FragTaco logo in characters, and the line "I am a video editor." with
 * its changing word. Under it the featured work: a grid of long videos led by the showreel, a grid of shorts, each
 * with "Show all", and a closing row of the clients and a "Reach out" block with two buttons, "Book a call" and "Email me". The abelian sandpile is the background,
 * a canvas as tall as the page that scrolls with it. The server renders everything but the canvases' drawings: every
 * featured video is a link, the logo's box is empty at its size (the solid logo is inside a noscript) and the line holds its first word. The dock belongs to the route.
 */
export default function WorkPage({ work, socialLinks }: WorkPageProps) {
  const longFeatured = featuredLong(work.longForm);
  const longRest = remaining(orderByViews(work.longForm), longFeatured);
  const shortFeatured = featuredShort(work.shortForm);
  const shortRest = remaining(work.shortForm, shortFeatured);
  const mail = socialLinks.find((link) => link.label.toLowerCase() === "mail")?.url;

  return (
    <div className="work-page">
      <SandpileCanvas />
      <main className="work-main">
        <section className="work-top" aria-label="Introduction">
          <div className="work-col work-top-col">
            <div className="work-toprow">
              <div className="work-crumb">
                <PageLink to="/">Aditya Bhoir</PageLink>
                <span aria-hidden="true">/</span>
                <h1>Work</h1>
              </div>
              <span className="work-toplink">
                <PageLink to="/experience" className="work-pill work-pill-go">
                  My experience
                  <span className="work-pill-arrow" aria-hidden="true">
                    {">"}
                  </span>
                </PageLink>
              </span>
            </div>
            <LogoArt />
            <HeyLine designations={work.designations} />
            <p className="work-cmt">
              <ConceptLine />
            </p>
          </div>
        </section>
        <Rule />

        <section className="work-feat" aria-labelledby="work-featured" data-sand-covered="">
          <div className="work-col work-pad">
            <h2 id="work-featured" className="work-fh">
              Featured work
            </h2>
          </div>
          <FeaturedGrid
            kind="long"
            name="Long form"
            featured={longFeatured}
            rest={longRest}
            reel={<ShowreelCell showreel={work.showreel} />}
            renderItem={(video, index) => <VideoCell video={video} eager={index < EAGER_THUMBS} />}
          />
          <FeaturedGrid
            kind="short"
            name="Short form"
            featured={shortFeatured}
            rest={shortRest}
            renderItem={(video) => <ShortCell video={video} />}
          />
          <Rule />
          {work.clients.length > 0 ? (
            <>
              <div className="work-col work-pad work-last">
                <div className="work-clients">
                  <span className="work-lab">Worked with</span>
                  {work.clients.map((client) => {
                    const tag = clientTag(client);
                    const name = (
                      <>
                        <span aria-hidden="true">[</span>
                        {client.name}
                        <span aria-hidden="true">]</span>
                      </>
                    );
                    // a client with no address yet is the same tag in plain text: not a link, not focusable
                    return tag.href === null ? (
                      <span key={client.id} className="work-client">
                        {name}
                      </span>
                    ) : (
                      <a key={client.id} className="work-client" href={tag.href} {...externalLinkProps(tag.href)} aria-label={tag.label}>
                        {name}
                      </a>
                    );
                  })}
                </div>
              </div>
              <Rule />
            </>
          ) : null}
          <ReachOut
            title={work.reachOut?.title ?? REACH_OUT_DEFAULTS.title}
            line={work.reachOut?.line ?? REACH_OUT_DEFAULTS.line}
            links={reachOutLinks(work.reachOut?.callUrl, mail)}
          />
        </section>
      </main>
      <i className="work-vl work-vl-l" aria-hidden="true" />
      <i className="work-vl work-vl-r" aria-hidden="true" />
    </div>
  );
}
