// Home's streak card: a warm flame card with the streak count, this week as
// little flames, the next milestone and your freezes. Turns calm and gray
// when there's no streak yet, so it never nags.

import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { addDays } from '../lib/streak';
import { radius, space, useTheme } from '../theme';
import { CardButton, Icon, Txt } from './ui';

// Fixed warm gradient: white text stays above 4.5:1 on both ends, in light and dark mode.
const FLAME_TOP = '#C2410C';
const FLAME_BOTTOM = '#7C2D12';
const WHITE = '#FFFFFF';
const SOFT = 'rgba(255,255,255,0.22)';

const MILESTONES = [3, 7, 14, 30, 50, 100, 200, 365];
const WEEKDAY = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export function nextMilestone(streak: number): number {
  return MILESTONES.find((m) => m > streak) ?? Math.ceil((streak + 1) / 100) * 100;
}

/** A flame that gently flickers (skipped with Reduce Motion). */
function Flame({ lit, size }: { lit: boolean; size: number }) {
  const reduce = useReducedMotion();
  const s = useSharedValue(1);
  useEffect(() => {
    if (!lit || reduce) return;
    s.set(withRepeat(withSequence(withTiming(1.08, { duration: 700, easing: Easing.inOut(Easing.sin) }), withTiming(0.96, { duration: 900, easing: Easing.inOut(Easing.sin) })), -1, true));
  }, [lit, reduce, s]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: s.get() }] }));
  return (
    <Animated.View style={style}>
      <Icon name="fire" solid size={size} color={lit ? '#FDBA74' : WHITE} />
    </Animated.View>
  );
}

interface Props {
  streak: number;
  longest: number;
  freezes: number;
  studiedToday: boolean;
  today: string;
  active: Set<string>;
  frozen: Set<string>;
  onPress: () => void;
}

export function StreakCard({ streak, longest, freezes, studiedToday, today, active, frozen, onPress }: Props) {
  const { colors } = useTheme();
  const hot = streak > 0;
  const goal = nextMilestone(streak);
  const prev = [...MILESTONES].reverse().find((m) => m <= streak) ?? 0;
  const toGo = goal - streak;
  const fg = hot ? WHITE : colors.text;
  const sub = hot ? 'rgba(255,255,255,0.88)' : colors.textSecondary;

  const message = !hot
    ? 'Answer one question to light your first flame.'
    : studiedToday
      ? `Safe for today! ${toGo} more day${toGo === 1 ? '' : 's'} to a ${goal}-day streak.`
      : freezes > 0
        ? 'Study today to keep it going. A freeze has your back if you can’t.'
        : 'Study today to keep your flame alive!';

  return (
    <CardButton
      onPress={onPress}
      accessibilityLabel={`${streak} day streak. ${message} ${freezes} streak freezes. Longest streak ${longest} days.`}
      style={{ padding: 0, overflow: 'hidden', backgroundColor: hot ? FLAME_BOTTOM : colors.surface }}
    >
      {hot && (
        <Svg style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} width="100%" height="100%">
          <Defs>
            <LinearGradient id="flame" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={FLAME_TOP} />
              <Stop offset="1" stopColor={FLAME_BOTTOM} />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#flame)" />
        </Svg>
      )}
      <View style={{ padding: space.lg, gap: space.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <View style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: hot ? SOFT : colors.surfaceMuted, alignItems: 'center', justifyContent: 'center' }}>
            {hot ? <Flame lit={studiedToday} size={36} /> : <Icon name="fire" size={32} color={colors.textTertiary} />}
          </View>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
              <Txt variant="largeTitle" color={fg} style={{ fontVariant: ['tabular-nums'] }}>
                {streak}
              </Txt>
              <Txt variant="headline" color={fg}>
                day streak
              </Txt>
            </View>
            {longest > streak && (
              <Txt variant="caption" color={sub}>
                Best: {longest} days
              </Txt>
            )}
          </View>
          <View style={{ alignItems: 'center', backgroundColor: hot ? SOFT : colors.surfaceMuted, borderRadius: radius.md, paddingHorizontal: space.sm, paddingVertical: 6 }}>
            <Txt variant="headline" color={fg}>
              🧊 {freezes}
            </Txt>
            <Txt variant="caption" color={sub}>
              {freezes === 1 ? 'freeze' : 'freezes'}
            </Txt>
          </View>
        </View>

        {/* This week: a flame for each study day, ice for frozen ones. */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {Array.from({ length: 7 }, (_, i) => {
            const day = addDays(today, i - 6);
            const on = active.has(day);
            const ice = !on && frozen.has(day);
            const isToday = day === today;
            const [y, m, d] = day.split('-').map(Number);
            const wd = WEEKDAY[new Date(y, m - 1, d).getDay()];
            return (
              <View key={day} style={{ alignItems: 'center', gap: 4 }} accessible accessibilityLabel={`${isToday ? 'Today' : day}: ${on ? 'studied' : ice ? 'freeze used' : 'no study'}`}>
                <View
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 18,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: on ? (hot ? WHITE : colors.streak) : hot ? SOFT : colors.surfaceMuted,
                    borderWidth: isToday ? 2 : 0,
                    borderColor: hot ? WHITE : colors.accent,
                    borderStyle: isToday && !on ? 'dashed' : 'solid',
                  }}
                >
                  {on ? <Icon name="fire" solid size={18} color={hot ? FLAME_TOP : WHITE} /> : ice ? <Txt variant="footnote">🧊</Txt> : null}
                </View>
                <Txt variant="caption" color={sub} weight={isToday ? '700' : '400'}>
                  {isToday ? 'Today' : wd}
                </Txt>
              </View>
            );
          })}
        </View>

        {/* Next milestone */}
        <View style={{ gap: 6 }}>
          <View style={{ height: 8, borderRadius: 4, backgroundColor: hot ? SOFT : colors.surfaceMuted, overflow: 'hidden' }}>
            <View style={{ width: `${Math.min(100, ((streak - prev) / (goal - prev)) * 100)}%`, height: '100%', borderRadius: 4, backgroundColor: hot ? WHITE : colors.streak }} />
          </View>
          <Txt variant="footnote" color={sub} weight={hot && !studiedToday ? '600' : '400'}>
            {message}
          </Txt>
        </View>
      </View>
    </CardButton>
  );
}
