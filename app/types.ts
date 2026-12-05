import type { MOMENT_ICONS } from "./content/experience-schema";

export type HomeSectionId = "about";
export type NavigationKey = "home" | "work";

export interface SiteHeroContent {
  name: string;
  roles: string;
}

export interface SiteHeroPainting {
  id: string;
  file: string;
  title: string;
  artist: string;
  year: number;
  focal: string;
  zoom?: number;
  orientation?: "landscape" | "portrait";
  sourcing?: "verify";
  missing?: boolean;
  /**
   * `data:image/jpeg;base64,...` of a 24 px wide copy; shown while the painting loads. The home
   * response leaves it empty for every painting but the first (the only one shown up front).
   */
  blur: string;
}

export interface SiteCreditsLink {
  type: "website" | "github" | "x";
  url: string;
}

export interface SiteCreditsFact {
  label: string;
  value: string;
}

/** One person the Credits card thanks: a name, what they were to the site, a paragraph and up to three links. */
export interface SiteCreditsPerson {
  name: string;
  role: string;
  blurb: string;
  /** A picture served from `public/`; the entry shows a tile with the name's first letter without one. */
  image?: string;
  links: SiteCreditsLink[];
}

export interface SiteCredits {
  people: SiteCreditsPerson[];
  facts: SiteCreditsFact[];
  thanks?: string;
}

export interface SiteBrainFact {
  title: string;
  note: string;
  /** A picture served from `public/`; the fact shows a stand-in until it has one. */
  image?: string;
}

export interface SiteBrain {
  rank: SiteBrainFact;
  chess: SiteBrainFact;
  cat: SiteBrainFact;
  team: SiteBrainFact;
}

export type BookStyle = "plain" | "band" | "block";

export interface SiteBook {
  id: string;
  title: string;
  author: string;
  pages: number;
  isbn: string;
  heightIn: number;
  aspect: number;
  /** The ground colour of the book: the spine before the cover's own colours arrive, the placeholder bar and the plain grid. */
  color: string;
  /** A picture of the real spine, a path served from `public/` (for example `/books/story-spine.webp`). Optional. */
  spine?: string;
  style: BookStyle;
  /** The spine design this book wears (a key of the series, spine-series.ts); defaults to its own id. */
  series?: string;
  note: string;
}

export interface SiteVideo {
  id: string;
  title: string;
  channel: string;
  channelUrl: string;
  subscribers: string | null;
  thumb: "sd" | "hq";
  /** The day it was published (YYYY-MM-DD), shown under a chosen video when the sync has it. */
  published?: string | null;
}

export interface SiteVideosFile {
  playlistId: string;
  syncedAt: string;
  items: SiteVideo[];
}

export interface SiteHomeContent {
  hero: SiteHeroContent;
  about: {
    title: string;
    who: string[];
    paragraphs: string[];
  };
  brain: SiteBrain;
  credits: SiteCredits;
}

export interface ReachOutAction {
  label: string;
  href: string;
}

export interface ReachOutSegment {
  title: string;
  description: string;
  actions: ReachOutAction[];
}

export interface ReachOutLane {
  id: string;
  label: string;
  title: string;
  description: string;
  actions: ReachOutAction[];
  segments?: ReachOutSegment[];
  options?: ReachOutAction[];
}

export interface SiteReachOutSection {
  eyebrow: string;
  title: string;
  description: string;
  lanes: ReachOutLane[];
}

export interface SiteNavigationItem {
  key: NavigationKey;
  label: string;
  href: string;
  visible: boolean;
}

export interface SiteSocialLink {
  label: string;
  url: string;
}

export type WorkSource = "youtube" | "instagram" | "vimeo" | "other";

export interface WorkVideo {
  id: string;
  title: string;
  for: string;
  year: number;
  url: string;
  cover?: string;
  source: WorkSource;
  /** YouTube's view count, written by `yarn sync:work`. A video without it shows no views line. */
  views?: number;
  /** Marks a long video for the featured grid. With none marked, the most viewed are featured. */
  featured?: boolean;
}

export interface WorkClient {
  id: string;
  name: string;
  /** Where the client's tag in the closing row goes. Without one the tag is plain text; adding it is one field. */
  url?: string;
  /** The next three are not read by any page yet, so they are optional. */
  handle?: string;
  avatar?: string;
  socials?: { type: "youtube" | "instagram" | "x" | "website"; url: string }[];
}

export interface WorkStackItem {
  id: string;
  mark: string;
  label: string;
  /** The app's own icon, a file under /stack/. With none, the two-letter mark is shown. */
  icon?: string;
}

export interface SiteWork {
  intro: { title: string; text: string };
  stack: WorkStackItem[];
  longForm: WorkVideo[];
  shortForm: WorkVideo[];
  clients: WorkClient[];
  /** The words after "a" in the top line, in the order they appear. */
  designations: string[];
  /**
   * The cell that leads the long form grid (the key keeps its first name; the page calls it "recent work"). `url` is where a click goes (a new tab);
   * `video` is a silent loop that plays in the cell while it is on screen, `poster` the picture shown until then. `label` and `line` are the
   * first tag and the line under it. With no `url` and no picture the cell is a plain frame.
   */
  showreel: { length: string; url?: string; poster?: string; video?: string; label?: string; line?: string };
  /** The closing "Reach out" block: its heading, its comment line, and the booking link for "Book a call" (https; with none the button opens the Mail link with the subject "Book a call"). */
  reachOut?: { title: string; line: string; callUrl?: string };
}

/** The icon of a milestone's bead on the map (Phosphor, fill weight; the nine names are `MOMENT_ICONS`, spec 9.3). */
export type ExperienceIcon = (typeof MOMENT_ICONS)[number];

export interface ExperienceMoment {
  id: string;
  /** `YYYY`, `YYYY-MM`, `YYYY-MM-DD`, or `now` (the last moment only). */
  date: string;
  /** The date as shown. */
  label: string;
  title: string;
  /** The part of the title shown struck through. */
  struck?: string;
  line: string;
  /** The icon on the milestone's bead. */
  icon: ExperienceIcon;
}

export interface ExperienceFact {
  id: string;
  text: string;
  source: string;
}

export interface SiteExperience {
  frame: { centre: { lon: number; lat: number }; spanDeg: number };
  /** `description` is the one quiet line under the title. */
  heading: { title: string; description: string };
  moments: ExperienceMoment[];
  /** The words of the map's controls: the Overview and My climb switch, and the "of" in a card's "3 of 9". */
  ui: { overview: string; climb: string; of: string };
  caption: { title: string; line: string; /** The fact shown with the caption (its height and width). */ factId: string; credit: string };
  /** Hand-placed points of the route, in order (the map's trail runs through them). */
  route: { lon: number; lat: number }[];
  /** The cliff round the mountain (Olympus Rupes), traced by the Gazetteer as a closed ring. */
  cliff: { source: string; points: { lon: number; lat: number }[] };
  /** The summit craters' outer extent in degrees (Olympus Paterae). */
  rim: { north: number; south: number; east: number; west: number; source: string };
  facts: ExperienceFact[];
}
