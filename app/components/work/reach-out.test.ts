import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { WorkSchema } from "../../content/schemas";
import ReachOut from "./reach-out-block";
import { CALL_SUBJECT, REACH_OUT_DEFAULTS, bookCallHref, linkLabel, reachOutLinks, safeMail, withMailSubject } from "./reach-out";

const gmail = "https://mail.google.com/mail/?view=cm&fs=1&to=someone%40example.com";

describe("withMailSubject", () => {
  it("adds su to a Gmail compose address and keeps the rest as it was", () => {
    expect(withMailSubject(gmail, "Book a call")).toBe(`${gmail}&su=Book%20a%20call`);
  });

  it("replaces an su that is already there, where it stands", () => {
    const given = "https://mail.google.com/mail/?view=cm&su=Hello&fs=1&to=someone%40example.com";
    expect(withMailSubject(given, "Book a call")).toBe("https://mail.google.com/mail/?view=cm&su=Book%20a%20call&fs=1&to=someone%40example.com");
  });

  it("adds subject to a mailto: address, with a %20 and not a +", () => {
    expect(withMailSubject("mailto:someone@example.com", "Book a call")).toBe("mailto:someone@example.com?subject=Book%20a%20call");
    expect(withMailSubject("mailto:someone@example.com?cc=a%40example.com", "Book a call")).toBe(
      "mailto:someone@example.com?cc=a%40example.com&subject=Book%20a%20call",
    );
  });

  it("replaces a subject that is already there, whatever its case", () => {
    expect(withMailSubject("mailto:someone@example.com?Subject=Hi&body=x", "Book a call")).toBe("mailto:someone@example.com?subject=Book%20a%20call&body=x");
  });

  it("encodes a subject with characters that need it", () => {
    expect(withMailSubject(gmail, "A & B?")).toBe(`${gmail}&su=A%20%26%20B%3F`);
  });

  it("leaves an address it cannot ask for a subject as it is", () => {
    expect(withMailSubject("https://example.com/contact", "Book a call")).toBe("https://example.com/contact");
    expect(withMailSubject("not an address", "Book a call")).toBe("not an address");
  });
});

describe("bookCallHref", () => {
  it("is the booking link when there is one", () => {
    expect(bookCallHref("https://cal.example.com/me", gmail)).toBe("https://cal.example.com/me");
    expect(bookCallHref("https://cal.example.com/me", undefined)).toBe("https://cal.example.com/me");
  });

  it("is the mail link with the subject 'Book a call' when there is no booking link", () => {
    expect(CALL_SUBJECT).toBe("Book a call");
    expect(bookCallHref(undefined, gmail)).toBe(`${gmail}&su=Book%20a%20call`);
    expect(bookCallHref(undefined, "mailto:someone@example.com")).toBe("mailto:someone@example.com?subject=Book%20a%20call");
  });

  it("is null with neither, and does not take a booking link that is not https", () => {
    expect(bookCallHref(undefined, undefined)).toBeNull();
    expect(bookCallHref("", undefined)).toBeNull();
    expect(bookCallHref("http://cal.example.com/me", undefined)).toBeNull();
    expect(bookCallHref("javascript:alert(1)", gmail)).toBe(`${gmail}&su=Book%20a%20call`);
  });
});

describe("reachOutLinks", () => {
  it("gives both buttons an address from the mail link alone", () => {
    expect(reachOutLinks(undefined, gmail)).toEqual({ call: `${gmail}&su=Book%20a%20call`, email: gmail });
  });
  it("gives only the call button an address when only the booking link exists", () => {
    expect(reachOutLinks("https://cal.example.com/me", undefined)).toEqual({ call: "https://cal.example.com/me", email: null });
  });
  it("gives neither with no links", () => {
    expect(reachOutLinks(undefined, undefined)).toEqual({ call: null, email: null });
  });
  it("does not draw a mail link that is neither mailto: nor https:", () => {
    expect(reachOutLinks(undefined, "javascript:alert(1)")).toEqual({ call: null, email: null });
    expect(reachOutLinks(undefined, "http://example.com/mail")).toEqual({ call: null, email: null });
    expect(reachOutLinks("https://cal.example.com/me", "javascript:alert(1)")).toEqual({ call: "https://cal.example.com/me", email: null });
  });
});

describe("safeMail", () => {
  it("keeps a mailto: or an https: address, in any case, and drops the rest", () => {
    expect(safeMail("mailto:someone@example.com")).toBe("mailto:someone@example.com");
    expect(safeMail("MAILTO:someone@example.com")).toBe("MAILTO:someone@example.com");
    expect(safeMail(gmail)).toBe(gmail);
    expect(safeMail("javascript:alert(1)")).toBeUndefined();
    expect(safeMail("data:text/html,x")).toBeUndefined();
    expect(safeMail(undefined)).toBeUndefined();
  });
});

describe("linkLabel and the case of the scheme", () => {
  it("says a link opens in a new tab whatever the case of its scheme", () => {
    expect(linkLabel("Email me", "HTTPS://mail.google.com/mail/?view=cm")).toBe("Email me, opens in a new tab");
    expect(linkLabel("Email me", "mailto:someone@example.com")).toBe("Email me");
  });
});

describe("linkLabel", () => {
  it("says a link that opens in a new tab does, and a mailto: link does not", () => {
    expect(linkLabel("Email me", gmail)).toBe("Email me, opens in a new tab");
    expect(linkLabel("Email me", "mailto:someone@example.com")).toBe("Email me");
  });
});

describe("the reach out block", () => {
  const render = (links: { call: string | null; email: string | null }) =>
    renderToStaticMarkup(createElement(ReachOut, { title: "Reach out", line: REACH_OUT_DEFAULTS.line, links }));

  it("has the heading, the comment line with its marker hidden from assistive technology, and the two buttons in order", () => {
    const html = render(reachOutLinks(undefined, gmail));
    expect(html).toContain('<h2 class="work-fh">Reach out</h2>');
    expect(html).toContain('<span class="work-mark" aria-hidden="true">// </span>Have something to make? Pick one.');
    const call = html.indexOf(">Book a call</a>");
    const email = html.indexOf(">Email me</a>");
    expect(call).toBeGreaterThan(-1);
    expect(email).toBeGreaterThan(call);
    expect(html.match(/<a /g)).toHaveLength(2);
  });

  it("makes Book a call the filled pill and Email me the outline one, both opening in a new tab with a name that says so", () => {
    const html = render(reachOutLinks(undefined, gmail));
    expect(html).toContain('class="work-pill work-pill-solid"');
    expect(html).toContain('aria-label="Book a call, opens in a new tab"');
    expect(html).toContain('class="work-pill" href="https://mail.google.com/mail/?view=cm&amp;fs=1&amp;to=someone%40example.com"');
    expect(html).toContain('aria-label="Email me, opens in a new tab"');
    expect(html.match(/target="_blank"/g)).toHaveLength(2);
  });

  it("draws only the button that has an address", () => {
    const onlyCall = render({ call: "https://cal.example.com/me", email: null });
    expect(onlyCall).toContain("Book a call");
    expect(onlyCall).not.toContain("Email me");
    const onlyMail = render({ call: null, email: gmail });
    expect(onlyMail).toContain("Email me");
    expect(onlyMail).not.toContain("Book a call");
  });

  it("is not drawn at all, not even its rule, with no address", () => {
    expect(render({ call: null, email: null })).toBe("");
  });

  it("holds no hairline or colour of its own: the rule under it is the page's", () => {
    expect(render(reachOutLinks(undefined, gmail))).toContain('class="work-rule"');
  });
});

describe("the page and the content", () => {
  const read = (file: string) => readFileSync(new URL(file, import.meta.url), "utf8");
  const readWork = () => JSON.parse(readFileSync(`${process.cwd()}/content/site/work.json`, "utf8")) as Record<string, unknown>;

  it("takes reachOut as optional, an https booking link only", () => {
    const base = readWork();
    expect(WorkSchema.safeParse(base).success).toBe(true);
    const { reachOut: _gone, ...without } = base;
    expect(WorkSchema.safeParse(without).success).toBe(true);
    expect(WorkSchema.safeParse({ ...base, reachOut: { title: "Reach out", line: "x", callUrl: "https://cal.example.com/me" } }).success).toBe(true);
    expect(WorkSchema.safeParse({ ...base, reachOut: { title: "Reach out", line: "x", callUrl: "http://cal.example.com/me" } }).success).toBe(false);
    expect(WorkSchema.safeParse({ ...base, reachOut: { title: "", line: "x" } }).success).toBe(false);
  });

  it("holds the words of the block in work.json, with no booking link yet", () => {
    const work = WorkSchema.parse(readWork());
    expect(work.reachOut).toEqual({ title: REACH_OUT_DEFAULTS.title, line: REACH_OUT_DEFAULTS.line });
  });

  it("puts the block inside the covered section, after the clients, and no longer has a Reach out pill in the clients' row", () => {
    const page = read("./work-page.tsx");
    expect(page.indexOf("work-last")).toBeLessThan(page.indexOf("<ReachOut"));
    expect(page.indexOf("<ReachOut")).toBeLessThan(page.indexOf("</section>", page.indexOf("work-feat")));
    expect(page).not.toContain('aria-label="Reach out, opens in a new tab"');
    expect(read("./work.css")).not.toContain(".work-last > .work-pill");
  });

  it("makes the My experience link the orange pill, its arrow a separate element hidden from assistive technology", () => {
    const page = read("./work-page.tsx");
    expect(page).toContain('className="work-pill work-pill-go"');
    expect(page).toContain('<span className="work-pill-arrow" aria-hidden="true">');
  });

  it("gives no motion but the arrow's nudge to the orange pill, and not even that with reduced motion", () => {
    const css = read("./work.css");
    expect(css).toMatch(/\.work-pill-arrow\s*\{[^}]*transition: transform 150ms var\(--ease-panel\);/);
    expect(css).toMatch(/prefers-reduced-motion: reduce\)[\s\S]*\.work-pill-go:hover \.work-pill-arrow,\s*\.work-pill-go:focus-visible \.work-pill-arrow\s*\{\s*transform: none;/);
  });
});
