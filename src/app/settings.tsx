import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useState } from 'react';
import { Alert, View } from 'react-native';
import { DateField } from '../components/DateField';
import { Card, ListGroup, ListRow, Screen, SectionHeader, Segmented, Toggle, Txt } from '../components/ui';
import { useHaptics } from '../hooks/useHaptics';
import { ThemePref, useSettings } from '../hooks/useSettings';
import { importQuestionFile, restoreBackup, shareBackup } from '../lib/backup';
import { resetProgress } from '../lib/db';
import { disableDailyReminder, enableDailyReminder } from '../lib/notifications';
import { dayKey } from '../lib/streak';
import { space, useTheme } from '../theme';

function parseDay(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}

export default function SettingsScreen() {
  const { settings, update } = useSettings();
  const { colors } = useTheme();
  const haptics = useHaptics();
  const db = useSQLiteContext();
  // Dates are made once per visit, not on every render.
  const [today] = useState(() => new Date());
  const [defaultExamDate] = useState(() => new Date(Date.now() + 60 * 86400000));
  const reminderDate = new Date(2000, 0, 1, settings.reminderHour, settings.reminderMinute);

  const toggleReminder = async (on: boolean) => {
    if (on) {
      const ok = await enableDailyReminder(settings.reminderHour, settings.reminderMinute);
      if (!ok) {
        Alert.alert('Notifications are off', 'Allow notifications for Uplink in your iPhone’s Settings app to get reminders.');
        return;
      }
    } else await disableDailyReminder();
    update({ reminderEnabled: on });
  };

  const run = async (fn: () => Promise<void>) => {
    try {
      await fn();
    } catch (e) {
      haptics.error();
      Alert.alert('Something went wrong', (e as Error).message);
    }
  };

  return (
    <Screen>
      <SectionHeader title="Appearance" />
      <Card style={{ gap: space.sm }}>
        <Segmented<ThemePref>
          label="Theme"
          value={settings.theme}
          onChange={(t) => update({ theme: t })}
          options={[
            { value: 'system', label: 'System' },
            { value: 'light', label: 'Light' },
            { value: 'dark', label: 'Dark' },
          ]}
        />
      </Card>
      <ListGroup>
        <ListRow icon="phone" title="Haptics" subtitle="Vibrate on answers and taps" right={<Toggle label="Haptics" value={settings.haptics} onValueChange={(v) => update({ haptics: v })} />} />
      </ListGroup>

      <SectionHeader title="Study" />
      <ListGroup>
        <ListRow
          icon="calendar"
          title="Exam date"
          subtitle={settings.examDate ? undefined : 'Not set'}
          right={
            <DateField
              label="Exam date"
              value={settings.examDate ? parseDay(settings.examDate) : defaultExamDate}
              minimumDate={today}
              onChange={(d) => update({ examDate: dayKey(d) })}
            />
          }
        />
        <ListRow
          icon="sparkles"
          iconColor={colors.ai}
          title="Explain like I’m 15"
          subtitle="Simpler AI explanations"
          right={<Toggle label="Explain like I’m 15" value={settings.eli15} onValueChange={(v) => update({ eli15: v })} />}
        />
      </ListGroup>
      <Card style={{ gap: space.sm }}>
        <Txt variant="subhead" weight="600">
          Daily goal
        </Txt>
        <Segmented
          label="Daily goal in questions"
          value={settings.dailyGoal}
          onChange={(n) => update({ dailyGoal: n })}
          options={[10, 20, 30, 50].map((n) => ({ value: n, label: String(n) }))}
        />
        <Txt variant="subhead" weight="600">
          Study hours per week
        </Txt>
        <Segmented
          label="Study hours per week"
          value={settings.hoursPerWeek}
          onChange={(n) => update({ hoursPerWeek: n })}
          options={[2, 5, 8, 12, 20].map((n) => ({ value: n, label: `${n}h` }))}
        />
      </Card>

      <SectionHeader title="Daily reminder" />
      <ListGroup>
        <ListRow icon="bell" title="Remind me to study" right={<Toggle label="Daily reminder" value={settings.reminderEnabled} onValueChange={toggleReminder} />} />
        <ListRow
          icon="clock"
          title="Time"
          right={
            <DateField
              mode="time"
              label="Reminder time"
              value={reminderDate}
              onChange={async (d) => {
                await update({ reminderHour: d.getHours(), reminderMinute: d.getMinutes() });
                if (settings.reminderEnabled) await enableDailyReminder(d.getHours(), d.getMinutes());
              }}
            />
          }
        />
      </ListGroup>

      <SectionHeader title="Your data" />
      <Txt variant="footnote" tone="secondary">
        Everything is stored only on this phone. Back it up to move to a new device.
      </Txt>
      <ListGroup>
        <ListRow icon="upload" title="Export progress backup" onPress={() => run(() => shareBackup(db))} />
        <ListRow
          icon="download"
          title="Restore from backup"
          onPress={() =>
            Alert.alert('Restore a backup?', 'This replaces your current progress with the backup file.', [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Choose file',
                onPress: () =>
                  run(async () => {
                    if (await restoreBackup(db)) {
                      haptics.success();
                      Alert.alert('Restored', 'Your progress is back.');
                    }
                  }),
              },
            ])
          }
        />
        <ListRow
          icon="document"
          title="Import questions (JSON)"
          subtitle="Add your own question file"
          onPress={() =>
            run(async () => {
              const r = await importQuestionFile(db);
              if (!r) return;
              const errs = r.errors.slice(0, 5).join('\n') + (r.errors.length > 5 ? `\n…and ${r.errors.length - 5} more` : '');
              if (r.added) haptics.success();
              Alert.alert(`Imported ${r.added} question${r.added === 1 ? '' : 's'}`, r.errors.length ? `Skipped some:\n${errs}` : 'All good!');
            })
          }
        />
      </ListGroup>
      <ListGroup>
        <ListRow
          icon="trash"
          iconColor={colors.danger}
          title="Reset all progress"
          chevron={false}
          onPress={() => {
            haptics.warn();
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
            ]);
          }}
        />
      </ListGroup>

      <ListGroup>
        <ListRow icon="info" title="About Uplink" onPress={() => router.push('/about')} />
      </ListGroup>
      <View style={{ height: space.md }} />
    </Screen>
  );
}
