// Type scale based on Apple's iOS Dynamic Type sizes, set in Overpass.
// Sizes scale with the user's text size setting; nothing is smaller than 12pt.

import { Platform, TextStyle } from 'react-native';

export const fontFamilyMono = Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' });

/** Overpass, drawn from highway signs. Android needs one family name per weight. */
export const font = {
  regular: 'Overpass_400Regular',
  semibold: 'Overpass_600SemiBold',
  bold: 'Overpass_700Bold',
  black: 'Overpass_900Black',
} as const;

export function fontForWeight(weight: TextStyle['fontWeight']): string {
  const w = Number(weight) || 400;
  return w >= 800 ? font.black : w >= 700 ? font.bold : w >= 500 ? font.semibold : font.regular;
}

export const type = {
  largeTitle: { fontSize: 31, lineHeight: 38, fontWeight: '800', letterSpacing: -0.4 },
  title1: { fontSize: 25, lineHeight: 31, fontWeight: '700', letterSpacing: -0.3 },
  title2: { fontSize: 21, lineHeight: 27, fontWeight: '700', letterSpacing: -0.2 },
  title3: { fontSize: 19, lineHeight: 24, fontWeight: '700', letterSpacing: -0.1 },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: '600' },
  body: { fontSize: 17, lineHeight: 23, fontWeight: '400' },
  callout: { fontSize: 16, lineHeight: 22, fontWeight: '400' },
  subhead: { fontSize: 15, lineHeight: 20, fontWeight: '400' },
  footnote: { fontSize: 14, lineHeight: 19, fontWeight: '400' },
  caption: { fontSize: 13, lineHeight: 17, fontWeight: '400' },
  mono: { fontSize: 14, lineHeight: 20, fontWeight: '400', fontFamily: fontFamilyMono },
} satisfies Record<string, TextStyle>;

/** SVG text doesn't inherit the app font, so it's set by name. */
export const SVG_FONT = font.bold;

export type TypeVariant = keyof typeof type;

/** Big numbers on stat tiles and results. */
export const numeric: TextStyle = { fontVariant: ['tabular-nums'] };
