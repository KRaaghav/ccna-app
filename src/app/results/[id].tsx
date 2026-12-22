import { router, Stack, useLocalSearchParams } from 'expo-router';
import { goBack } from '../../lib/nav';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { Confetti } from '../../components/Confetti';
import { Flame } from '../../components/Flame';
import { useStreakCelebration } from '../../components/StreakCelebration';
import { Button, Card, CountUp, formatDuration, Icon, ListGroup, Pressy, ProgressBar, ProgressRing, Screen, SectionHeader, SkeletonScreen, StatTile, Txt } from '../../components/ui';
import { topicById } from '../../data/blueprint';
import { useHaptics } from '../../hooks/useHaptics';
import { MascotSays } from '../../components/Mascot';
import { getQuestions, getSession, getSummary } from '../../lib/db';
import { MODE_TITLES } from '../../lib/quizSession';
import { formatAnswer, levelInfo, PASS_PERCENT } from '../../lib/scoring';
import { Question, SessionResult, TOPICS } from '../../lib/types';
import { enter, space, topicColor, useTheme } from '../../theme';

function headline(pct: number) {
  if (pct >= 90) return 'Outstanding!';
  if (pct >= 75) return 'Great work!';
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
  const [missed, setMissed] = useState<Question[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const [now, setNow] = useState<{ xp: number; streak: number } | null>(null);

  useEffect(() => {
    (async () => {
      const s = await getSession(db, Number(id));
      setSession(s);
      const sum = await getSummary(db);
      setNow({ xp: sum.xp, streak: sum.streak });
      if (s) {
        setMissed(await getQuestions(db, { ids: s.missedIds }));
        if (s.total && s.correct / s.total >= 0.75) haptics.success();
      }
    })();
    // Play the haptic once when the results first load.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db, id]);

  if (!session) {
    return (
      <Screen>
        <SkeletonScreen rows={3} />
      </Screen>
    );
  }

  const pct = session.total ? Math.round((session.correct / session.total) * 100) : 0;
  const examLike = session.mode === 'exam' || session.mode === 'section';
  const ringColor = pct >= 75 ? colors.success : pct >= 50 ? colors.topics[3] : colors.danger;
  const quickTopic = session.mode === 'quick' && session.ref ? topicById(session.ref) : undefined;
  const subtitle = quickTopic
    ? pct >= 80
      ? `You’ve got ${quickTopic.title} down.`
      : `Review the key points for ${quickTopic.title} and try again.`
    : examLike
      ? pct >= PASS_PERCENT
        ? `Above the ${PASS_PERCENT}% target. You’re in exam-ready territory.`
        : `The target is ${PASS_PERCENT}%. You’re ${PASS_PERCENT - pct} points away.`
      : `${session.correct} of ${session.total} correct`;

  return (
    <>
    <Screen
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
      <Stack.Screen options={{ title: quickTopic ? 'Quick Check' : MODE_TITLES[session.mode], headerBackVisible: false, gestureEnabled: false }} />
      {celebration}
      <Card style={{ alignItems: 'center', gap: space.sm, paddingVertical: space.xl }}>
        <Animated.View entering={ZoomIn.springify().damping(14)}>
          <ProgressRing value={pct / 100} size={150} stroke={14} color={ringColor}>
            <CountUp to={pct} suffix="%" delay={200} duration={900} variant="largeTitle" maxFontSizeMultiplier={1.2} />
          </ProgressRing>
        </Animated.View>
        <Animated.View entering={FadeInDown.delay(150)} style={{ alignItems: 'center', gap: 4 }}>
          <Txt variant="title1" center accessibilityRole="header">
            {headline(pct)}
          </Txt>
          <Txt variant="callout" tone="secondary" center>
            {subtitle}
          </Txt>
        </Animated.View>
      </Card>

      {now && xpBefore !== undefined && (
        <Celebrations xpBefore={Number(xpBefore)} xpNow={now.xp} streakBefore={Number(streakBefore ?? 0)} streakNow={now.streak} pct={pct} />
      )}

      <View style={{ flexDirection: 'row', gap: space.xs }}>
        <StatTile label="Score" value={`${session.correct}/${session.total}`} icon="checkCircle" color={colors.success} />
        <StatTile label="Time" value={formatDuration(session.durationMs)} icon="clock" />
        <StatTile label="Pace" value={formatDuration(session.durationMs / Math.max(1, session.total))} icon="bolt" />
      </View>

      {session.topicScores.length > 1 && (
        <>
          <SectionHeader title="By section" />
          <Card style={{ gap: space.sm }}>
            {session.topicScores.map((t) => (
              <View key={t.topic} style={{ gap: 6 }}>
                <View style={{ flexDirection: 'row' }}>
                  <Txt variant="subhead" style={{ flex: 1 }}>
                    {TOPICS[t.topic].name}
                  </Txt>
                  <Txt variant="subhead" tone="secondary" style={{ fontVariant: ['tabular-nums'] }}>
                    {t.correct}/{t.total}
                  </Txt>
                </View>
                <ProgressBar value={t.total ? t.correct / t.total : 0} color={topicColor(colors, t.topic)} label={TOPICS[t.topic].name} />
              </View>
            ))}
          </Card>
        </>
      )}

      {missed.length > 0 && (
        <>
          <SectionHeader title={`Review missed (${missed.length})`} />
          <ListGroup>
            {missed.map((q, i) => (
              <Animated.View key={q.id} entering={enter(i)}>
                <Pressy
                  onPress={() => setOpen(open === q.id ? null : q.id)}
                  haptic="selection"
                  pressScale={0.99}
                  accessibilityState={{ expanded: open === q.id }}
                  accessibilityHint="Shows the correct answer and explanation"
                  style={{ padding: space.md, gap: space.xs, justifyContent: 'flex-start' }}
                >
                  <View style={{ flexDirection: 'row', gap: space.xs }}>
                    <Txt variant="callout" style={{ flex: 1 }}>
                      {q.question}
                    </Txt>
                    <Icon name={open === q.id ? 'chevronUp' : 'chevronDown'} size={18} color={colors.textTertiary} />
                  </View>
                  {open === q.id && (
                    <Animated.View entering={FadeInDown.duration(180)} style={{ gap: 4 }}>
                      <Txt variant="footnote" tone="secondary" weight="600">
                        Correct answer
                      </Txt>
                      <Txt variant="headline" tone="success">
                        {formatAnswer(q)}
                      </Txt>
                      <Txt variant="callout">{q.explanation}</Txt>
                    </Animated.View>
                  )}
                </Pressy>
              </Animated.View>
            ))}
          </ListGroup>
        </>
      )}
    </Screen>
    {xpBefore !== undefined && pct >= 75 && <Confetti />}
    </>
  );
}

/** XP earned, level-ups and streak milestones from this session, plus Pip's reaction. */
function Celebrations({ xpBefore, xpNow, streakBefore, streakNow, pct }: { xpBefore: number; xpNow: number; streakBefore: number; streakNow: number; pct: number }) {
  const { colors } = useTheme();
  const gained = Math.max(0, xpNow - xpBefore);
  const lvlBefore = levelInfo(xpBefore).level;
  const lvlNow = levelInfo(xpNow).level;
  const streakUp = streakNow > streakBefore;
  const pip =
    pct >= 90
      ? 'Wow, you crushed that!'
      : pct >= 75
        ? 'Nice work! You’re getting really good at this.'
        : pct >= 50
          ? 'Solid effort! Check the missed ones below, then try again.'
          : 'That’s okay, mistakes are how you learn. Tap a missed question to see why.';
  return (
    <View style={{ gap: space.sm }}>
      <MascotSays mood={pct >= 75 ? 'cheer' : pct >= 50 ? 'happy' : 'calm'} text={pip} />
      <View style={{ flexDirection: 'row', gap: space.xs }}>
        <Animated.View entering={ZoomIn.delay(200).springify()} style={{ flex: 1 }}>
          <Card style={{ alignItems: 'center', gap: 2, backgroundColor: colors.cta, borderColor: colors.cta }}>
            <CountUp to={gained} prefix="+" suffix=" XP" delay={350} variant="title1" color={colors.onCta} />
            <Txt variant="footnote" color={colors.onCta}>
              earned
            </Txt>
          </Card>
        </Animated.View>
        {streakUp && (
          <Animated.View entering={ZoomIn.delay(350).springify()} style={{ flex: 1 }}>
            <Card style={{ alignItems: 'center', gap: 2, backgroundColor: colors.warningSoft, borderColor: colors.warningSoft }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Flame size={26} />
                <Txt variant="title1">{streakNow}</Txt>
              </View>
              <Txt variant="footnote" tone="secondary">
                day streak!
              </Txt>
            </Card>
          </Animated.View>
        )}
      </View>
      {lvlNow > lvlBefore && (
        <Animated.View entering={ZoomIn.delay(500).springify()}>
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, borderColor: colors.topics[3], borderWidth: 2 }}>
            <Icon name="star" solid size={34} color={colors.topics[3]} />
            <View style={{ flex: 1 }}>
              <Txt variant="headline">Level up!</Txt>
              <Txt variant="footnote" tone="secondary">
                You’re now level {lvlNow}. Keep going!
              </Txt>
            </View>
          </Card>
        </Animated.View>
      )}
      {streakUp && (
        <Txt variant="footnote" tone="secondary" center>
          {streakNow === 1 ? 'Your streak has started! Come back tomorrow to keep it going.' : 'Streak extended. Come back tomorrow to keep the fire going!'}
        </Txt>
      )}
    </View>
  );
}
