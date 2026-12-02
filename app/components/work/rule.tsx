/**
 * A hairline across the whole page between two sections, with a small plus where it crosses each side of the
 * column. Decorative.
 */
export default function Rule() {
  return (
    <div className="work-rule" aria-hidden="true">
      <i className="work-x" />
      <i className="work-x work-x-r" />
    </div>
  );
}
