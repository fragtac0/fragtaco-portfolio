import { describe, expect, it } from "vitest";
import { arrivedByChange, homeDockDown } from "./dock-start";

describe("arrivedByChange", () => {
  it("is false for the document's first page (no commit has been reported yet), true for every page after", () => {
    expect(arrivedByChange(0)).toBe(false);
    expect(arrivedByChange(1)).toBe(true);
    expect(arrivedByChange(7)).toBe(true);
  });
});

describe("homeDockDown", () => {
  it("on the first page the dock is down until the cards rise, then up", () => {
    expect(homeDockDown({ revealed: false, hidden: false }, false)).toBe(true);
    expect(homeDockDown({ revealed: true, hidden: false }, false)).toBe(false);
  });
  it("on a page that arrived by a change the dock is up from the first frame, before anything is revealed", () => {
    expect(homeDockDown({ revealed: false, hidden: false }, true)).toBe(false);
    expect(homeDockDown({ revealed: true, hidden: false }, true)).toBe(false);
  });
  it("is down while a layer is open, however the page arrived", () => {
    for (const by of [false, true]) {
      for (const revealed of [false, true]) expect(homeDockDown({ revealed, hidden: true }, by)).toBe(true);
    }
  });
});
