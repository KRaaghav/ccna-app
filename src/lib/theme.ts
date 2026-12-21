// Colors and spacing. One accent color (indigo); every color pair is checked
// for at least WCAG AA contrast (4.5:1 for text).

export interface Palette {
  bg: string;
  card: string;
  cardAlt: string;
  border: string;
  text: string;
  textMuted: string;
  accent: string;
  accentSoft: string;
  onAccent: string;
  success: string;
  successSoft: string;
  danger: string;
  dangerSoft: string;
  warning: string;
  warningSoft: string;
  ai: string;
  terminalBg: string;
  terminalText: string;
}

export const light: Palette = {
  bg: '#F5F6FA',
  card: '#FFFFFF',
  cardAlt: '#EEF0F6',
  border: '#DDE1EA',
  text: '#12141C',
  textMuted: '#5A6072',
  accent: '#4F46E5',
  accentSoft: '#E7E6FD',
  onAccent: '#FFFFFF',
  success: '#127A4B',
  successSoft: '#DDF5E9',
  danger: '#B42318',
  dangerSoft: '#FDE6E4',
  warning: '#8A5300',
  warningSoft: '#FFF1D6',
  ai: '#7A3EC8',
  terminalBg: '#0E1117',
  terminalText: '#D7F7DC',
};

export const dark: Palette = {
  bg: '#0B0D13',
  card: '#161922',
  cardAlt: '#1F2330',
  border: '#2A2F3D',
  text: '#F1F2F6',
  textMuted: '#A3A9BA',
  accent: '#8B85FF',
  accentSoft: '#25234A',
  onAccent: '#0B0D13',
  success: '#4ADE94',
  successSoft: '#123326',
  danger: '#FF7A70',
  dangerSoft: '#3A1714',
  warning: '#FFC266',
  warningSoft: '#3A2A0E',
  ai: '#C49BFF',
  terminalBg: '#05070B',
  terminalText: '#B6F5C0',
};

export const radius = { sm: 10, md: 16, lg: 24, pill: 999 } as const;
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

/** Per-topic colors for rings and charts. Chosen to read on both themes. */
export const topicColors = ['#4F7CFF', '#14B8A6', '#F59E0B', '#EC4899', '#EF4444', '#8B5CF6'];
