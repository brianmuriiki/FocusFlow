import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { NotificationPreferences } from './settingsRepository';

const CHANNEL_ID = 'focusflow-reminders';
const TAG = 'focusflow-reminder';

const labels: Record<keyof Pick<NotificationPreferences, 'tasks' | 'focus' | 'habits' | 'workouts' | 'events'>, string> = {
  tasks: 'tasks',
  focus: 'focus time',
  habits: 'habits',
  workouts: 'movement',
  events: 'calendar',
};

export async function syncReminderNotifications(preferences: NotificationPreferences) {
  if (Platform.OS === 'web') return;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'FocusFlow reminders',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }

  const current = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    current
      .filter((item) => item.content.data?.tag === TAG)
      .map((item) => Notifications.cancelScheduledNotificationAsync(item.identifier))
  );

  const permission = await Notifications.getPermissionsAsync();
  const granted = permission.granted || (await Notifications.requestPermissionsAsync()).granted;
  if (!granted) return;

  const [hour, minute] = preferences.dailyDigestTime.split(':').map(Number);
  const channel = Platform.OS === 'android' ? { channelId: CHANNEL_ID } : {};
  const dailyCategories = (Object.keys(labels) as (keyof typeof labels)[]).filter((category) => preferences[category]);
  if (dailyCategories.length > 0) {
    const items = dailyCategories.map((category) => labels[category]);
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Your daily check-in',
        body: `Take a moment for ${items.slice(0, -1).join(', ')}${items.length > 1 ? ' and ' : ''}${items.at(-1)}.`,
        data: { tag: TAG, category: 'daily' },
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute, ...channel },
    });
  }

  if (preferences.water) {
    const waterReminders = [];
    for (let hour = 9; hour <= 21; hour += preferences.waterIntervalHours) {
      waterReminders.push(
        Notifications.scheduleNotificationAsync({
          content: {
            title: 'Water break',
            body: 'Take a moment to have some water.',
            data: { tag: TAG, category: 'water' },
          },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute: 0, ...channel },
        })
      );
    }
    await Promise.all(waterReminders);
  }
}
