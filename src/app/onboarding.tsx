// First launch: 3 intro screens, exam date, then an optional placement quiz.

import { router } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DateField } from '../components/DateField';
import { Button, Chip, FadeIn, Row, Txt } from '../components/legacy';
import { useSettings } from '../hooks/useSettings';
import { useTheme } from '../hooks/useTheme';
import { dayKey } from '../lib/streak';
import { space } from '../lib/theme';

const SLIDES = [
  { icon: '📡', title: 'Welcome to Uplink', body: 'A free, offline-first study buddy for the CCNA 200-301. No ads, no account.' },
  { icon: '🎯', title: 'Practice smarter', body: 'Quizzes weighted like the real exam, a subnet trainer, flashcards that adapt, and labs in a simulated IOS terminal.' },
  { icon: '🔥', title: 'Make it a habit', body: 'Daily challenges, streaks, XP and badges keep you coming back. An AI tutor explains anything you miss.' },
];

export default function Onboarding() {
  const { colors } = useTheme();
  const { update } = useSettings();
  const [step, setStep] = useState(0);
  const [examDate, setExamDate] = useState(() => new Date(Date.now() + 60 * 86400000));
  const [noDate, setNoDate] = useState(false);
  const [goal, setGoal] = useState(20);

  const finish = async (placement: boolean) => {
    await update({ onboarded: true, examDate: noDate ? null : dayKey(examDate), dailyGoal: goal });
    router.replace('/');
    if (placement) router.push({ pathname: '/quiz', params: { mode: 'placement', count: '10' } });
  };

  const dots = (
    <Row style={{ justifyContent: 'center' }} accessibilityLabel={`Step ${step + 1} of 5`}>
      {[0, 1, 2, 3, 4].map((i) => (
        <View
          key={i}
          style={{ width: i === step ? 22 : 8, height: 8, borderRadius: 4, backgroundColor: i === step ? colors.accent : colors.border }}
        />
      ))}
    </Row>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg, padding: space.xl, gap: space.lg }}>
      <View style={{ flex: 1, justifyContent: 'center', gap: space.lg }}>
        {step < 3 ? (
          <FadeIn key={step}>
            <View style={{ alignItems: 'center', gap: space.lg }}>
              <Txt style={{ fontSize: 80 }}>{SLIDES[step].icon}</Txt>
              <Txt variant="display" center accessibilityRole="header">
                {SLIDES[step].title}
              </Txt>
              <Txt center muted style={{ fontSize: 19, lineHeight: 27 }}>
                {SLIDES[step].body}
              </Txt>
            </View>
          </FadeIn>
        ) : step === 3 ? (
          <FadeIn key="date">
            <View style={{ gap: space.lg }}>
              <Txt variant="title" accessibilityRole="header">
                When is your exam?
              </Txt>
              <Txt muted>We’ll count down and build a study plan around it.</Txt>
              {!noDate && <DateField label="Exam date" value={examDate} minimumDate={new Date()} onChange={setExamDate} />}
              <Chip label="I haven't booked it yet" selected={noDate} onPress={() => setNoDate(!noDate)} />
              <Txt variant="label">Daily goal</Txt>
              <Row style={{ flexWrap: 'wrap' }}>
                {[10, 20, 30, 50].map((n) => (
                  <Chip key={n} label={`${n} questions`} selected={goal === n} onPress={() => setGoal(n)} />
                ))}
              </Row>
            </View>
          </FadeIn>
        ) : (
          <FadeIn key="placement">
            <View style={{ alignItems: 'center', gap: space.lg }}>
              <Txt style={{ fontSize: 72 }}>📝</Txt>
              <Txt variant="title" center accessibilityRole="header">
                Quick placement quiz
              </Txt>
              <Txt center muted>
                10 questions across all six topics so Uplink knows where to focus first. Takes about 5 minutes.
              </Txt>
            </View>
          </FadeIn>
        )}
      </View>
      {dots}
      {step < 4 ? (
        <>
          <Button title={step === 3 ? 'Continue' : 'Next'} onPress={() => setStep(step + 1)} />
          {step < 3 && <Button kind="ghost" title="Skip" onPress={() => setStep(3)} />}
        </>
      ) : (
        <>
          <Button title="Start placement quiz" onPress={() => finish(true)} />
          <Button kind="ghost" title="Maybe later" onPress={() => finish(false)} />
        </>
      )}
    </SafeAreaView>
  );
}
