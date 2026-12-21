// Runs a quiz session of any mode, then saves it and opens the results.

import { router, Stack, useLocalSearchParams, usePreventRemove } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feedback } from '../components/Feedback';
import { initialResponse, isComplete, QuestionView } from '../components/QuestionView';
import { Button, Card, Empty, ProgressBar, Row, Txt } from '../components/legacy';
import { useHaptics } from '../hooks/useHaptics';
import { useTheme } from '../hooks/useTheme';
import { getBookmarkIds, logActivity, recordAttempt, recordSubnetRun, saveSession } from '../lib/db';
import { EXAM, hidesFeedback, loadQuiz, MODE_TITLES } from '../lib/quizSession';
import { isCorrect, topicBreakdown, XP, xpForAnswer } from '../lib/scoring';
import { checkSubnetAnswer, generateSubnetProblem, SubnetProblem } from '../lib/subnet';
import { AttemptRecord, Question, QuizMode, Topic, UserResponse } from '../lib/types';
import { radius, space } from '../lib/theme';

function formatClock(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export default function QuizScreen() {
  const params = useLocalSearchParams<{ mode: QuizMode; topic?: string; count?: string; ids?: string }>();
  const mode = (params.mode ?? 'mixed') as QuizMode;
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const haptics = useHaptics();

  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [index, setIndex] = useState(0);
  const [response, setResponse] = useState<UserResponse | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [bookmarks, setBookmarks] = useState<Set<string>>(new Set());
  const [secondsLeft, setSecondsLeft] = useState(EXAM.seconds);
  // Daily challenge ends with one subnetting problem.
  const [subnet, setSubnet] = useState<SubnetProblem | null>(null);
  const [subnetInput, setSubnetInput] = useState('');
  const [subnetResult, setSubnetResult] = useState<boolean | null>(null);

  const attempts = useRef<AttemptRecord[]>([]);
  // Both are set when the questions finish loading.
  const startedAt = useRef(0);
  const questionStart = useRef(0);
  const finished = useRef(false);
  const examMode = hidesFeedback(mode);

  // Ask before leaving mid-quiz (answers so far still count toward stats).
  const [leaving, setLeaving] = useState(false);
  const disablePrevention = usePreventRemove(!!questions?.length && !leaving, ({ repeat }) => {
    Alert.alert('Leave quiz?', "Your answers so far are saved to your stats, but you won't get a results page.", [
      { text: 'Keep going', style: 'cancel' },
      {
        text: 'Leave',
        style: 'destructive',
        onPress: () => {
          finished.current = true;
          setLeaving(true);
          repeat();
        },
      },
    ]);
  });

  useEffect(() => {
    (async () => {
      const qs = await loadQuiz(db, {
        mode,
        topic: params.topic ? (Number(params.topic) as Topic) : undefined,
        count: params.count ? Number(params.count) : undefined,
        ids: params.ids ? params.ids.split(',') : undefined,
      });
      setBookmarks(new Set(await getBookmarkIds(db)));
      setQuestions(qs);
      if (qs[0]) setResponse(initialResponse(qs[0]));
      startedAt.current = Date.now();
      questionStart.current = Date.now();
    })();
  }, [db, mode, params.topic, params.count, params.ids]);

  const q = questions?.[index];
  const onLastQuestion = questions ? index === questions.length - 1 : false;

  const finish = useCallback(async () => {
    if (finished.current || !questions) return;
    finished.current = true;
    const list = attempts.current;
    const correct = list.filter((a) => a.correct).length;
    const answeredIds = new Set(list.map((a) => a.questionId));
    // In a timed exam, unanswered questions count as missed.
    const unanswered = questions.filter((x) => !answeredIds.has(x.id));
    const scored = [...list, ...unanswered.map((x) => ({ questionId: x.id, topic: x.topic, correct: false }))];
    const id = await saveSession(db, {
      mode,
      correct,
      total: questions.length,
      durationMs: Date.now() - startedAt.current,
      topicScores: topicBreakdown(scored),
      missedIds: scored.filter((a) => !a.correct).map((a) => a.questionId),
    });
    if (mode === 'exam') await logActivity(db, { xp: XP.examFinished });
    if (mode === 'daily') await logActivity(db, { xp: XP.dailyChallenge, dailyDone: true });
    disablePrevention();
    router.replace({ pathname: '/results/[id]', params: { id: String(id) } });
  }, [db, mode, questions, disablePrevention]);

  // Exam countdown; auto-submits at zero.
  useEffect(() => {
    if (mode !== 'exam' || !questions?.length) return;
    const t = setInterval(() => {
      const left = EXAM.seconds - Math.floor((Date.now() - startedAt.current) / 1000);
      setSecondsLeft(Math.max(0, left));
      if (left <= 0) {
        clearInterval(t);
        finish();
      }
    }, 1000);
    return () => clearInterval(t);
  }, [mode, questions, finish]);

  const submit = async () => {
    if (!q) return;
    const ok = isCorrect(q, response);
    const attempt: AttemptRecord = {
      questionId: q.id,
      topic: q.topic,
      correct: ok,
      response: response ?? [],
      // eslint-disable-next-line react-hooks/purity -- runs on button press, not during render
      timeMs: Date.now() - questionStart.current,
    };
    attempts.current.push(attempt);
    await recordAttempt(db, attempt, xpForAnswer(ok, q.difficulty));
    if (examMode) {
      next();
    } else {
      if (ok) haptics.success();
      else haptics.error();
      setRevealed(true);
    }
  };

  const next = () => {
    if (!questions) return;
    if (onLastQuestion) {
      if (mode === 'daily' && !subnet) {
        setSubnet(generateSubnetProblem('medium'));
        questionStart.current = Date.now();
        return;
      }
      finish();
      return;
    }
    const n = index + 1;
    setIndex(n);
    setResponse(initialResponse(questions[n]));
    setRevealed(false);
    questionStart.current = Date.now();
  };

  const submitSubnet = async () => {
    if (!subnet) return;
    const ok = checkSubnetAnswer(subnet, subnetInput);
    setSubnetResult(ok);
    if (ok) haptics.success();
    else haptics.error();
    await recordSubnetRun(
      db,
      { kind: 'ipv4', difficulty: 'medium', correct: ok, timeMs: Date.now() - questionStart.current },
      ok ? XP.subnetCorrect : 0,
    );
  };

  const header = useMemo(
    () => (
      <Stack.Screen
        options={{
          title: MODE_TITLES[mode],
          headerRight:
            mode === 'exam'
              ? () => (
                  <Txt variant="label" color={secondsLeft < 300 ? colors.danger : colors.text}>
                    ⏱ {formatClock(secondsLeft)}
                  </Txt>
                )
              : undefined,
        }}
      />
    ),
    [mode, secondsLeft, colors],
  );

  if (!questions) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
        {header}
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }

  if (questions.length === 0) {
    const msg: Partial<Record<QuizMode, [string, string]>> = {
      mistakes: ['🎉', 'No mistakes to review — nice work!'],
      bookmarks: ['🔖', 'No bookmarks yet. Tap the bookmark icon after answering a question.'],
    };
    const [icon, text] = msg[mode] ?? ['📭', 'No questions available for this quiz yet.'];
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg, padding: space.lg }} edges={['bottom']}>
        {header}
        <Empty icon={icon} title={text} />
        <Button title="Back" kind="secondary" onPress={() => router.back()} style={{ marginTop: space.lg }} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['bottom']}>
      {header}
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={100}>
        <View style={{ paddingHorizontal: space.lg, paddingTop: space.sm, gap: 6 }}>
          <Row>
            <Txt variant="caption" muted style={{ flex: 1 }}>
              {subnet ? 'Bonus: subnetting' : `Question ${index + 1} of ${questions.length}`}
            </Txt>
            {examMode && (
              <Button small kind="ghost" title="Finish exam" onPress={() =>
                Alert.alert('Finish now?', 'Unanswered questions count as wrong.', [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Finish', onPress: finish },
                ])
              } />
            )}
          </Row>
          <ProgressBar value={(index + (revealed || subnet ? 1 : 0)) / questions.length} height={6} />
        </View>
        <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.lg, paddingBottom: space.xxl }} keyboardShouldPersistTaps="handled">
          {subnet ? (
            <Card>
              <Txt variant="heading">{subnet.prompt}</Txt>
              <TextInput
                value={subnetInput}
                onChangeText={setSubnetInput}
                editable={subnetResult === null}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="numbers-and-punctuation"
                placeholder="Your answer"
                placeholderTextColor={colors.textMuted}
                accessibilityLabel="Subnet answer"
                style={{
                  borderWidth: 1,
                  borderColor: colors.border,
                  borderRadius: radius.md,
                  padding: space.lg,
                  fontSize: 18,
                  fontFamily: 'Menlo',
                  color: colors.text,
                  backgroundColor: colors.bg,
                }}
              />
              {subnetResult !== null && (
                <View style={{ gap: 6 }}>
                  <Txt variant="heading" color={subnetResult ? colors.success : colors.danger}>
                    {subnetResult ? 'Correct!' : `Answer: ${subnet.answer}`}
                  </Txt>
                  {!subnetResult && subnet.steps.map((s, i) => <Txt key={i} variant="caption">{`${i + 1}. ${s}`}</Txt>)}
                </View>
              )}
            </Card>
          ) : (
            q && (
              <>
                <QuestionView key={q.id} question={q} response={response} onChange={setResponse} revealed={revealed} />
                {revealed && (
                  <Feedback
                    question={q}
                    response={response}
                    correct={isCorrect(q, response)}
                    bookmarked={bookmarks.has(q.id)}
                    onBookmarkChange={(b) =>
                      setBookmarks((prev) => {
                        const n = new Set(prev);
                        if (b) n.add(q.id);
                        else n.delete(q.id);
                        return n;
                      })
                    }
                  />
                )}
              </>
            )
          )}
        </ScrollView>
        <View style={{ padding: space.lg, paddingTop: space.sm, borderTopWidth: 1, borderTopColor: colors.border }}>
          {subnet ? (
            subnetResult === null ? (
              <Button title="Check" onPress={submitSubnet} disabled={!subnetInput.trim()} />
            ) : (
              <Button title="See results" onPress={finish} />
            )
          ) : revealed ? (
            <Button title={onLastQuestion ? (mode === 'daily' ? 'Bonus subnet problem →' : 'See results') : 'Next question'} onPress={next} />
          ) : (
            <Button
              title={examMode ? (onLastQuestion ? 'Submit & finish' : 'Next') : 'Check answer'}
              onPress={submit}
              disabled={!q || !isComplete(q, response)}
            />
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
