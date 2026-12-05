import { describe, expect, it } from "vitest";
import { profileLinks, siteStructuredData, structuredDataText } from "./structured-data";
import { SITE } from "./site";
import socialLinks from "../../content/site/social-links.json";

const data = siteStructuredData(socialLinks) as { "@context": string; "@graph": Array<Record<string, unknown>> };
const person = data["@graph"].find((n) => n["@type"] === "Person")!;
const site = data["@graph"].find((n) => n["@type"] === "WebSite")!;

describe("the site's structured data", () => {
  it("is one graph of a Person and a WebSite", () => {
    expect(data["@context"]).toBe("https://schema.org");
    expect(data["@graph"].map((n) => n["@type"])).toEqual(["Person", "WebSite"]);
  });

  it("describes Aditya Bhoir", () => {
    expect(person).toMatchObject({
      name: "Aditya Bhoir",
      alternateName: "FragTaco",
      jobTitle: "Creative Strategist and Video Editor",
      url: `${SITE.origin}/`,
      image: `${SITE.origin}/portraits/aditya.jpg`,
      address: { addressLocality: "Mumbai", addressCountry: "IN" },
      knowsAbout: ["Video editing", "Content strategy", "Motion graphics"],
    });
  });

  it("describes the site", () => {
    expect(site).toMatchObject({ name: "FragTaco", alternateName: "Aditya Bhoir", url: `${SITE.origin}/` });
  });

  it("ties the site to the person by id, at the home page's canonical address", () => {
    expect(person["@id"]).toBe(`${SITE.origin}/#person`);
    expect(site["@id"]).toBe(`${SITE.origin}/#website`);
    expect(site.publisher).toEqual({ "@id": person["@id"] });
  });

  it("names the YouTube, Instagram and X profiles from the content file", () => {
    expect(person.sameAs).toEqual([
      "https://www.youtube.com/@fragtaco",
      "https://www.instagram.com/fragtaco/",
      "https://x.com/fragtaco",
    ]);
    expect(person.sameAs).toEqual(socialLinks.filter((l) => l.label !== "Mail").map((l) => l.url));
  });

  it("never holds a mail address", () => {
    const text = JSON.stringify(data).toLowerCase();
    expect(text).not.toContain("mailto");
    expect(text).not.toContain("@gmail");
    expect(text).not.toContain("mail.google");
  });

  it("leaves Mail and anything that is not an https profile out, and survives no data", () => {
    expect(profileLinks([{ label: "Mail", url: "https://mail.google.com/x" }, { label: "X", url: "http://x.com/a" }, { label: "YouTube", url: "https://y.test/a" }])).toEqual(["https://y.test/a"]);
    expect(profileLinks(undefined)).toEqual([]);
    expect((siteStructuredData(undefined)["@graph"][0] as { sameAs: string[] }).sameAs).toEqual([]);
  });

  it("is written as script text that cannot end its element, and reads back as the same data", () => {
    const text = structuredDataText([{ label: "X", url: "https://x.test/</script><b>&" }]);
    expect(text).not.toMatch(/[<>&]/);
    expect(JSON.parse(text)).toEqual(siteStructuredData([{ label: "X", url: "https://x.test/</script><b>&" }]));
    expect(JSON.parse(structuredDataText(socialLinks))).toEqual(data);
  });
});
