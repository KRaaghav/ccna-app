// WCAG AA contrast checks for every text/background pairing the app uses.

import { Colors, dark, EMBER, inkOn, inkOnSmall, light, TILES } from '../src/theme/colors';

function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

type Pair = [keyof Colors, keyof Colors, number];

// [foreground, background, minimum ratio] — 4.5 for body text, 3 for large/bold text and icons.
const PAIRS: Pair[] = [
  ['text', 'background', 4.5],
  ['text', 'surface', 4.5],
  ['text', 'surfaceMuted', 4.5],
  ['textSecondary', 'background', 4.5],
  ['textSecondary', 'surface', 4.5],
  ['textSecondary', 'surfaceMuted', 4.5],
  ['accent', 'surface', 4.5],
  ['accent', 'background', 4.5],
  ['accent', 'accentSoft', 4.5],
  ['onAccent', 'accent', 4.5],
  ['success', 'surface', 4.5],
  ['success', 'successSoft', 4.5],
  ['danger', 'surface', 4.5],
  ['danger', 'dangerSoft', 4.5],
  ['warning', 'surface', 4.5],
  ['warning', 'warningSoft', 4.5],
  ['ai', 'surface', 4.5],
  ['ai', 'aiSoft', 4.5],
  ['streak', 'surface', 3],
  ['terminalText', 'terminalBg', 4.5],
  ['terminalError', 'terminalBg', 4.5],
  ['terminalInput', 'terminalBg', 4.5],
  ['border', 'surface', 1.1],
  ['onCta', 'cta', 4.5],
  ['onHero', 'hero', 4.5],
  ['heroMuted', 'hero', 4.5],
  ['onRack', 'rack', 4.5],
  ['plateInk', 'plate', 4.5],
  ['plateMuted', 'plate', 4.5],
];

it('small text on tiles, tab headers and the fire panel is readable', () => {
  for (const t of TILES) expect(contrast(inkOnSmall(t), t)).toBeGreaterThanOrEqual(4.5);
  for (const t of [EMBER.count, EMBER.text]) {
    expect(contrast(t, EMBER.panel)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t, EMBER.track)).toBeGreaterThanOrEqual(4.5);
  }
});

describe.each([
  ['light', light],
  ['dark', dark],
])('%s theme contrast', (_name, c) => {
  it.each(PAIRS)('%s on %s ≥ %s', (fg, bg, min) => {
    expect(contrast(c[fg] as string, c[bg] as string)).toBeGreaterThanOrEqual(min);
  });

  // Labels on solid tiles are bold and 14pt or larger.
  it('ink on solid tiles and buttons is readable', () => {
    for (const t of [...c.topics, c.success, c.danger]) expect(contrast(inkOn(t), t)).toBeGreaterThanOrEqual(3.7);
  });

  it('line names are readable as text', () => {
    for (const t of c.topicsInk) expect(contrast(t, c.background)).toBeGreaterThanOrEqual(4.5);
  });

  // Section colors are the transit lines. Color alone never carries meaning: every use
  // is paired with a text label, and text uses topicsInk instead.
  it('topic colors stay distinguishable from the surface', () => {
    for (const t of c.topics) expect(contrast(t, c.surface)).toBeGreaterThanOrEqual(1.8);
  });
});
