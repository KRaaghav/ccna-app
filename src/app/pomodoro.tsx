// Pomodoro timer: focus blocks with 5-minute breaks. Finished focus blocks are
// logged as study minutes and earn XP.

import { useKeepAwake } from 'expo-keep-awake';
import { router, Stack } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useEffect, useRef, useState } from 'react';
import { AppState, ScrollView, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FocusLoop } from '../components/FocusLoop';
import { LightStatusBar } from '../components/LightStatusBar';
import { Mascot } from '../components/Mascot';
import { Button, Segmented, Txt } from '../components/ui';
import { useHaptics } from '../hooks/useHaptics';
import { logActivity } from '../lib/db';
import { XP } from '../lib/scoring';
import { font, GUTTER, space, useTheme } from '../theme';

type Phase = 'focus' | 'break';

export default function Pomodoro() {
  useKeepAwake();
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const haptics = useHaptics();
  const { width, height } = useWindowDimensions();
  const loop = Math.min(width - GUTTER * 2, height * 0.4, 340);
  const [focusMin, setFocusMin] = useState(25);
  const [phase, setPhase] = useState<Phase>('focus');
  const [running, setRunning] = useState(false);
  const [remaining, setRemaining] = useState(25 * 60);
  const [sessions, setSessions] = useState(0);
  // The end time (not a tick count) keeps the timer right even if the phone sleeps.
  const endsAt = useRef<number | null>(null);
  const total = (phase === 'focus' ? focusMin : 5) * 60;

  const complete = async () => {
    setRunning(false);
    endsAt.current = null;
    haptics.win();
    if (phase === 'focus') {
      await logActivity(db, { studyMinutes: focusMin, xp: XP.pomodoro });
      setSessions((s) => s + 1);
      setPhase('break');
      setRemaining(5 * 60);
    } else {
      setPhase('focus');
      setRemaining(focusMin * 60);
    }
  };
  const completeRef = useRef(complete);
  useEffect(() => {
    completeRef.current = complete;
  });

  useEffect(() => {
    if (!running) return;
    const tick = () => {
      if (!endsAt.current) return;
      const left = Math.max(0, Math.round((endsAt.current - Date.now()) / 1000));
      setRemaining(left);
      if (left === 0) completeRef.current();
    };
    const t = setInterval(tick, 500);
    const sub = AppState.addEventListener('change', tick);
    return () => {
      clearInterval(t);
      sub.remove();
    };
  }, [running]);

  const start = () => {
    endsAt.current = Date.now() + remaining * 1000;
    setRunning(true);
  };
  const pause = () => {
    setRunning(false);
    endsAt.current = null;
  };
  const reset = () => {
    pause();
    setPhase('focus');
    setRemaining(focusMin * 60);
  };

  const mm = String(Math.floor(remaining / 60)).padStart(2, '0');
  const ss = String(remaining % 60).padStart(2, '0');
  const pristine = !running && phase === 'focus' && remaining === focusMin * 60;

  return (
    <View style={{ flex: 1, backgroundColor: colors.hero }}>
      <LightStatusBar />
      <Stack.Screen options={{ headerStyle: { backgroundColor: colors.hero }, headerTintColor: colors.onHero, headerTitleStyle: { color: colors.onHero, fontFamily: font.black } }} />
      <SafeAreaView style={{ flex: 1 }} edges={['bottom']}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: space.lg, padding: GUTTER }}>
          <FocusLoop progress={1 - remaining / total} size={loop} color={phase === 'focus' ? '#3E9BFF' : '#4FE09B'}>
            <Txt variant="headline" color={colors.heroMuted}>
              {phase === 'focus' ? 'Focus' : 'Break'}
            </Txt>
            <Txt variant="largeTitle" color={colors.onHero} maxFontSizeMultiplier={1.1} style={{ fontVariant: ['tabular-nums'], fontSize: 60, lineHeight: 70 }} accessibilityLabel={`${mm} minutes ${ss} seconds left`}>
              {mm}:{ss}
            </Txt>
            <Txt variant="footnote" color={colors.heroMuted}>
              {sessions ? `${sessions} block${sessions === 1 ? '' : 's'} done` : 'One loop, one block'}
            </Txt>
          </FocusLoop>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <Mascot size={64} mood={phase === 'break' ? 'cheer' : running ? 'thinking' : 'happy'} />
            <Txt variant="callout" color={colors.onHero} style={{ flex: 1 }}>
              {phase === 'break'
                ? 'Nice work. Stand up, drink some water, look out of a window.'
                : running
                  ? 'I’ll keep quiet. Keep Uplink open while the train goes round.'
                  : `Finish a block to log your study time and earn ${XP.pomodoro} XP.`}
            </Txt>
          </View>
        </ScrollView>
        <View style={{ width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: GUTTER, paddingBottom: space.sm, gap: space.sm }}>
          {pristine && (
            <Segmented
              label="Focus length"
              value={focusMin}
              onChange={(m) => {
                setFocusMin(m);
                setRemaining(m * 60);
              }}
              options={[15, 25, 45].map((m) => ({ value: m, label: `${m} min` }))}
            />
          )}
          {running ? (
            <Button title="Pause" icon="pause" kind="secondary" onPress={pause} />
          ) : (
            <Button title={remaining < total ? 'Resume' : phase === 'break' ? 'Start break' : 'Start'} icon="play" onPress={start} />
          )}
          {phase === 'break' && !running ? <Button title="Rest in the Quiet car" kind="secondary" icon="moon" onPress={() => router.push('/quiet')} /> : null}
          {!pristine && <Button title="Reset" kind="secondary" size="md" icon="refresh" onPress={reset} />}
        </View>
      </SafeAreaView>
    </View>
  );
}
