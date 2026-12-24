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
import { HowItWorks } from '../../components/HowItWorks';
import { Mascot } from '../../components/Mascot';
import { ResumeCard } from '../../components/ResumeCard';
import { SignTile } from '../../components/SignTile';
import { SECTIONS, topicsForSection } from '../../data/blueprint';
import { useFocusLoad } from '../../hooks/useLoad';
import { aiConfigured } from '../../lib/ai';
import { getAnswerHistory, getBestByRef, getBookmarkIds, getMastery, getMistakeIds, getPaused, getSessions, questionCounts } from '../../lib/db';
import { EXAM, SECTION_EXAM } from '../../lib/quizSession';
import { dueReviews, SMART } from '../../lib/review';
import { QuizMode } from '../../lib/types';
import { enter, GUTTER, space, useTheme } from '../../theme';

const start = (mode: QuizMode, extra: Record<string, string> = {}) => router.push({ pathname: '/quiz', params: { mode, ...extra } });

export default function Study() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const [mixedCount, setMixedCount] = useState(10);
  const { data, reload } = useFocusLoad(async () => {
    const [counts, mastery, mistakes, bookmarks, quick, mocks, pausedExam, history] = await Promise.all([
      questionCounts(db),
      getMastery(db),
      getMistakeIds(db),
      getBookmarkIds(db),
      getBestByRef(db, 'quick'),
      getSessions(db, 'exam', 1),
      getPaused(db, 'exam'),
      getAnswerHistory(db),
    ]);
    return { counts, mastery, mistakes: mistakes.length, bookmarks: bookmarks.length, quick, lastMock: mocks[0], pausedExam, due: dueReviews(history).length };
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

      <Animated.View entering={enter(1)} style={{ marginHorizontal: -GUTTER, backgroundColor: colors.cta, padding: space.lg, gap: space.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <View style={{ flex: 1, gap: 2 }}>
            <Txt variant="title1" color={colors.onCta}>
              Catch-up quiz
            </Txt>
            <Txt variant="callout" color={colors.onCta}>
              {data.due
                ? `${SMART.size} questions. The first ${Math.min(data.due, SMART.maxReviews)} are ones you got wrong on an earlier day. The rest are from the topics you score lowest on.`
                : `${SMART.size} questions from the topics you score lowest on. Anything you get wrong comes back here tomorrow.`}
            </Txt>
          </View>
          <Mascot size={84} mood="thinking" />
        </View>
        <Button kind="secondary" title="Start catch-up quiz" icon="play" onPress={() => start('smart')} />
        <HowItWorks
          ink={colors.onCta}
          points={[
            'Get a question wrong anywhere in Uplink, and it shows up here the next day.',
            'Get it right, and it comes back after 3 days, then 7, then 21. The growing gaps are what make it stick.',
            'Right four times in a row and it’s finished. One more miss starts it over.',
            'The other questions come from topics with your lowest scores. Topics that count for more of the exam come first.',
          ]}
        />
      </Animated.View>

      <SectionHeader title="Mixed quiz" body="Random questions from all six sections, in the same proportions as the real exam. You see the answer and why after each one." />
      <Animated.View entering={enter(1)} style={{ gap: space.sm }}>
        <Segmented
          label="Number of questions"
          value={mixedCount}
          onChange={setMixedCount}
          options={[10, 25, 50].map((n) => ({ value: n, label: `${n} questions` }))}
        />
        <Button title={`Start ${mixedCount}-question quiz`} icon="swap" onPress={() => start('mixed', { count: String(mixedCount) })} />
      </Animated.View>

      <SectionHeader title="Pick what to work on" />
      <Animated.View entering={enter(2)} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        <SignTile icon="bolt" title="Weak spots" body="10 questions: ones you miss most, and your 2 lowest sections" color={colors.topics[3]} onPress={() => start('weak')} />
        <SignTile icon="refresh" title="Mistakes" body={data.mistakes ? 'Questions you got wrong last time' : 'Questions you get wrong land here'} count={data.mistakes} color={colors.topics[1]} onPress={() => start('mistakes', { count: '25' })} />
        <SignTile icon="bookmark" title="Bookmarks" body={data.bookmarks ? 'Questions you saved' : 'Tap the bookmark on any question to save it'} count={data.bookmarks} color={colors.topics[0]} onPress={() => start('bookmarks')} />
        {aiConfigured() ? (
          <SignTile icon="sparkles" title="AI practice" body="Fresh questions" color={colors.topics[4]} onPress={() => router.push('/ai-practice')} />
        ) : (
          <SignTile icon="chat" title="Quiz with Pip" body="Pip asks, you answer, in a chat" color={colors.topics[4]} onPress={() => router.push({ pathname: '/tutor', params: { q: 'Quiz me' } })} />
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
