import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { SiteWork } from "../../types";
import { ShowreelCell } from "./work-cells";

const css = readFileSync(fileURLToPath(new URL("./work.css", import.meta.url)), "utf8");

const reel: SiteWork["showreel"] = {
  length: "35 sec",
  label: "Recent work",
  line: "A highlight of my recent work.",
  url: "https://www.youtube.com/watch?v=lbf5MSALiB8",
  poster: "/work/recent-work.jpg",
  video: "/work/recent-work.mp4",
};

const render = (showreel: SiteWork["showreel"]) => renderToStaticMarkup(createElement(ShowreelCell, { showreel }));
const text = (html: string) => html.replace(/<[^>]*>/g, "");

describe("the recent work cell with its video", () => {
  const html = render(reel);

  it("is one link to the YouTube video in a new tab, named from its line and length, with no mention of a showreel", () => {
    expect(html.match(/<a /g)).toHaveLength(1);
    expect(html).toContain('href="https://www.youtube.com/watch?v=lbf5MSALiB8"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain('aria-label="A highlight of my recent work, 35 sec, opens in a new tab"');
  });

  it("shows the tags and the line", () => {
    expect(text(html)).toBe("[RECENT WORK] [35 SEC]A highlight of my recent work.");
  });

  it("holds a silent video that loops, fetches nothing until it plays, has no autoplay, no controls and is hidden from assistive technology", () => {
    const video = html.match(/<video[^>]*>/)?.[0] ?? "";

    expect(video).toContain('src="/work/recent-work.mp4"');
    expect(video).toContain('poster="/work/recent-work.jpg"');
    expect(video).toContain('width="960"');
    expect(video).toContain('height="540"');
    expect(video).toContain('preload="none"');
    expect(video).toContain('aria-hidden="true"');
    expect(video).toContain('tabindex="-1"');
    expect(video).toMatch(/\bmuted=""/);
    expect(video).toMatch(/\bloop=""/);
    expect(video).toMatch(/\bplaysinline=""/);
    expect(video).toMatch(/\bdisablepictureinpicture=""/);
    expect(video).not.toMatch(/autoplay/i);
    expect(video).not.toMatch(/controls/i);
  });

  it("gives the video the class of the other tiles' pictures, for its size and corners", () => {
    expect(html).toMatch(/<video[^>]*class="work-pic"/);
  });

  it("is in full colour at rest: the frame's rule takes the grey and the dimming off its picture, and comes after the rule that sets them", () => {
    const rule = /\.work-reel-frame \.work-pic\s*\{([^}]*)\}/.exec(css);
    expect(rule).not.toBeNull();
    expect(rule?.[1]).toMatch(/filter:\s*none/);
    expect(rule?.[1]).toMatch(/opacity:\s*1\b/);
    expect(rule?.index ?? -1).toBeGreaterThan(css.search(/\.work-pic\s*\{[^}]*grayscale/));
  });

  it("does not use the word showreel anywhere a visitor or a screen reader can meet it", () => {
    expect(html).not.toMatch(/showreel/i);
  });
});

describe("the recent work cell without its video", () => {
  it("shows the poster as a picture when it has one", () => {
    const html = render({ ...reel, video: undefined });

    expect(html).not.toContain("<video");
    expect(html).toContain('<img class="work-pic" src="/work/recent-work.jpg"');
    expect(text(html)).toBe("[RECENT WORK] [35 SEC]A highlight of my recent work.");
    expect(html).not.toMatch(/showreel/i);
  });

  it("is a plain frame with the label and \"Coming soon\", and not a link, when it has no picture and no address", () => {
    const html = render({ length: "35 sec", label: "Recent work", line: "A highlight of my recent work." });

    expect(html).not.toContain("<a ");
    expect(html).not.toContain("<video");
    expect(html).not.toContain("<img");
    expect(text(html)).toBe("Recent workComing soon[RECENT WORK] [35 SEC]A highlight of my recent work.");
    expect(html).not.toMatch(/showreel/i);
  });

  it("is a plain frame with the label and no \"Coming soon\", in a link, when it has an address and no picture", () => {
    const html = render({ length: "35 sec", label: "Recent work", url: "https://www.youtube.com/watch?v=lbf5MSALiB8" });

    expect(html).toContain("<a ");
    expect(html).not.toContain("Coming soon");
    expect(html).toContain('aria-label="Recent work, 35 sec, opens in a new tab"');
  });

  it("copes with no label and no line", () => {
    const html = render({ length: "35 sec", url: "https://www.youtube.com/watch?v=lbf5MSALiB8", video: "/work/recent-work.mp4" });

    expect(text(html)).toBe("[35 SEC]");
    expect(html).toContain('aria-label="Video, 35 sec, opens in a new tab"');
  });
});
