/** The two characters of a plain chip for a fact with no picture: the first character of its first two words, in capitals ("Ascendant 1" gives "A1"). */
export function factMark(title: string): string {
  const letters = title
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => [...word][0] ?? "");
  return letters.join("").toUpperCase();
}
