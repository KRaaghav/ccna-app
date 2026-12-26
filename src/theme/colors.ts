// Semantic color tokens. Screens use these names, never raw hex values, so
// light and dark mode stay consistent. Every text/background pairing is
// checked for WCAG AA contrast in __tests__/theme-test.ts.

export type SixColors = [string, string, string, string, string, string];

export interface Colors {
  /** Page background (grouped iOS style). */
  background: string;
  /** Cards, sheets, list groups. */
  surface: string;
  /** Inset areas inside a surface: inputs, chips, tracks. */
  surfaceMuted: string;
  border: string;
  text: string;
  textSecondary: string;
  /** Placeholder text and disabled icons only (decorative, not for reading). */
  textTertiary: string;
  accent: string;
  accentPressed: string;
  accentSoft: string;
  onAccent: string;
  success: string;
  successSoft: string;
  danger: string;
  dangerSoft: string;
  warning: string;
  warningSoft: string;
  ai: string;
  aiSoft: string;
  /** Streak flame. */
  streak: string;
  terminalBg: string;
  terminalText: string;
  terminalInput: string;
  terminalError: string;
  overlay: string;
  /** Main call-to-action button: yellow with dark ink in both modes. */
  cta: string;
  onCta: string;
  /** Full-width dark bands (next stop, quiz footer). */
  hero: string;
  onHero: string;
  heroMuted: string;
  /** Equipment rack on the Labs tab. */
  rack: string;
  rackRail: string;
  onRack: string;
  plate: string;
  plateInk: string;
  plateMuted: string;
  /** Line color per exam section (1-6), for lines, dots, rings and charts — never for text. */
  topics: SixColors;
  /** The same six lines, adjusted to be readable as text on the page background. */
  topicsInk: SixColors;
}

export const light: Colors = {
  background: '#F7F8F4',
  surface: '#FFFFFF',
  surfaceMuted: '#E9ECEF',
  border: '#D3D8E0',
  text: '#14213A',
  textSecondary: '#4A5670',
  textTertiary: '#8590A6',
  accent: '#0062A8',
  accentPressed: '#004F88',
  accentSoft: '#DDEEFB',
  onAccent: '#FFFFFF',
  success: '#00734A',
  successSoft: '#D8F3E5',
  danger: '#BE0023',
  dangerSoft: '#FDE4E7',
  warning: '#8A4F00',
  warningSoft: '#FFF0CC',
  ai: '#6A3389',
  aiSoft: '#F2E6F9',
  streak: '#E85D00',
  terminalBg: '#0B1115',
  terminalText: '#B8F2C6',
  terminalInput: '#FFFFFF',
  terminalError: '#FF9D93',
  overlay: 'rgba(12, 20, 36, 0.5)',
  cta: '#FFCC1F',
  onCta: '#14213A',
  hero: '#14213A',
  onHero: '#FFFFFF',
  heroMuted: '#C8D1E4',
  rack: '#2F4A4C',
  rackRail: '#1C2F31',
  onRack: '#FFFFFF',
  plate: '#E4E3DA',
  plateInk: '#14213A',
  plateMuted: '#3F4A55',
  topics: ['#0077C8', '#E4002B', '#00965E', '#F28C00', '#7A3E9D', '#00A3AD'],
  topicsInk: ['#00609F', '#BE0023', '#007348', '#8F5000', '#6A3389', '#006C74'],
};

export const dark: Colors = {
  background: '#0D1526',
  surface: '#17213A',
  surfaceMuted: '#22304D',
  border: '#33425F',
  text: '#F3F6FC',
  textSecondary: '#AEBAD3',
  textTertiary: '#7382A0',
  accent: '#6BB9FF',
  accentPressed: '#93CCFF',
  accentSoft: '#173456',
  onAccent: '#0D1526',
  success: '#4FE09B',
  successSoft: '#0F3329',
  danger: '#FF8C99',
  dangerSoft: '#431A29',
  warning: '#FFC247',
  warningSoft: '#3B2D12',
  ai: '#D3A6F0',
  aiSoft: '#33224A',
  streak: '#FF8A2B',
  terminalBg: '#05090D',
  terminalText: '#B8F2C6',
  terminalInput: '#FFFFFF',
  terminalError: '#FF9D93',
  overlay: 'rgba(0, 0, 0, 0.6)',
  cta: '#FFCC1F',
  onCta: '#14213A',
  hero: '#1D2B4A',
  onHero: '#FFFFFF',
  heroMuted: '#C8D1E4',
  rack: '#1B2C2E',
  rackRail: '#101C1D',
  onRack: '#FFFFFF',
  plate: '#CDCCC2',
  plateInk: '#14213A',
  plateMuted: '#38434E',
  topics: ['#3D9BE9', '#FF4D67', '#1DB87A', '#FFA42B', '#B07ADA', '#22C1CB'],
  topicsInk: ['#6BB9FF', '#FF8C99', '#4FE09B', '#FFC247', '#D3A6F0', '#5FDCE4'],
};

/** Solid tiles, tab headers and list icons. The same in both modes, so the app keeps its colors at night. */
export const TILES: SixColors = ['#0077C8', '#E4002B', '#008552', '#F28C00', '#7A3E9D', '#00A3AD'];

/** The dark panel behind the streak fire. */
export const EMBER = { panel: '#3B1022', count: '#FFC04D', text: '#FFE3D1', track: '#6A3145' };

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** A darker version of a color, for the bottom edge of raised buttons and tiles. */
export function shade(hex: string, amount = 0.25): string {
  return '#' + channels(hex).map((v) => Math.round(v * (1 - amount)).toString(16).padStart(2, '0')).join('');
}

function luminance(hex: string): number {
  const [r, g, b] = channels(hex).map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** White or navy, whichever small text can be read in. */
export const inkOnSmall = (hex: string): string => (1.05 / (luminance(hex) + 0.05) >= 4.5 ? '#FFFFFF' : '#14213A');

/** White or navy for text on a solid color: white where it has solid contrast, otherwise navy. */
export function inkOn(hex: string): string {
  return 1.05 / (luminance(hex) + 0.05) >= 3.7 ? '#FFFFFF' : '#14213A';
}
