// The streak: a living flame, the day count, this week, and the next
// milestone. The flame is gray until you study, so the first answer lights it.

import React from 'react';
import { useWindowDimensions, View } from 'react-native';
import { addDays } from '../lib/streak';
import { space, useTheme } from '../theme';
import { Flame, IceCube } from './Flame';
import { Card, Icon, ProgressBar, Txt } from './ui';

const MILESTONES = [3, 7, 14, 30, 50, 100, 200, 365];
const WEEKDAY = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export function nextMilestone(streak: number): number {
  return MILESTONES.find((m) => m > streak) ?? Math.ceil((streak + 1) / 100) * 100;
}

/** The last seven days: a flame for study days, ice for freezes, a dashed ring for today. */
export function WeekRow({ today, active, frozen, ink, sub }: { today: string; active: Set<string>; frozen: Set<string>; ink?: string; sub?: string }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      {Array.from({ length: 7 }, (_, i) => {
        const day = addDays(today, i - 6);
        const on = active.has(day);
        const ice = !on && frozen.has(day);
        const isToday = day === today;
        const [y, m, d] = day.split('-').map(Number);
        return (
          <View key={day} style={{ alignItems: 'center', gap: 4 }} accessible accessibilityLabel={`${isToday ? 'Today' : day}: ${on ? 'studied' : ice ? 'freeze used' : 'no study'}`}>
            <View
              style={{
                width: 38,
                height: 38,
                borderRadius: 12,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: on ? '#FF7A1A' : ice ? '#D6F0FD' : 'transparent',
                borderWidth: on || ice ? 0 : 2.5,
                borderBottomWidth: on ? 4 : ice ? 0 : 2.5,
                borderColor: on ? '#C94F00' : isToday ? colors.streak : (sub ?? colors.border),
                borderStyle: isToday && !on ? 'dashed' : 'solid',
              }}
            >
              {on ? <Icon name="fire" solid size={21} color="#FFFFFF" /> : ice ? <IceCube size={24} /> : null}
            </View>
            <Txt variant="caption" color={ink ?? (isToday ? colors.text : colors.textSecondary)} weight={isToday ? '700' : '600'}>
              {isToday ? 'Today' : WEEKDAY[new Date(y, m - 1, d).getDay()]}
            </Txt>
          </View>
        );
      })}
    </View>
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
}

export function StreakCard({ streak, longest, freezes, studiedToday, today, active, frozen }: Props) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const goal = nextMilestone(streak);
  const prev = [...MILESTONES].reverse().find((m) => m <= streak) ?? 0;
  const toGo = goal - streak;
  const message =
    streak === 0
      ? 'Answer one question to light your flame.'
      : studiedToday
        ? `Safe for today. ${toGo} more day${toGo === 1 ? '' : 's'} to a ${goal}-day streak.`
        : freezes > 0
          ? 'Study today to relight it. A freeze has your back if you can’t.'
          : 'Study today to keep your flame alive.';

  return (
    <Card accessible accessibilityLabel={`${streak} day streak. ${message} ${freezes} streak freezes. Longest streak ${longest} days.`} style={{ gap: space.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: width < 350 ? space.xs : space.md }}>
        <Flame size={width < 350 ? 56 : 82} lit={studiedToday && streak > 0} sparks />
        <View style={{ flex: 1 }}>
          <Txt variant="largeTitle" style={{ fontSize: 54, lineHeight: 60, fontVariant: ['tabular-nums'] }} maxFontSizeMultiplier={1.3}>
            {streak}
          </Txt>
          <Txt variant="headline">day streak</Txt>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <IceCube />
            <Txt variant="subhead" weight="700">
              {freezes} {freezes === 1 ? 'freeze' : 'freezes'}
            </Txt>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <Icon name="trophy" solid size={18} color={colors.topics[3]} />
            <Txt variant="subhead" weight="700">
              Best {longest}
            </Txt>
          </View>
        </View>
      </View>
      <WeekRow today={today} active={active} frozen={frozen} />
      <View style={{ gap: 6 }}>
        <ProgressBar value={(streak - prev) / (goal - prev)} height={10} color={colors.streak} label={`Progress to a ${goal}-day streak`} />
        <Txt variant="footnote" tone="secondary" weight={studiedToday ? '400' : '600'}>
          {message}
        </Txt>
      </View>
    </Card>
  );
}
