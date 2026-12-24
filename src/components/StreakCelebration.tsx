// Full-screen moment the first time you study each day: the flame ignites, the
// count ticks up and today's square lights.

import { useSQLiteContext } from 'expo-sqlite';
import React, { useCallback, useEffect, useState } from 'react';
import { Modal, View } from 'react-native';
import Animated, { FadeInDown, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useHaptics } from '../hooks/useHaptics';
import { getDailyLog, getMeta, getSummary, setMeta } from '../lib/db';
import { dayKey } from '../lib/streak';
import { space, useTheme } from '../theme';
import { Confetti } from './Confetti';
import { Flame } from './Flame';
import { nextMilestone, WeekRow } from './StreakCard';
import { Button, CountUp, Txt } from './ui';

const KEY = 'streak_celebrated';

interface Moment {
  streak: number;
  longest: number;
  today: string;
  active: Set<string>;
  frozen: Set<string>;
}

/**
 * Shows the celebration at most once a day. Call `check` when a study session
 * ends; it resolves true if the celebration opened (then `onClose` runs later).
 */
export function useStreakCelebration(onClose?: () => void) {
  const db = useSQLiteContext();
  const [moment, setMoment] = useState<Moment | null>(null);
  const check = useCallback(async (): Promise<boolean> => {
    const today = dayKey();
    const [s, seen, log] = await Promise.all([getSummary(db), getMeta(db, KEY), getDailyLog(db)]);
    if (seen === today || s.streak < 1 || (s.today?.xp ?? 0) <= 0) return false;
    await setMeta(db, KEY, today);
    setMoment({
      streak: s.streak,
      longest: s.longest,
      today,
      active: new Set(log.filter((d) => d.xp > 0).map((d) => d.day)),
      frozen: new Set(log.filter((d) => d.frozen).map((d) => d.day)),
    });
    return true;
  }, [db]);
  const close = () => {
    setMoment(null);
    onClose?.();
  };
  return { check, celebration: moment ? <Celebration {...moment} onClose={close} /> : null };
}

function line(streak: number, longest: number): string {
  if (streak === 1) return 'You lit the flame. Come back tomorrow to keep it burning.';
  if ([3, 7, 14, 30, 50, 100, 200, 365].includes(streak)) return `${streak} days in a row. That’s a real milestone.`;
  if (streak >= longest) return 'This is your longest streak yet.';
  const goal = nextMilestone(streak);
  return `${goal - streak} more day${goal - streak === 1 ? '' : 's'} to reach ${goal}.`;
}

function Celebration({ streak, longest, today, active, frozen, onClose }: Moment & { onClose: () => void }) {
  const { colors } = useTheme();
  const haptics = useHaptics();
  const reduce = useReducedMotion();
  const pop = useSharedValue(reduce ? 1 : 0);
  const glow = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    if (!reduce) {
      pop.set(withDelay(250, withSequence(withTiming(1.22, { duration: 260 }), withSpring(1, { damping: 7, stiffness: 160 }))));
      glow.set(withDelay(300, withTiming(1, { duration: 700 })));
    }
    const t = setTimeout(() => haptics.win(), 300); // as the flame pops
    return () => clearTimeout(t);
    // Plays once when it opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const flame = useAnimatedStyle(() => ({ transform: [{ scale: pop.get() }] }));
  const halo = useAnimatedStyle(() => ({ opacity: 0.22 * glow.get(), transform: [{ scale: 0.5 + 0.5 * glow.get() }] }));
  return (
    <Modal visible animationType="fade" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.hero, padding: space.xl }}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.sm }}>
          <View style={{ alignItems: 'center', justifyContent: 'center' }}>
            <Animated.View style={[{ position: 'absolute', width: 300, height: 300, borderRadius: 150, backgroundColor: '#FF7A1A' }, halo]} />
            <Animated.View style={[{ transformOrigin: '50% 90%' }, flame]}>
              <Flame size={190} sparks face />
            </Animated.View>
          </View>
          <CountUp from={streak - 1} to={streak} delay={500} duration={450} variant="largeTitle" color="#FFB547" style={{ fontSize: 92, lineHeight: 100 }} maxFontSizeMultiplier={1.1} accessibilityLabel={`${streak} day streak`} />
          <Txt variant="title1" color={colors.onHero} center>
            day streak
          </Txt>
          <Animated.View entering={FadeInDown.delay(750)} style={{ alignSelf: 'center', width: '100%', maxWidth: 480, gap: space.lg, marginTop: space.lg }}>
            <WeekRow today={today} active={active} frozen={frozen} ink={colors.onHero} sub="#5A6A8C" />
            <Txt variant="body" color={colors.heroMuted} center>
              {line(streak, longest)}
            </Txt>
          </Animated.View>
        </View>
        <View style={{ width: '100%', maxWidth: 480, alignSelf: 'center' }}>
          <Button title="Keep going" onPress={onClose} />
        </View>
      </SafeAreaView>
      <Confetti count={30} />
    </Modal>
  );
}
