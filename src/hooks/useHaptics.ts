import * as Haptics from 'expo-haptics';
import { useMemo } from 'react';
import { useSettings } from './useSettings';

/** Popups often follow each other (results, streak, badge). Only the first one buzzes. */
const WIN_GAP_MS = 6000;
let lastWin = 0;

/**
 * Vibration is for outcomes only. Taps, navigation, choices and typing never
 * vibrate, so when the phone does buzz, it means something:
 * - right / wrong: one tap when an answer is graded (wrong is firmer)
 * - win: something is finished or earned (a lab, a pass, a badge, a streak)
 * - cue: "breathe in / out", for when your eyes are closed
 * Respects the Settings switch and never throws.
 */
export function useHaptics() {
  const { settings } = useSettings();
  const on = settings.haptics;
  return useMemo(() => {
    const run = (play: () => Promise<void>) => {
      if (on) play().catch(() => {});
    };
    return {
      right: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
      wrong: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)),
      win: () => {
        const now = Date.now();
        if (now - lastWin < WIN_GAP_MS) return;
        lastWin = now;
        run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
      },
      cue: () => run(() => Haptics.selectionAsync()),
    };
  }, [on]);
}
