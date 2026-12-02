import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Marker } from "./marks";
import Rule from "./rule";
import { LONG_COLUMNS, SHORT_COLUMNS, canShowAll, cellEdges, commentText, fillerCount, gridTracks, showAllLabel } from "./work-grid";

interface FeaturedGridProps<T extends { id: string }> {
  /** "long" or "short": the grid's columns and cell shape. */
  kind: "long" | "short";
  /** The name in the comment row and the grid's label: "Long form". */
  name: string;
  /** What shows first, and what "Show all" adds after it. */
  featured: readonly T[];
  rest: readonly T[];
  /** The showreel, first in the grid and covering 2 by 2 cells (long form only). */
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
 * One grid of the featured work with the rows around it: the comment row ("// Long form, 8 of 21"; the slashes are drawn, not read out), the grid, and
 * "Show all 21" under it when there is more than the first view. The first view is in the server's HTML. "Show all"
 * adds the rest in place (a short fade, each one a little after the last), updates the comment row, becomes "Show
 * fewer" and moves focus to the first one added. The last row is finished with empty ruled cells; how many depends on
 * the columns the screen has, so each count is rendered and the stylesheet shows the one that fits.
 */
export default function FeaturedGrid<T extends { id: string }>({ kind, name, featured, rest, reel, renderItem }: FeaturedGridProps<T>) {
  const [open, setOpen] = useState(false);
  const grid = useRef<HTMLUListElement>(null);
  const movesFocus = useRef(false);
  const gridId = useId();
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

  // after "Show all" is pressed, focus goes to the first cell added (its link, or the cell itself when it has none)
  useEffect(() => {
    if (!open || !movesFocus.current) return;
    movesFocus.current = false;
    const first = grid.current?.querySelector<HTMLElement>("[data-added]");
    (first?.querySelector<HTMLElement>("a") ?? first)?.focus();
  }, [open]);

  const toggle = () => {
    if (!open) movesFocus.current = true;
    setOpen(!open);
  };

  return (
    <>
      <Rule />
      <div className="work-col work-pad">
        <p className="work-cm" aria-live="polite">
          <Marker>{"// "}</Marker>
          {commentText(name, shown.length, total)}
        </p>
      </div>
      <Rule />
      <div className="work-col work-gridwrap">
        <ul ref={grid} id={gridId} className="work-grid" data-kind={kind} aria-label={name} style={tracks}>
          {reel ? (
            <li className="work-cell work-cell-reel" {...edgeAttrs(edges, 0)}>
              {reel}
            </li>
          ) : null}
          {shown.map((item, index) => {
            const added = index >= featured.length;
            const style = added ? ({ "--i": index - featured.length } as CSSProperties) : undefined;
            return (
              <li
                key={item.id}
                className="work-cell"
                data-added={added ? "" : undefined}
                style={style}
                tabIndex={added && kind === "short" ? -1 : undefined}
                {...edgeAttrs(edges, lead + index)}
              >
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
    </>
  );
}
