// "Pick up where you left off": a paused quiz or exam, drawn as a line with a train on it.

import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React from 'react';
import { View } from 'react-native';
import { clearPaused } from '../lib/db';
import { PausedQuiz, slotFor } from '../lib/paused';
import { pausedTitle, timeLimit } from '../lib/quizSession';
import { radius, space, useTheme } from '../theme';
import { Button, IconButton, Txt } from './ui';
import { showAlert } from '../lib/alert';

export function ResumeCard({ paused, onChange }: { paused: PausedQuiz; onChange: () => void }) {
  const { colors } = useTheme();
  const db = useSQLiteContext();
  const total = paused.questionIds.length;
  const at = Math.min(paused.attempts.length, total);
  const limit = timeLimit(paused.params.mode);
  const minutes = limit ? Math.max(1, Math.round((limit - paused.elapsedMs / 1000) / 60)) : null;
  const pct = `${Math.round((at / total) * 88)}%` as const;
  const discard = () =>
    showAlert('Throw away this quiz?', 'The answers you gave still count toward your stats.', [
      { text: 'Keep it', style: 'cancel' },
      {
        text: 'Throw away',
        style: 'destructive',
        onPress: async () => {
          await clearPaused(db, slotFor(paused.params.mode));
          onChange();
        },
      },
    ]);
  return (
    <View style={{ borderRadius: radius.lg, borderWidth: 3, borderColor: colors.text, backgroundColor: colors.surface, padding: space.md, gap: space.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt variant="title3">{pausedTitle(paused)}</Txt>
          <Txt variant="subhead" tone="secondary">
            Paused after {at} of {total}
            {minutes ? `, ${minutes} min left` : ''}
          </Txt>
        </View>
        <View style={{ marginTop: -10, marginRight: -10 }}>
          <IconButton icon="close" label="Throw away this paused quiz" color={colors.textSecondary} onPress={discard} />
        </View>
      </View>
      <View style={{ height: 24, justifyContent: 'center' }}>
        <View style={{ height: 8, borderRadius: 4, backgroundColor: colors.border }} />
        <View style={{ position: 'absolute', left: 0, width: pct, height: 8, borderRadius: 4, backgroundColor: colors.topics[0] }} />
        <View style={{ position: 'absolute', left: pct, width: 32, height: 22, borderRadius: 7, borderWidth: 4, borderColor: colors.text, backgroundColor: colors.cta }} />
      </View>
      <Button size="md" title="Pick up where you left off" icon="play" onPress={() => router.push({ pathname: '/quiz', params: { ...paused.params, resume: '1' } })} />
    </View>
  );
}
