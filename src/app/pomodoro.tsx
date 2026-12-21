// Pomodoro timer: 25 min focus / 5 min break. Completed focus blocks are
// logged as study minutes and earn XP.

import { useKeepAwake } from 'expo-keep-awake';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useEffect, useRef, useState } from 'react';
import { AppState, View } from 'react-native';
import { ProgressRing } from '../components/charts';
import { Button, Card, Chip, Row, Screen, Txt } from '../components/legacy';
import { useHaptics } from '../hooks/useHaptics';
import { useTheme } from '../hooks/useTheme';
import { logActivity } from '../lib/db';
import { XP } from '../lib/scoring';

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
  // We store the end time instead of counting ticks, so the timer stays right
  // even if the phone sleeps or the app goes to the background.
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

  useEffect(() => {
    if (!running) return;
    const tick = () => {
      if (!endsAt.current) return;
      const left = Math.max(0, Math.round((endsAt.current - Date.now()) / 1000));
      setRemaining(left);
      if (left === 0) complete();
    };
    const t = setInterval(tick, 500);
    const sub = AppState.addEventListener('change', tick);
    return () => {
      clearInterval(t);
      sub.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, phase]);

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

  return (
    <Screen edges={[]}>
      <Card style={{ alignItems: 'center', gap: 16, paddingVertical: 32 }}>
        <Txt variant="label" color={phase === 'focus' ? colors.accent : colors.success}>
          {phase === 'focus' ? '🎯 Focus' : '☕ Break'}
        </Txt>
        <ProgressRing
          value={1 - remaining / total}
          size={220}
          stroke={16}
          color={phase === 'focus' ? colors.accent : colors.success}
          label={`${mm}:${ss}`}
        />
        <Txt variant="caption" muted>
          {sessions} focus block{sessions === 1 ? '' : 's'} this session
        </Txt>
      </Card>
      {!running && phase === 'focus' && remaining === focusMin * 60 && (
        <Row style={{ justifyContent: 'center' }}>
          {[15, 25, 45].map((m) => (
            <Chip
              key={m}
              label={`${m} min`}
              selected={focusMin === m}
              onPress={() => {
                setFocusMin(m);
                setRemaining(m * 60);
              }}
            />
          ))}
        </Row>
      )}
      <View style={{ gap: 10 }}>
        {running ? <Button title="Pause" kind="secondary" onPress={pause} /> : <Button title={remaining < total ? 'Resume' : 'Start'} onPress={start} />}
        <Button title="Reset" kind="ghost" onPress={reset} />
      </View>
      <Txt variant="caption" muted center>
        Each finished focus block logs study time and earns +{XP.pomodoro} XP. Keep the app open while the timer runs.
      </Txt>
    </Screen>
  );
}
