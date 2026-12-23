import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Activity, addActivity, deleteActivity, listActivities } from '@/src/features/fitness/activityRepository';
import { listWorkoutHistory, WorkoutSession } from '@/src/features/fitness/workoutRepository';
import { formatPace } from '@/src/features/fitness/workoutMath';
import { getPreferences } from '@/src/features/settings/settingsRepository';
import { useThemeColors } from '@/src/features/settings/appTheme';
import { AppButton, AppCard, BrandLockup, Chip, EmptyState, SectionHeader } from '@/src/components/common/AppUI';
import { formatDistance, formatWeight, unitToKm } from '@/src/utils/units';

const kinds = ['walk', 'run', 'cycle', 'workout'];

export default function FitnessScreen() {
  const c = useThemeColors();
  const [kind, setKind] = useState('walk');
  const [title, setTitle] = useState('');
  const [duration, setDuration] = useState('');
  const [distance, setDistance] = useState('');
  const [records, setRecords] = useState<Activity[]>([]);
  const [workouts, setWorkouts] = useState<WorkoutSession[]>([]);
  const [distanceUnit, setDistanceUnit] = useState<'km' | 'mi'>('km');
  const [weightUnit, setWeightUnit] = useState<'kg' | 'lb'>('kg');

  const refresh = useCallback(async () => {
    const [actRows, workoutRows, prefs] = await Promise.all([
      listActivities(),
      listWorkoutHistory(5),
      getPreferences(),
    ]);
    setRecords(actRows);
    setWorkouts(workoutRows);
    setDistanceUnit(prefs.distanceUnit);
    setWeightUnit(prefs.weightUnit);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void refresh().catch(() => Alert.alert('Storage unavailable', 'Activity history could not be loaded.'));
    }, [refresh])
  );

  const save = async () => {
    try {
      const distanceValue = distance.trim() ? Number(distance) : undefined;
      if (distanceValue !== undefined && (!Number.isFinite(distanceValue) || distanceValue < 0)) {
        throw new Error('Distance must be zero or more.');
      }
      await addActivity({
        activityType: kind,
        title: title || `${kind[0].toUpperCase()}${kind.slice(1)} activity`,
        durationMinutes: Number(duration),
        ...(distanceValue !== undefined ? { distanceKm: unitToKm(distanceValue, distanceUnit) } : {}),
      });
      setTitle('');
      setDuration('');
      setDistance('');
      await refresh();
    } catch (error) {
      Alert.alert('Could not save activity', error instanceof Error ? error.message : 'Check the values and try again.');
    }
  };

  const totalMinutes = records.reduce((sum, row) => sum + row.durationMinutes, 0);
  const totalDistanceKm = records.reduce((sum, row) => sum + (row.distanceKm ?? 0), 0);

  return (
    <ScrollView
      style={[styles.page, { backgroundColor: c.bg }]}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <BrandLockup style={styles.brand} />
      <Text style={[styles.label, { color: c.accentText }]}>MOVEMENT</Text>
      <Text style={[styles.title, { color: c.text }]}>Fitness</Text>
      <Text style={[styles.subtitle, { color: c.textMuted }]}>
        Build workout plans, browse exercises, and record walks or rides with a private GPS route.
      </Text>

      <AppCard tinted style={{ marginTop: 12 }}>
        <Text style={[styles.formTitle, { color: c.text }]}>Walk & ride tracker</Text>
        <Text style={[styles.subtitle, { color: c.textSecondary, marginBottom: 10 }]}>Follow your route on a map, see your distance and time, and keep saved traces on this device.</Text>
        <AppButton label="Open GPS tracker" onPress={() => router.push('/fitness/tracker')} />
      </AppCard>

      <View style={styles.navButtons}>
        <AppButton label="Workout Plans" onPress={() => router.push('/workouts')} style={{ flex: 1 }} />
        <AppButton label="Exercise Library" variant="secondary" onPress={() => router.push('/exercises')} style={{ flex: 1 }} />
      </View>

      <View style={styles.stats}>
        <View style={[styles.stat, { backgroundColor: c.tint }]}>
          <Text style={[styles.statValue, { color: c.text }]}>{records.length}</Text>
          <Text style={[styles.statLabel, { color: c.textSecondary }]}>activities</Text>
        </View>
        <View style={[styles.stat, { backgroundColor: c.tint }]}>
          <Text style={[styles.statValue, { color: c.text }]}>{totalMinutes}</Text>
          <Text style={[styles.statLabel, { color: c.textSecondary }]}>minutes</Text>
        </View>
        <View style={[styles.stat, { backgroundColor: c.tint }]}>
          <Text style={[styles.statValue, { color: c.text }]}>
            {totalDistanceKm > 0 ? formatDistance(totalDistanceKm, distanceUnit).replace(` ${distanceUnit}`, '') : '0.0'}
          </Text>
          <Text style={[styles.statLabel, { color: c.textSecondary }]}>{distanceUnit} logged</Text>
        </View>
      </View>

      <AppCard style={{ marginTop: 14 }}>
        <Text style={[styles.formTitle, { color: c.text }]}>Record activity</Text>
        <View style={styles.kinds}>
          {kinds.map((value) => (
            <Chip key={value} label={value[0].toUpperCase() + value.slice(1)} selected={kind === value} onPress={() => setKind(value)} />
          ))}
        </View>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="Name (optional)"
          placeholderTextColor={c.textMuted}
          style={[styles.input, { borderColor: c.border, color: c.text, backgroundColor: c.bg }]}
        />
        <View style={styles.row}>
          <View style={styles.field}>
            <Text style={[styles.hint, { color: c.textMuted }]}>Duration · minutes</Text>
            <TextInput
              value={duration}
              onChangeText={setDuration}
              keyboardType="number-pad"
              placeholder="30"
              placeholderTextColor={c.textMuted}
              style={[styles.input, { borderColor: c.border, color: c.text, backgroundColor: c.bg }]}
            />
          </View>
          <View style={styles.field}>
            <Text style={[styles.hint, { color: c.textMuted }]}>Distance · {distanceUnit} (optional)</Text>
            <TextInput
              value={distance}
              onChangeText={setDistance}
              keyboardType="decimal-pad"
              placeholder="0"
              placeholderTextColor={c.textMuted}
              style={[styles.input, { borderColor: c.border, color: c.text, backgroundColor: c.bg }]}
            />
          </View>
        </View>
        <AppButton label="Save activity" onPress={() => void save()} style={{ marginTop: 11 }} />
      </AppCard>

      {workouts.length > 0 ? (
        <>
          <SectionHeader title="Recent workout sessions" actionLabel="See all" onAction={() => router.push('/workouts')} />
          {workouts.map((session) => (
            <Pressable
              key={session.id}
              onPress={() => router.push({ pathname: '/workouts/session', params: { sessionId: session.id } })}
              style={[styles.activity, { backgroundColor: c.surface, borderColor: c.border }]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.activityTitle, { color: c.text }]}>{session.title}</Text>
                <Text style={[styles.activityMeta, { color: c.textMuted }]}>
                  {session.completed ? `${session.durationMinutes} min` : 'In progress'} · {session.totalSets} sets · {formatWeight(session.totalVolumeKg, weightUnit)} volume
                </Text>
              </View>
              <Text style={{ color: c.accentText, fontSize: 12, fontWeight: '700' }}>Open ›</Text>
            </Pressable>
          ))}
        </>
      ) : null}

      <SectionHeader title="Recent activity" />
      {records.length ? (
        records.map((record) => {
          const pace = formatPace(record.durationMinutes, record.distanceKm, distanceUnit);
          return (
            <View key={record.id} style={[styles.activity, { backgroundColor: c.surface, borderColor: c.border }]}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.activityTitle, { color: c.text }]}>{record.title}</Text>
                <Text style={[styles.activityMeta, { color: c.textMuted }]}>
                  {record.durationMinutes} min
                  {record.distanceKm !== null ? ` · ${formatDistance(record.distanceKm, distanceUnit)}` : ''}
                  {pace ? ` · ${pace}` : ''}
                  {` · ${new Date(record.performedAt).toLocaleDateString()}`}
                </Text>
              </View>
              <Pressable
                accessibilityLabel={`Delete ${record.title}`}
                onPress={async () => {
                  await deleteActivity(record.id);
                  await refresh();
                }}
              >
                <Text style={[styles.delete, { color: c.textMuted }]}>×</Text>
              </Pressable>
            </View>
          );
        })
      ) : (
        <EmptyState title="No activities yet" description="Log a walk, run, cycle, or workout above to start tracking." />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: { width: '100%', maxWidth: 980, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 14, paddingBottom: 40 },
  brand: { marginBottom: 16 },
  label: { fontSize: 10, fontWeight: '800', letterSpacing: 1.2 },
  title: { fontSize: 29, fontWeight: '700', marginTop: 4 },
  subtitle: { fontSize: 12, lineHeight: 18, marginTop: 4 },
  navButtons: { flexDirection: 'row', gap: 9, marginTop: 14 },
  stats: { flexDirection: 'row', gap: 8, marginTop: 12 },
  stat: { flex: 1, padding: 12, borderRadius: 13 },
  statValue: { fontSize: 21, fontWeight: '700' },
  statLabel: { fontSize: 10, marginTop: 2 },
  formTitle: { fontSize: 14, fontWeight: '700' },
  kinds: { flexDirection: 'row', gap: 6, flexWrap: 'wrap', marginVertical: 10 },
  input: { borderRadius: 9, borderWidth: 1, padding: 10, fontSize: 12 },
  row: { flexDirection: 'row', gap: 8, marginTop: 9 },
  field: { flex: 1 },
  hint: { fontSize: 10, marginBottom: 4 },
  activity: { borderWidth: 1, borderRadius: 12, padding: 12, marginBottom: 7, flexDirection: 'row', alignItems: 'center' },
  activityTitle: { fontWeight: '600', fontSize: 13 },
  activityMeta: { fontSize: 11, marginTop: 3 },
  delete: { fontSize: 21, paddingHorizontal: 6 },
});
