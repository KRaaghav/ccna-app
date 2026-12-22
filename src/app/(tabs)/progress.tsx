import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import {
  Card,
  CardButton,
  EmptyState,
  Icon,
  LineChart,
  ListGroup,
  ListRow,
  ProgressBar,
  ProgressRing,
  Screen,
  SectionHeader,
  SkeletonScreen,
  StatTile,
  Txt,
} from '../../components/ui';
import { SECTIONS } from '../../data/blueprint';
import { useFocusLoad } from '../../hooks/useLoad';
import { BADGES } from '../../lib/badges';
import { getAccuracyByDay, getBadgeStats, getMastery, getMeta, getSessions, getSummary, getTopicAccuracy } from '../../lib/db';
import { MODE_TITLES } from '../../lib/quizSession';
import { PASS_PERCENT, readinessScore } from '../../lib/scoring';
import { TOPIC_IDS, TOPICS } from '../../lib/types';
import { enter, space, topicColor, useTheme } from '../../theme';

export default function Progress() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const { data } = useFocusLoad(async () => {
    const [mastery, summary, accuracy, byDay, exams, recent, badgeStats, badges] = await Promise.all([
      getMastery(db),
      getSummary(db),
      getTopicAccuracy(db),
      getAccuracyByDay(db, 30),
      getSessions(db, 'exam', 3),
      getSessions(db, undefined, 5),
      getBadgeStats(db),
      getMeta(db, 'badges'),
    ]);
    return { mastery, summary, accuracy, byDay, exams, recent, badgeStats, badgeIds: JSON.parse(badges ?? '[]') as string[] };
  });

  if (!data) {
    return (
      <Screen tab title="Progress">
        <SkeletonScreen rows={4} />
      </Screen>
    );
  }

  const examPcts = data.exams.map((e) => (e.total ? (e.correct / e.total) * 100 : 0));
  const readiness = readinessScore(examPcts, data.mastery);
  const answered = data.accuracy.reduce((s, a) => s + a.total, 0);
  const overall = answered ? Math.round((data.accuracy.reduce((s, a) => s + a.correct, 0) / answered) * 100) : 0;
  const weakest = [...SECTIONS].sort((a, b) => data.mastery[a.id] - data.mastery[b.id]).slice(0, 3);

  return (
    <Screen tab title="Progress">
      <Animated.View entering={enter(0)}>
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg }}>
          <ProgressRing
            value={readiness / 100}
            size={110}
            stroke={11}
            color={readiness >= PASS_PERCENT ? colors.success : readiness >= 60 ? colors.warning : colors.accent}
          />
          <View style={{ flex: 1, gap: 4 }}>
            <Txt variant="footnote" tone="secondary" weight="600">
              EXAM READINESS
            </Txt>
            <Txt variant="title3">
              {readiness >= PASS_PERCENT ? 'Looking exam-ready' : readiness >= 60 ? 'Getting close' : 'Building up'}
            </Txt>
            <Txt variant="footnote" tone="secondary">
              {examPcts.length
                ? `From your last ${examPcts.length} mock exam${examPcts.length > 1 ? 's' : ''}. Aim for ${PASS_PERCENT}%+.`
                : 'Estimated from topic mastery (max 70%). Take a full mock exam for a real score.'}
            </Txt>
          </View>
        </Card>
      </Animated.View>

      <SectionHeader title="Stats" />
      <View style={{ gap: space.xs }}>
        <View style={{ flexDirection: 'row', gap: space.xs }}>
          <StatTile label="Answered" value={data.summary.questionsAnswered} icon="checkCircle" />
          <StatTile label="Accuracy" value={`${overall}%`} icon="star" color={colors.warning} />
        </View>
        <View style={{ flexDirection: 'row', gap: space.xs }}>
          <StatTile label="Streak" value={data.summary.streak} icon="fire" color={colors.streak} />
          <StatTile label="Best streak" value={data.summary.longest} icon="trophy" color={colors.warning} />
        </View>
        <View style={{ flexDirection: 'row', gap: space.xs }}>
          <StatTile label="Subnets solved" value={data.badgeStats.subnetsSolved} icon="calculator" />
          <StatTile label="Cards learned" value={data.badgeStats.cardsLearned} icon="cards" />
        </View>
        <View style={{ flexDirection: 'row', gap: space.xs }}>
          <StatTile label="Focus time" value={`${data.badgeStats.studyMinutes}m`} icon="clock" />
          <StatTile label="Labs done" value={data.badgeStats.labsCompleted} icon="terminal" />
        </View>
      </View>

      <SectionHeader title="Section mastery" />
      <Animated.View entering={enter(1)}>
        <Card>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: space.md }}>
            {TOPIC_IDS.map((t) => (
              <View key={t} style={{ width: '33.33%', alignItems: 'center' }}>
                <ProgressRing value={data.mastery[t]} color={topicColor(colors, t)} caption={TOPICS[t].short} size={72} />
              </View>
            ))}
          </View>
          <Txt variant="footnote" tone="secondary" center>
            Mastery is your accuracy on the last 20 answers in each section.
          </Txt>
        </Card>
      </Animated.View>

      <SectionHeader title="Focus areas" />
      <Animated.View entering={enter(2)}>
        <ListGroup>
          {weakest.map((s) => (
            <ListRow
              key={s.id}
              title={s.title}
              subtitle={`${Math.round(data.mastery[s.id] * 100)}% mastery`}
              icon={s.icon}
              iconColor={topicColor(colors, s.id)}
              onPress={() => router.push({ pathname: '/section/[id]', params: { id: String(s.id) } })}
            />
          ))}
        </ListGroup>
      </Animated.View>

      <SectionHeader title="Accuracy, last 30 days" />
      <Animated.View entering={enter(3)}>
        <Card>
          {data.byDay.length ? (
            <LineChart title="Accuracy, last 30 days" points={data.byDay.map((d) => ({ label: d.day.slice(5), value: d.pct, detail: `${d.n} answers` }))} />
          ) : (
            <EmptyState icon="chart" title="No answers yet" body="Answer a few questions and your trend shows up here." />
          )}
        </Card>
      </Animated.View>

      <SectionHeader title="Badges" />
      <CardButton onPress={() => router.push('/badges')} accessibilityLabel={`Badges: ${data.badgeIds.length} of ${BADGES.length} earned`}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <Icon name="trophy" solid color={colors.streak} size={32} />
          <View style={{ flex: 1, gap: 6 }}>
            <Txt variant="headline">
              {data.badgeIds.length} of {BADGES.length} earned
            </Txt>
            <ProgressBar value={data.badgeIds.length / BADGES.length} color={colors.streak} height={6} />
          </View>
          <Icon name="chevronRight" size={18} color={colors.textTertiary} />
        </View>
      </CardButton>

      <SectionHeader title="Recent sessions" />
      {data.recent.length === 0 ? (
        <EmptyState icon="clipboardCheck" title="No quizzes yet" body="Your results will appear here." />
      ) : (
        <ListGroup>
          {data.recent.map((s) => (
            <ListRow
              key={s.id}
              title={MODE_TITLES[s.mode]}
              subtitle={`${new Date(s.createdAt).toLocaleDateString()} · ${s.correct}/${s.total}`}
              value={`${Math.round((s.correct / Math.max(1, s.total)) * 100)}%`}
              onPress={() => router.push({ pathname: '/results/[id]', params: { id: String(s.id) } })}
            />
          ))}
        </ListGroup>
      )}
    </Screen>
  );
}
