import { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import {
  createGoal,
  createMilestone,
  deleteGoal,
  deleteMilestone,
  Goal,
  GOAL_CATEGORIES,
  GoalCategory,
  listGoals,
  setGoalProgress,
  toggleMilestone,
} from '@/src/features/goals/goalRepository';
import { listTasks, Task } from '@/src/features/tasks/taskRepository';
import { useThemeColors } from '@/src/features/settings/appTheme';
import { AppButton, AppCard, Chip, EmptyState, PageScroll, ProgressBar, SectionHeader } from '@/src/components/common/AppUI';
import { addDays, formatShortDate, startOfLocalDay } from '@/src/utils/date';

export default function GoalsScreen() {
  const c = useThemeColors();
  const [tab, setTab] = useState<'goals' | 'weekly'>('goals');
  const [goals, setGoals] = useState<Goal[]>([]);
  const [weekTasks, setWeekTasks] = useState<Task[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<GoalCategory>('Productivity');
  const [target, setTarget] = useState('');
  const [unit, setUnit] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [progress, setProgress] = useState<Record<string, string>>({});
  const [milestoneDrafts, setMilestoneDrafts] = useState<Record<string, string>>({});

  const refresh = useCallback(async () => {
    const [result, openTasks] = await Promise.all([listGoals(), listTasks({ status: 'open' })]);
    setGoals(result);
    setProgress(Object.fromEntries(result.map((goal) => [goal.id, String(goal.current)])));
    const weekEnd = addDays(startOfLocalDay(new Date()), 7).getTime();
    setWeekTasks(
      openTasks.filter((t) => {
        if (!t.dueAt) return t.priority === 'urgent' || t.priority === 'high';
        return new Date(t.dueAt).getTime() <= weekEnd;
      })
    );
  }, []);

  useEffect(() => {
    void refresh().catch(() => Alert.alert('Storage unavailable', 'Goals could not be loaded.'));
  }, [refresh]);

  const save = async () => {
    try {
      await createGoal({
        title,
        description,
        category,
        target: Number(target),
        unit,
        ...(targetDate.trim() ? { targetDate: targetDate.trim() } : {}),
      });
      setTitle('');
      setDescription('');
      setTarget('');
      setUnit('');
      setTargetDate('');
      await refresh();
    } catch (error) {
      Alert.alert('Could not create goal', error instanceof Error ? error.message : 'Check the values and try again.');
    }
  };

  const update = async (goal: Goal) => {
    try {
      await setGoalProgress(goal, Number(progress[goal.id]));
      await refresh();
    } catch (error) {
      Alert.alert('Invalid progress', error instanceof Error ? error.message : 'Enter a number.');
    }
  };

  const addMilestone = async (goalId: string) => {
    try {
      await createMilestone(goalId, milestoneDrafts[goalId] ?? '');
      setMilestoneDrafts((current) => ({ ...current, [goalId]: '' }));
      await refresh();
    } catch (error) {
      Alert.alert('Could not add milestone', error instanceof Error ? error.message : 'Try again.');
    }
  };

  const activeGoals = goals.filter((goal) => !goal.completed);
  const completedGoals = goals.filter((goal) => goal.completed);

  return (
    <PageScroll
      eyebrow="PERSONAL PLANNING"
      title="Goals"
      subtitle="Set measurable targets, track milestones, and review your priorities for the coming week."
    >
      <View style={styles.tabs}>
        <Chip label={`Goals (${activeGoals.length} active)`} selected={tab === 'goals'} onPress={() => setTab('goals')} />
        <Chip label={`Weekly Plan (${weekTasks.length})`} selected={tab === 'weekly'} onPress={() => setTab('weekly')} />
      </View>

      {tab === 'goals' ? (
        <>
          <AppCard style={{ marginTop: 12 }}>
            <Text style={[styles.formTitle, { color: c.text }]}>Create a goal</Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="Goal title"
              placeholderTextColor={c.textMuted}
              style={[styles.input, { borderColor: c.border, color: c.text, backgroundColor: c.bg }]}
            />
            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder="Description (optional)"
              placeholderTextColor={c.textMuted}
              style={[styles.input, { borderColor: c.border, color: c.text, backgroundColor: c.bg }]}
            />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categories}>
              {GOAL_CATEGORIES.map((value) => (
                <Chip key={value} label={value} selected={category === value} onPress={() => setCategory(value)} />
              ))}
            </ScrollView>
            <View style={styles.row}>
              <TextInput
                value={target}
                onChangeText={setTarget}
                placeholder="Target value"
                placeholderTextColor={c.textMuted}
                keyboardType="decimal-pad"
                style={[styles.input, styles.half, { borderColor: c.border, color: c.text, backgroundColor: c.bg }]}
              />
              <TextInput
                value={unit}
                onChangeText={setUnit}
                placeholder="Unit (e.g. books)"
                placeholderTextColor={c.textMuted}
                style={[styles.input, styles.half, { borderColor: c.border, color: c.text, backgroundColor: c.bg }]}
              />
            </View>
            <TextInput
              value={targetDate}
              onChangeText={setTargetDate}
              placeholder="Target date · YYYY-MM-DD (optional)"
              placeholderTextColor={c.textMuted}
              style={[styles.input, { borderColor: c.border, color: c.text, backgroundColor: c.bg }]}
            />
            <AppButton label="Create goal" onPress={() => void save()} style={{ marginTop: 6 }} />
          </AppCard>

          <SectionHeader title={`Your goals · ${activeGoals.length} active, ${completedGoals.length} complete`} />
          {goals.length ? (
            goals.map((goal) => {
              const pct = Math.min(100, Math.max(0, (goal.current / goal.target) * 100));
              const doneMilestones = goal.milestones.filter((m) => m.completed).length;
              return (
                <AppCard key={goal.id} style={{ marginBottom: 10 }}>
                  <View style={styles.goalTop}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.goalTitle, { color: c.text }]}>{goal.title}</Text>
                      <Text style={[styles.goalMeta, { color: c.accentText }]}>
                        {goal.category}
                        {goal.targetDate ? ` · target ${formatShortDate(goal.targetDate)}` : ''}
                        {goal.completed ? ' · Complete ✓' : ''}
                      </Text>
                    </View>
                    <Pressable
                      accessibilityLabel={`Delete ${goal.title}`}
                      onPress={() =>
                        Alert.alert('Delete goal?', 'Its progress will be removed from this device.', [
                          { text: 'Cancel', style: 'cancel' },
                          {
                            text: 'Delete',
                            style: 'destructive',
                            onPress: async () => {
                              await deleteGoal(goal.id);
                              await refresh();
                            },
                          },
                        ])
                      }
                    >
                      <Text style={{ color: c.textMuted, fontSize: 21, paddingHorizontal: 6 }}>×</Text>
                    </Pressable>
                  </View>
                  {goal.description ? <Text style={[styles.description, { color: c.textSecondary }]}>{goal.description}</Text> : null}
                  <Text style={[styles.progressText, { color: c.textSecondary }]}>
                    {goal.current} / {goal.target}{goal.unit ? ` ${goal.unit}` : ''} · {Math.round(pct)}%
                  </Text>
                  <View style={{ marginTop: 6 }}>
                    <ProgressBar value={goal.current} max={goal.target} height={6} />
                  </View>
                  <View style={styles.progressRow}>
                    <TextInput
                      value={progress[goal.id] ?? '0'}
                      onChangeText={(value) => setProgress((previous) => ({ ...previous, [goal.id]: value }))}
                      keyboardType="decimal-pad"
                      style={[styles.progressInput, { backgroundColor: c.bg, color: c.text }]}
                    />
                    <AppButton label="Update progress" variant="secondary" onPress={() => void update(goal)} />
                  </View>

                  <View style={[styles.milestones, { borderTopColor: c.border }]}>
                    <Text style={[styles.milestoneTitle, { color: c.text }]}>
                      Milestones {goal.milestones.length ? `(${doneMilestones}/${goal.milestones.length})` : ''}
                    </Text>
                    {goal.milestones.map((milestone) => (
                      <View key={milestone.id} style={styles.milestoneRow}>
                        <Pressable
                          accessibilityRole="checkbox"
                          accessibilityState={{ checked: milestone.completed }}
                          onPress={async () => {
                            await toggleMilestone(milestone.id, milestone.completed);
                            await refresh();
                          }}
                          style={[
                            styles.milestoneCheck,
                            {
                              borderColor: milestone.completed ? c.accent : c.border,
                              backgroundColor: milestone.completed ? c.accent : 'transparent',
                            },
                          ]}
                        >
                          <Text style={styles.milestoneTick}>{milestone.completed ? '✓' : ''}</Text>
                        </Pressable>
                        <Text
                          style={[
                            styles.milestoneText,
                            { color: milestone.completed ? c.textMuted : c.textSecondary },
                            milestone.completed && { textDecorationLine: 'line-through' },
                          ]}
                        >
                          {milestone.title}
                        </Text>
                        <Pressable onPress={async () => { await deleteMilestone(milestone.id); await refresh(); }}>
                          <Text style={{ color: c.textMuted, fontSize: 18, paddingHorizontal: 5 }}>×</Text>
                        </Pressable>
                      </View>
                    ))}
                    <View style={styles.milestoneAddRow}>
                      <TextInput
                        value={milestoneDrafts[goal.id] ?? ''}
                        onChangeText={(value) => setMilestoneDrafts((current) => ({ ...current, [goal.id]: value }))}
                        placeholder="Add a milestone"
                        placeholderTextColor={c.textMuted}
                        style={[styles.input, { flex: 1, marginBottom: 0, borderColor: c.border, color: c.text, backgroundColor: c.bg }]}
                      />
                      <AppButton label="Add" variant="secondary" onPress={() => void addMilestone(goal.id)} />
                    </View>
                  </View>
                </AppCard>
              );
            })
          ) : (
            <EmptyState title="No goals yet" description="Create a goal above to start tracking your progress." />
          )}
        </>
      ) : (
        <>
          <SectionHeader
            title="Key tasks (next 7 days & high priority)"
            actionLabel="Tasks"
            onAction={() => router.push('/(tabs)/tasks')}
          />
          {weekTasks.length ? (
            weekTasks.map((task) => (
              <AppCard key={task.id} style={{ marginBottom: 8 }}>
                <View style={styles.goalTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.goalTitle, { color: c.text }]}>{task.title}</Text>
                    <Text style={[styles.goalMeta, { color: task.priority === 'urgent' ? c.danger : c.textMuted }]}>
                      {task.priority} · {task.projectName ?? task.category}
                      {task.dueAt ? ` · due ${formatShortDate(task.dueAt)}` : ''}
                    </Text>
                  </View>
                </View>
              </AppCard>
            ))
          ) : (
            <EmptyState
              title="No urgent or due tasks this week"
              description="Add deadlines or mark important tasks as high priority to include them in your weekly plan."
            />
          )}

          <SectionHeader title="Active goals to advance" />
          {activeGoals.length ? (
            activeGoals.map((goal) => (
              <AppCard key={goal.id} style={{ marginBottom: 8 }}>
                <View style={styles.goalTop}>
                  <Text style={[styles.goalTitle, { color: c.text, flex: 1 }]}>{goal.title}</Text>
                  <Text style={[styles.goalMeta, { color: c.accentText }]}>
                    {goal.current}/{goal.target}{goal.unit ? ` ${goal.unit}` : ''}
                  </Text>
                </View>
                <View style={{ marginTop: 7 }}>
                  <ProgressBar value={goal.current} max={goal.target} height={5} />
                </View>
              </AppCard>
            ))
          ) : (
            <EmptyState title="No active goals" description="Switch to the Goals tab to add a target for this week." />
          )}
        </>
      )}
    </PageScroll>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', gap: 7, flexWrap: 'wrap' },
  formTitle: { fontSize: 14, fontWeight: '700', marginBottom: 8 },
  input: { borderWidth: 1, borderRadius: 9, padding: 10, fontSize: 12, marginBottom: 7 },
  categories: { gap: 6, paddingVertical: 4, marginBottom: 6 },
  row: { flexDirection: 'row', gap: 7 },
  half: { flex: 1 },
  goalTop: { flexDirection: 'row', alignItems: 'center' },
  goalTitle: { fontWeight: '700', fontSize: 14 },
  goalMeta: { fontSize: 11, fontWeight: '600', marginTop: 2 },
  description: { fontSize: 12, marginTop: 7, lineHeight: 17 },
  progressText: { fontSize: 11, marginTop: 9 },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 9 },
  progressInput: { width: 84, borderRadius: 9, paddingHorizontal: 10, paddingVertical: 9, fontSize: 12 },
  milestones: { marginTop: 12, borderTopWidth: 1, paddingTop: 10 },
  milestoneTitle: { fontSize: 12, fontWeight: '700', marginBottom: 7 },
  milestoneRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 7 },
  milestoneCheck: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  milestoneTick: { color: 'white', fontSize: 11, fontWeight: '700' },
  milestoneText: { flex: 1, fontSize: 12 },
  milestoneAddRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
});
