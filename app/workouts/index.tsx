import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  addExerciseToPlan,
  createWorkoutPlan,
  createWorkoutSession,
  deleteWorkoutPlan,
  deleteWorkoutSession,
  Exercise,
  listExercises,
  listPersonalRecords,
  listWorkoutHistory,
  listWorkoutPlans,
  removeExerciseFromPlan,
  WorkoutPlan,
  WorkoutSession,
} from '@/src/features/fitness/workoutRepository';
import { ExercisePR } from '@/src/features/fitness/workoutMath';
import { getPreferences } from '@/src/features/settings/settingsRepository';
import { useThemeColors } from '@/src/features/settings/appTheme';
import { AppButton, AppCard, Chip, EmptyState, PageScroll, SectionHeader } from '@/src/components/common/AppUI';
import { formatWeight } from '@/src/utils/units';

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function WorkoutsScreen() {
  const c = useThemeColors();
  const [tab, setTab] = useState<'plans' | 'history' | 'prs'>('plans');
  const [plans, setPlans] = useState<WorkoutPlan[]>([]);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [history, setHistory] = useState<WorkoutSession[]>([]);
  const [prs, setPrs] = useState<ExercisePR[]>([]);
  const [weightUnit, setWeightUnit] = useState<'kg' | 'lb'>('kg');

  const [planName, setPlanName] = useState('');
  const [planDesc, setPlanDesc] = useState('');
  const [scheduleDays, setScheduleDays] = useState<number[]>([]);
  const [addingToPlanId, setAddingToPlanId] = useState<string | null>(null);
  const [selectedExId, setSelectedExId] = useState<string>('');
  const [targetSets, setTargetSets] = useState('3');
  const [targetReps, setTargetReps] = useState('10');
  const [restSeconds, setRestSeconds] = useState('60');

  const refresh = useCallback(async () => {
    try {
      const [planRows, exRows, histRows, prRows, prefs] = await Promise.all([
        listWorkoutPlans(),
        listExercises(),
        listWorkoutHistory(25),
        listPersonalRecords(),
        getPreferences(),
      ]);
      setPlans(planRows);
      setExercises(exRows);
      if (exRows.length > 0) setSelectedExId((curr) => curr || exRows[0].id);
      setHistory(histRows);
      setPrs(prRows);
      setWeightUnit(prefs.weightUnit);
    } catch {
      Alert.alert('Storage unavailable', 'Workouts could not be loaded.');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh])
  );

  const createPlan = async () => {
    try {
      await createWorkoutPlan({ name: planName, description: planDesc, scheduleDays });
      setPlanName('');
      setPlanDesc('');
      setScheduleDays([]);
      await refresh();
    } catch (error) {
      Alert.alert('Could not create plan', error instanceof Error ? error.message : 'Try again.');
    }
  };

  const addExercise = async (planId: string) => {
    const selected = exercises.find((e) => e.id === selectedExId);
    if (!selected) {
      Alert.alert('Choose an exercise', 'Select an exercise from the list.');
      return;
    }
    try {
      await addExerciseToPlan({
        planId,
        exerciseId: selected.id,
        exerciseName: selected.name,
        targetSets: Number(targetSets),
        targetReps,
        restSeconds: Number(restSeconds),
      });
      setAddingToPlanId(null);
      await refresh();
    } catch (error) {
      Alert.alert('Could not add exercise', error instanceof Error ? error.message : 'Check your values.');
    }
  };

  const startFromPlan = async (plan: WorkoutPlan) => {
    try {
      const sessionId = await createWorkoutSession({ planId: plan.id, title: plan.name });
      router.push({ pathname: '/workouts/session', params: { sessionId, planId: plan.id } });
    } catch {
      Alert.alert('Could not start workout', 'Try again in a moment.');
    }
  };

  const startFreestyle = async () => {
    try {
      const sessionId = await createWorkoutSession({ title: 'Freestyle Workout' });
      router.push({ pathname: '/workouts/session', params: { sessionId } });
    } catch {
      Alert.alert('Could not start workout', 'Try again in a moment.');
    }
  };

  return (
    <PageScroll
      eyebrow="TRAINING"
      title="Workouts"
      subtitle="Build custom plans, log sets and reps, and track your progression over time."
    >
      <View style={styles.topActions}>
        <AppButton label="Start freestyle workout" onPress={() => void startFreestyle()} style={{ flex: 1 }} />
        <AppButton label="Exercises" variant="secondary" onPress={() => router.push('/exercises')} />
      </View>

      <View style={styles.tabs}>
        <Chip label={`Plans (${plans.length})`} selected={tab === 'plans'} onPress={() => setTab('plans')} />
        <Chip label={`History (${history.length})`} selected={tab === 'history'} onPress={() => setTab('history')} />
        <Chip label={`PRs (${prs.length})`} selected={tab === 'prs'} onPress={() => setTab('prs')} />
      </View>

      {tab === 'plans' ? (
        <>
          <AppCard style={{ marginTop: 12 }}>
            <Text style={[styles.cardTitle, { color: c.text }]}>Create workout plan</Text>
            <TextInput
              value={planName}
              onChangeText={setPlanName}
              placeholder="Plan name (e.g. Upper Body A)"
              placeholderTextColor={c.textMuted}
              style={[styles.input, { backgroundColor: c.bg, color: c.text }]}
            />
            <TextInput
              value={planDesc}
              onChangeText={setPlanDesc}
              placeholder="Focus or notes (optional)"
              placeholderTextColor={c.textMuted}
              style={[styles.input, { backgroundColor: c.bg, color: c.text }]}
            />
            <View style={styles.dayRow}>
              {DAY_LABELS.map((lbl, idx) => {
                const active = scheduleDays.includes(idx);
                return (
                  <Pressable
                    key={lbl}
                    onPress={() =>
                      setScheduleDays((curr) =>
                        active ? curr.filter((d) => d !== idx) : [...curr, idx].sort((a, b) => a - b)
                      )
                    }
                    style={[styles.dayPill, { backgroundColor: active ? c.accentSoft : c.bg }]}
                  >
                    <Text style={{ fontSize: 10, fontWeight: active ? '700' : '500', color: active ? c.accentText : c.textMuted }}>
                      {lbl}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <AppButton label="Create plan" onPress={() => void createPlan()} style={{ marginTop: 10 }} />
          </AppCard>

          <SectionHeader title="Your plans" />
          {plans.length ? (
            plans.map((plan) => (
              <AppCard key={plan.id} style={{ marginBottom: 10 }}>
                <View style={styles.rowBetween}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.planTitle, { color: c.text }]}>{plan.name}</Text>
                    <Text style={[styles.planMeta, { color: c.textMuted }]}>
                      {plan.exercises.length} exercises
                      {plan.scheduleDays.length ? ` · ${plan.scheduleDays.map((d) => DAY_LABELS[d]).join(', ')}` : ''}
                    </Text>
                  </View>
                  <Pressable
                    accessibilityLabel={`Delete ${plan.name}`}
                    onPress={() =>
                      Alert.alert('Delete workout plan?', `Remove “${plan.name}”? Completed workout history will be kept.`, [
                        { text: 'Cancel', style: 'cancel' },
                        {
                          text: 'Delete',
                          style: 'destructive',
                          onPress: async () => {
                            await deleteWorkoutPlan(plan.id);
                            await refresh();
                          },
                        },
                      ])
                    }
                  >
                    <Text style={{ color: c.textMuted, fontSize: 20, paddingHorizontal: 6 }}>×</Text>
                  </Pressable>
                </View>

                {plan.description ? <Text style={[styles.planDesc, { color: c.textSecondary }]}>{plan.description}</Text> : null}

                {plan.exercises.map((item) => (
                  <View key={item.id} style={[styles.exRow, { borderTopColor: c.border }]}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.exName, { color: c.text }]}>{item.exerciseName}</Text>
                      <Text style={[styles.exMeta, { color: c.textMuted }]}>
                        {item.targetSets} sets × {item.targetReps} · {item.restSeconds}s rest
                      </Text>
                    </View>
                    <Pressable onPress={async () => { await removeExerciseFromPlan(item.id); await refresh(); }}>
                      <Text style={{ color: c.textMuted, fontSize: 17, paddingHorizontal: 6 }}>×</Text>
                    </Pressable>
                  </View>
                ))}

                {addingToPlanId === plan.id ? (
                  <View style={[styles.addExBox, { backgroundColor: c.bg, borderColor: c.border }]}>
                    <Text style={[styles.smallLabel, { color: c.textSecondary }]}>Pick exercise</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingVertical: 6 }}>
                      {exercises.map((ex) => (
                        <Chip key={ex.id} label={ex.name} selected={selectedExId === ex.id} onPress={() => setSelectedExId(ex.id)} />
                      ))}
                    </ScrollView>
                    <View style={styles.numRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.smallLabel, { color: c.textMuted }]}>Sets</Text>
                        <TextInput value={targetSets} onChangeText={setTargetSets} keyboardType="number-pad" style={[styles.input, { backgroundColor: c.surface, color: c.text }]} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.smallLabel, { color: c.textMuted }]}>Reps</Text>
                        <TextInput value={targetReps} onChangeText={setTargetReps} placeholder="8-12" style={[styles.input, { backgroundColor: c.surface, color: c.text }]} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.smallLabel, { color: c.textMuted }]}>Rest (s)</Text>
                        <TextInput value={restSeconds} onChangeText={setRestSeconds} keyboardType="number-pad" style={[styles.input, { backgroundColor: c.surface, color: c.text }]} />
                      </View>
                    </View>
                    <View style={[styles.rowBetween, { marginTop: 8, gap: 8 }]}>
                      <AppButton label="Add exercise" onPress={() => void addExercise(plan.id)} style={{ flex: 1 }} />
                      <AppButton label="Cancel" variant="secondary" onPress={() => setAddingToPlanId(null)} />
                    </View>
                  </View>
                ) : null}

                <View style={[styles.rowBetween, { marginTop: 12, gap: 8 }]}>
                  <AppButton label="Start workout" onPress={() => void startFromPlan(plan)} style={{ flex: 1 }} />
                  <AppButton
                    label="+ Exercise"
                    variant="secondary"
                    onPress={() => setAddingToPlanId(addingToPlanId === plan.id ? null : plan.id)}
                  />
                </View>
              </AppCard>
            ))
          ) : (
            <EmptyState
              title="No workout plans yet"
              description="Create a plan above or start a freestyle workout right away."
            />
          )}
        </>
      ) : null}

      {tab === 'history' ? (
        <View style={{ marginTop: 12 }}>
          {history.length ? (
            history.map((session) => (
              <AppCard key={session.id} style={{ marginBottom: 9 }}>
                <View style={styles.rowBetween}>
                  <Pressable
                    style={{ flex: 1 }}
                    onPress={() => router.push({ pathname: '/workouts/session', params: { sessionId: session.id } })}
                  >
                    <Text style={[styles.planTitle, { color: c.text }]}>{session.title}</Text>
                    <Text style={[styles.planMeta, { color: c.textMuted }]}>
                      {new Date(session.startedAt).toLocaleDateString()} · {session.completed ? `${session.durationMinutes} min` : 'In progress'} · {session.totalSets} sets · {formatWeight(session.totalVolumeKg, weightUnit)} volume
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() =>
                      Alert.alert('Delete session?', 'Remove this workout session and its logged sets?', [
                        { text: 'Cancel', style: 'cancel' },
                        {
                          text: 'Delete',
                          style: 'destructive',
                          onPress: async () => {
                            await deleteWorkoutSession(session.id);
                            await refresh();
                          },
                        },
                      ])
                    }
                  >
                    <Text style={{ color: c.textMuted, fontSize: 20, paddingHorizontal: 6 }}>×</Text>
                  </Pressable>
                </View>
              </AppCard>
            ))
          ) : (
            <EmptyState
              title="No workouts recorded yet"
              description="Start a workout from a plan or freestyle to build your training history."
            />
          )}
        </View>
      ) : null}

      {tab === 'prs' ? (
        <View style={{ marginTop: 12 }}>
          {prs.length ? (
            prs.map((record) => (
              <AppCard key={record.exerciseName} style={{ marginBottom: 8 }}>
                <Text style={[styles.planTitle, { color: c.text }]}>{record.exerciseName}</Text>
                <Text style={[styles.planMeta, { color: c.accentText, marginTop: 4 }]}>
                  Best weight: {formatWeight(record.maxWeightKg, weightUnit)} · Most reps: {record.bestSetReps} · Top set volume: {formatWeight(record.bestVolumeKg, weightUnit)}
                </Text>
              </AppCard>
            ))
          ) : (
            <EmptyState
              title="No personal records yet"
              description="Log weighted or bodyweight sets inside a workout session to track your personal bests."
            />
          )}
        </View>
      ) : null}
    </PageScroll>
  );
}

const styles = StyleSheet.create({
  topActions: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  tabs: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  cardTitle: { fontSize: 14, fontWeight: '700', marginBottom: 8 },
  input: { borderRadius: 9, paddingHorizontal: 10, paddingVertical: 9, fontSize: 12, marginTop: 6 },
  dayRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginTop: 10 },
  dayPill: { paddingHorizontal: 9, paddingVertical: 6, borderRadius: 7 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  planTitle: { fontSize: 15, fontWeight: '700' },
  planMeta: { fontSize: 11, marginTop: 2 },
  planDesc: { fontSize: 12, marginTop: 6 },
  exRow: { flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, paddingTop: 8, marginTop: 8 },
  exName: { fontSize: 13, fontWeight: '600' },
  exMeta: { fontSize: 11, marginTop: 2 },
  addExBox: { borderWidth: 1, borderRadius: 11, padding: 10, marginTop: 10 },
  smallLabel: { fontSize: 10, fontWeight: '600' },
  numRow: { flexDirection: 'row', gap: 6, marginTop: 6 },
});
