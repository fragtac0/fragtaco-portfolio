import { describe, expect, it } from "vitest";
import { youtubeId } from "./work-media";

describe("youtubeId", () => {
  it("reads a youtu.be link", () => {
    expect(youtubeId("https://youtu.be/GrtKxfATyTw")).toBe("GrtKxfATyTw");
  });

  it("reads a watch link with other parameters", () => {
    expect(youtubeId("https://www.youtube.com/watch?v=GrtKxfATyTw&t=3")).toBe("GrtKxfATyTw");
  });

  it("reads a shorts link", () => {
    expect(youtubeId("https://www.youtube.com/shorts/GrtKxfATyTw")).toBe("GrtKxfATyTw");
  });

  it("returns null for other hosts, channel pages and bad ids", () => {
    expect(youtubeId("https://www.instagram.com/reel/GrtKxfATyTw/")).toBeNull();
    expect(youtubeId("https://www.youtube.com/@fragtaco")).toBeNull();
    expect(youtubeId("https://www.youtube.com/watch?v=short")).toBeNull();
    expect(youtubeId("not a url")).toBeNull();
  });
});
