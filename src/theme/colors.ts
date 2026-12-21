// Semantic color tokens. Screens use these names, never raw hex values, so
// light and dark mode stay consistent. Every text/background pairing is
// checked for WCAG AA contrast in __tests__/theme-test.ts.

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
  /** One color per exam section (1-6), for dots, rings and charts — never for text. */
  topics: [string, string, string, string, string, string];
}

export const light: Colors = {
  background: '#F2F3F7',
  surface: '#FFFFFF',
  surfaceMuted: '#ECEEF3',
  border: '#DFE2EA',
  text: '#11131C',
  textSecondary: '#555B6E',
  textTertiary: '#8C92A4',
  accent: '#4F46E5',
  accentPressed: '#4338CA',
  accentSoft: '#EAE9FD',
  onAccent: '#FFFFFF',
  success: '#137A3E',
  successSoft: '#E3F5EA',
  danger: '#C0271D',
  dangerSoft: '#FCE8E6',
  warning: '#8F5200',
  warningSoft: '#FDF0DA',
  ai: '#7134D8',
  aiSoft: '#F1EAFD',
  streak: '#C2410C',
  terminalBg: '#0D1017',
  terminalText: '#C8F2CF',
  terminalInput: '#FFFFFF',
  terminalError: '#FF9D93',
  overlay: 'rgba(10, 12, 20, 0.45)',
  // Validated categorical palette (dataviz reference, slots 1-6). Always shown with a text label.
  topics: ['#2a78d6', '#eb6834', '#1baf7a', '#eda100', '#e87ba4', '#008300'],
};

export const dark: Colors = {
  background: '#0A0B10',
  surface: '#15171F',
  surfaceMuted: '#1F222D',
  border: '#2A2E3B',
  text: '#F2F3F8',
  textSecondary: '#A9AFC0',
  textTertiary: '#6E7486',
  accent: '#8E88FF',
  accentPressed: '#A39EFF',
  accentSoft: '#25234B',
  onAccent: '#0A0B10',
  success: '#4ADE80',
  successSoft: '#0F2A1A',
  danger: '#FF8A80',
  dangerSoft: '#3A1513',
  warning: '#FBBF24',
  warningSoft: '#33260A',
  ai: '#C4A2FF',
  aiSoft: '#2A1E45',
  streak: '#FB923C',
  terminalBg: '#05070B',
  terminalText: '#B6F5C0',
  terminalInput: '#FFFFFF',
  terminalError: '#FF9D93',
  overlay: 'rgba(0, 0, 0, 0.6)',
  topics: ['#3987e5', '#d95926', '#199e70', '#c98500', '#d55181', '#008300'],
};
