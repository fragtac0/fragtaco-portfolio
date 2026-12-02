/**
 * When the brain's video loads and plays. It is a pre-made loop: nothing is computed in the browser, but it still costs a decoder, so it only
 * loads when the section is near the screen, plays only while it is on screen and nothing hides or busies the page, and otherwise sits on its
 * poster. Reduced motion, Save-Data, and a video that failed or whose play was refused (Low Power Mode, a browser's autoplay rules), keep the poster as a
 * still picture and load nothing. Pure, so every case is tested.
 */
export type VideoGate = {
  /** The section is within a screen or so of the viewport (the observer's margin). */
  near: boolean;
  /** The video is on the screen. */
  onScreen: boolean;
  /** The tab is visible. */
  tab: boolean;
  /** No page change is running. */
  settled: boolean;
  /** A layer covers the page. */
  covered: boolean;
  /** The visitor asked for reduced motion. */
  reduced: boolean;
  /** The video failed to load, or the browser refused to play it. */
  failed: boolean;
  /** The visitor asked to save data (`navigator.connection.saveData`): the 1.4 MB loop is not loaded, the still picture stays. */
  saveData: boolean;
};

export type VideoPlan = {
  /** The file may be fetched (preload goes from none to auto). Once loaded it stays loaded. */
  load: boolean;
  /** It plays now; false means it is paused. */
  play: boolean;
};

export function videoPlan(g: VideoGate): VideoPlan {
  const load = g.near && !g.reduced && !g.failed && !g.saveData;
  return { load, play: load && g.onScreen && g.tab && g.settled && !g.covered };
}
