// First launch: the map, a port to plug in, a flame to light, exam date and goal,
// then an optional placement quiz.

import { router } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import Animated, { FadeInRight, FadeOutLeft, useAnimatedStyle, withTiming, ZoomIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Flame } from '../components/Flame';
import { Mascot } from '../components/Mascot';
import { DateField } from '../components/DateField';
import { Confetti } from '../components/Confetti';
import { DrawnMap } from '../components/DrawnMap';
import { Jack } from '../components/Jack';
import { Rack, Unit } from '../components/Rack';
import { Button, Chip, Pressy, Segmented, Txt } from '../components/ui';
import { InstallTip, needsInstall } from '../components/InstallTip';
import { useAccount } from '../hooks/useAccount';
import { useHaptics } from '../hooks/useHaptics';
import { useSettings } from '../hooks/useSettings';
import { dayKey } from '../lib/streak';
import { GUTTER, space, useTheme } from '../theme';

const STEPS = 5;

/** The steps as stops on a line, with a train at the current one. */
function StepLine({ step }: { step: number }) {
  const { colors } = useTheme();
  const at = `${(step / (STEPS - 1)) * 100}%` as const;
  const train = useAnimatedStyle(() => ({ left: withTiming(at, { duration: 420 }) }));
  return (
    <View accessible accessibilityLabel={`Step ${step + 1} of ${STEPS}`} style={{ height: 26, marginHorizontal: 40, justifyContent: 'center' }}>
      <View style={{ height: 8, borderRadius: 4, backgroundColor: colors.topics[0] }} />
      {Array.from({ length: STEPS }, (_, i) => (
        <View key={i} style={{ position: 'absolute', left: `${(i / (STEPS - 1)) * 100}%`, marginLeft: -8, width: 16, height: 16, borderRadius: 8, borderWidth: 4, borderColor: colors.text, backgroundColor: i < step ? colors.text : colors.background }} />
      ))}
      <Animated.View style={[{ position: 'absolute', marginLeft: -14, width: 28, height: 22, borderRadius: 7, borderWidth: 3, borderColor: colors.text, backgroundColor: colors.cta }, train]} />
    </View>
  );
}

function Words({ title, body }: { title: string; body: string }) {
  return (
    <View style={{ gap: space.sm }}>
      <Txt variant="largeTitle" center accessibilityRole="header">
        {title}
      </Txt>
      <Txt variant="body" tone="secondary" center style={{ fontSize: 18, lineHeight: 25 }}>
        {body}
      </Txt>
    </View>
  );
}

/** A first taste: plug SSH into the right port. */
function PlugItIn() {
  const haptics = useHaptics();
  const [picked, setPicked] = useState<string | null>(null);
  const right = picked === '22';
  return (
    <View style={{ gap: space.md }}>
      <Words
        title={right ? 'That’s how it works' : 'Try one now'}
        body={right ? 'Next come quizzes weighted like the exam, subnetting, flashcards and labs in a simulated IOS terminal.' : picked ? 'That’s Telnet, and it isn’t encrypted. Try the other port.' : 'SSH needs a home. Which port does it use?'}
      />
      <View style={{ alignSelf: 'center', backgroundColor: '#1F5FBF', borderRadius: 12, borderBottomWidth: 6, borderBottomColor: '#17488F', paddingHorizontal: space.xxl, paddingVertical: space.sm }}>
        <Txt variant="title1" color="#FFFFFF" center>
          SSH
        </Txt>
      </View>
      <Rack>
        <Unit>
          <View style={{ flexDirection: 'row', paddingVertical: space.sm }}>
            {['23', '22'].map((port) => (
              <Jack
                key={port}
                label={port}
                disabled={right || picked === port}
                plug={picked === port}
                mark={picked !== port ? undefined : port === '22' ? 'right' : 'wrong'}
                onPress={() => {
                  setPicked(port);
                  if (port === '22') haptics.right();
                  else haptics.wrong();
                }}
              />
            ))}
          </View>
        </Unit>
      </Rack>
      {right && <Confetti count={30} />}
    </View>
  );
}

/** Tap the gray flame to light it. */
function LightIt() {
  const haptics = useHaptics();
  const [lit, setLit] = useState(false);
  return (
    <View style={{ gap: space.lg, alignItems: 'center' }}>
      <Pressy
        disabled={lit}
        pressScale={0.88}
        accessibilityLabel={lit ? 'Your flame is lit' : 'Light your flame'}
        onPress={() => {
          setLit(true);
          haptics.win();
        }}
      >
        <Animated.View key={lit ? 'lit' : 'out'} entering={lit ? ZoomIn.springify().damping(8) : undefined}>
          <Flame size={190} lit={lit} sparks={lit} face={lit} />
        </Animated.View>
      </Pressy>
      <Words
        title={lit ? 'Keep it burning' : 'Tap to light your flame'}
        body={lit ? 'Study a little each day and it stays lit. Pip explains anything you miss.' : 'Every day you study, your flame burns. Skip a day and it goes out.'}
      />
    </View>
  );
}

export default function Onboarding() {
  const { colors } = useTheme();
  const { update } = useSettings();
  const name = useAccount().session?.account?.name;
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

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background, padding: GUTTER, gap: space.lg }}>
      <ScrollView style={{ flex: 1, marginHorizontal: -GUTTER }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingHorizontal: GUTTER }} showsVerticalScrollIndicator={false}>
        <Animated.View key={step} entering={FadeInRight.duration(260)} exiting={FadeOutLeft.duration(160)}>
          {step === 0 ? (
            <View style={{ alignItems: 'center', gap: space.lg }}>
              {/* In a phone browser the Home Screen steps need the room more. */}
              {!needsInstall() && <DrawnMap />}
              <Words title={name ? `Welcome, ${name}` : 'Welcome to Uplink'} body="Six lines, one destination: passing the CCNA 200-301. Free, with no ads and no login. It works offline, and your progress saves on this device." />
              <InstallTip />
            </View>
          ) : step === 1 ? (
            <PlugItIn />
          ) : step === 2 ? (
            <LightIt />
          ) : step === 3 ? (
            <View style={{ gap: space.lg }}>
              <Txt variant="largeTitle" accessibilityRole="header">
                When is your exam?
              </Txt>
              <Txt variant="body" tone="secondary">
                We’ll count down and build a study plan around it. You can change both of these later in Settings.
              </Txt>
              {!noDate && (
                <View style={{ alignItems: 'flex-start' }}>
                  <DateField label="Exam date" value={examDate} minimumDate={today} onChange={setExamDate} />
                </View>
              )}
              <View style={{ alignItems: 'flex-start' }}>
                <Chip label="I haven’t booked it yet" icon={noDate ? 'check' : undefined} selected={noDate} onPress={() => setNoDate(!noDate)} />
              </View>
              <Txt variant="headline">How many questions a day?</Txt>
              <Segmented label="Questions a day" value={goal} onChange={setGoal} options={[10, 20, 30, 50].map((n) => ({ value: n, label: String(n) }))} />
            </View>
          ) : (
            <View style={{ alignItems: 'center', gap: space.lg }}>
              <Mascot size={180} mood="cheer" />
              <Words title="Where should we start?" body="Answer 10 questions across all six sections and Pip will find your first stop. It takes about 5 minutes." />
            </View>
          )}
        </Animated.View>
      </ScrollView>
      <StepLine step={step} />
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
