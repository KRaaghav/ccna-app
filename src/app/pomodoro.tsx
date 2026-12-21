// Pomodoro timer: focus blocks with 5-minute breaks. Finished focus blocks are
// logged as study minutes and earn XP.

import { useKeepAwake } from 'expo-keep-awake';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useEffect, useRef, useState } from 'react';
import { AppState, View } from 'react-native';
import { Button, Card, Icon, ProgressRing, Screen, Segmented, Txt } from '../components/ui';
import { useHaptics } from '../hooks/useHaptics';
import { logActivity } from '../lib/db';
import { XP } from '../lib/scoring';
import { space, useTheme } from '../theme';

type Phase = 'focus' | 'break';

export default function Pomodoro() {
  useKeepAwake();
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const haptics = useHaptics();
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
    haptics.success();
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
    haptics.tap();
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
  const tone = phase === 'focus' ? colors.accent : colors.success;
  const pristine = !running && phase === 'focus' && remaining === focusMin * 60;

  return (
    <Screen
      footer={
        <View style={{ gap: space.xs }}>
          {running ? (
            <Button title="Pause" icon="pause" kind="secondary" onPress={pause} />
          ) : (
            <Button title={remaining < total ? 'Resume' : 'Start'} icon="play" onPress={start} haptic="none" />
          )}
          {phase === 'break' && !running ? <Button title="Take a zen break" kind="secondary" icon="moon" onPress={() => router.push('/zen')} /> : null}
          <Button title="Reset" kind="tertiary" icon="refresh" onPress={reset} />
        </View>
      }
    >
      <Card style={{ alignItems: 'center', gap: space.md, paddingVertical: space.xxl }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
          <Icon name={phase === 'focus' ? 'bolt' : 'sun'} color={tone} />
          <Txt variant="headline" color={phase === 'focus' ? colors.accent : colors.success}>
            {phase === 'focus' ? 'Focus' : 'Break'}
          </Txt>
        </View>
        <ProgressRing value={1 - remaining / total} size={230} stroke={14} color={tone}>
          <Txt variant="largeTitle" style={{ fontVariant: ['tabular-nums'], fontSize: 48, lineHeight: 56 }} accessibilityLabel={`${mm} minutes ${ss} seconds left`}>
            {mm}:{ss}
          </Txt>
        </ProgressRing>
        <Txt variant="footnote" tone="secondary">
          {sessions} focus block{sessions === 1 ? '' : 's'} this session
        </Txt>
      </Card>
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
      <Txt variant="footnote" tone="secondary" center>
        Each finished focus block logs study time and earns +{XP.pomodoro} XP. Keep Uplink open while the timer runs.
      </Txt>
    </Screen>
  );
}
