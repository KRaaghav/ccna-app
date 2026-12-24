// 4-point grid. Use these instead of raw numbers for padding, margins and gaps.

export const space = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 40,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  pill: 999,
} as const;

/** Apple's recommended minimum touch target. */
export const TOUCH = 44;

/** Horizontal page margin; matches iOS list insets. */
export const GUTTER = space.md;

/** Widest a column of text and controls gets on a large window. */
export const PAGE = 760;
