/**
 * Intent on a box: the 3D scene behind it is only loaded and built once the visitor has shown they may open it. A pointer entering the box (a mouse
 * or a pen; a finger's "enter" is the start of a scroll as often as a press, so for touch the press itself is the signal), the box taking keyboard
 * focus, or a press on it. Pure, so the rule is tested without a browser.
 */
export type IntentEvent = {
  type: "pointerenter" | "focus" | "pointerdown";
  /** `PointerEvent.pointerType`: "mouse", "pen" or "touch" (absent for a focus event). */
  pointerType?: string;
};

export function isIntent(e: IntentEvent): boolean {
  switch (e.type) {
    case "pointerenter":
      return e.pointerType !== "touch";
    case "focus":
    case "pointerdown":
      return true;
  }
}
