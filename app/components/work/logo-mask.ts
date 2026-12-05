import { Children, cloneElement, isValidElement, type ReactElement, type ReactNode } from "react";
import { LOGO_NODES } from "../home/hero/logo-nodes";

/** The id the home page's logo gives its mask. Two copies of the logo in one document would share it, and the later one would draw with the first one's mask. */
const HOME_MASK_ID = "fragCut";
/** The id this page's logo gives its own. */
export const WORK_MASK_ID = "fragCutWork";
/** The id the work page's loader cover gives its logo: the cover is in the document with the page's own logo (and, during a page change, home's), so it needs a third. */
export const LOADER_MASK_ID = "fragCutLoader";

/** The id the page's edge layer (logo-art.tsx, the outline under the characters on small screens) gives its logo: one more copy in the same document, so one more id. */
export const EDGE_MASK_ID = "fragCutEdge";

const swap = (value: unknown, id: string): unknown => (typeof value === "string" ? value.split(HOME_MASK_ID).join(id) : value);

function rename(node: ReactNode, id: string): ReactNode {
  if (!isValidElement(node)) return node;
  const element = node as ReactElement<Record<string, unknown>>;
  const props: Record<string, unknown> = {};
  for (const key of ["id", "mask"]) if (key in element.props) props[key] = swap(element.props[key], id);
  const children = element.props.children as ReactNode;
  const renamed = children === undefined ? undefined : Children.map(children, (child) => rename(child, id));
  return cloneElement(element, props, ...(renamed === undefined ? [] : [renamed]));
}

/**
 * The logo's elements with the mask's id changed (and the elements that point at it), on a copy: the home page's logo (which no
 * other file may change) keeps `fragCut`, so the two can be in the document together, as during a page change, without clashing.
 */
export function logoNodes(id: string = WORK_MASK_ID): ReactNode[] {
  return LOGO_NODES.map((node) => rename(node, id));
}
