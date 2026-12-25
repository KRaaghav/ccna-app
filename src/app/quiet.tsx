// The Quiet car: a calm place of its own. You take a seat, the lights go down
// and the night slides past. From here you can breathe, light lanterns, or do nothing.

import { router, Stack } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, FadeIn, FadeOut, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LightStatusBar } from '../components/LightStatusBar';
import { Mascot } from '../components/Mascot';
import { NightScene, QUIET } from '../components/quiet/NightScene';
import { Icon, IconButton, IconName, Pressy, Txt } from '../components/ui';
import { addQuiet } from '../lib/db';
import { goBack } from '../lib/nav';
import { quietChoice, QuietSound } from '../lib/soundtrack';
import { useSettings } from '../hooks/useSettings';
import { radius, space } from '../theme';

const WELCOME = ['Find a seat.', 'Nothing is due in here.'];
const WINDOW_LINES = [
  'Let your shoulders drop.',
  'Somewhere, a switch is forwarding frames. You don’t have to.',
  'Unclench your jaw.',
  'You’ve learned more than you think.',
  'Look at something far away for a while.',
  'The next stop can wait.',
  'Rest is part of remembering.',
  'Breathe out a little longer than you breathe in.',
];
const SOUNDS: { value: QuietSound; label: string }[] = [
  { value: 'off', label: 'Off' },
  { value: 'music', label: 'Music' },
  { value: 'rain', label: 'Rain' },
  { value: 'train', label: 'Train' },
];

export default function QuietCar() {
  const db = useSQLiteContext();
  const reduce = useReducedMotion();
  const { height, width } = useWindowDimensions();
  // 0 and 1 are the welcome lines, 2 means you're seated.
  const [step, setStep] = useState(0);
  const [watching, setWatching] = useState(false);
  const [line, setLine] = useState(0);
  const { settings, update } = useSettings();
  const sound = quietChoice(settings);
  const since = useRef(0);

  useEffect(() => {
    if (step >= WELCOME.length) return;
    const t = setTimeout(() => setStep((s) => s + 1), step === 0 ? 2600 : 3000);
    return () => clearTimeout(t);
  }, [step]);
  useEffect(() => {
    if (!watching) return;
    const t = setInterval(() => setLine((n) => (n + 1) % WINDOW_LINES.length), 12000);
    return () => clearInterval(t);
  }, [watching]);

  // The car rocks very slightly.
  const sway = useSharedValue(0);
  useEffect(() => {
    if (!reduce) sway.set(withRepeat(withTiming(1, { duration: 2700, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, [reduce, sway]);
  const rock = useAnimatedStyle(() => ({ transform: [{ translateY: sway.get() * 2.5 }, { rotate: `${(sway.get() - 0.5) * 1.6}deg` }] }));

  const watch = () => {
    since.current = Date.now();
    setLine(0);
    setWatching(true);
  };
  const stopWatching = () => {
    const minutes = Math.round((Date.now() - since.current) / 60000);
    if (minutes >= 1) addQuiet(db, minutes).catch(() => {});
    setWatching(false);
  };

  const seated = step >= WELCOME.length;
  const short = height < 700;
  return (
    <View style={{ flex: 1, backgroundColor: QUIET.car }}>
      <Stack.Screen options={{ headerShown: false }} />
      <LightStatusBar />
      {watching ? (
        <Animated.View entering={FadeIn.duration(1400)} style={StyleSheet.absoluteFill}>
          <NightScene />
          <Pressable onPress={stopWatching} accessibilityRole="button" accessibilityLabel="Go back to your seat" style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', padding: space.xl }]}>
            <Animated.View key={line} entering={FadeIn.duration(2200)} exiting={FadeOut.duration(1200)} style={{ maxWidth: 420, marginTop: -height * 0.1 }}>
              <Txt variant="title2" color={QUIET.mist} center accessibilityLiveRegion="polite">
                {WINDOW_LINES[line]}
              </Txt>
            </Animated.View>
            <Txt variant="footnote" color={QUIET.mist} style={{ position: 'absolute', bottom: space.xxl, opacity: 0.8 }}>
              Tap anywhere to go back
            </Txt>
          </Pressable>
        </Animated.View>
      ) : (
        <SafeAreaView style={{ flex: 1, alignItems: 'center' }}>
          <View style={{ flex: 1, width: '100%', maxWidth: 860 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.sm }}>
              <IconButton icon="close" label="Leave the Quiet car" color={QUIET.mist} onPress={goBack} />
              <Txt variant="headline" color={QUIET.mist} center style={{ flex: 1 }} accessibilityRole="header">
                Quiet car
              </Txt>
              <View style={{ width: 44 }} />
            </View>

            {/* The train window, with Pip dozing on the sill. */}
            <View style={{ flex: 1, minHeight: 150, marginHorizontal: space.md, marginTop: space.xs, borderRadius: 34, borderWidth: 9, borderColor: '#3A3266', overflow: 'hidden' }}>
              <NightScene />
            </View>
            <View style={{ height: 14, marginHorizontal: space.xs, borderRadius: 7, backgroundColor: '#4A4180', zIndex: 1 }} />

            <View style={{ padding: space.md, gap: short ? space.xs : space.sm }}>
              <Animated.View style={[{ alignSelf: 'flex-start', marginTop: -(short ? 84 : 104) - space.md, marginLeft: space.lg, marginBottom: space.xs, zIndex: 3 }, rock]}>
                <Mascot size={short ? 78 : 98} mood="sleep" />
              </Animated.View>
              <View style={{ flexDirection: width >= 700 ? 'row' : 'column', gap: short ? space.xs : space.sm }}>
                <Choice row={width >= 700} icon="moon" title="Breathe" body="Follow the moon in and out, for 1, 3 or 5 minutes" onPress={() => router.push('/zen')} />
                <Choice row={width >= 700} icon="sparkles" title="Lantern Sky" body="Pair words with meanings. No timer, no score" onPress={() => router.push('/lanterns')} />
                <Choice row={width >= 700} icon="eye" title="Look out the window" body="Do nothing at all for a while" onPress={watch} />
              </View>
              <View accessibilityRole="radiogroup" accessibilityLabel="Background sound" style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
                <Txt variant="subhead" weight="700" color={QUIET.mist} style={{ flex: 1 }}>
                  Sound
                </Txt>
                {SOUNDS.map((s) => {
                  const on = s.value === sound;
                  return (
                    <Pressy
                      key={s.label}
                      onPress={() => update({ quietSound: s.value })}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: on, checked: on }}
                      accessibilityLabel={`Sound: ${s.label}`}
                      style={{ minWidth: width < 350 ? 0 : 62, alignItems: 'center', borderRadius: radius.md, paddingHorizontal: width < 350 ? space.xs : space.sm, backgroundColor: on ? QUIET.warm : QUIET.wall }}
                    >
                      <Txt variant="subhead" weight="700" color={on ? '#2A1C10' : QUIET.mist}>
                        {s.label}
                      </Txt>
                    </Pressy>
                  );
                })}
              </View>
            </View>
          </View>
        </SafeAreaView>
      )}

      {!seated && (
        <Animated.View exiting={FadeOut.duration(1800)} style={[StyleSheet.absoluteFill, { backgroundColor: '#070A18' }]}>
          <Pressable onPress={() => setStep(WELCOME.length)} accessibilityRole="button" accessibilityLabel={`${WELCOME.join(' ')} Tap to skip`} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.xl }}>
            <Animated.View key={step} entering={FadeIn.duration(1300)} exiting={FadeOut.duration(500)}>
              <Txt variant="largeTitle" color={QUIET.mist} center>
                {WELCOME[step]}
              </Txt>
            </Animated.View>
            <Txt variant="footnote" color={QUIET.mist} style={{ position: 'absolute', bottom: space.xxl, opacity: 0.6 }}>
              Tap to skip
            </Txt>
          </Pressable>
        </Animated.View>
      )}
    </View>
  );
}

function Choice({ icon, title, body, onPress, row }: { row: boolean; icon: IconName; title: string; body: string; onPress: () => void }) {
  return (
    <Pressy
      onPress={onPress}
      pressScale={0.98}
      accessibilityLabel={`${title}. ${body}`}
      style={{ ...(row ? { flex: 1 } : null), flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: space.sm, padding: space.sm, borderRadius: radius.lg, backgroundColor: QUIET.wall }}
    >
      <Icon name={icon} solid size={26} color={QUIET.warm} />
      <View style={{ flex: 1 }}>
        <Txt variant="headline" color={QUIET.mist}>
          {title}
        </Txt>
        <Txt variant="footnote" color="#B9BEDF">
          {body}
        </Txt>
      </View>
    </Pressy>
  );
}
