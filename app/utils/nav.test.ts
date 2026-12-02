import { describe, expect, it } from "vitest";
import { activeNavKey, bare, isHomeSectionId, isOpenAddress, legacyViewTarget, litNavKey, tabCurrent } from "./nav";

describe("activeNavKey", () => {
  it("reads the home page as home", () => {
    expect(activeNavKey("/")).toBe("home");
  });

  it("reads /work and /experience, and anything under them, as work", () => {
    expect(activeNavKey("/work")).toBe("work");
    expect(activeNavKey("/work/")).toBe("work");
    expect(activeNavKey("/work/some-project")).toBe("work");
    expect(activeNavKey("/experience")).toBe("work");
  });

  it("matches whole path segments only", () => {
    expect(activeNavKey("/workshop")).toBeNull();
    expect(activeNavKey("/experiences")).toBeNull();
    expect(activeNavKey("/timeline")).toBeNull();
  });

  it("gives null for any other page", () => {
    expect(activeNavKey("/other")).toBeNull();
    expect(activeNavKey("")).toBeNull();
  });
});

describe("isHomeSectionId", () => {
  it("keeps the old about link working", () => {
    expect(isHomeSectionId("about")).toBe(true);
    expect(isHomeSectionId("reading")).toBe(false);
  });
});

describe("tabCurrent", () => {
  it("says page on a tab's own address", () => {
    expect(tabCurrent("/", "/", true)).toBe("page");
    expect(tabCurrent("/work", "/work", true)).toBe("page");
  });

  it("says true on a page that only belongs to the tab", () => {
    expect(tabCurrent("/work", "/experience", true)).toBe("true");
    expect(tabCurrent("/work", "/work/some-project", true)).toBe("true");
  });

  it("says nothing on a tab that is not the active one", () => {
    expect(tabCurrent("/", "/work", false)).toBeUndefined();
    expect(tabCurrent("/work", "/", false)).toBeUndefined();
  });
});

describe("legacyViewTarget", () => {
  it("sends every round 5 ?view= link to the one work page", () => {
    expect(legacyViewTarget("?view=long")).toBe("/work");
    expect(legacyViewTarget("?view=short")).toBe("/work");
    expect(legacyViewTarget("?view=clients")).toBe("/work");
    expect(legacyViewTarget("?x=1&view=long")).toBe("/work");
  });

  it("leaves anything else alone", () => {
    expect(legacyViewTarget("")).toBeNull();
    expect(legacyViewTarget("?view=all")).toBeNull();
    expect(legacyViewTarget("?view=other")).toBeNull();
    expect(legacyViewTarget("?x=1")).toBeNull();
  });
});

describe("bare", () => {
  it("drops trailing slashes and keeps the root", () => {
    expect(bare("/work/")).toBe("/work");
    expect(bare("/work//")).toBe("/work");
    expect(bare("/")).toBe("/");
    expect(bare("/work/some-project")).toBe("/work/some-project");
  });
});

describe("isOpenAddress", () => {
  it("is true when a link points at the page that is open, with or without a trailing slash", () => {
    expect(isOpenAddress("/work", "/work")).toBe(true);
    expect(isOpenAddress("/work/", "/work")).toBe(true);
    expect(isOpenAddress("/work", "/work/")).toBe(true);
    expect(isOpenAddress("/", "/")).toBe(true);
  });

  it("is false for another page, and for a link with a query or a hash (a different place on the page)", () => {
    expect(isOpenAddress("/work", "/")).toBe(false);
    expect(isOpenAddress("/experience", "/work")).toBe(false);
    expect(isOpenAddress("/work?view=long", "/work")).toBe(false);
    expect(isOpenAddress("/#about", "/")).toBe(false);
  });
});

describe("litNavKey (the dock's light while a page is pending)", () => {
  it("is the committed page's tab when nothing is pending", () => {
    expect(litNavKey(null, "work")).toBe("work");
    expect(litNavKey(null, null)).toBeNull();
  });

  it("moves to the pressed tab at once: the tab of the page the router is moving to", () => {
    expect(litNavKey("/", "work")).toBe("home");
    expect(litNavKey("/work", "home")).toBe("work");
    expect(litNavKey("/experience", "home")).toBe("work");
  });

  it("stays on the committed tab when the pending page belongs to no tab", () => {
    expect(litNavKey("/nowhere", "home")).toBe("home");
  });

  it("leaves aria-current with the committed page, not the light", () => {
    // the work page is committed, home is pending: home is lit, but only the work tab is current
    expect(litNavKey("/", "work")).toBe("home");
    expect(tabCurrent("/", "/work", false)).toBeUndefined(); // the home tab is not current while the work page is committed
    expect(tabCurrent("/work", "/work", false)).toBe("page");
  });
});
