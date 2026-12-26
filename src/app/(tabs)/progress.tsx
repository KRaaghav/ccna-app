import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import {
  Card,
  Columns,
  EmptyState,
  LineChart,
  ListGroup,
  ListRow,
  Screen,
  SectionHeader,
  Segmented,
  SkeletonScreen,
  Txt,
} from '../../components/ui';
import { MasteryLines, NumbersLog, ReadinessLine, StudyCalendar } from '../../components/ProgressParts';
import { HowItWorks } from '../../components/HowItWorks';
import { StreakCard } from '../../components/StreakCard';
import { WeeklyPass } from '../../components/WeeklyPass';
import { StrengthMap } from '../../components/StrengthMap';
import { SECTIONS } from '../../data/blueprint';
import { daysLeftInWeek } from '../../lib/weekly';
import { useView } from '../../hooks/useView';
import { useFocusLoad } from '../../hooks/useLoad';
import { calendarWeeks } from '../../lib/calendar';
import { dayKey } from '../../lib/streak';
import { BADGES } from '../../lib/badges';
import { getAccuracyByDay, getAnswerHistory, getBadgeStats, getDailyLog, getMastery, getMeta, getSessions, getSummary, getTopicAccuracy, getWeeklyPass } from '../../lib/db';
import { countsForReadiness, LEVELS, parseExamRef } from '../../lib/mockExam';
import { quizTitle } from '../../lib/quizSession';
import { topicStrengths } from '../../lib/review';
import { levelInfo, PASS_PERCENT, readinessScore } from '../../lib/scoring';
import { enter, radius, space, topicColor, useTheme, TILES } from '../../theme';

export default function Progress() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const [view, setView] = useView(['overview', 'topics', 'rewards'] as const);
  const { data } = useFocusLoad(async () => {
    const [mastery, summary, accuracy, byDay, allExams, recent, badgeStats, badges, log, history] = await Promise.all([
      getMastery(db),
      getSummary(db),
      getTopicAccuracy(db),
      getAccuracyByDay(db, 30),
      getSessions(db, 'exam', 50),
      getSessions(db, undefined, 5),
      getBadgeStats(db),
      getMeta(db, 'badges'),
      getDailyLog(db),
      getAnswerHistory(db),
    ]);
    const pass = await getWeeklyPass(db);
    const exams = allExams.filter((e) => countsForReadiness(e.ref)).slice(0, 3);
    return { pass, active: new Set(log.filter((d) => d.xp > 0).map((d) => d.day)), frozen: new Set(log.filter((d) => d.frozen).map((d) => d.day)), mastery, summary, accuracy, byDay, exams, recent, badgeStats, strengths: topicStrengths(history), calendar: calendarWeeks(dayKey(), log, 15), badgeIds: JSON.parse(badges ?? '[]') as string[] };
  });

  if (!data) {
    return (
      <Screen tab band={TILES[4]} wide title="Progress">
        <SkeletonScreen rows={4} />
      </Screen>
    );
  }

  const examPcts = data.exams.map((e) => (e.total ? (e.correct / e.total) * 100 : 0));
  const readiness = readinessScore(examPcts, data.mastery);
  const answered = data.accuracy.reduce((s, a) => s + a.total, 0);
  const overall = answered ? Math.round((data.accuracy.reduce((s, a) => s + a.correct, 0) / answered) * 100) : 0;
  const weakest = [...SECTIONS].sort((a, b) => data.mastery[a.id] - data.mastery[b.id]);

  const lvl = levelInfo(data.summary.xp);

  return (
    <Screen tab band={TILES[4]} wide title="Progress">
      <Segmented
        label="Part of Progress"
        value={view}
        onChange={setView}
        options={[
          { value: 'overview', label: 'Overview' },
          { value: 'topics', label: 'Topics' },
          { value: 'rewards', label: 'Rewards' },
        ]}
      />
      {view === 'overview' && (
        <Columns left={<>
      <View style={{ borderRadius: radius.lg, backgroundColor: colors.hero, padding: space.lg }}>
        <ReadinessLine
          readiness={readiness}
          title={readiness >= PASS_PERCENT ? 'Looking exam-ready' : readiness >= 60 ? 'Getting close' : 'Building up'}
          body={
            examPcts.length
              ? `From your last ${examPcts.length === 1 ? 'mock exam' : `${examPcts.length} mock exams`}.`
              : 'Estimated from topic mastery, which tops out at 70%. Take a full mock exam for a real score.'
          }
        />
        <HowItWorks
          title="What readiness means"
          ink={colors.onHero}
          points={[
            'It’s our estimate of the score you’d get if you took the exam today.',
            'Once you’ve taken a mock exam, it uses your last three, and the newest counts most. Easier exams don’t count.',
            `Aim for ${PASS_PERCENT}% or more, twice in a row, before you book the real one.`,
          ]}
        />
      </View>

      <SectionHeader title="Your numbers" />
      <NumbersLog
        entries={[
          { icon: 'checkCircle', color: colors.topics[0], value: data.summary.questionsAnswered, label: 'Answered' },
          { icon: 'star', color: colors.topics[3], value: `${overall}%`, label: 'Accuracy' },
          { icon: 'fire', color: colors.streak, value: data.summary.streak, label: 'Day streak' },
          { icon: 'trophy', color: colors.topics[3], value: data.summary.longest, label: 'Best streak' },
          { icon: 'calculator', color: colors.topics[4], value: data.badgeStats.subnetsSolved, label: 'Subnets solved' },
          { icon: 'cards', color: colors.topics[1], value: data.badgeStats.cardsLearned, label: 'Cards learned' },
          { icon: 'clock', color: colors.topics[5], value: `${data.badgeStats.studyMinutes}m`, label: 'Focus time' },
          { icon: 'terminal', color: colors.topics[2], value: data.badgeStats.labsCompleted, label: 'Labs done' },
        ]}
      />

      </>} right={<>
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

      <SectionHeader title="Recent sessions" />
      {data.recent.length === 0 ? (
        <EmptyState icon="clipboardCheck" title="No quizzes yet" body="Your results will appear here." />
      ) : (
        <ListGroup>
          {data.recent.map((s) => (
            <ListRow
              key={s.id}
              title={quizTitle(s.mode, s.ref)}
              subtitle={`${s.mode === 'exam' && parseExamRef(s.ref) ? `${LEVELS[parseExamRef(s.ref)!.level].title}, ` : ''}${new Date(s.createdAt).toLocaleDateString()}, ${s.correct} of ${s.total}`}
              value={`${Math.round((s.correct / Math.max(1, s.total)) * 100)}%`}
              onPress={() => router.push({ pathname: '/results/[id]', params: { id: String(s.id) } })}
            />
          ))}
        </ListGroup>
      )}
        </>} />
      )}
      {view === 'topics' && (
        <Columns left={<>
      <SectionHeader title="How well you know each section" />
      <Animated.View entering={enter(1)} style={{ gap: space.xs }}>
        <Txt variant="footnote" tone="secondary" style={{ marginTop: -space.xs }}>
          The share of your last 20 answers you got right, lowest first. It starts low, because it takes 20 answers in a section to reach 100%.
        </Txt>
        <MasteryLines
          onOpen={(id) => router.push({ pathname: '/section/[id]', params: { id: String(id) } })}
          rows={weakest.map((s) => ({ id: s.id, title: s.title, mastery: Math.round(data.mastery[s.id] * 100), color: topicColor(colors, s.id) }))}
        />
      </Animated.View>

      </>} right={<>
      <SectionHeader title="Topic by topic" />
      <StrengthMap strengths={data.strengths} />

        </>} />
      )}
      {view === 'rewards' && (
        <Columns left={<>
          <StreakCard
            streak={data.summary.streak}
            longest={data.summary.longest}
            freezes={data.summary.freezes}
            studiedToday={(data.summary.today?.xp ?? 0) > 0}
            today={dayKey()}
            active={data.active}
            frozen={data.frozen}
          />
          <HowItWorks
            title="How streaks and freezes work"
            points={[
              'Do anything that earns XP, even one question, and the day counts.',
              'Every 7 days in a row earns a freeze. You can hold 2.',
              'Miss a day and a freeze is used for you, so your streak survives.',
            ]}
          />
      </>} right={<>
          <WeeklyPass punches={data.pass.punches} full={data.pass.full} daysLeft={daysLeftInWeek(dayKey())} />
          <ListGroup>
            <ListRow icon="star" title={`Level ${lvl.level}`} subtitle={`${lvl.needed - lvl.into} XP to level ${lvl.level + 1}`} value={`${lvl.into}/${lvl.needed}`} />
            <ListRow icon="trophy" title="Badges" subtitle="Milestones you’ve earned" value={`${data.badgeIds.length}/${BADGES.length}`} onPress={() => router.push('/badges')} />
            <ListRow icon="user" title="Pip’s locker" subtitle="Hats, colors and places, earned by studying" onPress={() => router.push('/locker')} />
          </ListGroup>
      <SectionHeader title="Days you studied" body="Brighter means you did more that day." />
      <StudyCalendar weeks={data.calendar} />

        </>} />
      )}
    </Screen>
  );
}
