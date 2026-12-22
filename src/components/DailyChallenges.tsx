// Home card listing today's four challenges with progress and a sweep bonus.

import { router } from 'expo-router';
import React from 'react';
import { View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { DailyChallenge, subnetDifficultyForDay, SWEEP_BONUS_XP, topicOfTheDay } from '../lib/daily';
import { dayKey } from '../lib/streak';
import { radius, space, useTheme } from '../theme';
import { Card, Icon, ProgressBar, Pressy, Txt } from './ui';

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
  return (
    <Card style={{ gap: space.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
        <Icon name="flag" color={colors.accent} />
        <Txt variant="headline" style={{ flex: 1 }}>
          Daily challenges
        </Txt>
        <Txt variant="subhead" tone="secondary" style={{ fontVariant: ['tabular-nums'] }}>
          {done}/{challenges.length}
        </Txt>
      </View>
      {challenges.map((c) => (
        <Pressy
          key={c.id}
          onPress={() => open(c)}
          haptic="selection"
          pressScale={0.98}
          accessibilityLabel={`${c.title}. ${c.body}. ${c.done ? 'Done' : `${c.progress} of ${c.target}`}`}
          style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: 4 }}
        >
          <View
            style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              backgroundColor: c.done ? colors.success : colors.surfaceMuted,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {c.done ? (
              <Animated.View entering={ZoomIn}>
                <Icon name="check" size={20} color={colors.onAccent} />
              </Animated.View>
            ) : (
              <Icon name={c.icon} size={18} color={colors.textSecondary} />
            )}
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <Txt variant="subhead" weight="600" tone={c.done ? 'secondary' : 'primary'} style={{ textDecorationLine: c.done ? 'line-through' : 'none' }}>
              {c.title}
            </Txt>
            {c.target > 1 && !c.done ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
                <View style={{ flex: 1 }}>
                  <ProgressBar value={c.progress / c.target} height={5} label={c.title} />
                </View>
                <Txt variant="caption" tone="secondary">
                  {c.progress}/{c.target}
                </Txt>
              </View>
            ) : (
              <Txt variant="footnote" tone="secondary">
                {c.body}
              </Txt>
            )}
          </View>
          {!c.done && <Icon name="chevronRight" size={16} color={colors.textTertiary} />}
        </Pressy>
      ))}
      <View style={{ backgroundColor: swept ? colors.successSoft : colors.surfaceMuted, borderRadius: radius.md, padding: space.xs, flexDirection: 'row', gap: space.xs, alignItems: 'center' }}>
        <Icon name="trophy" size={18} solid={swept} color={swept ? colors.success : colors.textSecondary} />
        <Txt variant="footnote" tone={swept ? 'success' : 'secondary'} weight="600" style={{ flex: 1 }}>
          {swept ? `Clean sweep! +${SWEEP_BONUS_XP} XP earned today` : `Finish all ${challenges.length} for a +${SWEEP_BONUS_XP} XP bonus`}
        </Txt>
      </View>
    </Card>
  );
}
