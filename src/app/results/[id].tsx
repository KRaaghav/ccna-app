import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { ProgressRing } from '../../components/charts';
import { Button, Card, FadeIn, formatDuration, ProgressBar, Row, Screen, SectionTitle, StatTile, Txt } from '../../components/legacy';
import { useTheme } from '../../hooks/useTheme';
import { getQuestions, getSession } from '../../lib/db';
import { MODE_TITLES } from '../../lib/quizSession';
import { formatAnswer, PASS_PERCENT } from '../../lib/scoring';
import { Question, SessionResult, TOPICS } from '../../lib/types';
import { topicColors } from '../../lib/theme';

export default function Results() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const [session, setSession] = useState<SessionResult | null>(null);
  const [missed, setMissed] = useState<Question[]>([]);
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const s = await getSession(db, Number(id));
      setSession(s);
      if (s) setMissed(await getQuestions(db, { ids: s.missedIds }));
    })();
  }, [db, id]);

  if (!session) return <Screen edges={[]}>{null}</Screen>;
  const pct = session.total ? Math.round((session.correct / session.total) * 100) : 0;
  const isExam = session.mode === 'exam';
  const passed = pct >= PASS_PERCENT;
  const message =
    pct >= 90 ? 'Outstanding! 🚀' : pct >= 75 ? 'Great work! 💪' : pct >= 50 ? 'Good progress — keep going!' : "Every miss is a lesson. Let's review!";

  return (
    <Screen edges={[]}>
      <FadeIn>
        <Card style={{ alignItems: 'center', gap: 12 }}>
          <Txt variant="caption" muted>
            {MODE_TITLES[session.mode]}
          </Txt>
          <ProgressRing
            value={pct / 100}
            size={140}
            stroke={14}
            color={pct >= 75 ? colors.success : pct >= 50 ? colors.warning : colors.danger}
            label={`${pct}%`}
          />
          <Txt variant="title" center>
            {message}
          </Txt>
          {isExam && (
            <Txt center color={passed ? colors.success : colors.warning} variant="label">
              {passed ? `Above the ~${PASS_PERCENT}% target — exam ready territory!` : `Target is ~${PASS_PERCENT}%. You're ${PASS_PERCENT - pct} points away.`}
            </Txt>
          )}
        </Card>
      </FadeIn>
      <Row>
        <StatTile label="Score" value={`${session.correct}/${session.total}`} icon="✅" />
        <StatTile label="Time" value={formatDuration(session.durationMs)} icon="⏱" />
        <StatTile label="Per question" value={formatDuration(session.durationMs / Math.max(1, session.total))} icon="⚡" />
      </Row>

      {session.topicScores.length > 0 && (
        <>
          <SectionTitle>By topic</SectionTitle>
          <Card>
            {session.topicScores.map((t) => (
              <View key={t.topic} style={{ gap: 4, marginBottom: 6 }}>
                <Row>
                  <Txt variant="label" style={{ flex: 1 }}>
                    {TOPICS[t.topic].name}
                  </Txt>
                  <Txt variant="caption" muted>
                    {t.correct}/{t.total}
                  </Txt>
                </Row>
                <ProgressBar value={t.total ? t.correct / t.total : 0} color={topicColors[t.topic - 1]} />
              </View>
            ))}
          </Card>
        </>
      )}

      {missed.length > 0 && (
        <>
          <SectionTitle>{`Missed questions (${missed.length})`}</SectionTitle>
          {missed.map((q) => (
            <Pressable
              key={q.id}
              accessibilityRole="button"
              accessibilityState={{ expanded: open === q.id }}
              onPress={() => setOpen(open === q.id ? null : q.id)}
            >
              <Card>
                <Txt variant="label">{q.question}</Txt>
                {open === q.id ? (
                  <View style={{ gap: 6 }}>
                    <Txt variant="caption" muted>
                      Correct answer
                    </Txt>
                    <Txt color={colors.success} variant="label">
                      {formatAnswer(q)}
                    </Txt>
                    <Txt>{q.explanation}</Txt>
                  </View>
                ) : (
                  <Txt variant="caption" color={colors.accent}>
                    Tap to see the answer
                  </Txt>
                )}
              </Card>
            </Pressable>
          ))}
          <Button
            title="Retry missed questions"
            kind="secondary"
            onPress={() => router.replace({ pathname: '/quiz', params: { mode: 'mistakes', ids: session.missedIds.join(',') } })}
          />
        </>
      )}
      <Button title="Done" onPress={() => router.dismissTo('/')} />
    </Screen>
  );
}
