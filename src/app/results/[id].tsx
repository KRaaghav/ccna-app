import { router, Stack, useLocalSearchParams } from 'expo-router';
import { goBack } from '../../lib/nav';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useEffect, useRef, useState } from 'react';
import { ScrollViewInstance, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { AnswerBoard, BoardItem } from '../../components/AnswerBoard';
import { Confetti } from '../../components/Confetti';
import { Flame } from '../../components/Flame';
import { ScoreLine } from '../../components/ScoreLine';
import { useStreakCelebration } from '../../components/StreakCelebration';
import { Button, CountUp, formatDuration, Icon, Pressy, ProgressBar, Screen, SectionHeader, SkeletonScreen, Txt } from '../../components/ui';
import { topicById } from '../../data/blueprint';
import { useHaptics } from '../../hooks/useHaptics';
import { Mascot } from '../../components/Mascot';
import { getBookmarkIds, getQuestions, getSession, getSummary } from '../../lib/db';
import { LEVELS, parseExamRef } from '../../lib/mockExam';
import { quizTitle } from '../../lib/quizSession';
import { levelInfo, PASS_PERCENT } from '../../lib/scoring';
import { SessionResult, TOPICS } from '../../lib/types';
import { enter, GUTTER, inkOn, radius, space, topicColor, useTheme } from '../../theme';

function headline(pct: number) {
  if (pct >= 90) return 'Excellent work';
  if (pct >= 75) return 'Good work';
  if (pct >= 50) return 'Good progress';
  return 'Every miss is a lesson';
}

export default function Results() {
  const { id, xpBefore, streakBefore } = useLocalSearchParams<{ id: string; xpBefore?: string; streakBefore?: string }>();
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const haptics = useHaptics();
  // The first session of the day ends with the streak celebration.
  const { check, celebration } = useStreakCelebration(goBack);
  const done = async () => {
    // Never trap anyone here: if the check fails, just leave.
    const opened = xpBefore !== undefined && (await check().catch(() => false));
    if (!opened) goBack();
  };
  const [session, setSession] = useState<SessionResult | null>(null);
  const scroll = useRef<ScrollViewInstance>(null);
  const [items, setItems] = useState<BoardItem[]>([]);
  const [bookmarks, setBookmarks] = useState<string[]>([]);
  const [now, setNow] = useState<{ xp: number; streak: number } | null>(null);

  useEffect(() => {
    (async () => {
      const s = await getSession(db, Number(id));
      if (s) {
        // Older results only remember which questions were missed.
        const picks = s.review ?? s.missedIds.map((q) => ({ id: q, response: undefined }));
        const byId = new Map((await getQuestions(db, { ids: picks.map((p) => p.id) })).map((q) => [q.id, q]));
        const wrong = new Set(s.missedIds);
        setBookmarks(await getBookmarkIds(db));
        setItems(picks.flatMap((p, i) => (byId.has(p.id) ? [{ n: i + 1, question: byId.get(p.id)!, response: p.response, correct: !wrong.has(p.id) }] : [])));
      }
      setSession(s);
      const sum = await getSummary(db);
      setNow({ xp: sum.xp, streak: sum.streak });
      if (s?.total && s.correct / s.total >= 0.75) haptics.win();
    })();
    // Play the haptic once when the results first load.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db, id]);

  if (!session) {
    return (
      <Screen scrollRef={scroll}>
        <SkeletonScreen rows={3} />
      </Screen>
    );
  }

  const pct = session.total ? Math.round((session.correct / session.total) * 100) : 0;
  const examLike = session.mode === 'exam' || session.mode === 'section';
  const exam = session.mode === 'exam' ? parseExamRef(session.ref) : null;
  const quickTopic = session.mode === 'quick' && session.ref ? topicById(session.ref) : undefined;
  const subtitle = quickTopic
    ? pct >= 80
      ? `You’ve got ${quickTopic.title} down.`
      : `Review the key points for ${quickTopic.title} and try again.`
    : examLike
      ? exam?.level === 'easier'
        ? pct >= PASS_PERCENT ? 'A strong score on an easier exam. Next, try the same letter at CCNA level.' : 'This was an easier exam. Go over the misses below before you move up.'
        : exam?.level === 'harder' && pct >= 70
        ? 'This was harder than the real exam, so that’s a strong score.'
        : pct >= PASS_PERCENT
        ? `Above the ${PASS_PERCENT}% target. You’re in exam-ready territory.`
        : `The target is ${PASS_PERCENT}%. You’re ${PASS_PERCENT - pct} points away.`
      : `${session.correct} of ${session.total} correct`;

  const missed = items.filter((x) => !x.correct);
  const good = pct >= 75;
  const gained = now && xpBefore !== undefined ? Math.max(0, now.xp - Number(xpBefore)) : 0;
  const level = now ? levelInfo(now.xp).level : 0;
  const levelUp = now && xpBefore !== undefined && level > levelInfo(Number(xpBefore)).level;
  const streakUp = now && xpBefore !== undefined && now.streak > Number(streakBefore ?? 0);
  const sections = [...session.topicScores].sort((a, b) => a.correct / a.total - b.correct / b.total);

  return (
    <>
      <Screen
        scrollRef={scroll}
        footer={
          <View style={{ gap: space.xs }}>
            {missed.length > 0 && (
              <Button
                kind="secondary"
                icon="refresh"
                title={`Retry ${missed.length} missed`}
                onPress={() => router.replace({ pathname: '/quiz', params: { mode: 'mistakes', ids: session.missedIds.join(',') } })}
              />
            )}
            <Button title="Done" onPress={done} />
          </View>
        }
      >
        <Stack.Screen options={{ title: quickTopic ? 'Quick Check' : quizTitle(session.mode, session.ref), headerBackVisible: false, gestureEnabled: false }} />
        {celebration}
        <View style={{ margin: -GUTTER, marginBottom: 0, padding: space.lg, gap: space.md, backgroundColor: colors.hero }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <View style={{ flex: 1 }}>
              <CountUp to={pct} suffix="%" delay={200} duration={900} variant="largeTitle" color={colors.cta} maxFontSizeMultiplier={1.1} style={{ fontSize: 68, lineHeight: 76 }} />
              <Txt variant="title2" color={colors.onHero} accessibilityRole="header">
                {headline(pct)}
              </Txt>
            </View>
            <Animated.View entering={ZoomIn.delay(150).springify().damping(14)}>
              <Mascot size={112} mood={good ? 'cheer' : pct >= 50 ? 'happy' : 'calm'} />
            </Animated.View>
          </View>
          <ScoreLine pct={pct} target={examLike ? PASS_PERCENT : undefined} color={good ? '#4FE09B' : '#3E9BFF'} />
          <Txt variant="callout" color={colors.onHero}>
            {subtitle}
          </Txt>
          <Txt variant="footnote" color={colors.heroMuted}>
            {exam ? `${LEVELS[exam.level].title}. ` : ''}
            {examLike ? `${session.correct} of ${session.total} right. ` : ''}Took {formatDuration(session.durationMs)}, about {formatDuration(session.durationMs / Math.max(1, session.total))} a question.
          </Txt>
          {(gained > 0 || streakUp || levelUp) && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }}>
              {gained > 0 && (
                <Prize delay={300} color={colors.cta}>
                  <CountUp to={gained} prefix="+" suffix=" XP" delay={350} variant="headline" color={colors.onCta} />
                </Prize>
              )}
              {streakUp && (
                <Prize delay={450} color="#FFE7C2">
                  <Flame size={22} />
                  <Txt variant="headline" color="#14213A">
                    {now.streak} day streak
                  </Txt>
                </Prize>
              )}
              {levelUp && (
                <Prize delay={600} color="#FFFFFF">
                  <Icon name="star" solid size={20} color="#C25E00" />
                  <Txt variant="headline" color="#14213A">
                    Level {level}
                  </Txt>
                </Prize>
              )}
            </View>
          )}
        </View>

        {sections.length > 1 && (
          <>
            <SectionHeader title="Weakest line first" />
            <View style={{ gap: space.xs }}>
              {sections.map((t, i) => (
                <Animated.View key={t.topic} entering={enter(i)}>
                  <Pressy
                    onPress={() => router.push({ pathname: '/section/[id]', params: { id: String(t.topic) } })}
                    pressScale={0.99}
                    accessibilityLabel={`${TOPICS[t.topic].name}, ${t.correct} of ${t.total} right`}
                    style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: space.sm, minHeight: 52 }}
                  >
                    <View style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: topicColor(colors, t.topic) }}>
                      <Txt variant="headline" color={inkOn(topicColor(colors, t.topic))} maxFontSizeMultiplier={1.1}>
                        {t.topic}
                      </Txt>
                    </View>
                    <View style={{ flex: 1, gap: 6 }}>
                      <View style={{ flexDirection: 'row', gap: space.xs }}>
                        <Txt variant="subhead" weight="700" style={{ flex: 1 }}>
                          {TOPICS[t.topic].name}
                        </Txt>
                        <Txt variant="subhead" weight="700" style={{ fontVariant: ['tabular-nums'] }}>
                          {t.correct} of {t.total}
                        </Txt>
                      </View>
                      <ProgressBar value={t.total ? t.correct / t.total : 0} height={9} color={topicColor(colors, t.topic)} label={TOPICS[t.topic].name} />
                    </View>
                  </Pressy>
                </Animated.View>
              ))}
            </View>
          </>
        )}

        {items.length > 0 && (
          <>
            <SectionHeader title={session.review ? 'Go over every answer' : 'Go over what you missed'} />
            <AnswerBoard items={items} bookmarks={bookmarks} onScrollTo={(y) => scroll.current?.scrollTo({ y, animated: true })} />
          </>
        )}
      </Screen>
      {xpBefore !== undefined && good && <Confetti />}
    </>
  );
}

function Prize({ color, delay, children }: { color: string; delay: number; children: React.ReactNode }) {
  return (
    <Animated.View entering={ZoomIn.delay(delay).springify()} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 38, paddingHorizontal: space.sm, borderRadius: radius.md, backgroundColor: color }}>
      {children}
    </Animated.View>
  );
}
