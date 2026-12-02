import { afterEach, describe, expect, it, vi } from "vitest";
import { captureNextTransition, guardViewTransitions } from "./change-state";
import { changePage, FAILSAFE_MS, isPageSettled } from "./page-change";
import { fakeEnvironment } from "./page-change-fake";

const abort = () => new DOMException("Transition was skipped", "AbortError");
const later = () => new Promise<void>((r) => setTimeout(r, 5));

/** The one thing of a document these tests use: a property that holds a function (not a method, so it can be passed on). */
interface FakeDoc {
  startViewTransition: (update?: () => void) => ReturnType<Document["startViewTransition"]>;
}
const asDocument = (doc: FakeDoc) => doc as unknown as Document;

/** A document whose transitions are skipped as they are made: all three promises reject, as the browser's do. */
function skippedDocument() {
  const made: unknown[] = [];
  const doc = {
    startViewTransition: vi.fn(() => {
      const t = { ready: Promise.reject(abort()), updateCallbackDone: Promise.reject(abort()), finished: Promise.reject(abort()), skipTransition: () => {} };
      made.push(t);
      return t;
    }),
  };
  return { doc: doc as unknown as FakeDoc, made };
}

describe("guardViewTransitions", () => {
  it("gives every transition a handler on ready, updateCallbackDone and finished (an unhandled rejection would fail this test)", async () => {
    const { doc, made } = skippedDocument();
    const off = guardViewTransitions(asDocument(doc));
    doc.startViewTransition(() => {});
    doc.startViewTransition(() => {});
    expect(made).toHaveLength(2);
    await later();
    off();
  });

  it("hands on the browser's own transition, with its promises, so a change's own handlers still see the rejections", async () => {
    const { doc, made } = skippedDocument();
    const off = guardViewTransitions(asDocument(doc));
    const t = doc.startViewTransition(() => {});
    expect(t).toBe(made[0]);
    await expect(t.finished).rejects.toMatchObject({ name: "AbortError" });
    await expect(t.ready).rejects.toMatchObject({ name: "AbortError" });
    off();
  });

  it("is on once, and takes itself off, putting the original back", () => {
    const { doc } = skippedDocument();
    const original = doc.startViewTransition;
    const off = guardViewTransitions(asDocument(doc));
    const guarded = doc.startViewTransition;
    expect(guarded).not.toBe(original);
    const again = guardViewTransitions(asDocument(doc)); // already on: nothing changes
    expect(doc.startViewTransition).toBe(guarded);
    again();
    expect(doc.startViewTransition).toBe(guarded);
    off();
    expect(doc.startViewTransition).toBe(original);
  });

  it("does nothing where the API is missing", () => {
    const doc = {} as unknown as Document;
    expect(() => guardViewTransitions(doc)()).not.toThrow();
    expect("startViewTransition" in doc).toBe(false);
  });

  it("composes with the capture: the capture sees the guarded transition and puts the guard back, not the bare original", async () => {
    const { doc, made } = skippedDocument();
    vi.stubGlobal("document", doc); // captureNextTransition wraps the global document's call
    const original = doc.startViewTransition;
    const off = guardViewTransitions(asDocument(doc));
    const guarded = doc.startViewTransition;
    const seen: unknown[] = [];
    const restore = captureNextTransition((t) => seen.push(t));
    doc.startViewTransition(() => {});
    expect(seen).toEqual([made[0]]);
    expect(doc.startViewTransition).toBe(guarded); // the capture's own wrapper is gone, the guard is under it
    expect(guarded).not.toBe(original);
    await later(); // the rejections were handled by the guard
    restore();
    off();
    expect(doc.startViewTransition).toBe(original);
    vi.unstubAllGlobals();
  });
});

describe("the failsafe", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("ends a change whose data never comes: settled, and --change-ms cleared", async () => {
    vi.useFakeTimers();
    const env = fakeEnvironment();
    const done = changePage(env.router("/work").navigate, "/work");
    expect(env.props.get("--change-ms")).toBe("500ms");
    expect(isPageSettled()).toBe(false);
    await vi.advanceTimersByTimeAsync(FAILSAFE_MS);
    await done;
    expect(isPageSettled()).toBe(true);
    expect(env.props.size).toBe(0);
    expect(env.html.dataset).toEqual({});
  });

  it("ends a change whose adopted transition never finishes: settled, --change-ms cleared, and the router's capture is put back", async () => {
    vi.useFakeTimers();
    const env = fakeEnvironment();
    const original = env.doc.startViewTransition;
    const r = env.router("/work");
    const done = changePage(r.navigate, "/work");
    r.dataArrives();
    await vi.advanceTimersByTimeAsync(10);
    expect(env.props.size).toBe(1);
    await vi.advanceTimersByTimeAsync(FAILSAFE_MS);
    await done;
    expect(isPageSettled()).toBe(true);
    expect(env.props.size).toBe(0);
    expect(env.doc.startViewTransition).toBe(original);
  });
});
