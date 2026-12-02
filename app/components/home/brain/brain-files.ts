/**
 * The brain loop's files in public/brain/. The names carry a version, because /brain/ is cached for a day and a week of stale-while-revalidate
 * (vercel.json): a regenerated loop under the same names would not reach a returning visitor for up to a week. Bump `BRAIN_VERSION` whenever
 * the loop is regenerated (scripts/brain/make-brain-loop.ts writes these names, and the page reads them from here; a test checks that the
 * three files exist).
 */
export const BRAIN_VERSION = "v1";

export const BRAIN_FILES = {
  mp4: `brain-loop-${BRAIN_VERSION}.mp4`,
  webm: `brain-loop-${BRAIN_VERSION}.webm`,
  poster: `brain-poster-${BRAIN_VERSION}.webp`,
} as const;

/** The addresses the page uses. */
export const brainUrl = (file: string): string => `/brain/${file}`;
