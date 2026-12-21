import { useColorScheme } from 'react-native';
import { dark, light, Palette } from '../lib/theme';
import { useSettings } from './useSettings';

/** Current colors, following the Settings choice (system / light / dark). */
export function useTheme(): { colors: Palette; isDark: boolean } {
  const system = useColorScheme();
  const { settings } = useSettings();
  const isDark = settings.theme === 'system' ? system === 'dark' : settings.theme === 'dark';
  return { colors: isDark ? dark : light, isDark };
}
