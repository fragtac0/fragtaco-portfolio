/**
 * A comment marker ("//", "/*", "*\/") drawn in the site's accent. It is decoration: hidden from assistive technology, which
 * reads the words beside it exactly as before.
 */
export function Marker({ children }: { children: string }) {
  return (
    <span className="work-mark" aria-hidden="true">
      {children}
    </span>
  );
}

/** The quiet line under "Hey I am Aditya": its words in the ink colour, the markers round them in the accent. */
export function ConceptLine() {
  return (
    <span className="work-plate">
      <Marker>{"/* "}</Marker>Concept to publish, one person<Marker>{" */"}</Marker>
    </span>
  );
}
