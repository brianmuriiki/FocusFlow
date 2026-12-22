import { useCallback, useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { getRangeAnalytics, RangeAnalytics } from '@/src/features/analytics/analyticsRepository';
import { getPreferences } from '@/src/features/settings/settingsRepository';
import { useThemeColors } from '@/src/features/settings/appTheme';
import { AppCard, BarChart, Chip, PageScroll, SectionHeader, StatTile } from '@/src/components/common/AppUI';
import { formatDistance, formatDuration, formatWeight } from '@/src/utils/units';

export default function AnalyticsScreen() {
  const c = useThemeColors();
  const [range, setRange] = useState<1 | 7 | 30>(7);
  const [data, setData] = useState<RangeAnalytics | null>(null);
  const [weightUnit, setWeightUnit] = useState<'kg' | 'lb'>('kg');
  const [distanceUnit, setDistanceUnit] = useState<'km' | 'mi'>('km');

  const refresh = useCallback(async () => {
    const [summary, preferences] = await Promise.all([
      getRangeAnalytics(range),
      getPreferences(),
    ]);
    setData(summary);
    setWeightUnit(preferences.weightUnit);
    setDistanceUnit(preferences.distanceUnit);
  }, [range]);

  useEffect(() => {
    void refresh().catch(() => Alert.alert('Storage unavailable', 'Analytics could not read local records.'));
  }, [refresh]);

  return (
    <PageScroll
      eyebrow="YOUR RECORDS"
      title="Analytics"
      subtitle="Calculated strictly from saved records on this device. A dash (—) means no data was recorded."
    >
      <View style={styles.rangeRow}>
        <Chip label="Today" selected={range === 1} onPress={() => setRange(1)} />
        <Chip label="Last 7 days" selected={range === 7} onPress={() => setRange(7)} />
        <Chip label="Last 30 days" selected={range === 30} onPress={() => setRange(30)} />
      </View>

      {data ? (
        <>
          <SectionHeader title="Productivity" />
          <View style={styles.grid}>
            <StatTile value={String(data.tasksCompleted)} label="Tasks completed" />
            <StatTile value={String(data.tasksPending)} label="Tasks pending" sublabel={data.tasksOverdue > 0 ? `${data.tasksOverdue} overdue` : undefined} />
            <StatTile value={data.completionRate !== null ? `${data.completionRate}%` : '—'} label="Completion rate" />
            <StatTile value={data.focusSessions > 0 ? formatDuration(data.focusMinutes) : '—'} label="Focus time" sublabel={data.focusSessions > 0 ? `${data.focusSessions} sessions` : undefined} />
          </View>
          <AppCard style={{ marginTop: 10 }}>
            <Text style={[styles.chartTitle, { color: c.text }]}>Focus minutes (recent days)</Text>
            <BarChart data={data.focusSeries} unit="m" />
          </AppCard>

          <SectionHeader title="Fitness & Movement" />
          <View style={styles.grid}>
            <StatTile value={data.workoutsCompleted > 0 ? String(data.workoutsCompleted) : '—'} label="Workouts completed" />
            <StatTile value={data.movementMinutes > 0 ? formatDuration(data.movementMinutes) : '—'} label="Active minutes" />
            <StatTile value={data.distanceKm > 0 ? formatDistance(data.distanceKm, distanceUnit) : '—'} label="Distance logged" />
            <StatTile value={`${data.goalsCompleted}/${data.goalsActive + data.goalsCompleted}`} label="Goals completed" />
          </View>
          <AppCard style={{ marginTop: 10 }}>
            <Text style={[styles.chartTitle, { color: c.text }]}>Movement minutes (recent days)</Text>
            <BarChart data={data.movementSeries} unit="m" barColor={c.info} />
          </AppCard>

          <SectionHeader title="Health & Wellness" />
          <View style={styles.grid}>
            <StatTile value={data.waterTotalMl > 0 ? `${(data.waterTotalMl / 1000).toFixed(1)} L` : '—'} label="Total water" sublabel={data.waterDaysLogged > 0 ? `${data.waterDaysLogged} days logged` : undefined} />
            <StatTile value={data.sleepAvgMinutes !== null ? formatDuration(data.sleepAvgMinutes) : '—'} label="Avg sleep" sublabel={data.sleepDaysLogged > 0 ? `${data.sleepDaysLogged} nights` : undefined} />
            <StatTile value={data.latestWeightKg !== null ? formatWeight(data.latestWeightKg, weightUnit) : '—'} label="Latest weight" />
          </View>
          <AppCard style={{ marginTop: 10 }}>
            <Text style={[styles.chartTitle, { color: c.text }]}>Hydration (recent days)</Text>
            <BarChart
              data={data.waterSeries.map((p) => ({
                ...p,
                valueLabel: p.value !== null && p.value > 0 ? `${(p.value / 1000).toFixed(1)}L` : '—',
              }))}
            />
          </AppCard>

          <SectionHeader title="Nutrition" />
          <View style={styles.grid}>
            <StatTile value={data.caloriesAvg !== null ? `${data.caloriesAvg} kcal` : '—'} label="Avg daily calories" sublabel={data.mealDaysLogged > 0 ? `${data.mealDaysLogged} days logged` : undefined} />
          </View>
          <AppCard style={{ marginTop: 10 }}>
            <Text style={[styles.chartTitle, { color: c.text }]}>Daily calories (recent days)</Text>
            <BarChart data={data.caloriesSeries} barColor={c.warning} />
          </AppCard>
        </>
      ) : (
        <Text style={[styles.loading, { color: c.textMuted }]}>Loading your records…</Text>
      )}
    </PageScroll>
  );
}

const styles = StyleSheet.create({
  rangeRow: { flexDirection: 'row', gap: 7, marginBottom: 6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chartTitle: { fontSize: 12, fontWeight: '700', marginBottom: 6 },
  loading: { fontSize: 13, textAlign: 'center', marginTop: 28 },
});
