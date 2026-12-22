// Study tab: the full mock exam, quick practice modes, and the 6 exam sections.

import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useState } from 'react';
import { View } from 'react-native';
import { showAlert } from '../../lib/alert';
import Animated from 'react-native-reanimated';
import {
  Button,
  Card,
  CardButton,
  Icon,
  IconBadge,
  ListGroup,
  ListRow,
  ProgressBar,
  Screen,
  SectionHeader,
  Segmented,
  SkeletonScreen,
  Txt,
} from '../../components/ui';
import { SECTIONS, topicsForSection } from '../../data/blueprint';
import { useFocusLoad } from '../../hooks/useLoad';
import { getBestByRef, getBookmarkIds, getMastery, getMistakeIds, getSessions, questionCounts } from '../../lib/db';
import { EXAM, SECTION_EXAM } from '../../lib/quizSession';
import { QuizMode } from '../../lib/types';
import { enter, space, topicColor, useTheme } from '../../theme';

const start = (mode: QuizMode, extra: Record<string, string> = {}) => router.push({ pathname: '/quiz', params: { mode, ...extra } });

export default function Study() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const [mixedCount, setMixedCount] = useState(10);
  const { data } = useFocusLoad(async () => {
    const [counts, mastery, mistakes, bookmarks, quick, mocks] = await Promise.all([
      questionCounts(db),
      getMastery(db),
      getMistakeIds(db),
      getBookmarkIds(db),
      getBestByRef(db, 'quick'),
      getSessions(db, 'exam', 1),
    ]);
    return { counts, mastery, mistakes: mistakes.length, bookmarks: bookmarks.length, quick, lastMock: mocks[0] };
  });

  if (!data) {
    return (
      <Screen tab title="Study">
        <SkeletonScreen rows={5} />
      </Screen>
    );
  }

  const total = Object.values(data.counts).reduce((a, b) => a + b, 0);
  const lastMockPct = data.lastMock ? Math.round((data.lastMock.correct / data.lastMock.total) * 100) : null;

  return (
    <Screen tab title="Study" subtitle={`${total} QUESTIONS`}>
      <SectionHeader title="Quick practice" />
      <Animated.View entering={enter(0)}>
        <Card style={{ gap: space.sm }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <IconBadge name="swap" />
            <View style={{ flex: 1 }}>
              <Txt variant="headline">Mixed quiz</Txt>
              <Txt variant="footnote" tone="secondary">
                Every section, weighted like the exam
              </Txt>
            </View>
          </View>
          <Segmented
            label="Number of questions"
            value={mixedCount}
            onChange={setMixedCount}
            options={[10, 25, 50].map((n) => ({ value: n, label: `${n} questions` }))}
          />
          <Button title={`Start ${mixedCount}-question quiz`} kind="secondary" onPress={() => start('mixed', { count: String(mixedCount) })} />
        </Card>
      </Animated.View>
      <Animated.View entering={enter(1)}>
        <ListGroup>
          <ListRow icon="bolt" iconColor={colors.warning} title="Weak spots" subtitle="Your lowest topics and most-missed questions" onPress={() => start('weak')} />
          <ListRow
            icon="refresh"
            iconColor={colors.danger}
            title="Review mistakes"
            subtitle={data.mistakes ? `${data.mistakes} question${data.mistakes === 1 ? '' : 's'} to fix` : 'Nothing to review yet'}
            onPress={() => start('mistakes', { count: '25' })}
          />
          <ListRow
            icon="bookmark"
            title="Bookmarked"
            subtitle={data.bookmarks ? `${data.bookmarks} saved` : 'Save questions to see them here'}
            onPress={() => start('bookmarks')}
          />
          <ListRow icon="sparkles" iconColor={colors.ai} title="AI practice" subtitle="Fresh AI-made questions for weak topics" onPress={() => router.push('/ai-practice')} />
        </ListGroup>
      </Animated.View>

      <SectionHeader title="Learn by section" />
      {SECTIONS.map((s, i) => {
        const topics = topicsForSection(s.id);
        const checked = topics.filter((t) => (data.quick[t.id] ?? 0) >= 0.8).length;
        const color = topicColor(colors, s.id);
        return (
          <Animated.View key={s.id} entering={enter(i + 2)}>
            <CardButton
              onPress={() => router.push({ pathname: '/section/[id]', params: { id: String(s.id) } })}
              accessibilityLabel={`Section ${s.id}, ${s.title}, ${Math.round(s.weight * 100)} percent of the exam. ${Math.round(data.mastery[s.id] * 100)} percent mastery. ${checked} of ${topics.length} topics checked.`}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                <IconBadge name={s.icon} color={color} size={40} />
                <View style={{ flex: 1 }}>
                  <Txt variant="headline">
                    {s.id}. {s.title}
                  </Txt>
                  <Txt variant="footnote" tone="secondary">
                    {Math.round(s.weight * 100)}% of exam · {data.counts[s.id]} questions · {checked}/{topics.length} topics checked
                  </Txt>
                </View>
                <Icon name="chevronRight" size={18} color={colors.textTertiary} />
              </View>
              <ProgressBar value={data.mastery[s.id]} color={color} height={6} label={`${s.title} mastery`} />
            </CardButton>
          </Animated.View>
        );
      })}
      <SectionHeader title="Exam simulation" />
      <Animated.View entering={enter(9)}>
        <Card style={{ backgroundColor: colors.accent, borderColor: colors.accent, gap: space.sm, padding: space.lg }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
            <Icon name="trophy" solid color={colors.onAccent} />
            <Txt variant="headline" color={colors.onAccent}>
              Full mock exam
            </Txt>
          </View>
          <Txt variant="callout" color={colors.onAccent}>
            {EXAM.count} questions in {EXAM.seconds / 60} minutes, weighted like the real CCNA. Answers are revealed at the end.
          </Txt>
          {lastMockPct !== null && (
            <Txt variant="footnote" color={colors.onAccent} weight="600">
              Last score: {lastMockPct}%
            </Txt>
          )}
          <Button
            title="Start mock exam"
            kind="secondary"
            style={{ backgroundColor: colors.onAccent }}
            onPress={() =>
              showAlert('Start the full mock exam?', `You’ll have ${EXAM.seconds / 60} minutes for ${EXAM.count} questions. Like the real exam, you can’t go back.`, [
                { text: 'Not now', style: 'cancel' },
                { text: 'Start', onPress: () => start('exam') },
              ])
            }
          />
        </Card>
      </Animated.View>

      <Txt variant="footnote" tone="secondary" center>
        Each section has a {SECTION_EXAM.count}-question practice exam and a quick check for every topic.
      </Txt>
    </Screen>
  );
}
