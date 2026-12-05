import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import Rule from "./rule";
import { LONG_COLUMNS, SHORT_COLUMNS, canShowAll, cellEdges, fillerCount, gridTracks, showAllLabel } from "./work-grid";

interface FeaturedGridProps<T extends { id: string }> {
  /** "long" or "short": the grid's columns and cell shape. */
  kind: "long" | "short";
  /** The grid's heading, written as it is read: "Featured Long Form" (the stylesheet makes it capitals). It is the grid's label too. */
  heading: string;
  /** What shows first, and what "Show all" adds after it. */
  featured: readonly T[];
  rest: readonly T[];
  /** The showreel, first in the grid and covering the cells work-grid.ts reelSpan says (long form only). */
  reel?: ReactNode;
  /** What goes inside one item's cell. `index` counts from the first item after the reel. */
  renderItem: (item: T, index: number) => ReactNode;
}

const COLUMNS = { long: LONG_COLUMNS, short: SHORT_COLUMNS } as const;

/** The sides of the column a cell touches, for each of the three column counts, as the attributes the stylesheet reads (left out where it touches neither). */
function edgeAttrs(edges: string[][], at: number): Record<string, string> {
  const out: Record<string, string> = {};
  edges.forEach((tier, t) => {
    if (tier[at]) out[`data-e${t}`] = tier[at];
  });
  return out;
}

/**
 * One grid of the featured work with the rows around it: its heading (an h2 in a ruled row, which labels the grid), the grid, "Show all 21"
 * under it when there is more than the first view, and a closing rule, so that one grid's rows end where the next begin (the rule above the
 * first heading is the page's). The first view is in the server's HTML. "Show all" adds the rest in place (a short fade, each one a little
 * after the last), becomes "Show fewer" and moves focus to the first one added; the button's own words ("Show all 21", "Show fewer") are
 * what a screen reader is told. The last row is finished with empty ruled cells; how many depends on the columns the screen has, so each
 * count is rendered and the stylesheet shows the one that fits.
 */
export default function FeaturedGrid<T extends { id: string }>({ kind, heading, featured, rest, reel, renderItem }: FeaturedGridProps<T>) {
  const [open, setOpen] = useState(false);
  const grid = useRef<HTMLUListElement>(null);
  const movesFocus = useRef(false);
  const gridId = useId();
  const headingId = useId();
  const total = featured.length + rest.length;
  const expandable = canShowAll(total, featured.length);
  const shown = open && expandable ? [...featured, ...rest] : featured;
  const columns = COLUMNS[kind];
  // for each column count: the empty cells that finish the last row, and which side of the column every cell touches (20px there, 10px beside a neighbour)
  const fills = columns.map((cols) => fillerCount(shown.length, cols, Boolean(reel)));
  const lead = reel ? 1 : 0;
  // the tracks for the three column counts: the edge ones 10px wider, so every picture is the same width (work.css reads these)
  const tracks = Object.fromEntries(columns.map((cols, t) => [`--t${t}`, gridTracks(cols)])) as CSSProperties;
  const edges = columns.map((cols, t) => cellEdges(lead + shown.length + fills[t], cols, Boolean(reel)));

  // after "Show all" is pressed, focus goes to the link of the first cell added (every cell of both grids is one link)
  useEffect(() => {
    if (!open || !movesFocus.current) return;
    movesFocus.current = false;
    grid.current?.querySelector<HTMLElement>("[data-added] a")?.focus();
  }, [open]);

  const toggle = () => {
    if (!open) movesFocus.current = true;
    setOpen(!open);
  };

  return (
    <>
      <div className="work-col work-pad">
        <h2 id={headingId} className="work-fh">
          {heading}
        </h2>
      </div>
      <Rule />
      <div className="work-col work-gridwrap">
        <ul ref={grid} id={gridId} className="work-grid" data-kind={kind} aria-labelledby={headingId} style={tracks}>
          {reel ? (
            <li className="work-cell work-cell-reel" {...edgeAttrs(edges, 0)}>
              {reel}
            </li>
          ) : null}
          {shown.map((item, index) => {
            const added = index >= featured.length;
            const style = added ? ({ "--i": index - featured.length } as CSSProperties) : undefined;
            return (
              <li key={item.id} className="work-cell" data-added={added ? "" : undefined} style={style} {...edgeAttrs(edges, lead + index)}>
                {renderItem(item, index)}
              </li>
            );
          })}
          {columns.map((_, tier) =>
            Array.from({ length: fills[tier] }, (__, n) => (
              <li
                key={`fill-${tier}-${n}`}
                className="work-cell work-fill"
                data-tier={tier}
                aria-hidden="true"
                {...edgeAttrs(edges, lead + shown.length + n)}
              />
            )),
          )}
        </ul>
      </div>
      {expandable ? (
        <>
          <Rule />
          <div className="work-col work-pad">
            <button type="button" className="work-pill" aria-expanded={open} aria-controls={gridId} onClick={toggle}>
              {showAllLabel(open, total)}
            </button>
          </div>
        </>
      ) : null}
      <Rule />
    </>
  );
}
