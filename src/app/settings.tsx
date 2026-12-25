import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useState } from 'react';
import { View } from 'react-native';
import { showAlert } from '../lib/alert';
import { DateField } from '../components/DateField';
import { Avatar } from '../components/account/Avatar';
import { useAccount } from '../hooks/useAccount';
import { Card, Icon, ListGroup, Pressy, ListRow, Screen, SectionHeader, Segmented, Toggle, Txt } from '../components/ui';
import { ThemePref, useSettings } from '../hooks/useSettings';
import { importQuestionFile, restoreBackup, shareBackup } from '../lib/backup';
import { resetProgress } from '../lib/db';
import { BARE, toSaved } from '../lib/locker';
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
  const account = useAccount().session?.account;
  const db = useSQLiteContext();
  // Dates are made once per visit, not on every render.
  const [today] = useState(() => new Date());
  const [defaultExamDate] = useState(() => new Date(Date.now() + 60 * 86400000));
  const reminderDate = new Date(2000, 0, 1, settings.reminderHour, settings.reminderMinute);

  const toggleReminder = async (on: boolean) => {
    if (on) {
      const ok = await enableDailyReminder(settings.reminderHour, settings.reminderMinute);
      if (!ok) {
        showAlert('Notifications are off', 'Allow notifications for Uplink in your device’s settings to get reminders.');
        return;
      }
    } else await disableDailyReminder();
    update({ reminderEnabled: on });
  };

  const run = async (fn: () => Promise<void>) => {
    try {
      await fn();
    } catch (e) {
      showAlert('Something went wrong', (e as Error).message);
    }
  };

  return (
    <Screen>
      <Pressy onPress={() => router.push('/account')} pressScale={0.99} accessibilityLabel={account ? `Account, ${account.name}` : 'Create an account'}>
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <Avatar name={account?.name} size={52} />
          <View style={{ flex: 1, gap: 2 }}>
            <Txt variant="title3">{account?.name ?? 'Not logged in'}</Txt>
            <Txt variant="footnote" tone="secondary">
              {account ? 'Name, password and log out' : 'Create an account to protect your progress'}
            </Txt>
          </View>
          <Icon name="chevronRight" size={18} color={colors.textSecondary} />
        </Card>
      </Pressy>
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
        <ListRow icon="phone" title="Vibration" subtitle="Only for answers and big moments" right={<Toggle label="Vibration" value={settings.haptics} onValueChange={(v) => update({ haptics: v })} />} />
      </ListGroup>

      <SectionHeader title="Study" />
      <ListGroup>
        <ListRow
          icon="calendar"
          title="Exam date"
          subtitle={settings.examDate ? 'Used for your countdown and study plan' : 'Not set yet'}
          right={
            <DateField
              label="Exam date"
              value={settings.examDate ? parseDay(settings.examDate) : defaultExamDate}
              minimumDate={today}
              onChange={(d) => update({ examDate: dayKey(d) })}
            />
          }
        />
      </ListGroup>
      <Card style={{ gap: space.sm }}>
        <Txt variant="subhead" weight="600">
          Daily goal: questions per day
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
        Everything is stored only on this device. Back it up to move to a new device.
      </Txt>
      <ListGroup>
        <ListRow icon="upload" title="Export progress backup" onPress={() => run(() => shareBackup(db))} />
        <ListRow
          icon="download"
          title="Restore from backup"
          onPress={() =>
            showAlert('Restore a backup?', 'This replaces your current progress with the backup file.', [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Choose file',
                onPress: () =>
                  run(async () => {
                    if (await restoreBackup(db)) {
                      showAlert('Restored', 'Your progress is back.');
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
              showAlert(`Imported ${r.added} question${r.added === 1 ? '' : 's'}`, r.errors.length ? `Skipped some:\n${errs}` : 'Every question in the file was added.');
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
            showAlert('Reset everything?', 'This deletes all your answers, streaks, XP, flashcard progress and badges. It can’t be undone.', [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Reset',
                style: 'destructive',
                onPress: () =>
                  run(async () => {
                    await resetProgress(db);
                    await update(toSaved(BARE)); // gear has to be earned again
                    showAlert('Done', 'Your progress has been reset.');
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
