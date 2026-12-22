import { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { addSleep, deleteSleep, listSleep, readSleepGoal, saveSleepGoal, SleepRecord } from '@/src/features/health/healthRepository';
import { useThemeColors } from '@/src/features/settings/appTheme';
import { AppButton, AppCard, BarChart, EmptyState, PageScroll, SectionHeader } from '@/src/components/common/AppUI';
import { formatDuration } from '@/src/utils/units';

function timeOnDate(value: string, day: Date) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) throw new Error('Enter time as 24-hour HH:MM.');
  const [hours, minutes] = value.split(':').map(Number);
  const result = new Date(day);
  result.setHours(hours, minutes, 0, 0);
  return result;
}

export default function SleepScreen() {
  const c = useThemeColors();
  const [bed, setBed] = useState('23:00');
  const [wake, setWake] = useState('07:00');
  const [goalInput, setGoalInput] = useState('480');
  const [goal, setGoal] = useState(480);
  const [records, setRecords] = useState<SleepRecord[]>([]);

  const refresh = useCallback(async () => {
    const [items, target] = await Promise.all([listSleep(), readSleepGoal()]);
    setRecords(items);
    setGoal(target);
    setGoalInput(String(target));
  }, []);

  useEffect(() => {
    void refresh().catch(() => Alert.alert('Storage unavailable', 'Sleep records could not be loaded.'));
  }, [refresh]);

  const save = async () => {
    try {
      const today = new Date();
      const wakeAt = timeOnDate(wake, today);
      let sleepAt = timeOnDate(bed, today);
      if (sleepAt >= wakeAt) {
        sleepAt = new Date(sleepAt);
        sleepAt.setDate(sleepAt.getDate() - 1);
      }
      await addSleep(sleepAt, wakeAt);
      await refresh();
    } catch (error) {
      Alert.alert('Could not save sleep', error instanceof Error ? error.message : 'Try again.');
    }
  };

  const saveGoal = async () => {
    try {
      await saveSleepGoal(Number(goalInput));
      await refresh();
      Alert.alert('Saved', 'Sleep goal updated.');
    } catch (error) {
      Alert.alert('Invalid goal', error instanceof Error ? error.message : 'Enter a number of minutes.');
    }
  };

  const chartData = [...records]
    .slice(0, 7)
    .reverse()
    .map((r) => ({
      label: new Date(r.wokeAt).toLocaleDateString([], { weekday: 'short' }),
      value: Number((r.durationMinutes / 60).toFixed(1)),
      valueLabel: `${(r.durationMinutes / 60).toFixed(1)}h`,
    }));

  const avgMinutes = records.length
    ? Math.round(records.slice(0, 7).reduce((sum, r) => sum + r.durationMinutes, 0) / Math.min(7, records.length))
    : null;

  return (
    <PageScroll
      eyebrow="WELLNESS"
      title="Sleep"
      subtitle="Record bedtime and wake time manually. Sleep duration is a personal log, not a medical assessment."
    >
      <AppCard>
        <Text style={[styles.formTitle, { color: c.text }]}>Log last night</Text>
        <View style={styles.row}>
          <View style={styles.field}>
            <Text style={[styles.fieldLabel, { color: c.textMuted }]}>Bedtime · 24h</Text>
            <TextInput
              value={bed}
              onChangeText={setBed}
              placeholder="23:00"
              placeholderTextColor={c.textMuted}
              keyboardType="numbers-and-punctuation"
              style={[styles.input, { backgroundColor: c.bg, color: c.text }]}
            />
          </View>
          <View style={styles.field}>
            <Text style={[styles.fieldLabel, { color: c.textMuted }]}>Wake time · 24h</Text>
            <TextInput
              value={wake}
              onChangeText={setWake}
              placeholder="07:00"
              placeholderTextColor={c.textMuted}
              keyboardType="numbers-and-punctuation"
              style={[styles.input, { backgroundColor: c.bg, color: c.text }]}
            />
          </View>
        </View>
        <AppButton label="Save sleep session" onPress={() => void save()} style={{ marginTop: 11 }} />
      </AppCard>

      <AppCard style={{ marginTop: 10 }}>
        <Text style={[styles.formTitle, { color: c.text }]}>
          Personal sleep goal · {formatDuration(goal)}
        </Text>
        <View style={styles.row}>
          <TextInput
            value={goalInput}
            onChangeText={setGoalInput}
            keyboardType="number-pad"
            style={[styles.input, { flex: 1, backgroundColor: c.bg, color: c.text }]}
          />
          <Text style={[styles.unit, { color: c.textMuted }]}>min</Text>
          <AppButton label="Save" variant="secondary" onPress={() => void saveGoal()} />
        </View>
      </AppCard>

      {chartData.length > 0 ? (
        <>
          <SectionHeader
            title={`Recent nights${avgMinutes !== null ? ` · avg ${formatDuration(avgMinutes)}` : ''}`}
          />
          <AppCard>
            <BarChart data={chartData} barColor={c.info} />
          </AppCard>
        </>
      ) : null}

      <SectionHeader title="History" />
      {records.length ? (
        records.map((record) => (
          <View key={record.id} style={[styles.item, { backgroundColor: c.surface, borderColor: c.border }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.duration, { color: c.text }]}>
                {formatDuration(record.durationMinutes)}{' '}
                <Text style={{ color: c.accentText, fontSize: 11, fontWeight: '600' }}>
                  {record.durationMinutes >= goal ? '· goal met' : ''}
                </Text>
              </Text>
              <Text style={[styles.date, { color: c.textMuted }]}>
                {new Date(record.startedAt).toLocaleString()} –{' '}
                {new Date(record.wokeAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
                {` · ${record.source}`}
              </Text>
            </View>
            <Pressable
              accessibilityLabel="Delete sleep record"
              onPress={() =>
                Alert.alert('Delete sleep record?', 'This record will be removed from this device.', [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                      await deleteSleep(record.id);
                      await refresh();
                    },
                  },
                ])
              }
            >
              <Text style={[styles.remove, { color: c.textMuted }]}>×</Text>
            </Pressable>
          </View>
        ))
      ) : (
        <EmptyState title="No sleep sessions recorded yet" description="Log your bedtime and wake time above." />
      )}
    </PageScroll>
  );
}

const styles = StyleSheet.create({
  formTitle: { fontSize: 13, fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  field: { flex: 1 },
  fieldLabel: { fontSize: 10, marginBottom: 4 },
  input: { borderRadius: 9, padding: 10, fontSize: 13 },
  unit: { fontSize: 11 },
  item: { borderRadius: 12, borderWidth: 1, padding: 12, marginBottom: 7, flexDirection: 'row', alignItems: 'center' },
  duration: { fontSize: 14, fontWeight: '700' },
  date: { fontSize: 10, marginTop: 4 },
  remove: { fontSize: 20, paddingHorizontal: 6 },
});
