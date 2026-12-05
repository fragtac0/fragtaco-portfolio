import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { getHomePageContent } from "../../content/loaders.server";

// The router hooks the page's nav reads: the first render needs no router.
vi.mock("@remix-run/react", () => ({
  PrefetchPageLinks: () => null,
  useLocation: () => ({ pathname: "/", search: "", hash: "" }),
  useNavigate: () => () => {},
  useNavigation: () => ({ state: "idle", location: undefined }),
  Link: (props: Record<string, unknown>) => createElement("a", props),
}));

const { default: HomePage } = await import("./home-page");

describe("HomePage: the brain section in the server's render (also the hydration render, and what a visitor with no JavaScript gets)", () => {
  it("is whole without the canvas or the lines: the heading, both boxes as buttons with counts and flat pictures, and the facts", async () => {
    expect(typeof window).toBe("undefined");
    const content = await getHomePageContent(() => 0);
    const html = renderToString(createElement(HomePage, content));
    // the section keeps its id and its heading
    expect(html).toContain('id="below"');
    expect(html).toContain("Inside my head");
    // the two boxes are real buttons that the layer and the deep links find by id, with their titles, counts and pills
    expect(html).toMatch(/<button[^>]*id="blkRead"[^>]*data-xp="reading"/);
    expect(html).toMatch(/<button[^>]*id="blkWatch"[^>]*data-xp="watching"/);
    expect(html).toContain("What I&#x27;m");
    expect(html).toContain(`${content.books.length} books`);
    expect(html).toContain(`${content.videos.length.toLocaleString("en-US")} videos`);
    expect(html).toContain("Open the shelf");
    expect(html).toContain("Open the wall");
    // the flat pictures are made from the real content: a pile of bars in the real cloth colours, small thumbnails that are lazy and send no referrer
    expect(html).toContain('class="pic pile"');
    expect(html).toContain("https://i.ytimg.com/vi/");
    expect(html).toContain("mqdefault.jpg");
    expect(html).toMatch(/loading="lazy"/);
    expect(html).toMatch(/referrerpolicy="no-referrer"/i);
    // the four facts, each with its text, and its picture where it has one (the cat's is an outline until its cut-out comes)
    const { rank, chess, cat, team } = content.home.brain;
    for (const fact of [rank, chess, cat, team]) {
      expect(html).toContain(fact.title);
      expect(html).toContain(fact.note);
      if (fact.image) expect(html).toContain(`src="${fact.image}"`);
    }
    expect(chess.image).toBe("/brain/chess-pawn.webp");
    expect(team.image).toBe("/brain/mclaren-mark.webp");
  });

  it("reads in a sensible order: the heading, the picture, the two boxes, then the four facts (the rank, chess, the cat, the team: the phone's column too)", async () => {
    const content = await getHomePageContent(() => 0);
    const html = renderToString(createElement(HomePage, content));
    const at = (needle: string) => html.indexOf(needle);
    const { rank, chess, cat, team } = content.home.brain;
    const order = [at('id="brain-title"'), at('id="blkRead"'), at('id="blkWatch"'), at(rank.title), at(chess.title), at(cat.title), at(team.title)];
    expect(order.every((n) => n > 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    // the brain is a poster and a video that has not started: the wrapper is the picture, the video is hidden from assistive technology
    expect(html).toMatch(/<div[^>]*class="brain-art"[^>]*role="img"[^>]*aria-label="A brain drawn in particles"/);
    expect(html).toMatch(/<img[^>]*class="poster"[^>]*src="\/brain\/brain-poster-v1\.webp"[^>]*loading="lazy"/);
    expect(html).not.toMatch(/<video[^>]*poster=/);
    expect(html).toMatch(/<video[^>]*preload="none"/);
    expect(html).toContain("/brain/brain-loop-v1.webm");
    expect(html).toContain("/brain/brain-loop-v1.mp4");
    expect(html).not.toContain("<canvas");
  });

  it("starts no scene and holds no layer: neither the shelf's nor the wall's DOM, no live box, no old block", async () => {
    const html = renderToString(createElement(HomePage, await getHomePageContent(() => 0)));
    for (const gone of ["home-layer", "layer-scene", "shelf-scene", "wall-scene", "data-live", "blk-live", "blk-box", "box-scene", "home-blocks"]) {
      expect(html).not.toContain(gone);
    }
    // the lines are drawn on the client: the server sends the empty svg
    expect(html).toMatch(/<svg[^>]*class="brain-links"[^>]*aria-hidden="true"/);
    expect(html).not.toContain("<line");
  });

  it("with no books and no videos the boxes still show their title and a count of none, an empty picture and the pill, and are still buttons", async () => {
    const content = await getHomePageContent(() => 0);
    const html = renderToString(createElement(HomePage, { ...content, books: [], videos: [] }));
    expect(html).toContain("0 books");
    expect(html).toContain("0 videos");
    expect(html).toMatch(/<button[^>]*id="blkRead"/);
    expect(html).toMatch(/<button[^>]*id="blkWatch"/);
    expect(html).toContain("Open the shelf");
    expect(html).toContain("Open the wall");
    expect(html).not.toContain("<i style");
    expect(html).not.toContain("i.ytimg.com");
  });

  it("a very long book title or video title never reaches a box: only colours and thumbnails are drawn", async () => {
    const content = await getHomePageContent(() => 0);
    const long = "Q".repeat(4000);
    const html = renderToString(
      createElement(HomePage, {
        ...content,
        books: content.books.map((b) => ({ ...b, title: long, author: long })),
        videos: content.videos.map((v) => ({ ...v, title: long, channel: long })),
      }),
    );
    expect(html).not.toContain("QQQQQQQQQQ");
  });

  it("puts the Valorant notice in the credits the site already shows", async () => {
    const content = await getHomePageContent(() => 0);
    expect(JSON.stringify(content.home.credits.facts)).toContain("Valorant and its rank badges are trademarks of Riot Games, Inc.");
  });
});
