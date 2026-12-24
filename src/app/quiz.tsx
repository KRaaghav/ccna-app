// Runs a quiz session of any mode, then saves it and opens the results.

import { router, Stack, useLocalSearchParams, usePreventRemove } from 'expo-router';
import { goBack } from '../lib/nav';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, KeyboardAvoidingView, Platform, ScrollView, ScrollViewInstance, TextInput, View } from 'react-native';
import { showAlert } from '../lib/alert';
import Animated, { FadeIn, FadeInDown, SlideInRight, ZoomIn } from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Mascot } from '../components/Mascot';
import { AnswerFeedback } from '../components/quiz/AnswerFeedback';
import { QuizLine } from '../components/quiz/QuizLine';
import { initialResponse, isComplete, QuestionView } from '../components/quiz/QuestionView';
import { Button, EmptyState, formatClock, Icon, IconButton, SkeletonScreen, Txt } from '../components/ui';
import { topicById } from '../data/blueprint';
import { useKeys } from '../hooks/useKeys';
import { useHaptics } from '../hooks/useHaptics';
import { clearPaused, getBookmarkIds, getPaused, getQuestions, getSummary, logActivity, recordAttempt, recordSubnetRun, savePaused, saveSession, toggleBookmark } from '../lib/db';
import { restore, slotFor } from '../lib/paused';
import { Level } from '../lib/mockExam';
import { hidesFeedback, loadQuiz, MODE_TITLES, quizTitle, timeLimit } from '../lib/quizSession';
import { isCorrect, topicBreakdown, XP, xpForAnswer } from '../lib/scoring';
import { checkSubnetAnswer, generateSubnetProblem, SubnetProblem } from '../lib/subnet';
import { AttemptRecord, Question, QuizMode, Topic, UserResponse } from '../lib/types';
import { duration, GUTTER, PAGE, radius, space, type, useTheme } from '../theme';

const RIGHT = ['Correct!', 'Nice one!', 'Exactly right!', 'You know this!', 'Spot on!'];
const WRONG = ['Not quite', 'Almost', 'Good try', 'Now you’ll remember it'];

export default function QuizScreen() {
  const params = useLocalSearchParams<{ mode: QuizMode; topic?: string; count?: string; ids?: string; ref?: string; resume?: string; level?: Level }>();
  const mode = (params.mode ?? 'mixed') as QuizMode;
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const haptics = useHaptics();
  const insets = useSafeAreaInsets();

  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [index, setIndex] = useState(0);
  const [response, setResponse] = useState<UserResponse | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [bookmarks, setBookmarks] = useState<Set<string>>(new Set());
  const limit = timeLimit(mode);
  const [secondsLeft, setSecondsLeft] = useState(limit ?? 0);
  // The daily challenge ends with one subnetting problem.
  const [subnet, setSubnet] = useState<SubnetProblem | null>(null);
  const [subnetInput, setSubnetInput] = useState('');
  const [subnetResult, setSubnetResult] = useState<boolean | null>(null);

  /** Right or wrong for each answered question, for the progress line and combos. */
  const [marks, setMarks] = useState<boolean[]>([]);
  const scroll = useRef<ScrollViewInstance>(null);
  const attempts = useRef<AttemptRecord[]>([]);
  // Both are set once the questions load.
  const startedAt = useRef(0);
  const questionStart = useRef(0);
  const finished = useRef(false);
  const subnetSent = useRef(false);
  const pauseRef = useRef<() => Promise<void>>(async () => {});
  const progressBefore = useRef({ xp: 0, streak: 0 });
  const examMode = hidesFeedback(mode);
  const ref = mode === 'quick' || mode === 'exam' ? (params.ref ?? null) : mode === 'section' ? (params.topic ?? null) : null;
  const title = mode === 'quick' && params.ref ? topicById(params.ref)?.title ?? MODE_TITLES.quick : quizTitle(mode, params.ref);

  // Ask before leaving mid-quiz (answers so far still count toward stats).
  const [leaving, setLeaving] = useState(false);
  const disablePrevention = usePreventRemove(!!questions?.length && !leaving, ({ repeat }) => {
    showAlert(mode === 'daily' ? 'Take a break from today’s quiz?' : 'Leave this quiz?', attempts.current.length ? 'Your place is saved. You can pick it up again from Home.' : 'You haven’t answered anything yet, so there’s nothing to lose.', [
      { text: 'Keep going', style: 'cancel' },
      {
        text: 'Leave',
        onPress: async () => {
          await pauseRef.current().catch(() => {});
          finished.current = true;
          setLeaving(true);
          repeat();
        },
      },
    ]);
  });

  useEffect(() => {
    (async () => {
      const paused = params.resume ? await getPaused(db, slotFor(mode)) : null;
      const qs = paused ? await getQuestions(db, { ids: paused.questionIds }) : await loadQuiz(db, {
        mode,
        topic: params.topic ? (Number(params.topic) as Topic) : undefined,
        count: params.count ? Number(params.count) : undefined,
        ids: params.ids ? params.ids.split(',') : undefined,
        ref: params.ref,
        level: params.level,
      });
      setBookmarks(new Set(await getBookmarkIds(db)));
      setQuestions(qs);
      const back = paused && qs.length ? restore(paused, qs) : null;
      if (back) {
        attempts.current = back.attempts;
        setMarks(back.attempts.map((a) => a.correct));
        setIndex(back.index);
        setResponse(back.done ? back.attempts[back.index].response : initialResponse(qs[back.index]));
        setRevealed(back.done);
      } else if (qs[0]) setResponse(initialResponse(qs[0]));
      // Remember where XP and streak stood, so results can celebrate what changed.
      const before = await getSummary(db);
      progressBefore.current = { xp: before.xp, streak: before.streak };
      startedAt.current = Date.now() - (back ? paused!.elapsedMs : 0);
      questionStart.current = Date.now();
    })();
  }, [db, mode, params.topic, params.count, params.ids, params.ref, params.level, params.resume]);

  // Saved after every answer and whenever the app goes to the background.
  const pause = useCallback(async () => {
    if (finished.current || !questions || !attempts.current.length) return;
    await savePaused(db, {
      v: 1,
      params: { mode, topic: params.topic, ref: params.ref },
      questionIds: questions.map((x) => x.id),
      attempts: attempts.current,
      elapsedMs: Date.now() - startedAt.current,
      savedAt: Date.now(),
    });
  }, [db, mode, params.topic, params.ref, questions]);
  useEffect(() => {
    pauseRef.current = pause;
    const sub = AppState.addEventListener('change', (s) => {
      if (s !== 'active') pause().catch(() => {});
    });
    return () => sub.remove();
  }, [pause]);

  const q = questions?.[index];
  const onLast = questions ? index === questions.length - 1 : false;

  const finish = useCallback(async () => {
    if (finished.current || !questions) return;
    finished.current = true;
    await clearPaused(db, slotFor(mode));
    const list = attempts.current;
    const answered = new Set(list.map((a) => a.questionId));
    // In timed exams, unanswered questions count as missed.
    const scored = [...list, ...questions.filter((x) => !answered.has(x.id)).map((x) => ({ questionId: x.id, topic: x.topic, correct: false }))];
    const id = await saveSession(db, {
      mode,
      correct: list.filter((a) => a.correct).length,
      total: questions.length,
      durationMs: Date.now() - startedAt.current,
      topicScores: topicBreakdown(scored),
      missedIds: scored.filter((a) => !a.correct).map((a) => a.questionId),
      ref,
      review: questions.map((x) => ({ id: x.id, response: list.find((a) => a.questionId === x.id)?.response ?? null })),
    });
    if (mode === 'exam') await logActivity(db, { xp: XP.examFinished });
    if (mode === 'section') await logActivity(db, { xp: XP.examFinished / 2 });
    if (mode === 'daily') await logActivity(db, { xp: XP.dailyChallenge, dailyDone: true });
    disablePrevention();
    router.replace({
      pathname: '/results/[id]',
      params: { id: String(id), xpBefore: String(progressBefore.current.xp), streakBefore: String(progressBefore.current.streak) },
    });
  }, [db, mode, questions, ref, disablePrevention]);

  // Countdown for timed exams; submits automatically at zero.
  useEffect(() => {
    if (!limit || !questions?.length) return;
    const t = setInterval(() => {
      const left = limit - Math.floor((Date.now() - startedAt.current) / 1000);
      setSecondsLeft(Math.max(0, left));
      if (left <= 0) {
        clearInterval(t);
        finish();
      }
    }, 1000);
    return () => clearInterval(t);
  }, [limit, questions, finish]);

  const next = () => {
    if (!questions) return;
    if (onLast) {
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

  const submit = async () => {
    // A fast double tap must not count the same answer twice.
    if (!q || attempts.current.some((a) => a.questionId === q.id)) return;
    const ok = isCorrect(q, response);
    const attempt: AttemptRecord = {
      questionId: q.id,
      topic: q.topic,
      correct: ok,
      response: response ?? [],
      timeMs: Date.now() - questionStart.current,
    };
    attempts.current.push(attempt);
    setMarks((m) => [...m, ok]);
    await recordAttempt(db, attempt, xpForAnswer(ok, q.difficulty));
    await pause();
    if (examMode) {
      next();
    } else {
      if (ok) haptics.right();
      else haptics.wrong();
      setRevealed(true);
    }
  };

  const submitSubnet = async () => {
    if (!subnet || subnetSent.current) return;
    subnetSent.current = true;
    const ok = checkSubnetAnswer(subnet, subnetInput);
    setSubnetResult(ok);
    if (ok) haptics.right();
    else haptics.wrong();
    await recordSubnetRun(db, { kind: 'ipv4', difficulty: 'medium', correct: ok, timeMs: Date.now() - questionStart.current }, ok ? XP.subnetCorrect : 0);
  };

  useKeys({
    Enter: () => {
      if (!q) return;
      if (subnet) {
        if (subnetResult === null && subnetInput.trim()) submitSubnet();
        else if (subnetResult !== null) finish();
      } else if (revealed) next();
      else if (isComplete(q, response)) submit();
    },
  });

  const confirmFinish = () =>
    showAlert('Finish now?', 'Unanswered questions will count as wrong.', [
      { text: 'Keep going', style: 'cancel' },
      { text: 'Finish', onPress: finish },
    ]);

  const header = (
    <Stack.Screen
      options={{
        title,
        // A clear way out, on top of the back arrow and swipe.
        headerLeft: () => <IconButton icon="close" label="Exit quiz" color={colors.accent} onPress={goBack} />,
        headerRight: limit
          ? () => (
              <View accessible accessibilityLabel={`Time left ${formatClock(secondsLeft)}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: space.xs }}>
                <Icon name="clock" size={18} color={secondsLeft < 300 ? colors.danger : colors.textSecondary} />
                <Txt variant="headline" color={secondsLeft < 300 ? colors.danger : colors.text} style={{ fontVariant: ['tabular-nums'] }}>
                  {formatClock(secondsLeft)}
                </Txt>
              </View>
            )
          : undefined,
      }}
    />
  );

  if (!questions) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, padding: GUTTER }}>
        {header}
        <SkeletonScreen rows={4} />
      </View>
    );
  }

  if (questions.length === 0) {
    const empty: Partial<Record<QuizMode, [string, string]>> = {
      mistakes: ['Nothing to review', 'You haven’t missed anything yet. Nice work!'],
      bookmarks: ['No bookmarks yet', 'Tap the bookmark icon after answering a question to save it here.'],
    };
    const [t, b] = empty[mode] ?? ['No questions yet', 'There are no questions for this quiz right now.'];
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background, padding: GUTTER }} edges={['bottom']}>
        {header}
        <EmptyState icon={mode === 'bookmarks' ? 'bookmark' : 'checkCircle'} title={t} body={b} actionLabel="Back" onAction={goBack} />
      </SafeAreaView>
    );
  }

  // Consecutive right answers up to now.
  const combo = marks.length - 1 - marks.lastIndexOf(false);
  const lastOk = marks[marks.length - 1];
  const lastXp = q && revealed ? xpForAnswer(lastOk, q.difficulty) : 0;
  const progress = (index + (revealed || subnet ? 1 : 0)) / questions.length;
  const lastLabel = mode === 'daily' ? 'Bonus subnet problem' : 'See results';

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['bottom']}>
      {header}
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={insets.top + 44}>
        <View style={{ paddingHorizontal: GUTTER, paddingTop: space.xs, gap: 6, width: '100%', maxWidth: PAGE, alignSelf: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Txt variant="footnote" tone="secondary" weight="600" style={{ flex: 1 }}>
              {subnet ? 'Bonus subnet problem' : `Question ${index + 1} of ${questions.length}`}
            </Txt>
            {examMode && q && (
              <IconButton
                icon="bookmark"
                solid={bookmarks.has(q.id)}
                color={colors.accent}
                label={bookmarks.has(q.id) ? 'Remove bookmark' : 'Bookmark this question'}
                onPress={async () => {
                  const on = await toggleBookmark(db, q.id);
                  setBookmarks((prev) => {
                    const n = new Set(prev);
                    if (on) n.add(q.id);
                    else n.delete(q.id);
                    return n;
                  });
                }}
              />
            )}
            {examMode && <Button size="md" full={false} kind="tertiary" title="Finish" onPress={confirmFinish} />}
          </View>
          <QuizLine total={questions.length} index={index} results={examMode ? marks.map(() => undefined) : marks} progress={progress} />
        </View>
        <ScrollView ref={scroll} contentContainerStyle={{ padding: GUTTER, gap: space.md, paddingBottom: space.xxl, width: '100%', maxWidth: PAGE, alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
          {subnet ? (
            <Animated.View entering={FadeIn} style={{ gap: space.sm }}>
              <Txt variant="title3" weight="600" accessibilityRole="header">
                {subnet.prompt}
              </Txt>
              <TextInput
                value={subnetInput}
                onChangeText={setSubnetInput}
                editable={subnetResult === null}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="numbers-and-punctuation"
                placeholder="Your answer"
                placeholderTextColor={colors.textTertiary}
                accessibilityLabel="Subnet answer"
                style={[type.mono, { fontSize: 18, borderWidth: 1.5, borderColor: colors.accent, borderRadius: radius.md, padding: space.md, color: colors.text, backgroundColor: colors.surface }]}
              />
              {subnetResult !== null && (
                <Animated.View
                  entering={FadeIn}
                  style={{ backgroundColor: subnetResult ? colors.successSoft : colors.dangerSoft, padding: space.md, borderRadius: radius.lg, gap: 6 }}
                >
                  <Txt variant="title3" tone={subnetResult ? 'success' : 'danger'}>
                    {subnetResult ? 'Correct!' : `Answer: ${subnet.answer}`}
                  </Txt>
                  {!subnetResult && subnet.steps.map((s, i) => <Txt key={i} variant="callout">{`${i + 1}. ${s}`}</Txt>)}
                </Animated.View>
              )}
            </Animated.View>
          ) : (
            q && (
              <Animated.View key={q.id} entering={SlideInRight.duration(220)} style={{ gap: space.md }}>
                <QuestionView question={q} response={response} onChange={setResponse} revealed={revealed} />
                {revealed && (
                  <View onLayout={(e) => scroll.current?.scrollTo({ y: Math.max(0, e.nativeEvent.layout.y - 60), animated: true })}>
                    <AnswerFeedback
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
                      onReported={next}
                    />
                  </View>
                )}
              </Animated.View>
            )
          )}
        </ScrollView>
        <View
          style={{
            paddingHorizontal: GUTTER,
            paddingVertical: space.sm,
            borderTopWidth: 2,
            borderTopColor: revealed && !subnet ? 'transparent' : colors.border,
            backgroundColor: revealed && !subnet ? (lastOk ? colors.successSoft : colors.dangerSoft) : colors.background,
          }}
        >
          <View style={{ width: '100%', maxWidth: PAGE - 2 * GUTTER, alignSelf: 'center' }}>
          {subnet ? (
            subnetResult === null ? (
              <Button title="Check" onPress={submitSubnet} disabled={!subnetInput.trim()} />
            ) : (
              <Button title="See results" iconRight="arrowRight" onPress={finish} />
            )
          ) : revealed ? (
            <Animated.View entering={FadeInDown.duration(duration.base)} style={{ gap: space.xs }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }} accessibilityLiveRegion="polite">
                <Mascot size={58} mood={lastOk ? 'cheer' : 'oops'} />
                <View style={{ flex: 1 }}>
                  <Txt variant="title2" tone={lastOk ? 'success' : 'danger'} accessibilityRole="header">
                    {lastOk ? RIGHT[index % RIGHT.length] : WRONG[index % WRONG.length]}
                  </Txt>
                  {combo >= 2 && (
                    <Animated.View entering={ZoomIn.delay(150).springify()} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                      <Icon name="fire" solid size={18} color={colors.streak} />
                      <Txt variant="subhead" weight="700">
                        {combo} in a row
                      </Txt>
                    </Animated.View>
                  )}
                </View>
                {lastXp ? (
                  <Animated.View entering={ZoomIn.delay(120).springify()} style={{ backgroundColor: colors.cta, borderRadius: radius.sm, paddingHorizontal: space.sm, paddingVertical: 5 }}>
                    <Txt variant="subhead" weight="800" color={colors.onCta} accessibilityLabel={`${lastXp} XP earned`}>
                      +{lastXp} XP
                    </Txt>
                  </Animated.View>
                ) : null}
              </View>
              <Button kind={lastOk ? 'success' : 'danger'} title={onLast ? lastLabel : 'Continue'} iconRight="arrowRight" onPress={next} />
            </Animated.View>
          ) : (
            <Button
              title={examMode ? (onLast ? 'Submit exam' : 'Next') : 'Check answer'}
              onPress={submit}
              disabled={!q || !isComplete(q, response)}
            />
          )}
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
