/**
 * The site's address and the words search engines and link previews get. This is the one place the address is written: changing the
 * domain means changing `origin` below (and nothing else in the code), then resubmitting the sitemap to Google Search Console.
 *
 * It is a TypeScript module and not a file in content/site/ because a route's `meta` also runs in the browser, where a JSON file could
 * not be read from disk; a plain import works on both sides. The words are fixed copy, so they are written here and not in the content files.
 * No em or en dash in any string.
 */
export const SITE = {
  /** The address, with the scheme and no trailing slash. The ONLY place it may appear under app/ and content/ (app/lib/site.test.ts checks). */
  origin: "https://fragtaco-portfolio.vercel.app",
  name: "FragTaco",
  person: "Aditya Bhoir",
  locale: "en_IN",
  /** The picture a pasted link shows (public/share.jpg, 1200 by 630). */
  share: {
    path: "/share.jpg",
    width: 1200,
    height: 630,
    alt: "The FragTaco logo over Raphael's School of Athens, with the name Aditya Bhoir above it and the line Editor - Creative - Design below it.",
  },
  /** The portrait the structured data names. */
  portraitPath: "/portraits/aditya.jpg",
} as const;

export type PageSeo = { title: string; description: string; path: string };

/** The three pages that are in the sitemap. Redirects (/timeline, /work/long-form, /work/short-form) are not pages and stay out. */
export const PAGES = {
  home: {
    path: "/",
    title: "Aditya Bhoir (FragTaco) - Creative Strategist, Mumbai",
    description:
      "Aditya Bhoir, known online as FragTaco, is a video editor and creative strategist from Mumbai. See his work for YouTube creators and brands, his experience, and how to reach him.",
  },
  work: {
    path: "/work",
    title: "Work - Aditya Bhoir (FragTaco)",
    description: "Videos, shorts and brand work by Aditya Bhoir (FragTaco), video editor and creative strategist from Mumbai.",
  },
  experience: {
    path: "/experience",
    title: "My experience - Aditya Bhoir (FragTaco)",
    description:
      "How Aditya Bhoir (FragTaco) went from engineering student to video editor, producer and freelance creative editor, told as a climb up Olympus Mons on Mars.",
  },
} as const satisfies Record<string, PageSeo>;

/** What a page with no meta of its own, and an error page, get. */
export const FALLBACK = {
  title: `${SITE.name} - ${SITE.person}`,
  description: PAGES.home.description,
} as const;
