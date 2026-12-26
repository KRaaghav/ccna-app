import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useState } from 'react';
import { Platform, View } from 'react-native';
import { showAlert } from '../lib/alert';
import { InstallTip } from '../components/InstallTip';
import { DateField } from '../components/DateField';
import { Avatar } from '../components/account/Avatar';
import { useAccount } from '../hooks/useAccount';
import { Card, Icon, ListGroup, Pressy, ListRow, Screen, SectionHeader, Segmented, Toggle, Txt } from '../components/ui';
import { ThemePref, useSettings } from '../hooks/useSettings';
import { importQuestionFile, restoreBackup, shareBackup } from '../lib/backup';
import { resetProgress } from '../lib/db';
import { BARE, toSaved } from '../lib/locker';
import { disableDailyReminder, enableDailyReminder } from '../lib/notifications';
import { openReport } from '../lib/report';
import { dayKey } from '../lib/streak';
import { space, useTheme } from '../theme';

function parseDay(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}

export default function SettingsScreen() {
  const { settings, update } = useSettings();
  const { colors } = useTheme();
  const { session, store } = useAccount();
  const account = session?.account;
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
      {store.accounts.length > 0 && <Pressy onPress={() => router.push('/account')} pressScale={0.99} accessibilityLabel={account ? `Account, ${account.name}` : 'Open an account'}>
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <Avatar name={account?.name} size={52} />
          <View style={{ flex: 1, gap: 2 }}>
            <Txt variant="title3">{account?.name ?? 'No account open'}</Txt>
            <Txt variant="footnote" tone="secondary">
              {account ? 'Name, password and log out' : 'Open an account made on this device'}
            </Txt>
          </View>
          <Icon name="chevronRight" size={18} color={colors.textSecondary} />
        </Card>
      </Pressy>}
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
      <SectionHeader title="Sound" />
      <ListGroup>
        <ListRow
          icon="music"
          title="Background music"
          subtitle="Calm piano-style music while you study. Silent during mock and section exams. The Quiet car has its own choice of sound."
          right={<Toggle label="Background music" value={settings.music} onValueChange={(v) => update({ music: v })} />}
        />
      </ListGroup>
      {Platform.OS !== 'web' && <ListGroup>
        <ListRow icon="phone" title="Vibration" subtitle="Only for answers and big moments" right={<Toggle label="Vibration" value={settings.haptics} onValueChange={(v) => update({ haptics: v })} />} />
      </ListGroup>}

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
          Questions per day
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
        <Txt variant="footnote" tone="secondary" style={{ marginTop: -space.xs }}>
          Sets how much your study plan asks of you each week
        </Txt>
        <Segmented
          label="Study hours per week"
          value={settings.hoursPerWeek}
          onChange={(n) => update({ hoursPerWeek: n })}
          options={[2, 5, 8, 12, 20].map((n) => ({ value: n, label: `${n}h` }))}
        />
      </Card>

      {/* Browsers can't schedule a daily reminder, so the web app doesn't offer one. */}
      {Platform.OS !== 'web' && <SectionHeader title="Daily reminder" />}
      {Platform.OS !== 'web' && <ListGroup>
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
      </ListGroup>}

      <SectionHeader title="Your data" />
      <InstallTip />
      <Txt variant="footnote" tone="secondary">
        {Platform.OS === 'web'
          ? 'Your progress is stored only in this browser. Clearing your browsing data deletes it, so save a backup file now and then. To move to another device, save a backup here and restore it there.'
          : 'Your progress is stored only on this device. To move to another device, save a backup here and restore it there.'}
      </Txt>
      <ListGroup>
        <ListRow icon="upload" title="Save a backup file" subtitle="Your answers, streak, cards and badges in one file" onPress={() => run(() => shareBackup(db))} />
        <ListRow
          icon="download"
          title="Restore from a backup file"
          subtitle="Replaces the progress on this device. Asks you first."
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
          title="Add your own questions"
          subtitle="For teachers: needs a .json question file"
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
          subtitle="Deletes answers, streak, XP, cards and badges. Asks you first."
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
        <ListRow icon="flag" title="Report a problem" subtitle="Something wrong or unclear? Opens a form on GitHub" onPress={() => openReport()} />
        <ListRow icon="shield" title="Privacy" onPress={() => router.push('/privacy')} />
        <ListRow icon="info" title="About Uplink" onPress={() => router.push('/about')} />
      </ListGroup>
      <View style={{ height: space.md }} />
    </Screen>
  );
}
