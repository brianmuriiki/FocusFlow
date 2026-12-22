import { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import {
  addWeight,
  deleteWeight,
  listWeights,
  readWeightGoalKg,
  saveWeightGoal,
  updateWeight,
  WeightRecord,
} from '@/src/features/health/healthRepository';
import { getPreferences } from '@/src/features/settings/settingsRepository';
import { useThemeColors } from '@/src/features/settings/appTheme';
import { AppButton, AppCard, BarChart, EmptyState, PageScroll, SectionHeader } from '@/src/components/common/AppUI';
import { formatWeight, kgToUnit } from '@/src/utils/units';

export default function WeightScreen() {
  const c = useThemeColors();
  const [unit, setUnit] = useState<'kg' | 'lb'>('kg');
  const [value, setValue] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [goalKg, setGoalKg] = useState<number | null>(null);
  const [goalInput, setGoalInput] = useState('');
  const [records, setRecords] = useState<WeightRecord[]>([]);

  const refresh = useCallback(async () => {
    const [preferences, rows, savedGoal] = await Promise.all([
      getPreferences(),
      listWeights(),
      readWeightGoalKg(),
    ]);
    setUnit(preferences.weightUnit);
    setRecords(rows);
    setGoalKg(savedGoal);
    setGoalInput(savedGoal !== null ? kgToUnit(savedGoal, preferences.weightUnit).toFixed(1) : '');
  }, []);

  useEffect(() => {
    void refresh().catch(() => Alert.alert('Storage unavailable', 'Weight records could not be loaded.'));
  }, [refresh]);

  const save = async () => {
    try {
      if (editingId) {
        await updateWeight(editingId, Number(value), unit);
        setEditingId(null);
      } else {
        await addWeight(Number(value), unit);
      }
      setValue('');
      await refresh();
    } catch (error) {
      Alert.alert('Invalid weight', error instanceof Error ? error.message : 'Enter a valid weight.');
    }
  };

  const saveGoal = async () => {
    try {
      await saveWeightGoal(Number(goalInput), unit);
      await refresh();
      Alert.alert('Saved', 'Weight goal updated.');
    } catch (error) {
      Alert.alert('Invalid goal', error instanceof Error ? error.message : 'Enter a valid target weight.');
    }
  };

  const recentChart = [...records]
    .slice(0, 7)
    .reverse()
    .map((r) => ({
      label: new Date(r.measuredAt).toLocaleDateString([], { month: 'short', day: 'numeric' }),
      value: Number(kgToUnit(r.kg, unit).toFixed(1)),
      valueLabel: `${kgToUnit(r.kg, unit).toFixed(1)}`,
    }));

  return (
    <PageScroll
      eyebrow="WELLNESS"
      title="Weight"
      subtitle="Manual measurements stored privately on this device. Tap an entry to edit it."
    >
      <AppCard>
        <Text style={[styles.formTitle, { color: c.text }]}>
          {editingId ? 'Edit measurement' : 'Add a measurement'}
        </Text>
        <View style={styles.row}>
          <TextInput
            value={value}
            onChangeText={setValue}
            placeholder={`Weight in ${unit}`}
            placeholderTextColor={c.textMuted}
            keyboardType="decimal-pad"
            style={[styles.input, { backgroundColor: c.bg, color: c.text }]}
          />
          <Text style={[styles.unit, { color: c.textSecondary }]}>{unit}</Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
          <AppButton label={editingId ? 'Update' : 'Save measurement'} onPress={() => void save()} style={{ flex: 1 }} />
          {editingId ? (
            <AppButton
              label="Cancel"
              variant="secondary"
              onPress={() => {
                setEditingId(null);
                setValue('');
              }}
            />
          ) : null}
        </View>
      </AppCard>

      <AppCard style={{ marginTop: 10 }}>
        <Text style={[styles.formTitle, { color: c.text }]}>
          Personal target {goalKg !== null ? `· ${formatWeight(goalKg, unit)}` : ''}
        </Text>
        <View style={[styles.row, { marginTop: 8 }]}>
          <TextInput
            value={goalInput}
            onChangeText={setGoalInput}
            placeholder={`Target in ${unit}`}
            placeholderTextColor={c.textMuted}
            keyboardType="decimal-pad"
            style={[styles.input, { backgroundColor: c.bg, color: c.text }]}
          />
          <AppButton label="Save goal" variant="secondary" onPress={() => void saveGoal()} />
        </View>
      </AppCard>

      {recentChart.length >= 2 ? (
        <>
          <SectionHeader title={`Recent trend (${unit})`} />
          <AppCard>
            <BarChart data={recentChart} />
          </AppCard>
        </>
      ) : null}

      <SectionHeader title="History" />
      {records.length ? (
        records.map((record) => (
          <View key={record.id} style={[styles.item, { backgroundColor: c.surface, borderColor: c.border }]}>
            <Pressable
              style={{ flex: 1 }}
              onPress={() => {
                setEditingId(record.id);
                setValue(kgToUnit(record.kg, unit).toFixed(1));
              }}
            >
              <Text style={[styles.weight, { color: c.text }]}>{formatWeight(record.kg, unit)}</Text>
              <Text style={[styles.date, { color: c.textMuted }]}>
                {new Date(record.measuredAt).toLocaleString()} · {record.source}
              </Text>
            </Pressable>
            <Pressable
              accessibilityLabel="Delete weight measurement"
              onPress={() =>
                Alert.alert('Delete measurement?', 'This record will be removed from this device.', [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                      await deleteWeight(record.id);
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
        <EmptyState title="No measurements yet" description="Add your first weight entry above." />
      )}

      <Text style={[styles.disclaimer, { color: c.textMuted }]}>
        Weight entries are for personal tracking and are not medical advice.
      </Text>
    </PageScroll>
  );
}

const styles = StyleSheet.create({
  formTitle: { fontWeight: '700', fontSize: 13 },
  row: { flexDirection: 'row', alignItems: 'center', marginTop: 10, gap: 8 },
  input: { flex: 1, borderRadius: 9, padding: 10, fontSize: 13 },
  unit: { fontSize: 12, paddingHorizontal: 4 },
  item: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 12, padding: 12, marginBottom: 7 },
  weight: { fontSize: 15, fontWeight: '700' },
  date: { fontSize: 10, marginTop: 3 },
  remove: { fontSize: 20, paddingHorizontal: 6 },
  disclaimer: { fontSize: 10, textAlign: 'center', marginTop: 20 },
});
