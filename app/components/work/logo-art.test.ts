import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import LogoArt from "./logo-art";

describe("LogoArt on the server", () => {
  const html = renderToString(createElement(LogoArt));
  const outsideNoscript = html.replace(/<noscript>[\s\S]*?<\/noscript>/g, "");

  it("renders the box with its name, and an empty canvas", () => {
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="FragTaco"');
    expect(html).toContain("<canvas");
    expect(html).toContain("work-logo");
  });

  it("has no solid logo for a visitor with JavaScript: the drawing is only inside the noscript", () => {
    expect(outsideNoscript).not.toContain("<svg");
    expect(outsideNoscript).not.toContain("<path");
    const inside = /<noscript>([\s\S]*?)<\/noscript>/.exec(html)?.[1] ?? "";
    expect(inside).toContain("<svg");
    expect(inside).toContain('viewBox="465 227 1228 296"');
    expect(inside).toContain("fragCutWork");
  });
});
