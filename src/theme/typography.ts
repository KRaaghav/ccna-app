// Type scale taken from Apple's iOS Dynamic Type defaults ("Large" size).
// Sizes scale with the user's text size setting; nothing is smaller than 12pt.

import { Platform, TextStyle } from 'react-native';

export const fontFamilyMono = Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' });

export const type = {
  largeTitle: { fontSize: 34, lineHeight: 41, fontWeight: '700', letterSpacing: 0.4 },
  title1: { fontSize: 28, lineHeight: 34, fontWeight: '700', letterSpacing: 0.36 },
  title2: { fontSize: 22, lineHeight: 28, fontWeight: '700', letterSpacing: 0.35 },
  title3: { fontSize: 20, lineHeight: 25, fontWeight: '600', letterSpacing: 0.38 },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: '600', letterSpacing: -0.4 },
  body: { fontSize: 17, lineHeight: 22, fontWeight: '400', letterSpacing: -0.4 },
  callout: { fontSize: 16, lineHeight: 21, fontWeight: '400', letterSpacing: -0.3 },
  subhead: { fontSize: 15, lineHeight: 20, fontWeight: '400', letterSpacing: -0.2 },
  footnote: { fontSize: 13, lineHeight: 18, fontWeight: '400', letterSpacing: -0.1 },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '400', letterSpacing: 0 },
  mono: { fontSize: 14, lineHeight: 20, fontWeight: '400', fontFamily: fontFamilyMono },
} satisfies Record<string, TextStyle>;

/** SVG text doesn't inherit the app font; without this it falls back to a serif on web. */
export const SVG_FONT = Platform.select({ ios: 'System', android: 'sans-serif', default: '-apple-system, system-ui, sans-serif' });

export type TypeVariant = keyof typeof type;

/** Big numbers on stat tiles and results. */
export const numeric: TextStyle = { fontVariant: ['tabular-nums'] };
