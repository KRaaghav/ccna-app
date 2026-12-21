import * as Haptics from 'expo-haptics';
import { useMemo } from 'react';
import { useSettings } from './useSettings';

export type HapticKind = 'none' | 'light' | 'medium' | 'selection' | 'success' | 'error' | 'warning';

/**
 * Haptics with fixed meanings (per Apple's guidelines):
 * - success / error: the result of an answer or task
 * - light: primary button presses
 * - selection: picking an option, chip or toggle
 * - warning: before a destructive action
 * They respect the Settings switch and never throw.
 */
export function useHaptics() {
  const { settings } = useSettings();
  const on = settings.haptics;
  return useMemo(() => {
    const play = (kind: HapticKind) => {
      if (!on || kind === 'none') return;
      const p =
        kind === 'light'
          ? Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
          : kind === 'medium'
            ? Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
            : kind === 'selection'
              ? Haptics.selectionAsync()
              : Haptics.notificationAsync(
                  kind === 'success'
                    ? Haptics.NotificationFeedbackType.Success
                    : kind === 'error'
                      ? Haptics.NotificationFeedbackType.Error
                      : Haptics.NotificationFeedbackType.Warning,
                );
      p.catch(() => {});
    };
    return {
      play,
      success: () => play('success'),
      error: () => play('error'),
      tap: () => play('light'),
      select: () => play('selection'),
      warn: () => play('warning'),
    };
  }, [on]);
}
