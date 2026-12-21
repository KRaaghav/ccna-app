import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { Button, Card, EmptyState, Icon, ProgressBar, Screen, SectionHeader, SkeletonScreen, Tag, Txt } from '../components/ui';
import { useFocusLoad } from '../hooks/useLoad';
import { useSettings } from '../hooks/useSettings';
import { getMastery } from '../lib/db';
import { dayKey } from '../lib/streak';
import { buildStudyPlan } from '../lib/studyPlan';
import { TOPIC_IDS, TOPICS } from '../lib/types';
import { enter, space, topicColor, useTheme } from '../theme';

export default function Plan() {
  const db = useSQLiteContext();
  const { settings } = useSettings();
  const { colors } = useTheme();
  const { data: mastery } = useFocusLoad(() => getMastery(db));

  if (!settings.examDate) {
    return (
      <Screen>
        <EmptyState icon="calendar" title="Set your exam date" body="Your plan is built from your exam date and weekly study hours." actionLabel="Open Settings" onAction={() => router.push('/settings')} />
      </Screen>
    );
  }
  if (!mastery) {
    return (
      <Screen>
        <SkeletonScreen rows={4} />
      </Screen>
    );
  }

  const plan = buildStudyPlan(dayKey(), settings.examDate, settings.hoursPerWeek, mastery);
  const maxHours = Math.max(1, ...Object.values(plan.topicHours));

  return (
    <Screen>
      <Card style={{ gap: space.xs }}>
        <Txt variant="title2">
          {plan.weeksLeft} week{plan.weeksLeft === 1 ? '' : 's'} · {settings.hoursPerWeek}h a week
        </Txt>
        <Txt variant="footnote" tone="secondary">
          This plan updates as your mastery changes. Weaker sections get more time.
        </Txt>
        <Button size="md" kind="secondary" title="Change hours or date" onPress={() => router.push('/settings')} />
      </Card>

      <SectionHeader title="Where your time goes" />
      <Card style={{ gap: space.sm }}>
        {TOPIC_IDS.map((t) => (
          <View key={t} style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row' }}>
              <Txt variant="subhead" style={{ flex: 1 }}>
                {TOPICS[t].name}
              </Txt>
              <Txt variant="subhead" tone="secondary" style={{ fontVariant: ['tabular-nums'] }}>
                {plan.topicHours[t]}h
              </Txt>
            </View>
            <ProgressBar value={plan.topicHours[t] / maxHours} color={topicColor(colors, t)} height={6} label={`${TOPICS[t].name}: ${plan.topicHours[t]} hours`} />
          </View>
        ))}
      </Card>

      <SectionHeader title="Week by week" />
      {plan.weeks.map((w, i) => (
        <Animated.View key={w.week} entering={enter(i)}>
          <Card style={[{ gap: space.xs }, i === 0 && { borderColor: colors.accent, borderWidth: 2 }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Txt variant="headline" style={{ flex: 1 }}>
                Week {w.week}
                {i === 0 ? ' · this week' : ''}
                {w.week === plan.weeksLeft ? ' · final review' : ''}
              </Txt>
              <Txt variant="footnote" tone="secondary">
                from {w.startDay.slice(5)}
              </Txt>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }}>
              {w.focus.map((t) => (
                <Tag key={t} label={TOPICS[t].short} color={topicColor(colors, t)} />
              ))}
            </View>
            {w.tasks.map((task, j) => (
              <View key={j} style={{ flexDirection: 'row', gap: space.xs }}>
                <Icon name="check" size={18} color={colors.accent} />
                <Txt variant="callout" style={{ flex: 1 }}>
                  {task}
                </Txt>
              </View>
            ))}
          </Card>
        </Animated.View>
      ))}
    </Screen>
  );
}
