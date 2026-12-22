// First launch: 3 intro screens, exam date and goal, then an optional placement quiz.

import { router } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeInRight, FadeOutLeft, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Flame } from '../components/Flame';
import { Mascot } from '../components/Mascot';
import { DateField } from '../components/DateField';
import { Button, Chip, IconBadge, IconName, Segmented, Txt } from '../components/ui';
import { useSettings } from '../hooks/useSettings';
import { dayKey } from '../lib/streak';
import { GUTTER, space, useTheme } from '../theme';

const SLIDES: { icon: IconName; title: string; body: string }[] = [
  { icon: 'academic', title: 'Welcome to Uplink', body: 'A free, offline study app for the CCNA 200-301. No ads and no account.' },
  { icon: 'terminal', title: 'Practice like it’s exam day', body: 'Quizzes weighted like the exam, a subnetting trainer, spaced-repetition flashcards and hands-on labs in a simulated IOS terminal.' },
  { icon: 'fire', title: 'Keep the flame lit', body: 'Daily challenges, streaks, XP and badges keep you going. An AI tutor explains anything you miss.' },
];
const STEPS = 5;

function Dot({ active }: { active: boolean }) {
  const { colors } = useTheme();
  const style = useAnimatedStyle(() => ({ width: withSpring(active ? 24 : 8) }));
  return <Animated.View style={[{ height: 8, borderRadius: 4, backgroundColor: active ? colors.accent : colors.border }, style]} />;
}

export default function Onboarding() {
  const { colors } = useTheme();
  const { update } = useSettings();
  const [step, setStep] = useState(0);
  const [examDate, setExamDate] = useState(() => new Date(Date.now() + 60 * 86400000));
  const [today] = useState(() => new Date());
  const [noDate, setNoDate] = useState(false);
  const [goal, setGoal] = useState(20);

  const finish = async (placement: boolean) => {
    await update({ onboarded: true, examDate: noDate ? null : dayKey(examDate), dailyGoal: goal });
    router.replace('/');
    if (placement) router.push({ pathname: '/quiz', params: { mode: 'placement', count: '10' } });
  };

  const hero = (icon: IconName, title: string, body: string) => (
    <View style={{ alignItems: 'center', gap: space.lg }}>
      {icon === 'fire' ? <Flame size={150} sparks face /> : icon === 'academic' ? <Mascot size={180} mood="cheer" /> : <IconBadge name={icon} size={120} color={icon === 'terminal' ? colors.topics[0] : colors.topics[1]} />}
      <Txt variant="largeTitle" center accessibilityRole="header">
        {title}
      </Txt>
      <Txt variant="body" tone="secondary" center style={{ fontSize: 19, lineHeight: 26 }}>
        {body}
      </Txt>
    </View>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background, padding: GUTTER, gap: space.lg }}>
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <Animated.View key={step} entering={FadeInRight.duration(260)} exiting={FadeOutLeft.duration(160)}>
          {step < 3 ? (
            hero(SLIDES[step].icon, SLIDES[step].title, SLIDES[step].body)
          ) : step === 3 ? (
            <View style={{ gap: space.lg }}>
              <Txt variant="largeTitle" accessibilityRole="header">
                When is your exam?
              </Txt>
              <Txt variant="body" tone="secondary">
                We’ll count down and build a study plan around it.
              </Txt>
              {!noDate && (
                <View style={{ alignItems: 'flex-start' }}>
                  <DateField label="Exam date" value={examDate} minimumDate={today} onChange={setExamDate} />
                </View>
              )}
              <View style={{ alignItems: 'flex-start' }}>
                <Chip label="I haven’t booked it yet" icon={noDate ? 'check' : undefined} selected={noDate} onPress={() => setNoDate(!noDate)} />
              </View>
              <Txt variant="headline">Daily goal</Txt>
              <Segmented label="Daily goal" value={goal} onChange={setGoal} options={[10, 20, 30, 50].map((n) => ({ value: n, label: `${n} Qs` }))} />
            </View>
          ) : (
            hero('clipboardCheck', 'Quick placement quiz', '10 questions across all six sections, so Uplink knows where to start. It takes about 5 minutes.')
          )}
        </Animated.View>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6 }} accessible accessibilityLabel={`Step ${step + 1} of ${STEPS}`}>
        {Array.from({ length: STEPS }, (_, i) => (
          <Dot key={i} active={i === step} />
        ))}
      </View>
      {step < 4 ? (
        <View style={{ gap: space.xs }}>
          <Button title={step === 3 ? 'Continue' : 'Next'} iconRight="arrowRight" onPress={() => setStep(step + 1)} />
          <Button kind="tertiary" title={step < 3 ? 'Skip intro' : 'Back'} onPress={() => setStep(step < 3 ? 3 : step - 1)} />
        </View>
      ) : (
        <View style={{ gap: space.xs }}>
          <Button title="Start placement quiz" icon="play" onPress={() => finish(true)} />
          <Button kind="tertiary" title="Maybe later" onPress={() => finish(false)} />
        </View>
      )}
    </SafeAreaView>
  );
}
