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
  Icon,
  Screen,
  SectionHeader,
  Segmented,
  SkeletonScreen,
  Txt,
} from '../../components/ui';
import { Departures } from '../../components/Departures';
import { ResumeCard } from '../../components/ResumeCard';
import { SignTile } from '../../components/SignTile';
import { SECTIONS, topicsForSection } from '../../data/blueprint';
import { useFocusLoad } from '../../hooks/useLoad';
import { aiConfigured } from '../../lib/ai';
import { getBestByRef, getBookmarkIds, getMastery, getMistakeIds, getPaused, getSessions, questionCounts } from '../../lib/db';
import { EXAM, SECTION_EXAM } from '../../lib/quizSession';
import { QuizMode } from '../../lib/types';
import { enter, space, useTheme } from '../../theme';

const start = (mode: QuizMode, extra: Record<string, string> = {}) => router.push({ pathname: '/quiz', params: { mode, ...extra } });

export default function Study() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const [mixedCount, setMixedCount] = useState(10);
  const { data, reload } = useFocusLoad(async () => {
    const [counts, mastery, mistakes, bookmarks, quick, mocks, pausedExam] = await Promise.all([
      questionCounts(db),
      getMastery(db),
      getMistakeIds(db),
      getBookmarkIds(db),
      getBestByRef(db, 'quick'),
      getSessions(db, 'exam', 1),
      getPaused(db, 'exam'),
    ]);
    return { counts, mastery, mistakes: mistakes.length, bookmarks: bookmarks.length, quick, lastMock: mocks[0], pausedExam };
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
    <Screen tab title="Study" subtitle={`${total} questions, all original`}>
      <Departures
        onOpen={(id) => router.push({ pathname: '/section/[id]', params: { id: String(id) } })}
        rows={SECTIONS.map((s) => {
          const topics = topicsForSection(s.id);
          const passed = (id: string) => (data.quick[id] ?? 0) >= 0.8;
          return {
            id: s.id,
            title: s.title,
            next: topics.find((t) => !passed(t.id))?.title,
            passed: topics.filter((t) => passed(t.id)).length,
            stops: topics.length,
            weight: Math.round(s.weight * 100),
            mastery: Math.round(data.mastery[s.id] * 100),
          };
        })}
      />

      <SectionHeader title="Mixed quiz" />
      <Animated.View entering={enter(1)} style={{ gap: space.sm }}>
        <Segmented
          label="Number of questions"
          value={mixedCount}
          onChange={setMixedCount}
          options={[10, 25, 50].map((n) => ({ value: n, label: `${n} questions` }))}
        />
        <Button title={`Start ${mixedCount}-question quiz`} icon="swap" onPress={() => start('mixed', { count: String(mixedCount) })} />
        <Txt variant="footnote" tone="secondary" center>
          Every section, weighted like the exam
        </Txt>
      </Animated.View>

      <SectionHeader title="Fix what’s weak" />
      <Animated.View entering={enter(2)} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        <SignTile icon="bolt" title="Weak spots" body="Lowest topics first" color={colors.topics[3]} onPress={() => start('weak')} />
        <SignTile icon="refresh" title="Mistakes" body={data.mistakes ? 'To get right' : 'Nothing to review'} count={data.mistakes} color={colors.topics[1]} onPress={() => start('mistakes', { count: '25' })} />
        <SignTile icon="bookmark" title="Bookmarks" body={data.bookmarks ? 'Saved by you' : 'None saved yet'} count={data.bookmarks} color={colors.topics[0]} onPress={() => start('bookmarks')} />
        {aiConfigured() ? (
          <SignTile icon="sparkles" title="AI practice" body="Fresh questions" color={colors.topics[4]} onPress={() => router.push('/ai-practice')} />
        ) : (
          <SignTile icon="chat" title="Quiz with Pip" body="One at a time, in chat" color={colors.topics[4]} onPress={() => router.push({ pathname: '/tutor', params: { q: 'Quiz me' } })} />
        )}
      </Animated.View>

      <SectionHeader title="Exam simulation" />
      {data.pausedExam && <ResumeCard paused={data.pausedExam} onChange={reload} />}
      <Animated.View entering={enter(9)}>
        <Card style={{ backgroundColor: colors.hero, borderColor: colors.hero, gap: space.sm, padding: space.lg }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
            <Icon name="trophy" solid size={30} color={colors.cta} />
            <Txt variant="title2" color={colors.onHero}>
              Full mock exam
            </Txt>
          </View>
          <Txt variant="callout" color={colors.onHero}>
            {EXAM.count} questions in {EXAM.seconds / 60} minutes, weighted like the real CCNA. Answers are revealed at the end.
          </Txt>
          {lastMockPct !== null && (
            <Txt variant="footnote" color={colors.onHero} weight="600">
              Last score: {lastMockPct}%
            </Txt>
          )}
          <Button
            title="Start mock exam"
            onPress={() =>
              showAlert('Start the full mock exam?', `${data.pausedExam ? 'This replaces your paused exam. ' : ''}You’ll have ${EXAM.seconds / 60} minutes for ${EXAM.count} questions. Like the real exam, you can’t go back. If you close Uplink, your place is saved.`, [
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
