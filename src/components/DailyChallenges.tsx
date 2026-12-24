// Home's four daily challenges, drawn as stops on today's line.

import { router } from 'expo-router';
import React from 'react';
import { View } from 'react-native';
import { DailyChallenge, subnetDifficultyForDay, SWEEP_BONUS_XP, topicOfTheDay } from '../lib/daily';
import { dayKey } from '../lib/streak';
import { space, useTheme } from '../theme';
import { LineStops } from './LineStops';
import { Icon, SectionHeader, Txt } from './ui';

function open(c: DailyChallenge) {
  const day = dayKey();
  if (c.id === 'quiz') router.push({ pathname: '/quiz', params: { mode: 'daily' } });
  if (c.id === 'subnet') router.push({ pathname: '/subnet', params: { kind: 'ipv4', difficulty: subnetDifficultyForDay(day), daily: '1' } });
  if (c.id === 'cards') router.push('/flashcards');
  if (c.id === 'topic') router.push({ pathname: '/topic/[id]', params: { id: topicOfTheDay(day).id } });
}

export function DailyChallenges({ challenges, swept }: { challenges: DailyChallenge[]; swept: boolean }) {
  const { colors } = useTheme();
  const done = challenges.filter((c) => c.done).length;
  const nextId = challenges.find((c) => !c.done)?.id;
  return (
    <View style={{ gap: space.xxs }}>
      <SectionHeader
        title="Today’s goals"
        body="Four small goals that change every day. They reset at midnight."
        action={
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <Icon name="trophy" solid size={18} color={swept ? colors.success : colors.topics[3]} />
            <Txt variant="subhead" weight="700" tone={swept ? 'success' : 'secondary'}>
              {swept ? `+${SWEEP_BONUS_XP} XP earned` : `${done} of ${challenges.length}, +${SWEEP_BONUS_XP} XP for all`}
            </Txt>
          </View>
        }
      />
      <LineStops
        color={colors.topics[3]}
        stops={challenges.map((c) => ({
          id: c.id,
          title: c.title,
          body: c.body,
          icon: c.icon,
          value: c.target > 1 && !c.done ? `${c.progress}/${c.target}` : undefined,
          progress: c.target > 1 && c.progress > 0 ? c.progress / c.target : undefined,
          state: c.done ? 'done' : c.id === nextId ? 'next' : 'todo',
          onPress: () => open(c),
        }))}
      />
    </View>
  );
}
