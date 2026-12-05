import { absoluteUrl } from "./page-meta";
import { SITE } from "./site";

type Link = { label: string; url: string };

/** The profiles named in the structured data, by the label they have in content/site/social-links.json. Mail is never one of them. */
const PROFILE_LABELS = ["YouTube", "Instagram", "X"];

/** The https profile links, in the file's order, with Mail (and any address that is not an https page) left out. */
export function profileLinks(socialLinks: readonly Link[] | undefined): string[] {
  return (socialLinks ?? []).filter((l) => PROFILE_LABELS.includes(l.label) && l.url.startsWith("https://")).map((l) => l.url);
}

/** The home page's JSON-LD: Aditya as a Person, and the site. One @graph, so a search engine reads them as the one site of the one person. */
export function homeStructuredData(socialLinks: readonly Link[] | undefined) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        name: SITE.person,
        alternateName: SITE.name,
        jobTitle: "Creative Strategist and Video Editor",
        url: SITE.origin,
        image: absoluteUrl(SITE.portraitPath),
        address: { "@type": "PostalAddress", addressLocality: "Mumbai", addressCountry: "IN" },
        knowsAbout: ["Video editing", "Content strategy", "Motion graphics"],
        sameAs: profileLinks(socialLinks),
      },
      {
        "@type": "WebSite",
        name: SITE.name,
        alternateName: SITE.person,
        url: SITE.origin,
      },
    ],
  };
}
