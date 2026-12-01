/** The site's ease for the reveal sweep: cubic-bezier(0.65, 0, 0.35, 1), slow at both ends. Maps 0..1 to 0..1. */
export function revealEase(t: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const x1 = 0.65;
  const y1 = 0;
  const x2 = 0.35;
  const y2 = 1;
  // find the curve parameter whose x is t (the curve's x is increasing), then read its y
  let lo = 0;
  let hi = 1;
  let m = 0.5;
  for (let k = 0; k < 24; k++) {
    m = (lo + hi) / 2;
    const x = 3 * (1 - m) * (1 - m) * m * x1 + 3 * (1 - m) * m * m * x2 + m * m * m;
    if (x < t) lo = m;
    else hi = m;
  }
  m = (lo + hi) / 2;
  return 3 * (1 - m) * (1 - m) * m * y1 + 3 * (1 - m) * m * m * y2 + m * m * m;
}
