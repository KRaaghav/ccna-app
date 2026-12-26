// The streak: a fire that grows with it, the day count, this week, the next
// milestone, and every size the fire can reach.

import React from 'react';
import { useWindowDimensions, View } from 'react-native';
import { FLAME_STAGES, flameLine, flameStage } from '../lib/flame';
import { addDays } from '../lib/streak';
import { EMBER, radius, space, useTheme } from '../theme';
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
  const box = useWindowDimensions().width < 350 ? 32 : 38;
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
                width: box,
                height: box,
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

/** All seven fires, smallest first, with yours marked. */
function FireStages({ streak, studiedToday }: { streak: number; studiedToday: boolean }) {
  const now = flameStage(streak);
  const { width } = useWindowDimensions();
  return (
    <View style={{ borderRadius: radius.lg, backgroundColor: EMBER.panel, padding: space.sm, gap: space.sm }}>
      <View style={{ gap: 2 }}>
        <Txt variant="headline" color={EMBER.count}>
          {`Your fire: ${now.name}`}
        </Txt>
        <Txt variant="footnote" color={EMBER.text}>
          {flameLine(streak, studiedToday)}
        </Txt>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {FLAME_STAGES.map((s) => (
          <View key={s.name} style={{ flex: 1, alignItems: 'center', gap: 4, paddingVertical: 4, borderRadius: radius.sm, backgroundColor: s === now ? EMBER.track : 'transparent' }}>
            <View style={{ opacity: s.from <= streak ? 1 : 0.5 }}>
              <Flame size={width < 350 ? 24 : 32} streak={s.from} still />
            </View>
            <Txt variant="caption" weight="700" color={EMBER.text} maxFontSizeMultiplier={1.2}>
              {s.from}
            </Txt>
          </View>
        ))}
      </View>
      <Txt variant="caption" color={EMBER.text}>
        The number under each fire is the streak, in days, that gets you there.
      </Txt>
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
      ? 'Your fire is small. Answer one question to make it grow.'
      : studiedToday
        ? `Safe for today. ${toGo} more day${toGo === 1 ? '' : 's'} to a ${goal}-day streak.`
        : freezes > 0
          ? 'Study today to feed your fire. A freeze has your back if you can’t.'
          : 'Study today to keep your streak alive.';

  return (
    <Card accessible accessibilityLabel={`${streak} day streak. ${message} ${freezes} streak freezes. Longest streak ${longest} days.`} style={{ gap: space.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: width < 350 ? space.xs : space.md }}>
        <View style={{ borderRadius: radius.lg, backgroundColor: EMBER.panel, padding: space.sm, overflow: 'hidden' }}>
          <Flame size={width < 350 ? 48 : 76} streak={streak} resting={streak > 0 && !studiedToday} sparks />
        </View>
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
      <FireStages streak={streak} studiedToday={studiedToday} />
    </Card>
  );
}
