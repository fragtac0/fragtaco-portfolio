import { nextDelayMs } from "./painting-cycle";

/**
 * When the next painting's picture is fetched. It used to start as soon as the first painting was shown (about three seconds into a first visit),
 * so a 0.5 to 0.6 MB picture was downloading and decoding while the page was still starting up. Now it is fetched a few seconds before it is needed:
 * the lead is 40% of the ten seconds between two changes, 4 s, enough to download (a 0.6 MB picture in 3 s needs under 1.6 Mbps) and decode on an
 * ordinary connection. It never starts earlier than 6 s after the first painting was shown, and not at all ahead of time on a data-saver connection,
 * where it loads when its turn comes. If it is not ready when the turn comes, the painting that is up stays until it is (the swap waits for it).
 */
export const FIRST_SETTLE_MS = 6000;

/** The share of the cycle that the lead takes. */
const LEAD_SHARE = 0.4;

/** How long before a change its picture is fetched (ms), from the cycle's own timing. */
export function preloadLeadMs(cycleMs: number = nextDelayMs()): number {
  return Math.round(cycleMs * LEAD_SHARE);
}

/**
 * How long from now to wait before fetching the next painting's picture, or null for "not ahead of time" (data saver: fetch it at its turn).
 * `untilSwap` is the time to the change, `sinceFirstShown` how long ago the first painting was shown, both in ms. Never negative; never sooner than
 * `FIRST_SETTLE_MS` after the first painting, and never sooner than the lead before the change.
 */
export function preloadWait(s: { untilSwap: number; sinceFirstShown: number; saveData: boolean }, lead: number = preloadLeadMs()): number | null {
  if (s.saveData) return null;
  return Math.max(0, s.untilSwap - lead, FIRST_SETTLE_MS - s.sinceFirstShown);
}

/** How long to wait to ask again when the page is not settled (a page change is running) at the moment the fetch is due. */
export const UNSETTLED_RETRY_MS = 1000;
