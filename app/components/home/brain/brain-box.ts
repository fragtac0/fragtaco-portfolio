/** The brain's box has the aspect ratio of its drawing, 1000 by 780 (scripts/brain/brain-shape.ts has the same numbers; a test keeps them equal). */
export const BRAIN_W = 1000;
export const BRAIN_H = 780;

/** Under this window width the section is a column (brain on top, the four items stacked): CSS `max-width: 899px`. */
export const COLUMN_BELOW = 900;

export const isColumn = (windowWidth: number): boolean => windowWidth < COLUMN_BELOW;
