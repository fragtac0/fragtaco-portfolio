import { describe, expect, it } from "vitest";
import { createNearGate, nearSchedule } from "./use-near";

/** A scheduler that holds callbacks until the test runs them. */
function manualSchedule() {
  const queue: Array<{ run: () => void; cancelled: boolean }> = [];
  const schedule = (run: () => void) => {
    const job = { run, cancelled: false };
    queue.push(job);
    return () => {
      job.cancelled = true;
    };
  };
  const flush = () => {
    for (const job of queue.splice(0)) if (!job.cancelled) job.run();
  };
  return { schedule, flush, size: () => queue.length };
}

describe("createNearGate", () => {
  it("fires once per kind, however many times it is hit before the callback runs", () => {
    const { schedule, flush, size } = manualSchedule();
    const fired: string[] = [];
    const gate = createNearGate(schedule, (kind) => fired.push(kind));
    gate.hit("reading");
    gate.hit("reading");
    gate.hit("reading");
    expect(size()).toBe(1);
    flush();
    expect(fired).toEqual(["reading"]);
  });

  it("does not fire a kind again after it has fired", () => {
    const { schedule, flush } = manualSchedule();
    const fired: string[] = [];
    const gate = createNearGate(schedule, (kind) => fired.push(kind));
    gate.hit("watching");
    flush();
    gate.hit("watching");
    flush();
    expect(fired).toEqual(["watching"]);
  });

  it("keeps the kinds apart", () => {
    const { schedule, flush } = manualSchedule();
    const fired: string[] = [];
    const gate = createNearGate(schedule, (kind) => fired.push(kind));
    gate.hit("reading");
    gate.hit("watching");
    flush();
    expect(fired).toEqual(["reading", "watching"]);
  });

  it("fires nothing after cancel", () => {
    const { schedule, flush } = manualSchedule();
    const fired: string[] = [];
    const gate = createNearGate(schedule, (kind) => fired.push(kind));
    gate.hit("reading");
    gate.cancel();
    flush();
    expect(fired).toEqual([]);
  });
});

/** Timers turned by hand: the quiet wait and the idle wait each hold one callback. */
function handTimers() {
  const log: string[] = [];
  let quiet: (() => void) | null = null;
  let idle: (() => void) | null = null;
  const timers = {
    afterSettled: (_ms: number, fn: () => void) => {
      quiet = fn;
      return () => {
        quiet = null;
        log.push("quiet cancelled");
      };
    },
    whenIdle: (cb: () => void) => {
      idle = cb;
      return () => {
        idle = null;
        log.push("idle cancelled");
      };
    },
  };
  return { timers, log, endQuiet: () => quiet?.(), endIdle: () => idle?.() };
}

describe("nearSchedule", () => {
  it("for a page that was already there, waits for idle time only", () => {
    const t = handTimers();
    const ran: string[] = [];
    nearSchedule(t.timers, false)(() => ran.push("run"));
    t.endIdle();
    expect(ran).toEqual(["run"]);
  });

  it("for an arriving page waits for the quiet time and then for idle time", () => {
    const t = handTimers();
    const ran: string[] = [];
    nearSchedule(t.timers, true)(() => ran.push("run"));
    t.endIdle();
    expect(ran).toEqual([]);
    t.endQuiet();
    t.endIdle();
    expect(ran).toEqual(["run"]);
  });

  it("a cancel after the quiet time has passed also cancels the idle wait that started then, so nothing runs after the page has gone", () => {
    const t = handTimers();
    const ran: string[] = [];
    const cancel = nearSchedule(t.timers, true)(() => ran.push("run"));
    t.endQuiet();
    cancel();
    t.endIdle();
    expect(ran).toEqual([]);
    expect(t.log).toContain("idle cancelled");
  });

  it("a cancel before the quiet time has passed cancels the quiet wait", () => {
    const t = handTimers();
    nearSchedule(t.timers, true)(() => {})();
    expect(t.log).toEqual(["quiet cancelled"]);
  });
});
