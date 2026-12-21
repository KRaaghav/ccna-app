// Daily study reminder (a local notification — no server, no push token).

import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const CHANNEL = 'reminders';

export async function enableDailyReminder(hour: number, minute: number): Promise<boolean> {
  if (Platform.OS === 'android') {
    // Android 13+ needs a channel before it will show the permission prompt.
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Study reminders',
      // eslint-disable-next-line import/namespace -- exported by expo-notifications; the lint plugin can't resolve it
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
  let { granted } = await Notifications.getPermissionsAsync();
  if (!granted) granted = (await Notifications.requestPermissionsAsync()).granted;
  if (!granted) return false;
  await Notifications.cancelAllScheduledNotificationsAsync();
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Time to study 📚',
      body: 'A few questions keep your streak alive. Your daily challenge is waiting!',
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
      channelId: CHANNEL,
    },
  });
  return true;
}

export async function disableDailyReminder(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
}
