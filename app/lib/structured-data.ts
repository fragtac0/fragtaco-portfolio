import { absoluteUrl } from "./page-meta";
import { SITE } from "./site";

type Link = { label: string; url: string };

/** The profiles named in the structured data, by the label they have in content/site/social-links.json. Mail is never one of them. */
const PROFILE_LABELS = ["YouTube", "Instagram", "X"];

/** The https profile links, in the file's order, with Mail (and any address that is not an https page) left out. */
export function profileLinks(socialLinks: readonly Link[] | undefined): string[] {
  return (socialLinks ?? []).filter((l) => PROFILE_LABELS.includes(l.label) && l.url.startsWith("https://")).map((l) => l.url);
}

/**
 * The site's JSON-LD: Aditya as a Person, and the site. The two are tied by their ids: the WebSite names the Person as its publisher, so a
 * search engine reads them as the one site of the one person. The addresses are the home page's canonical one, with its trailing slash.
 */
export function siteStructuredData(socialLinks: readonly Link[] | undefined) {
  const home = absoluteUrl("/");
  const personId = `${home}#person`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        "@id": personId,
        name: SITE.person,
        alternateName: SITE.name,
        jobTitle: "Creative Strategist and Video Editor",
        url: home,
        image: absoluteUrl(SITE.portraitPath),
        address: { "@type": "PostalAddress", addressLocality: "Mumbai", addressCountry: "IN" },
        knowsAbout: ["Video editing", "Content strategy", "Motion graphics"],
        sameAs: profileLinks(socialLinks),
      },
      {
        "@type": "WebSite",
        "@id": `${home}#website`,
        name: SITE.name,
        alternateName: SITE.person,
        url: home,
        publisher: { "@id": personId },
      },
    ],
  };
}

/**
 * The same data as the text of a script element. `<`, `>`, `&` and the two line separators are written as escapes, so nothing in it can end
 * the element or be read as markup. The text is the same on the server and in the browser (it is made from files, not from the request).
 */
export function structuredDataText(socialLinks: readonly Link[] | undefined): string {
  const escapes: Record<string, string> = { "<": "\\u003c", ">": "\\u003e", "&": "\\u0026", "\u2028": "\\u2028", "\u2029": "\\u2029" };
  return JSON.stringify(siteStructuredData(socialLinks)).replace(/[<>&\u2028\u2029]/g, (c) => escapes[c]);
}
