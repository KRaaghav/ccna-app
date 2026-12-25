// Ride a stop: a topic's key points one at a time through the tunnel, stopping
// at stations to answer a real question. Ends by offering the quick check.

import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import Animated, { FadeInDown, FadeInUp, SlideInRight, useAnimatedStyle, useSharedValue, withSpring, ZoomIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Lost } from '../../components/Lost';
import { Confetti } from '../../components/Confetti';
import { LightStatusBar } from '../../components/LightStatusBar';
import { Mascot } from '../../components/Mascot';
import { WrongHelp } from '../../components/quiz/WrongHelp';
import { QuestionView } from '../../components/quiz/QuestionView';
import { Button, IconButton, SkeletonScreen, Txt } from '../../components/ui';
import { topicById } from '../../data/blueprint';
import { useHaptics } from '../../hooks/useHaptics';
import { finishRide, getQuestions, recordAttempt } from '../../lib/db';
import { goBack } from '../../lib/nav';
import { QUICK_CHECK } from '../../lib/quizSession';
import { buildRide, RideStep } from '../../lib/ride';
import { isCorrect, xpForAnswer } from '../../lib/scoring';
import { UserResponse } from '../../lib/types';
import { GUTTER, progressSpring, space, topicColor, useTheme } from '../../theme';

/** The line across the top, with a train that moves up a stop per step. */
function Track({ steps, at, color, ink }: { steps: RideStep[]; at: number; color: string; ink: string }) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const x = useSharedValue(0);
  useEffect(() => {
    x.set(withSpring(at / steps.length, progressSpring));
  }, [at, steps.length, x]);
  const run = Math.max(0, width - 26);
  const train = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() * run }] }));
  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`Step ${Math.min(at + 1, steps.length)} of ${steps.length}`}
      style={{ flex: 1, height: 30, justifyContent: 'center' }}
    >
      <View style={{ height: 9, borderRadius: 5, backgroundColor: color }} />
      {width > 0 &&
        steps.map((s, i) =>
          s.kind === 'check' ? (
            <View key={i} style={{ position: 'absolute', left: 13 + ((i + 1) / steps.length) * run - 8, width: 16, height: 16, borderRadius: 8, borderWidth: 3.5, borderColor: ink, backgroundColor: i < at ? ink : colors.background }} />
          ) : null,
        )}
      <Animated.View style={[{ position: 'absolute', left: 0, width: 26, height: 20, borderRadius: 7, backgroundColor: '#FFCC1F', borderWidth: 3, borderColor: ink }, train]} />
    </View>
  );
}

export default function Ride() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const topic = topicById(id);
  const db = useSQLiteContext();
  const haptics = useHaptics();
  const { colors } = useTheme();
  const [steps, setSteps] = useState<RideStep[] | null>(null);
  const [at, setAt] = useState(0);
  const [response, setResponse] = useState<UserResponse | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [right, setRight] = useState(0);
  const [xp, setXp] = useState(0);
  const shownAt = useRef(0);
  const busy = useRef(false);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    if (!topic) return;
    let live = true;
    getQuestions(db, { topic: topic.section, subtopic: topic.title }).then((qs) => {
      if (!live) return;
      shownAt.current = Date.now();
      setSteps(buildRide(topic, qs));
    });
    return () => {
      live = false;
    };
  }, [db, topic]);

  if (!topic) return <Lost />;
  const color = topicColor(colors, topic.section);
  if (!steps) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background, padding: GUTTER }}>
        <Stack.Screen options={{ headerShown: false }} />
        <SkeletonScreen rows={3} />
      </SafeAreaView>
    );
  }

  const step = steps[at];
  const arrived = at >= steps.length;
  const inTunnel = !arrived && step.kind === 'point';
  const ok = step?.kind === 'check' && isCorrect(step.question, response);
  const checks = steps.filter((s) => s.kind === 'check').length;
  const ink = inTunnel || arrived ? colors.onHero : colors.text;
  const page = inTunnel || arrived ? colors.hero : colors.background;

  const advance = async () => {
    if (busy.current) return;
    busy.current = true;
    if (at + 1 === steps.length) {
      // If saving fails, still let them arrive.
      const earned = await finishRide(db, topic.id).catch(() => 0);
      setXp((v) => v + earned);
      haptics.win();
    }
    shownAt.current = Date.now();
    setResponse(null);
    setRevealed(false);
    setAt(at + 1);
    scroll.current?.scrollTo({ y: 0, animated: false });
    busy.current = false;
  };

  const check = async () => {
    if (step.kind !== 'check' || response === null || revealed || busy.current) return;
    busy.current = true;
    const correct = isCorrect(step.question, response);
    const earned = xpForAnswer(correct, step.question.difficulty);
    setRevealed(true);
    if (correct) {
      haptics.right();
      setRight((n) => n + 1);
    } else haptics.wrong();
    setXp((v) => v + earned);
    await recordAttempt(db, { questionId: step.question.id, topic: step.question.topic, correct, response, timeMs: Date.now() - shownAt.current }, earned).catch(() => {});
    busy.current = false;
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: page }}>
      {page === colors.hero && <LightStatusBar />}
      <Stack.Screen options={{ headerShown: false, title: topic.title }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingLeft: space.xs, paddingRight: GUTTER, paddingTop: space.xs }}>
        <IconButton icon="close" solid label="Leave the lesson" color={ink} onPress={goBack} />
        <Track steps={steps} at={at} color={color} ink={ink} />
      </View>

      <ScrollView ref={scroll} contentContainerStyle={{ flexGrow: 1, padding: GUTTER, paddingTop: space.lg, gap: space.md }}>
        {arrived ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.md }}>
            <Mascot size={150} mood="cheer" />
            <Txt variant="largeTitle" color={colors.onHero} center accessibilityRole="header">
              You’ve arrived
            </Txt>
            <Txt variant="body" color={colors.heroMuted} center>
              {topic.title}
              {checks ? `, ${right} of ${checks} right along the way` : ''}
            </Txt>
            <Animated.View entering={ZoomIn.delay(300).springify()} style={{ backgroundColor: colors.cta, borderRadius: 12, paddingHorizontal: space.lg, paddingVertical: space.xs }}>
              <Txt variant="title2" color={colors.onCta}>
                +{xp} XP
              </Txt>
            </Animated.View>
          </View>
        ) : step.kind === 'point' ? (
          <Animated.View key={at} entering={SlideInRight.duration(260)} style={{ flex: 1, flexDirection: 'row', gap: space.lg }}>
            <View style={{ width: 40, alignItems: 'center' }}>
              <View style={{ position: 'absolute', top: -space.xxl, bottom: -space.xxl, width: 12, backgroundColor: color }} />
              <View style={{ marginTop: 64, width: 40, height: 40, borderRadius: 20, borderWidth: 6, borderColor: '#FFFFFF', backgroundColor: colors.hero, alignItems: 'center', justifyContent: 'center' }}>
                <Txt variant="headline" weight="800" color="#FFFFFF" maxFontSizeMultiplier={1.1}>
                  {step.index + 1}
                </Txt>
              </View>
            </View>
            <View style={{ flex: 1, paddingTop: 62, paddingBottom: space.xl, gap: space.sm }}>
              {step.title && (
                <Animated.View entering={FadeInDown.delay(120)}>
                  <Txt variant="largeTitle" color={colors.cta} accessibilityRole="header">
                    {step.title}
                  </Txt>
                </Animated.View>
              )}
              <Animated.View entering={FadeInDown.delay(step.title ? 240 : 120)}>
                <Txt variant="title2" weight="600" color={colors.onHero} style={{ fontSize: 24, lineHeight: 34 }}>
                  {step.text}
                </Txt>
              </Animated.View>
              <View style={{ flex: 1, minHeight: 120, alignItems: 'flex-end', justifyContent: 'flex-end' }}>
                <Mascot size={112} mood={at % 2 ? 'happy' : 'thinking'} />
              </View>
            </View>
          </Animated.View>
        ) : (
          <Animated.View key={at} entering={SlideInRight.duration(260)} style={{ gap: space.md }}>
            <QuestionView question={step.question} response={response} onChange={setResponse} revealed={revealed} />
            {revealed && (
              <Animated.View entering={FadeInUp} style={{ borderLeftWidth: 9, borderLeftColor: color, paddingLeft: space.md, gap: space.sm }}>
                <Txt variant="body">{step.question.explanation}</Txt>
                {!ok && <WrongHelp question={step.question} response={response} />}
              </Animated.View>
            )}
          </Animated.View>
        )}
      </ScrollView>

      <View style={{ paddingHorizontal: GUTTER, paddingVertical: space.sm, gap: space.xs, backgroundColor: revealed ? (ok ? colors.successSoft : colors.dangerSoft) : page }}>
        {arrived ? (
          <>
            <Button title={`Take the ${QUICK_CHECK}-question quick check`} onPress={() => router.replace({ pathname: '/quiz', params: { mode: 'quick', ref: topic.id } })} />
            <Button kind="secondary" title="Done for now" onPress={goBack} />
          </>
        ) : step.kind === 'point' ? (
          <Button title="Keep riding" iconRight="arrowRight" onPress={advance} />
        ) : revealed ? (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }} accessibilityLiveRegion="polite">
              <Mascot size={54} mood={ok ? 'cheer' : 'oops'} />
              <Txt variant="title2" tone={ok ? 'success' : 'danger'}>
                {ok ? 'Correct' : 'Not this one'}
              </Txt>
            </View>
            <Button kind={ok ? 'success' : 'danger'} title={at + 1 === steps.length ? 'Arrive' : 'Keep riding'} iconRight="arrowRight" onPress={advance} />
          </>
        ) : (
          <Button title="Check answer" disabled={response === null} onPress={check} />
        )}
      </View>
      {arrived && <Confetti count={40} />}
    </SafeAreaView>
  );
}
