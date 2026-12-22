import { useCallback, useEffect, useState } from 'react';
import { Alert, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import {
  DEFAULT_NOTIFICATION_PREFERENCES,
  getNotificationPreferences,
  NotificationPreferences,
  saveNotificationPreferences,
} from '@/src/features/settings/settingsRepository';
import { useThemeColors } from '@/src/features/settings/appTheme';
import { AppButton, AppCard, PageScroll } from '@/src/components/common/AppUI';
import { syncReminderNotifications } from '@/src/features/settings/reminderNotifications';

const categories: { key: keyof Pick<NotificationPreferences, 'tasks' | 'focus' | 'habits' | 'workouts' | 'water' | 'events'>; label: string; desc: string }[] = [
  { key: 'tasks', label: 'Task reminders', desc: 'Upcoming deadlines and due tasks.' },
  { key: 'focus', label: 'Focus & breaks', desc: 'When a focus block or break ends.' },
  { key: 'habits', label: 'Habit check-ins', desc: 'Gentle daily prompt for scheduled habits.' },
  { key: 'workouts', label: 'Workout plans', desc: 'Days linked to your workout schedule.' },
  { key: 'water', label: 'Hydration reminders', desc: 'Periodic water reminders during the day.' },
  { key: 'events', label: 'Calendar events', desc: 'Reminders for events you add to the calendar.' },
];

export default function NotificationSettingsScreen() {
  const c = useThemeColors();
  const [prefs, setPrefs] = useState<NotificationPreferences>(DEFAULT_NOTIFICATION_PREFERENCES);
  const [intervalInput, setIntervalInput] = useState('2');

  const refresh = useCallback(async () => {
    const saved = await getNotificationPreferences();
    setPrefs(saved);
    setIntervalInput(String(saved.waterIntervalHours));
  }, []);

  useEffect(() => {
    void refresh().catch(() => undefined);
  }, [refresh]);

  const save = async () => {
    try {
      const next: NotificationPreferences = {
        ...prefs,
        waterIntervalHours: Number(intervalInput),
      };
      await saveNotificationPreferences(next);
      await syncReminderNotifications(next);
      setPrefs(next);
      Alert.alert(
        'Preferences saved',
        'Your reminder choices are saved and the selected notification schedules have been updated. Delivery requires a built native app.'
      );
    } catch (error) {
      Alert.alert('Invalid setting', error instanceof Error ? error.message : 'Check the values and try again.');
    }
  };

  return (
    <PageScroll
      eyebrow="PREFERENCES"
      title="Reminders"
      subtitle="Control which reminder categories you want. Settings are saved locally on this device."
    >
      <AppCard>
        {categories.map((item, idx) => (
          <View
            key={item.key}
            style={[
              styles.row,
              idx > 0 && { borderTopWidth: 1, borderTopColor: c.border, paddingTop: 12, marginTop: 12 },
            ]}
          >
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={[styles.label, { color: c.text }]}>{item.label}</Text>
              <Text style={[styles.desc, { color: c.textMuted }]}>{item.desc}</Text>
            </View>
            <Switch
              value={prefs[item.key]}
              onValueChange={(value) => setPrefs((curr) => ({ ...curr, [item.key]: value }))}
            />
          </View>
        ))}
      </AppCard>

      <AppCard style={{ marginTop: 12 }}>
        <Text style={[styles.label, { color: c.text }]}>Daily digest time (24h HH:MM)</Text>
        <TextInput
          value={prefs.dailyDigestTime}
          onChangeText={(value) => setPrefs((curr) => ({ ...curr, dailyDigestTime: value }))}
          placeholder="08:00"
          placeholderTextColor={c.textMuted}
          style={[styles.input, { backgroundColor: c.bg, color: c.text }]}
        />
        <Text style={[styles.label, { color: c.text, marginTop: 10 }]}>Water reminder interval (hours, 1–8; 09:00–21:00)</Text>
        <TextInput
          value={intervalInput}
          onChangeText={setIntervalInput}
          keyboardType="number-pad"
          style={[styles.input, { backgroundColor: c.bg, color: c.text }]}
        />
        <AppButton label="Save reminder preferences" onPress={() => void save()} style={{ marginTop: 12 }} />
      </AppCard>

      <AppCard tinted style={{ marginTop: 12 }}>
        <Text style={[styles.noticeTitle, { color: c.accentText }]}>Native delivery status</Text>
        <Text style={[styles.noticeText, { color: c.textSecondary }]}>
          Daily reminders use your chosen digest time. Water reminders repeat at the selected interval between 09:00 and 21:00. Android uses a FocusFlow reminder channel. Rebuild the native app after installing this integration to enable delivery.
        </Text>
      </AppCard>
    </PageScroll>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  label: { fontSize: 13, fontWeight: '700' },
  desc: { fontSize: 11, marginTop: 2 },
  input: { borderRadius: 9, padding: 10, fontSize: 13, marginTop: 6 },
  noticeTitle: { fontSize: 12, fontWeight: '700' },
  noticeText: { fontSize: 11, lineHeight: 16, marginTop: 4 },
});
