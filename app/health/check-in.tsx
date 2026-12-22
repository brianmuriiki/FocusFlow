import { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { createWellnessLog, deleteWellness, listWellness, WellnessRecord } from '@/src/features/health/healthRepository';
import { useThemeColors } from '@/src/features/settings/appTheme';
import { AppButton, AppCard, EmptyState, PageScroll, SectionHeader, StatTile } from '@/src/components/common/AppUI';

const moods = ['Low', 'A little low', 'Okay', 'Good', 'Great'];

export default function WellnessCheckInScreen() {
  const c = useThemeColors();
  const [mood, setMood] = useState(3);
  const [energy, setEnergy] = useState(3);
  const [notes, setNotes] = useState('');
  const [records, setRecords] = useState<WellnessRecord[]>([]);

  const refresh = useCallback(async () => setRecords(await listWellness()), []);
  useEffect(() => {
    void refresh().catch(() => Alert.alert('Storage unavailable', 'Wellness check-ins could not be loaded.'));
  }, [refresh]);

  const save = async () => {
    try {
      await createWellnessLog(mood, energy, notes);
      setNotes('');
      await refresh();
      Alert.alert('Saved', 'Your reflection was saved privately on this device.');
    } catch (error) {
      Alert.alert('Could not save check-in', error instanceof Error ? error.message : 'Try again.');
    }
  };

  const recent = records.slice(0, 7);
  const avgMood = recent.length ? (recent.reduce((s, r) => s + r.mood, 0) / recent.length).toFixed(1) : '—';
  const avgEnergy = recent.length ? (recent.reduce((s, r) => s + r.energy, 0) / recent.length).toFixed(1) : '—';

  return (
    <PageScroll
      eyebrow="OPTIONAL CHECK-IN"
      title="How are you feeling?"
      subtitle="Only you can see these local notes. Skip any time. This is for personal reflection, not medical diagnosis."
    >
      <View style={styles.summaryRow}>
        <StatTile value={recent.length ? `${avgMood}/5` : '—'} label="Avg mood (recent)" />
        <StatTile value={recent.length ? `${avgEnergy}/5` : '—'} label="Avg energy (recent)" />
      </View>

      <AppCard style={{ marginTop: 12 }}>
        <Scale label="Mood" value={mood} set={setMood} />
        <Scale label="Energy" value={energy} set={setEnergy} />
        <Text style={[styles.noteLabel, { color: c.text }]}>A note for yourself (optional)</Text>
        <TextInput
          value={notes}
          onChangeText={setNotes}
          multiline
          placeholder="Anything you want to remember?"
          placeholderTextColor={c.textMuted}
          style={[styles.notes, { borderColor: c.border, backgroundColor: c.bg, color: c.text }]}
        />
        <AppButton label="Save check-in" onPress={() => void save()} style={{ marginTop: 12 }} />
      </AppCard>

      <SectionHeader title={`Recent check-ins (${records.length})`} />
      {records.length ? (
        records.map((record) => (
          <View key={record.id} style={[styles.record, { backgroundColor: c.surface, borderColor: c.border }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.recordTitle, { color: c.text }]}>
                Mood {record.mood}/5 ({moods[record.mood - 1]}) · Energy {record.energy}/5
              </Text>
              <Text style={[styles.date, { color: c.textMuted }]}>{new Date(record.checkedAt).toLocaleString()}</Text>
              {record.notes ? <Text style={[styles.recordNote, { color: c.textSecondary }]}>{record.notes}</Text> : null}
            </View>
            <Pressable
              accessibilityLabel="Delete wellness check-in"
              onPress={() =>
                Alert.alert('Delete check-in?', 'This private note will be removed from this device.', [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                      await deleteWellness(record.id);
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
        <EmptyState title="No check-ins saved" description="Optional check-ins help you reflect on patterns over time." />
      )}
    </PageScroll>
  );
}

function Scale({ label, value, set }: { label: string; value: number; set: (value: number) => void }) {
  const c = useThemeColors();
  return (
    <View style={styles.scale}>
      <Text style={[styles.scaleLabel, { color: c.text }]}>{label}</Text>
      <View style={styles.scaleRow}>
        {moods.map((option, index) => {
          const selected = value === index + 1;
          return (
            <Pressable
              key={option}
              accessibilityRole="radio"
              accessibilityLabel={`${label}: ${option}`}
              accessibilityState={{ selected }}
              onPress={() => set(index + 1)}
              style={[
                styles.scaleOption,
                {
                  borderColor: selected ? c.accent : c.border,
                  backgroundColor: selected ? c.accent : c.bg,
                },
              ]}
            >
              <Text style={{ color: selected ? '#FFFFFF' : c.textSecondary, fontWeight: '700', fontSize: 14 }}>
                {index + 1}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={[styles.scaleHint, { color: c.textMuted }]}>
        {label === 'Mood' ? moods[value - 1] : value <= 2 ? 'Low energy' : value === 3 ? 'Steady energy' : 'High energy'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  summaryRow: { flexDirection: 'row', gap: 8 },
  scale: { marginBottom: 14 },
  scaleLabel: { fontSize: 13, fontWeight: '700' },
  scaleRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
  scaleOption: { flex: 1, height: 46, borderRadius: 11, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  scaleHint: { fontSize: 11, marginTop: 5 },
  noteLabel: { fontSize: 12, fontWeight: '700', marginTop: 4, marginBottom: 6 },
  notes: { minHeight: 74, borderWidth: 1, borderRadius: 11, fontSize: 13, padding: 11, textAlignVertical: 'top' },
  record: { borderWidth: 1, borderRadius: 12, padding: 12, marginBottom: 7, flexDirection: 'row', alignItems: 'center' },
  recordTitle: { fontWeight: '700', fontSize: 13 },
  date: { fontSize: 10, marginTop: 3 },
  recordNote: { fontSize: 12, marginTop: 6, lineHeight: 17 },
  remove: { fontSize: 20, paddingHorizontal: 6 },
});
