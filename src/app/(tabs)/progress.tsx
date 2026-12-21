import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React from 'react';
import { View } from 'react-native';
import { LineChart, ProgressRing } from '../../components/charts';
import { Card, Empty, PressableCard, Row, Screen, SectionTitle, StatTile, Txt } from '../../components/legacy';
import { useFocusLoad } from '../../hooks/useLoad';
import { useTheme } from '../../hooks/useTheme';
import { BADGES } from '../../lib/badges';
import {
  getAccuracyByDay,
  getBadgeStats,
  getMastery,
  getMeta,
  getSessions,
  getSummary,
  getTopicAccuracy,
} from '../../lib/db';
import { MODE_TITLES } from '../../lib/quizSession';
import { PASS_PERCENT, readinessScore } from '../../lib/scoring';
import { TOPIC_IDS, TOPICS } from '../../lib/types';
import { topicColors } from '../../lib/theme';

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

  if (!data) return <Screen>{null}</Screen>;

  const examPcts = data.exams.map((e) => (e.total ? (e.correct / e.total) * 100 : 0));
  const readiness = readinessScore(examPcts, data.mastery);
  const totalCorrect = data.accuracy.reduce((s, a) => s + a.correct, 0);
  const totalAnswered = data.accuracy.reduce((s, a) => s + a.total, 0);
  const overall = totalAnswered ? Math.round((totalCorrect / totalAnswered) * 100) : 0;

  return (
    <Screen>
      <Txt variant="title" accessibilityRole="header">
        Progress
      </Txt>

      <Card style={{ alignItems: 'center' }}>
        <Txt variant="caption" muted>
          Exam readiness
        </Txt>
        <ProgressRing
          value={readiness / 100}
          size={130}
          stroke={13}
          color={readiness >= PASS_PERCENT ? colors.success : readiness >= 60 ? colors.warning : colors.accent}
        />
        <Txt center muted variant="caption">
          {examPcts.length
            ? `Based on your last ${examPcts.length} full exam${examPcts.length > 1 ? 's' : ''}. Aim for ${PASS_PERCENT}%+.`
            : 'Estimated from topic mastery (max 70%). Take a full exam for a real score.'}
        </Txt>
      </Card>

      <SectionTitle>Topic mastery</SectionTitle>
      <Card>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-around', rowGap: 16 }}>
          {TOPIC_IDS.map((t) => (
            <ProgressRing key={t} value={data.mastery[t]} color={topicColors[t - 1]} sublabel={TOPICS[t].short} />
          ))}
        </View>
        <Txt variant="caption" muted center>
          Mastery = accuracy on your last 20 answers per topic
        </Txt>
      </Card>

      <SectionTitle>Accuracy (last 30 days)</SectionTitle>
      <Card>
        {data.byDay.length ? (
          <LineChart points={data.byDay.map((d) => ({ label: d.day.slice(5), value: d.pct }))} />
        ) : (
          <Txt muted>Answer some questions to see your trend.</Txt>
        )}
      </Card>

      <Row>
        <StatTile label="Answered" value={data.summary.questionsAnswered} icon="📝" />
        <StatTile label="Accuracy" value={`${overall}%`} icon="🎯" />
      </Row>
      <Row>
        <StatTile label="Streak" value={data.summary.streak} icon="🔥" />
        <StatTile label="Best streak" value={data.summary.longest} icon="🏆" />
      </Row>
      <Row>
        <StatTile label="Subnets solved" value={data.badgeStats.subnetsSolved} icon="🧮" />
        <StatTile label="Cards learned" value={data.badgeStats.cardsLearned} icon="🧠" />
      </Row>
      <Row>
        <StatTile label="Focus time" value={`${data.badgeStats.studyMinutes} min`} icon="⏱️" />
        <StatTile label="Labs done" value={data.badgeStats.labsCompleted} icon="🛠️" />
      </Row>

      <SectionTitle>Badges</SectionTitle>
      <PressableCard onPress={() => router.push('/badges')} accessibilityLabel={`Badges: ${data.badgeIds.length} of ${BADGES.length} earned`}>
        <Row style={{ flexWrap: 'wrap' }}>
          {BADGES.map((b) => (
            <Txt key={b.id} style={{ fontSize: 26, opacity: data.badgeIds.includes(b.id) ? 1 : 0.2 }}>
              {b.icon}
            </Txt>
          ))}
        </Row>
        <Txt variant="caption" muted>
          {data.badgeIds.length}/{BADGES.length} earned • tap for details
        </Txt>
      </PressableCard>

      <SectionTitle>Recent sessions</SectionTitle>
      {data.recent.length === 0 ? (
        <Empty icon="📊" title="No quizzes yet" body="Your results will show up here." />
      ) : (
        data.recent.map((s) => (
          <PressableCard
            key={s.id}
            onPress={() => router.push({ pathname: '/results/[id]', params: { id: String(s.id) } })}
            accessibilityLabel={`${MODE_TITLES[s.mode]}, ${s.correct} of ${s.total}`}
          >
            <Row>
              <Txt variant="label" style={{ flex: 1 }}>
                {MODE_TITLES[s.mode]}
              </Txt>
              <Txt variant="label" color={s.correct / s.total >= 0.75 ? colors.success : colors.text}>
                {Math.round((s.correct / Math.max(1, s.total)) * 100)}%
              </Txt>
            </Row>
            <Txt variant="caption" muted>
              {new Date(s.createdAt).toLocaleDateString()} • {s.correct}/{s.total}
            </Txt>
          </PressableCard>
        ))
      )}
    </Screen>
  );
}
