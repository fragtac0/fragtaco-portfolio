import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (rel: string) => readFileSync(new URL(rel, import.meta.url), "utf8");
const tab = read("./card-tab.css");
const cards = read("./cards.css");
const tokens = read("../../../styles/tokens.css");

describe("the tabs' CSS (R50.3b)", () => {
  it("draws no band beside the tab: the strip the hover nudge shows is the card's own dark body, as when it opens", () => {
    expect(tab).not.toMatch(/::before|::after/);
    const card = /\.home-hero \.card \{([^}]*)\}/.exec(cards)?.[1] ?? "";
    expect(card).toMatch(/background:\s*linear-gradient\(165deg, var\(--surface-1\) 0%, var\(--ground\) 72%\);/);
  });

  it("rings the tab in cream under the pointer, while its card is open and on keyboard focus, and bends the ring with the card's corners", () => {
    expect(tab).toMatch(/\.home-hero \.card \.rail:focus-visible,\s*\.home-hero \.card\.open \.rail \{\s*outline: 2px solid var\(--cream\);\s*outline-offset: -4px;/);
    expect(tab).toMatch(/@media \(hover: hover\) \{\s*\.home-hero \.card \.rail:hover \{\s*outline: 2px solid var\(--cream\);\s*outline-offset: -4px;/);
    // the rule that takes the outline off after a mouse press comes before them, so they win
    expect(tab.indexOf(".rail:focus:not(:focus-visible)")).toBeLessThan(tab.indexOf(".card .rail:focus-visible"));
    expect(tab).toMatch(/\.home-hero \.rail \{[^}]*border-radius: var\(--card-radius\) 0 0 var\(--card-radius\);/);
    expect(tab).toMatch(/\.home-hero \.card\.left \.rail \{[^}]*border-radius: 0 var\(--card-radius\) var\(--card-radius\) 0;/);
    expect(cards).toMatch(/--card-radius: 28px;[^}]*border-radius: var\(--card-radius\);/);
  });

  it("takes the edge line from a token, the same colour on both sides", () => {
    expect(/--tab-edge:\s*rgba\(255, 255, 255, 0\.18\);/.test(tokens)).toBe(true);
    expect(tab.match(/var\(--tab-edge\)/g)).toHaveLength(2);
    expect(tab + cards).not.toMatch(/rgba\(255, 255, 255, 0\.18\)/);
  });

  it("under reduced motion: a closing card fades out and back in", () => {
    const close = /\.card\[data-slide\]:not\(\.open\) \{([^}]*)\}/.exec(cards)?.[1] ?? "";
    expect(close).toMatch(/animation:\s*home-fade-out 0\.6s/);
    expect(close).toMatch(/transition-delay:\s*0\.3s/); // holds its open pose for the fade out
    expect(tokens).toMatch(/@keyframes home-fade-out \{\s*50% \{\s*opacity: 0;/);
  });
});
