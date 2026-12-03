/**
 * The closing "Reach out" block of the work page, as pure functions: where each of the two buttons goes. "Email me" goes where the
 * dock's Mail link goes. "Book a call" goes to the booking link when the content has one (`reachOut.callUrl`); until then it opens the
 * same Mail link with the subject "Book a call". No DOM, so the server renders the same answers the browser does.
 */
import { isExternalHref } from "../../utils/link";

/** The words of the block when the content has none of its own (`reachOut` in work.json is optional). */
export const REACH_OUT_DEFAULTS = { title: "Reach out", line: "Have something to make? Pick one." } as const;

/** The subject the call button puts on the mail while there is no booking link. */
export const CALL_SUBJECT = "Book a call";

/** The query parameter that holds the subject in a Gmail compose address. */
const GMAIL_SUBJECT = "su";
/** The query parameter that holds the subject in a mailto: address. */
const MAILTO_SUBJECT = "subject";

/** `url` with the query parameter `name` set to `value`: replaced where it stands, or added last. The other parameters keep their exact text. */
function withQueryParam(url: string, name: string, value: string): string {
  const hashAt = url.indexOf("#");
  const hash = hashAt === -1 ? "" : url.slice(hashAt);
  const noHash = hashAt === -1 ? url : url.slice(0, hashAt);
  const queryAt = noHash.indexOf("?");
  const base = queryAt === -1 ? noHash : noHash.slice(0, queryAt);
  const pairs = queryAt === -1 ? [] : noHash.slice(queryAt + 1).split("&").filter((pair) => pair !== "");
  const next = `${name}=${encodeURIComponent(value)}`;
  const isName = (pair: string) => pair.split("=")[0].toLowerCase() === name;
  const first = pairs.findIndex(isName);
  const result = first === -1 ? [...pairs, next] : pairs.flatMap((pair, i) => (i === first ? [next] : isName(pair) ? [] : [pair]));
  return `${base}?${result.join("&")}${hash}`;
}

/**
 * The mail link with a subject: a Gmail compose address (mail.google.com) gets its `su` set or replaced, a `mailto:` address its `subject`.
 * Any other address is returned as it is, because there is no way to ask it for a subject.
 */
export function withMailSubject(mail: string, subject: string): string {
  if (/^mailto:/i.test(mail)) return withQueryParam(mail, MAILTO_SUBJECT, subject);
  try {
    const url = new URL(mail);
    if (url.protocol === "https:" && url.hostname === "mail.google.com") return withQueryParam(mail, GMAIL_SUBJECT, subject);
  } catch {
    // not an address at all: leave it
  }
  return mail;
}

/** Where "Book a call" goes: the booking link if there is one (https only), else the mail link with the subject; null when it has neither. */
export function bookCallHref(callUrl: string | undefined, mail: string | undefined): string | null {
  if (callUrl && callUrl.startsWith("https://")) return callUrl;
  if (mail) return withMailSubject(mail, CALL_SUBJECT);
  return null;
}

export interface ReachOutLinks {
  call: string | null;
  email: string | null;
}

/** A mail link the page will draw: a `mailto:` or an `https:` address. Anything else (a `javascript:` address, for one) is not a mail link. */
export function safeMail(mail: string | undefined): string | undefined {
  return mail && /^(mailto:|https:\/\/)/i.test(mail) ? mail : undefined;
}

/** The two buttons' addresses. A button with no address is not drawn; with neither, the whole block is not. */
export function reachOutLinks(callUrl: string | undefined, mail: string | undefined): ReachOutLinks {
  const safe = safeMail(mail);
  return { call: bookCallHref(callUrl, safe), email: safe ?? null };
}

/** The accessible name of a button: its words, plus "opens in a new tab" when the link leaves in a new tab (a mailto: link does not). */
export function linkLabel(label: string, href: string): string {
  return isExternalHref(href) ? `${label}, opens in a new tab` : label;
}
