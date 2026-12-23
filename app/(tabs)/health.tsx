import { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Link, useFocusEffect } from 'expo-router';
import {
  addWater,
  deleteWater,
  getWaterHistory,
  getWaterToday,
  setWaterTarget,
  WaterDaySummary,
  WaterLog,
} from '@/src/features/health/waterRepository';
import { useThemeColors } from '@/src/features/settings/appTheme';
import { AppButton, AppCard, BarChart, BrandLockup, EmptyState, ProgressBar, SectionHeader } from '@/src/components/common/AppUI';

export default function HealthScreen() {
  const c = useThemeColors();
  const [total, setTotal] = useState(0);
  const [target, setTarget] = useState(2000);
  const [logs, setLogs] = useState<WaterLog[]>([]);
  const [history, setHistory] = useState<WaterDaySummary[]>([]);
  const [customMl, setCustomMl] = useState('');
  const [targetInput, setTargetInput] = useState('2000');

  const refresh = useCallback(async () => {
    const [data, hist] = await Promise.all([getWaterToday(), getWaterHistory(7)]);
    setTotal(data.totalMl);
    setTarget(data.targetMl);
    setTargetInput(String(data.targetMl));
    setLogs(data.logs);
    setHistory(hist);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void refresh().catch(() => Alert.alert('Storage unavailable', 'Wellness records could not be loaded.'));
    }, [refresh])
  );

  const log = async (amount: number) => {
    try {
      await addWater(amount);
      setCustomMl('');
      await refresh();
    } catch (error) {
      Alert.alert('Could not log water', error instanceof Error ? error.message : 'Try again.');
    }
  };

  const saveTarget = async () => {
    try {
      await setWaterTarget(Number(targetInput));
      await refresh();
      Alert.alert('Saved', 'Daily hydration target updated.');
    } catch (error) {
      Alert.alert('Invalid target', error instanceof Error ? error.message : 'Use a whole number in ml.');
    }
  };

  const percent = target ? Math.min(100, Math.round((total / target) * 100)) : 0;

  return (
    <ScrollView style={[styles.page, { backgroundColor: c.bg }]} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <BrandLockup style={styles.brand} />
      <Text style={[styles.label, { color: c.accentText }]}>WELLNESS</Text>
      <Text style={[styles.title, { color: c.text }]}>Health & Hydration</Text>
      <Text style={[styles.subtitle, { color: c.textMuted }]}>
        Manual records stored privately on this device.
      </Text>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.links}>
        <Link href="/health/weight" style={[styles.link, { color: c.accentText, backgroundColor: c.accentSoft }]}>Weight</Link>
        <Link href="/health/sleep" style={[styles.link, { color: c.accentText, backgroundColor: c.accentSoft }]}>Sleep</Link>
        <Link href="/health/check-in" style={[styles.link, { color: c.accentText, backgroundColor: c.accentSoft }]}>Check-in</Link>
        <Link href="/settings/health-connect" style={[styles.link, { color: c.textSecondary, backgroundColor: c.surfaceMuted }]}>Health Connect</Link>
      </ScrollView>

      <AppCard tinted style={{ marginTop: 12, padding: 18 }}>
        <View style={styles.metric}>
          <Text style={[styles.amount, { color: c.text }]}>{(total / 1000).toFixed(2)}</Text>
          <Text style={[styles.unit, { color: c.textSecondary }]}>L today</Text>
        </View>
        <Text style={[styles.progressText, { color: c.textSecondary }]}>
          {total.toLocaleString()} of {target.toLocaleString()} ml · {percent}%
        </Text>
        <View style={{ marginTop: 12 }}>
          <ProgressBar value={total} max={target} height={8} />
        </View>
        <View style={styles.quick}>
          <Pressable style={[styles.quickButton, { backgroundColor: c.surface }]} onPress={() => void log(250)}>
            <Text style={[styles.quickText, { color: c.accentText }]}>+ 250 ml</Text>
          </Pressable>
          <Pressable style={[styles.quickButton, { backgroundColor: c.surface }]} onPress={() => void log(500)}>
            <Text style={[styles.quickText, { color: c.accentText }]}>+ 500 ml</Text>
          </Pressable>
        </View>
        <View style={styles.customRow}>
          <TextInput
            value={customMl}
            onChangeText={setCustomMl}
            placeholder="Custom ml"
            placeholderTextColor={c.textMuted}
            keyboardType="number-pad"
            style={[styles.customInput, { backgroundColor: c.surface, color: c.text }]}
          />
          <AppButton label="Add" onPress={() => void log(Number(customMl))} disabled={!customMl.trim()} />
        </View>
      </AppCard>

      <SectionHeader title="Last 7 days" />
      <AppCard>
        <BarChart
          data={history.map((d) => ({
            label: d.label,
            value: d.totalMl > 0 ? d.totalMl : null,
            valueLabel: d.totalMl > 0 ? `${(d.totalMl / 1000).toFixed(1)}L` : '—',
          }))}
        />
      </AppCard>

      <AppCard style={{ marginTop: 12 }}>
        <Text style={[styles.cardTitle, { color: c.text }]}>Daily target (ml)</Text>
        <View style={styles.customRow}>
          <TextInput
            value={targetInput}
            onChangeText={setTargetInput}
            keyboardType="number-pad"
            style={[styles.customInput, { backgroundColor: c.bg, color: c.text }]}
          />
          <AppButton label="Save target" onPress={() => void saveTarget()} />
        </View>
      </AppCard>

      <SectionHeader title="Today's entries" />
      {logs.length ? (
        logs.map((entry) => (
          <View key={entry.id} style={[styles.log, { backgroundColor: c.surface, borderColor: c.border }]}>
            <Text style={[styles.logText, { color: c.text }]}>{entry.amountMl} ml</Text>
            <Text style={[styles.logTime, { color: c.textMuted }]}>
              {new Date(entry.consumedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
            </Text>
            <Pressable
              accessibilityLabel={`Delete ${entry.amountMl} millilitre water entry`}
              onPress={async () => {
                await deleteWater(entry.id);
                await refresh();
              }}
            >
              <Text style={[styles.remove, { color: c.textMuted }]}>×</Text>
            </Pressable>
          </View>
        ))
      ) : (
        <EmptyState title="No water entries today" description="Use the quick buttons or enter a custom amount above." />
      )}

      <Text style={[styles.foot, { color: c.textMuted }]}>
        This is a personal tracking tool, not medical advice.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: { width: '100%', maxWidth: 980, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 14, paddingBottom: 40 },
  brand: { marginBottom: 16 },
  label: { fontSize: 10, fontWeight: '800', letterSpacing: 1.2 },
  title: { fontSize: 29, fontWeight: '700', marginTop: 4 },
  subtitle: { fontSize: 12, marginTop: 4 },
  links: { flexDirection: 'row', gap: 7, marginTop: 12 },
  link: { fontSize: 12, fontWeight: '700', borderRadius: 9, paddingVertical: 8, paddingHorizontal: 12, overflow: 'hidden' },
  metric: { flexDirection: 'row', alignItems: 'baseline', gap: 7 },
  amount: { fontWeight: '700', fontSize: 38 },
  unit: { fontSize: 13 },
  progressText: { fontSize: 12, marginTop: 4 },
  quick: { flexDirection: 'row', gap: 8, marginTop: 14 },
  quickButton: { borderRadius: 10, paddingVertical: 10, paddingHorizontal: 14 },
  quickText: { fontSize: 12, fontWeight: '700' },
  customRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  customInput: { flex: 1, borderRadius: 10, paddingHorizontal: 11, paddingVertical: 9, fontSize: 13 },
  cardTitle: { fontSize: 14, fontWeight: '700' },
  log: { borderRadius: 12, borderWidth: 1, padding: 12, marginBottom: 7, flexDirection: 'row', alignItems: 'center', gap: 10 },
  logText: { fontWeight: '600', fontSize: 13, flex: 1 },
  logTime: { fontSize: 11 },
  remove: { fontSize: 20, marginLeft: 6 },
  foot: { fontSize: 10, textAlign: 'center', marginTop: 20 },
});
