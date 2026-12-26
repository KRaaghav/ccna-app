import { useColorScheme } from 'react-native';
import { useSettings } from '../hooks/useSettings';
import { Colors, dark, light } from './colors';

export { dark, EMBER, inkOn, inkOnSmall, light, shade, TILES } from './colors';
export type { Colors } from './colors';
export * from './motion';
export * from './spacing';
export * from './typography';

/** Current palette, following Settings → Appearance (System by default). */
export function useTheme(): { colors: Colors; isDark: boolean } {
  const system = useColorScheme();
  const { settings } = useSettings();
  const isDark = settings.theme === 'system' ? system === 'dark' : settings.theme === 'dark';
  return { colors: isDark ? dark : light, isDark };
}

/** Section color for topic 1-6. */
export const topicColor = (colors: Colors, topic: number) => colors.topics[(topic - 1) % 6];
