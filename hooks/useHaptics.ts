import * as Haptics from 'expo-haptics';
import { useCallback } from 'react';
import { useSettings } from './useSettings';

/** Haptic feedback that respects the Settings toggle and never throws. */
export function useHaptics() {
  const { settings } = useSettings();
  const on = settings.haptics;
  return {
    success: useCallback(() => {
      if (on) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }, [on]),
    error: useCallback(() => {
      if (on) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
    }, [on]),
    tap: useCallback(() => {
      if (on) Haptics.selectionAsync().catch(() => {});
    }, [on]),
  };
}
