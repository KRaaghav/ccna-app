import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React from 'react';
import { View } from 'react-native';
import { Button, Card, Empty, ProgressBar, Row, Screen, SectionTitle, Tag, Txt } from '../components/legacy';
import { useFocusLoad } from '../hooks/useLoad';
import { useSettings } from '../hooks/useSettings';
import { useTheme } from '../hooks/useTheme';
import { getMastery } from '../lib/db';
import { dayKey } from '../lib/streak';
import { buildStudyPlan } from '../lib/studyPlan';
import { TOPIC_IDS, TOPICS } from '../lib/types';
import { topicColors } from '../lib/theme';

export default function Plan() {
  const db = useSQLiteContext();
  const { settings } = useSettings();
  const { colors } = useTheme();
  const { data: mastery } = useFocusLoad(() => getMastery(db));

  if (!settings.examDate) {
    return (
      <Screen edges={[]}>
        <Empty icon="📅" title="Set your exam date first" body="Your plan is built from your exam date and weekly hours." />
        <Button title="Open Settings" onPress={() => router.push('/settings')} />
      </Screen>
    );
  }
  if (!mastery) return <Screen edges={[]}>{null}</Screen>;

  const today = dayKey();
  const plan = buildStudyPlan(today, settings.examDate, settings.hoursPerWeek, mastery);
  const maxHours = Math.max(1, ...Object.values(plan.topicHours));

  return (
    <Screen edges={[]}>
      <Card>
        <Txt variant="heading">
          {plan.weeksLeft} week{plan.weeksLeft === 1 ? '' : 's'} • {settings.hoursPerWeek}h/week
        </Txt>
        <Txt muted variant="caption">
          This plan updates automatically as your mastery changes — weaker topics get more time.
        </Txt>
        <Button small kind="secondary" title="Change hours or date" onPress={() => router.push('/settings')} />
      </Card>

      <SectionTitle>Where your time goes</SectionTitle>
      <Card>
        {TOPIC_IDS.map((t) => (
          <View key={t} style={{ gap: 4, marginBottom: 6 }}>
            <Row>
              <Txt variant="caption" style={{ flex: 1 }}>
                {TOPICS[t].name}
              </Txt>
              <Txt variant="caption" muted>
                {plan.topicHours[t]}h • {Math.round(mastery[t] * 100)}% mastered
              </Txt>
            </Row>
            <ProgressBar value={plan.topicHours[t] / maxHours} color={topicColors[t - 1]} height={6} />
          </View>
        ))}
      </Card>

      <SectionTitle>Week by week</SectionTitle>
      {plan.weeks.map((w, i) => (
        <Card key={w.week} style={i === 0 ? { borderColor: colors.accent, borderWidth: 2 } : undefined}>
          <Row>
            <Txt variant="label" style={{ flex: 1 }}>
              Week {w.week}
              {i === 0 ? ' (this week)' : ''}
              {w.week === plan.weeksLeft ? ' — final review' : ''}
            </Txt>
            <Txt variant="caption" muted>
              from {w.startDay.slice(5)}
            </Txt>
          </Row>
          <Row style={{ flexWrap: 'wrap' }}>
            {w.focus.map((t) => (
              <Tag key={t} label={TOPICS[t].short} color={topicColors[t - 1]} />
            ))}
          </Row>
          {w.tasks.map((task, j) => (
            <Txt key={j} variant="caption">
              • {task}
            </Txt>
          ))}
        </Card>
      ))}
    </Screen>
  );
}
