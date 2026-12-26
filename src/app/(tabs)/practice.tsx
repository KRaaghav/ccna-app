// Study tab, in three parts: lessons by topic, quizzes, and exams.

import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useState } from 'react';
import { View } from 'react-native';
import {
  Button,
  Card,
  Columns,
  ListGroup,
  ListRow,
  Screen,
  SectionHeader,
  Segmented,
  SkeletonScreen,
  Txt,
} from '../../components/ui';
import { HowItWorks } from '../../components/HowItWorks';
import { MockExams } from '../../components/MockExams';
import { Mascot } from '../../components/Mascot';
import { ResumeCard } from '../../components/ResumeCard';
import { SectionDot } from '../../components/SectionDot';
import { TopicList } from '../../components/TopicList';
import { SECTIONS, TOPICS_MAP } from '../../data/blueprint';
import { useFocusLoad } from '../../hooks/useLoad';
import { aiConfigured } from '../../lib/ai';
import { getAnswerHistory, getBestByRef, getBookmarkIds, getMastery, getMistakeIds, getPaused, getSessions, questionCounts } from '../../lib/db';
import { SECTION_EXAM } from '../../lib/quizSession';
import { Level, parseExamRef } from '../../lib/mockExam';
import { dueReviews, SMART } from '../../lib/review';
import { QuizMode } from '../../lib/types';
import { showAlert } from '../../lib/alert';
import { useView } from '../../hooks/useView';
import { weakestTopics } from '../../lib/quizBuilder';
import { space, TILES } from '../../theme';

const start = (mode: QuizMode, extra: Record<string, string> = {}) => router.push({ pathname: '/quiz', params: { mode, ...extra } });

export default function Study() {
  const db = useSQLiteContext();
  const [view, setView] = useView(['topics', 'quizzes', 'exams'] as const);
  const [mixedCount, setMixedCount] = useState(10);
  const [mixedLevel, setMixedLevel] = useState<Level>('like');
  const { data, reload } = useFocusLoad(async () => {
    const [counts, mastery, mistakes, bookmarks, quick, bestExams, sectionExams, pausedExam, history, lastExam] = await Promise.all([
      questionCounts(db),
      getMastery(db),
      getMistakeIds(db),
      getBookmarkIds(db),
      getBestByRef(db, 'quick'),
      getBestByRef(db, 'exam'),
      getBestByRef(db, 'section'),
      getPaused(db, 'exam'),
      getAnswerHistory(db),
      getSessions(db, 'exam', 1),
    ]);
    return { counts, mistakes: mistakes.length, bookmarks: bookmarks.length, quick, bestExams, sectionExams, nextSection: weakestTopics(mastery, 6).find((sec) => TOPICS_MAP.some((t) => t.section === sec && (quick[t.id] ?? 0) < 0.8)), lastLevel: parseExamRef(lastExam[0]?.ref)?.level, pausedExam, due: dueReviews(history).length };
  });

  if (!data) {
    return (
      <Screen tab band={TILES[1]} title="Study">
        <SkeletonScreen rows={5} />
      </Screen>
    );
  }

  const total = Object.values(data.counts).reduce((a, b) => a + b, 0);

  const sectionExam = (id: number, title: string) =>
    showAlert(`${title} practice exam`, `${SECTION_EXAM.count} questions in ${SECTION_EXAM.seconds / 60} minutes. You see the answers at the end.`, [
      { text: 'Not now', style: 'cancel' },
      { text: 'Start', onPress: () => start('section', { topic: String(id) }) },
    ]);

  return (
    <Screen tab band={TILES[1]} wide title="Study">
      <Segmented
        label="Part of Study"
        value={view}
        onChange={setView}
        options={[
          { value: 'topics', label: 'Lessons' },
          { value: 'quizzes', label: 'Quizzes' },
          { value: 'exams', label: 'Exams' },
        ]}
      />

      {view === 'topics' && (
        <>
          <Txt variant="callout" tone="secondary">
            Pick a topic. Read its key points, take the lesson, then pass a 5-question check to tick it off.
          </Txt>
          <TopicList quick={data.quick} start={data.nextSection} />
        </>
      )}

      {view === 'quizzes' && (
        <Columns
          left={
            <>
          <Card style={{ gap: space.sm }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
              <View style={{ flex: 1, gap: 2 }}>
                <Txt variant="title2">Catch-up quiz</Txt>
                <Txt variant="callout" tone="secondary">
                  {data.due
                    ? `${SMART.size} questions. The first ${Math.min(data.due, SMART.maxReviews)} are ones you got wrong on an earlier day. The rest are from the topics you score lowest on.`
                    : `${SMART.size} questions from the topics you score lowest on. Anything you get wrong comes back here tomorrow.`}
                </Txt>
              </View>
              <Mascot size={72} mood="thinking" />
            </View>
            <Button title="Start catch-up quiz" icon="play" onPress={() => start('smart')} />
            <HowItWorks
              points={[
                'Get a question wrong anywhere in Uplink, and it shows up here the next day.',
                'Get it right, and it comes back after 3 days, then 7, then 21. The growing gaps are what make it stick.',
                'Right four times in a row and it’s finished. One more miss starts it over.',
                'The other questions come from topics with your lowest scores. Topics that count for more of the exam come first.',
              ]}
            />
          </Card>

          <Card style={{ gap: space.sm }}>
            <View style={{ gap: 2 }}>
              <Txt variant="title2">Mixed quiz</Txt>
              <Txt variant="callout" tone="secondary">
                All six sections, in the same proportions as the real exam. You see why after each answer.
              </Txt>
            </View>
            <Segmented label="Number of questions" value={mixedCount} onChange={setMixedCount} options={[10, 25, 50].map((n) => ({ value: n, label: String(n) }))} />
            <Segmented label="How hard" value={mixedLevel} onChange={setMixedLevel} options={[{ value: 'easier', label: 'Easier' }, { value: 'like', label: 'Like the CCNA' }, { value: 'harder', label: 'Harder' }]} />
            <Button kind="secondary" title={`Start ${mixedCount} questions`} icon="play" onPress={() => start('mixed', { count: String(mixedCount), level: mixedLevel })} />
          </Card>

            </>
          }
          right={
            <>
          <SectionHeader title="Pick what to work on" />
          <ListGroup>
            <ListRow icon="bolt" title="Weak spots" subtitle="10 questions from your two lowest sections" onPress={() => start('weak')} />
            <ListRow icon="refresh" title="Mistakes" subtitle={data.mistakes ? 'Questions you got wrong last time' : 'Questions you get wrong land here'} value={data.mistakes ? String(data.mistakes) : undefined} onPress={() => start('mistakes', { count: '25' })} />
            <ListRow icon="bookmark" title="Bookmarks" subtitle={data.bookmarks ? 'Questions you saved' : 'Tap the bookmark on any question to save it'} value={data.bookmarks ? String(data.bookmarks) : undefined} onPress={() => start('bookmarks')} />
            <ListRow icon="calculator" title="Subnetting" subtitle="Endless problems with worked answers" onPress={() => router.push('/subnet')} />
            {aiConfigured() ? (
              <ListRow icon="sparkles" title="AI practice" subtitle="Fresh questions on a topic you choose" onPress={() => router.push('/ai-practice')} />
            ) : (
              <ListRow icon="chat" title="Quiz with Pip" subtitle="Pip asks, you answer, in a chat" onPress={() => router.push({ pathname: '/tutor', params: { q: 'Quiz me' } })} />
            )}
          </ListGroup>
          <Txt variant="footnote" tone="secondary" center>
            {total.toLocaleString('en-US')} questions, all original
          </Txt>
            </>
          }
        />
      )}

      {view === 'exams' && (
        <Columns
          left={
            <>
              {data.pausedExam && <ResumeCard paused={data.pausedExam} onChange={reload} />}
              <SectionHeader title="Full mock exam" />
              <MockExams best={data.bestExams} paused={!!data.pausedExam} last={data.lastLevel} />
            </>
          }
          right={
            <>
              <SectionHeader title="Exams by section" body={`${SECTION_EXAM.count} questions in ${SECTION_EXAM.seconds / 60} minutes, on one part of the CCNA.`} />
              <ListGroup inset={62}>
                {SECTIONS.map((s) => {
                  const best = data.sectionExams[String(s.id)];
                  return (
                    <ListRow
                      key={s.id}
                      title={s.title}
                      subtitle={best === undefined ? 'Not taken yet' : `Best ${Math.round(best * 100)}%`}
                      lead={<SectionDot id={s.id} />}
                      onPress={() => sectionExam(s.id, s.title)}
                    />
                  );
                })}
              </ListGroup>
            </>
          }
        />
      )}
    </Screen>
  );
}
