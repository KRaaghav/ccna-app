import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { Button, Card, formatDuration, Icon, ListGroup, Pressy, ProgressBar, ProgressRing, Screen, SectionHeader, SkeletonScreen, StatTile, Txt } from '../../components/ui';
import { topicById } from '../../data/blueprint';
import { useHaptics } from '../../hooks/useHaptics';
import { getQuestions, getSession } from '../../lib/db';
import { MODE_TITLES } from '../../lib/quizSession';
import { formatAnswer, PASS_PERCENT } from '../../lib/scoring';
import { Question, SessionResult, TOPICS } from '../../lib/types';
import { enter, space, topicColor, useTheme } from '../../theme';

function headline(pct: number) {
  if (pct >= 90) return 'Outstanding!';
  if (pct >= 75) return 'Great work!';
  if (pct >= 50) return 'Good progress';
  return 'Every miss is a lesson';
}

export default function Results() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const haptics = useHaptics();
  const [session, setSession] = useState<SessionResult | null>(null);
  const [missed, setMissed] = useState<Question[]>([]);
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const s = await getSession(db, Number(id));
      setSession(s);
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
  const ringColor = pct >= 75 ? colors.success : pct >= 50 ? colors.warning : colors.danger;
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
          <Button title="Done" onPress={() => router.back()} />
        </View>
      }
    >
      <Stack.Screen options={{ title: quickTopic ? 'Quick Check' : MODE_TITLES[session.mode], headerBackVisible: false, gestureEnabled: false }} />
      <Card style={{ alignItems: 'center', gap: space.sm, paddingVertical: space.xl }}>
        <Animated.View entering={ZoomIn.springify().damping(14)}>
          <ProgressRing value={pct / 100} size={150} stroke={14} color={ringColor} label={`${pct}%`} />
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

      <View style={{ flexDirection: 'row', gap: space.xs }}>
        <StatTile label="Score" value={`${session.correct}/${session.total}`} icon="checkCircle" color={colors.success} />
        <StatTile label="Time" value={formatDuration(session.durationMs)} icon="clock" />
        <StatTile label="Per question" value={formatDuration(session.durationMs / Math.max(1, session.total))} icon="bolt" />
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
                        CORRECT ANSWER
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
  );
}
