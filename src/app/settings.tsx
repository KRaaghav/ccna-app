import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useState } from 'react';
import { Alert, Switch, View } from 'react-native';
import { DateField } from '../components/DateField';
import { Button, Card, Chip, Row, Screen, SectionTitle, Txt } from '../components/legacy';
import { ThemePref, useSettings } from '../hooks/useSettings';
import { useTheme } from '../hooks/useTheme';
import { importQuestionFile, restoreBackup, shareBackup } from '../lib/backup';
import { resetProgress } from '../lib/db';
import { disableDailyReminder, enableDailyReminder } from '../lib/notifications';
import { dayKey } from '../lib/streak';

function SettingRow({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <Row style={{ minHeight: 44 }}>
      <View style={{ flex: 1 }}>
        <Txt variant="label">{label}</Txt>
        {hint ? (
          <Txt variant="caption" muted>
            {hint}
          </Txt>
        ) : null}
      </View>
      {children}
    </Row>
  );
}

function parseDay(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}

export default function SettingsScreen() {
  const { settings, update } = useSettings();
  const { colors } = useTheme();
  const db = useSQLiteContext();

  // Dates are made once per visit (not on every render).
  const [today] = useState(() => new Date());
  const [defaultExamDate] = useState(() => new Date(Date.now() + 60 * 86400000));
  const reminderDate = new Date(2000, 0, 1, settings.reminderHour, settings.reminderMinute);

  const toggleReminder = async (on: boolean) => {
    if (on) {
      const ok = await enableDailyReminder(settings.reminderHour, settings.reminderMinute);
      if (!ok) {
        Alert.alert('Notifications are off', 'Allow notifications for Uplink in your phone’s Settings to get reminders.');
        return;
      }
    } else await disableDailyReminder();
    update({ reminderEnabled: on });
  };

  const run = async (fn: () => Promise<void>) => {
    try {
      await fn();
    } catch (e) {
      Alert.alert('Something went wrong', (e as Error).message);
    }
  };

  return (
    <Screen edges={[]}>
      <SectionTitle>Appearance</SectionTitle>
      <Card>
        <Txt variant="label">Theme</Txt>
        <Row>
          {(['system', 'light', 'dark'] as ThemePref[]).map((t) => (
            <Chip key={t} label={t[0].toUpperCase() + t.slice(1)} selected={settings.theme === t} onPress={() => update({ theme: t })} />
          ))}
        </Row>
        <SettingRow label="Haptics" hint="Vibrate on right/wrong answers">
          <Switch value={settings.haptics} onValueChange={(v) => update({ haptics: v })} trackColor={{ true: colors.accent }} accessibilityLabel="Haptics" />
        </SettingRow>
      </Card>

      <SectionTitle>Study</SectionTitle>
      <Card>
        <SettingRow label="Exam date" hint={settings.examDate ? undefined : 'Not set'}>
          <DateField
            label="Exam date"
            value={settings.examDate ? parseDay(settings.examDate) : defaultExamDate}
            minimumDate={today}
            onChange={(d) => update({ examDate: dayKey(d) })}
          />
        </SettingRow>
        <Txt variant="label">Daily goal (questions)</Txt>
        <Row style={{ flexWrap: 'wrap' }}>
          {[10, 20, 30, 50].map((n) => (
            <Chip key={n} label={String(n)} selected={settings.dailyGoal === n} onPress={() => update({ dailyGoal: n })} />
          ))}
        </Row>
        <Txt variant="label">Study hours per week</Txt>
        <Row style={{ flexWrap: 'wrap' }}>
          {[2, 5, 8, 12, 20].map((n) => (
            <Chip key={n} label={`${n}h`} selected={settings.hoursPerWeek === n} onPress={() => update({ hoursPerWeek: n })} />
          ))}
        </Row>
        <SettingRow label="Explain like I'm 15" hint="Simpler AI explanations">
          <Switch value={settings.eli15} onValueChange={(v) => update({ eli15: v })} trackColor={{ true: colors.accent }} accessibilityLabel="Explain like I'm 15" />
        </SettingRow>
      </Card>

      <SectionTitle>Daily reminder</SectionTitle>
      <Card>
        <SettingRow label="Remind me to study">
          <Switch value={settings.reminderEnabled} onValueChange={toggleReminder} trackColor={{ true: colors.accent }} accessibilityLabel="Daily reminder" />
        </SettingRow>
        <SettingRow label="Time">
          <DateField
            mode="time"
            label="Reminder time"
            value={reminderDate}
            onChange={async (d) => {
              await update({ reminderHour: d.getHours(), reminderMinute: d.getMinutes() });
              if (settings.reminderEnabled) await enableDailyReminder(d.getHours(), d.getMinutes());
            }}
          />
        </SettingRow>
      </Card>

      <SectionTitle>Your data</SectionTitle>
      <Card>
        <Txt variant="caption" muted>
          Everything is stored only on this phone. Back it up to move to a new device.
        </Txt>
        <Button kind="secondary" title="Export progress backup" onPress={() => run(() => shareBackup(db))} />
        <Button
          kind="secondary"
          title="Restore from backup"
          onPress={() =>
            Alert.alert('Restore backup?', 'This replaces your current progress with the backup file.', [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Choose file',
                onPress: () =>
                  run(async () => {
                    if (await restoreBackup(db)) Alert.alert('Restored!', 'Your progress is back.');
                  }),
              },
            ])
          }
        />
        <Button
          kind="secondary"
          title="Import questions (JSON)"
          onPress={() =>
            run(async () => {
              const r = await importQuestionFile(db);
              if (!r) return;
              const errs = r.errors.slice(0, 5).join('\n') + (r.errors.length > 5 ? `\n…and ${r.errors.length - 5} more` : '');
              Alert.alert(`Imported ${r.added} question${r.added === 1 ? '' : 's'}`, r.errors.length ? `Skipped some:\n${errs}` : 'All good!');
            })
          }
        />
        <Button
          kind="danger"
          title="Reset all progress"
          onPress={() =>
            Alert.alert('Reset everything?', 'This deletes all your answers, streaks, XP, flashcard progress and badges. It can’t be undone.', [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Reset',
                style: 'destructive',
                onPress: () =>
                  run(async () => {
                    await resetProgress(db);
                    Alert.alert('Done', 'Your progress has been reset.');
                  }),
              },
            ])
          }
        />
      </Card>

      <Button kind="ghost" title="About Uplink" onPress={() => router.push('/about')} />
    </Screen>
  );
}
