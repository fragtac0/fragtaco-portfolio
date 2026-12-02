/** The two characters of a plain chip for a fact with no picture: the first character of its first two words, in capitals ("Ascendant 1" gives "A1"). */
export function factMark(title: string): string {
  const letters = title
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => [...word][0] ?? "");
  return letters.join("").toUpperCase();
}

/** Whether a picture has already failed: it has finished loading and has no width (an error that came before the page was hydrated is never heard). */
export function imageFailed(img: { complete: boolean; naturalWidth: number }): boolean {
  return img.complete && img.naturalWidth === 0;
}
