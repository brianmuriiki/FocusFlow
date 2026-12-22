import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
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
  completeWorkoutSession,
  deleteWorkoutSet,
  Exercise,
  getWorkoutSession,
  listExercises,
  listWorkoutPlans,
  logWorkoutSet,
  WorkoutPlanExercise,
  WorkoutSession,
} from '@/src/features/fitness/workoutRepository';
import { getPreferences } from '@/src/features/settings/settingsRepository';
import { useThemeColors } from '@/src/features/settings/appTheme';
import { AppButton, AppCard, Chip, EmptyState, PageScroll, SectionHeader } from '@/src/components/common/AppUI';
import { formatWeight, unitToKg } from '@/src/utils/units';

export default function WorkoutSessionScreen() {
  const c = useThemeColors();
  const params = useLocalSearchParams<{ sessionId?: string; planId?: string }>();
  const sessionId = typeof params.sessionId === 'string' ? params.sessionId : '';
  const planId = typeof params.planId === 'string' ? params.planId : '';

  const [session, setSession] = useState<WorkoutSession | null>(null);
  const [planExercises, setPlanExercises] = useState<WorkoutPlanExercise[]>([]);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [unit, setUnit] = useState<'kg' | 'lb'>('kg');

  const [exerciseName, setExerciseName] = useState('');
  const [exerciseId, setExerciseId] = useState<string | null>(null);
  const [reps, setReps] = useState('10');
  const [weight, setWeight] = useState('0');
  const [restSeconds, setRestSeconds] = useState('60');
  const [setNotes, setSetNotes] = useState('');
  const [sessionNotes, setSessionNotes] = useState('');

  const refresh = useCallback(async () => {
    if (!sessionId) return;
    try {
      const [sess, exRows, prefs, plans] = await Promise.all([
        getWorkoutSession(sessionId),
        listExercises(),
        getPreferences(),
        planId ? listWorkoutPlans() : Promise.resolve([]),
      ]);
      setSession(sess);
      if (sess) setSessionNotes(sess.notes);
      setExercises(exRows);
      setUnit(prefs.weightUnit);
      if (planId) {
        const plan = plans.find((p) => p.id === planId);
        if (plan) {
          setPlanExercises(plan.exercises);
          if (plan.exercises.length > 0 && !exerciseName) {
            setExerciseName(plan.exercises[0].exerciseName);
            setExerciseId(plan.exercises[0].exerciseId);
            setRestSeconds(String(plan.exercises[0].restSeconds));
          }
        }
      } else if (exRows.length > 0 && !exerciseName) {
        setExerciseName(exRows[0].name);
        setExerciseId(exRows[0].id);
      }
    } catch {
      Alert.alert('Storage unavailable', 'Could not load workout session.');
    }
  }, [sessionId, planId, exerciseName]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const addSet = async () => {
    if (!sessionId) return;
    const numericWeight = Number(weight || 0);
    if (!Number.isFinite(numericWeight) || numericWeight < 0) {
      Alert.alert('Invalid weight', 'Enter zero or a positive number.');
      return;
    }
    try {
      await logWorkoutSet({
        sessionId,
        exerciseId,
        exerciseName,
        reps: Number(reps),
        weightKg: unitToKg(numericWeight, unit),
        restSeconds: Number(restSeconds || 60),
        notes: setNotes,
      });
      setSetNotes('');
      await refresh();
    } catch (error) {
      Alert.alert('Could not log set', error instanceof Error ? error.message : 'Check your values.');
    }
  };

  const finish = () => {
    if (!sessionId) return;
    Alert.alert('Complete workout?', 'This will save your workout and add it to your daily activity summary.', [
      { text: 'Keep going', style: 'cancel' },
      {
        text: 'Complete',
        onPress: async () => {
          try {
            await completeWorkoutSession(sessionId, sessionNotes);
            router.back();
          } catch (error) {
            Alert.alert('Could not complete', error instanceof Error ? error.message : 'Try again.');
          }
        },
      },
    ]);
  };

  if (!sessionId || !session) {
    return (
      <PageScroll eyebrow="WORKOUT" title="Workout Session">
        <EmptyState
          title="Session not found"
          description="Return to Workouts to start a new session."
          actionLabel="Open Workouts"
          onAction={() => router.replace('/workouts')}
        />
      </PageScroll>
    );
  }

  return (
    <PageScroll
      eyebrow={session.completed ? 'COMPLETED WORKOUT' : 'ACTIVE WORKOUT'}
      title={session.title}
      subtitle={`Started ${new Date(session.startedAt).toLocaleString()} · ${session.totalSets} sets · ${formatWeight(session.totalVolumeKg, unit)} volume`}
    >
      <AppCard>
        <Text style={[styles.cardTitle, { color: c.text }]}>Log a set</Text>
        {planExercises.length > 0 ? (
          <>
            <Text style={[styles.label, { color: c.textMuted }]}>Plan exercises</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingVertical: 6 }}>
              {planExercises.map((pe) => (
                <Chip
                  key={pe.id}
                  label={`${pe.exerciseName} (${pe.targetSets}×${pe.targetReps})`}
                  selected={exerciseName === pe.exerciseName}
                  onPress={() => {
                    setExerciseName(pe.exerciseName);
                    setExerciseId(pe.exerciseId);
                    setRestSeconds(String(pe.restSeconds));
                  }}
                />
              ))}
            </ScrollView>
          </>
        ) : (
          <>
            <Text style={[styles.label, { color: c.textMuted }]}>Quick pick from library</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingVertical: 6 }}>
              {exercises.slice(0, 14).map((ex) => (
                <Chip
                  key={ex.id}
                  label={ex.name}
                  selected={exerciseName === ex.name}
                  onPress={() => {
                    setExerciseName(ex.name);
                    setExerciseId(ex.id);
                  }}
                />
              ))}
            </ScrollView>
          </>
        )}

        <TextInput
          value={exerciseName}
          onChangeText={(v) => {
            setExerciseName(v);
            setExerciseId(null);
          }}
          placeholder="Exercise name"
          placeholderTextColor={c.textMuted}
          style={[styles.input, { backgroundColor: c.bg, color: c.text }]}
        />

        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { color: c.textMuted }]}>Reps</Text>
            <TextInput
              value={reps}
              onChangeText={setReps}
              keyboardType="number-pad"
              style={[styles.input, { backgroundColor: c.bg, color: c.text }]}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { color: c.textMuted }]}>Weight ({unit})</Text>
            <TextInput
              value={weight}
              onChangeText={setWeight}
              keyboardType="decimal-pad"
              style={[styles.input, { backgroundColor: c.bg, color: c.text }]}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { color: c.textMuted }]}>Rest (s)</Text>
            <TextInput
              value={restSeconds}
              onChangeText={setRestSeconds}
              keyboardType="number-pad"
              style={[styles.input, { backgroundColor: c.bg, color: c.text }]}
            />
          </View>
        </View>

        <TextInput
          value={setNotes}
          onChangeText={setSetNotes}
          placeholder="Set notes (optional)"
          placeholderTextColor={c.textMuted}
          style={[styles.input, { backgroundColor: c.bg, color: c.text, marginTop: 8 }]}
        />

        <AppButton label="+ Log set" onPress={() => void addSet()} style={{ marginTop: 10 }} />
      </AppCard>

      <SectionHeader title={`Logged sets (${session.sets.length})`} />
      {session.sets.length ? (
        session.sets.map((s) => (
          <View key={s.id} style={[styles.setCard, { backgroundColor: c.surface, borderColor: c.border }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.setTitle, { color: c.text }]}>
                {s.exerciseName} · Set {s.setNumber}
              </Text>
              <Text style={[styles.setMeta, { color: c.textMuted }]}>
                {s.reps} reps × {formatWeight(s.weightKg, unit)} · {s.restSeconds}s rest
                {s.notes ? ` · ${s.notes}` : ''}
              </Text>
            </View>
            <Pressable
              accessibilityLabel="Delete set"
              onPress={async () => {
                await deleteWorkoutSet(s.id);
                await refresh();
              }}
            >
              <Text style={{ color: c.textMuted, fontSize: 20, paddingHorizontal: 6 }}>×</Text>
            </Pressable>
          </View>
        ))
      ) : (
        <EmptyState title="No sets logged yet" description="Use the form above to record your first set." />
      )}

      {!session.completed ? (
        <AppCard style={{ marginTop: 16 }}>
          <Text style={[styles.label, { color: c.textMuted }]}>Session notes (optional)</Text>
          <TextInput
            value={sessionNotes}
            onChangeText={setSessionNotes}
            placeholder="How did the session feel?"
            placeholderTextColor={c.textMuted}
            multiline
            style={[styles.input, { minHeight: 60, textAlignVertical: 'top', backgroundColor: c.bg, color: c.text }]}
          />
          <AppButton label="Finish & save workout" onPress={finish} style={{ marginTop: 10 }} />
        </AppCard>
      ) : null}
    </PageScroll>
  );
}

const styles = StyleSheet.create({
  cardTitle: { fontSize: 14, fontWeight: '700', marginBottom: 6 },
  label: { fontSize: 10, fontWeight: '600', marginTop: 6 },
  input: { borderRadius: 9, paddingHorizontal: 10, paddingVertical: 9, fontSize: 12, marginTop: 4 },
  row: { flexDirection: 'row', gap: 8, marginTop: 6 },
  setCard: { borderRadius: 12, borderWidth: 1, padding: 12, marginBottom: 7, flexDirection: 'row', alignItems: 'center' },
  setTitle: { fontSize: 13, fontWeight: '600' },
  setMeta: { fontSize: 11, marginTop: 2 },
});
