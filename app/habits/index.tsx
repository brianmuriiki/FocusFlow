import { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import {
  createHabit,
  getHabitHistory,
  HABIT_DAY_LABELS,
  Habit,
  HabitHistory,
  isHabitScheduled,
  listHabits,
  removeHabit,
  toggleHabit,
  updateHabit,
} from '@/src/features/habits/habitRepository';
import { useThemeColors } from '@/src/features/settings/appTheme';
import { AppButton, AppCard, EmptyState, PageScroll, ProgressBar, SectionHeader } from '@/src/components/common/AppUI';

export default function HabitsScreen() {
  const c = useThemeColors();
  const [habits, setHabits] = useState<Habit[]>([]);
  const [history, setHistory] = useState<HabitHistory[]>([]);
  const [title, setTitle] = useState('');
  const [scheduleDays, setScheduleDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  const [editingId, setEditingId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const [nextHabits, nextHistory] = await Promise.all([listHabits(), getHabitHistory(14)]);
      setHabits(nextHabits);
      setHistory(nextHistory);
    } catch {
      Alert.alert('Storage unavailable', 'Habits could not be loaded from this device.');
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const save = async () => {
    try {
      if (editingId) {
        await updateHabit(editingId, title, scheduleDays);
        setEditingId(null);
      } else {
        await createHabit(title, scheduleDays);
      }
      setTitle('');
      setScheduleDays([0, 1, 2, 3, 4, 5, 6]);
      await refresh();
    } catch (error) {
      Alert.alert('Could not save habit', error instanceof Error ? error.message : 'Try again.');
    }
  };

  const today = new Date();
  const dueToday = habits.filter((habit) => isHabitScheduled(habit.scheduleDays, today));
  const doneToday = dueToday.filter((habit) => habit.doneToday).length;

  const totalScheduled14 = history.reduce((s, d) => s + d.totalCount, 0);
  const totalDone14 = history.reduce((s, d) => s + d.completedCount, 0);
  const rate14 = totalScheduled14 > 0 ? Math.round((totalDone14 / totalScheduled14) * 100) : null;

  return (
    <PageScroll
      eyebrow="BUILD A ROUTINE"
      title="Habits"
      subtitle="Choose which weekdays each habit runs. Streaks handle off-days and unfinished today cleanly."
    >
      <AppCard>
        <View style={styles.form}>
          <TextInput
            value={title}
            onChangeText={setTitle}
            onSubmitEditing={() => void save()}
            returnKeyType="done"
            placeholder="e.g. Read for 15 minutes"
            placeholderTextColor={c.textMuted}
            style={[styles.input, { color: c.text, backgroundColor: c.bg }]}
          />
          <AppButton label={editingId ? 'Save' : 'Add'} onPress={() => void save()} />
        </View>
        <View style={styles.days}>
          {HABIT_DAY_LABELS.map((label, index) => {
            const active = scheduleDays.includes(index);
            return (
              <Pressable
                key={label}
                onPress={() =>
                  setScheduleDays((current) =>
                    active ? current.filter((d) => d !== index) : [...current, index].sort((a, b) => a - b)
                  )
                }
                style={[
                  styles.dayPill,
                  {
                    backgroundColor: active ? c.accentSoft : c.bg,
                    borderColor: active ? c.accentSoft : c.border,
                  },
                ]}
              >
                <Text style={{ color: active ? c.accentText : c.textMuted, fontSize: 11, fontWeight: active ? '700' : '500' }}>
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
        {editingId ? (
          <Pressable
            onPress={() => {
              setEditingId(null);
              setScheduleDays([0, 1, 2, 3, 4, 5, 6]);
              setTitle('');
            }}
            style={{ marginTop: 8 }}
          >
            <Text style={{ color: c.textMuted, fontSize: 11 }}>Cancel editing</Text>
          </Pressable>
        ) : null}
      </AppCard>

      <SectionHeader title={`Today · ${doneToday}/${dueToday.length} complete`} />
      {dueToday.length > 0 ? (
        <View style={{ marginBottom: 10 }}>
          <ProgressBar value={doneToday} max={dueToday.length} />
        </View>
      ) : null}

      {habits.length ? (
        habits.map((item) => {
          const scheduledToday = isHabitScheduled(item.scheduleDays, today);
          return (
            <View key={item.id} style={[styles.row, { backgroundColor: c.surface, borderColor: c.border }]}>
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: item.doneToday }}
                disabled={!scheduledToday}
                onPress={async () => {
                  try {
                    await toggleHabit(item);
                    await refresh();
                  } catch (error) {
                    Alert.alert('Could not update habit', error instanceof Error ? error.message : 'Try again.');
                  }
                }}
                style={[
                  styles.check,
                  {
                    borderColor: item.doneToday ? c.accent : c.border,
                    backgroundColor: item.doneToday ? c.accent : 'transparent',
                    opacity: scheduledToday ? 1 : 0.35,
                  },
                ]}
              >
                <Text style={styles.tick}>{item.doneToday ? '✓' : ''}</Text>
              </Pressable>
              <View style={styles.habit}>
                <Text style={[styles.habitTitle, { color: c.text }]}>{item.title}</Text>
                <Text style={[styles.streak, { color: c.textMuted }]}>
                  {item.streak ? `${item.streak} day streak` : 'Start your streak'}
                  {item.longestStreak > item.streak ? ` · best ${item.longestStreak}` : ''}
                  {` · ${item.scheduleDays.length === 7 ? 'Every day' : item.scheduleDays.map((d) => HABIT_DAY_LABELS[d]).join(' ')}`}
                  {!scheduledToday ? ' · off today' : ''}
                </Text>
              </View>
              <Pressable
                accessibilityLabel={`Edit ${item.title}`}
                onPress={() => {
                  setEditingId(item.id);
                  setTitle(item.title);
                  setScheduleDays(item.scheduleDays);
                }}
                style={styles.edit}
              >
                <Text style={{ color: c.accentText, fontSize: 11, fontWeight: '700' }}>Edit</Text>
              </Pressable>
              <Pressable
                accessibilityLabel={`Delete ${item.title}`}
                onPress={() =>
                  Alert.alert('Delete habit?', 'Its check-in history will also be removed from this device.', [
                    { text: 'Cancel', style: 'cancel' },
                    {
                      text: 'Delete',
                      style: 'destructive',
                      onPress: async () => {
                        await removeHabit(item.id);
                        await refresh();
                      },
                    },
                  ])
                }
              >
                <Text style={{ color: c.textMuted, fontSize: 21, paddingHorizontal: 5 }}>×</Text>
              </Pressable>
            </View>
          );
        })
      ) : (
        <EmptyState title="Your routine starts here" description="Add a habit above to create your first check-in." />
      )}

      <SectionHeader title={`Last 14 days${rate14 !== null ? ` · ${rate14}%` : ''}`} />
      <AppCard>
        {history.map((day) => {
          const pct = day.totalCount ? Math.round((day.completedCount / day.totalCount) * 100) : 0;
          const label = new Date(`${day.localDate}T12:00:00`).toLocaleDateString([], { weekday: 'short', day: 'numeric' });
          return (
            <View key={day.localDate} style={styles.historyRow}>
              <Text style={[styles.historyDay, { color: c.textMuted }]}>{label}</Text>
              <View style={{ flex: 1 }}>
                <ProgressBar value={pct} max={100} height={7} />
              </View>
              <Text style={[styles.historyMeta, { color: c.textSecondary }]}>
                {day.totalCount ? `${day.completedCount}/${day.totalCount}` : '—'}
              </Text>
            </View>
          );
        })}
        <Text style={[styles.foot, { color: c.textMuted }]}>A “—” means no habits were scheduled that day.</Text>
      </AppCard>
    </PageScroll>
  );
}

const styles = StyleSheet.create({
  form: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: { flex: 1, paddingHorizontal: 11, paddingVertical: 10, borderRadius: 10, fontSize: 13 },
  days: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  dayPill: { paddingHorizontal: 9, paddingVertical: 6, borderRadius: 8, borderWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 14, borderWidth: 1, marginBottom: 8 },
  check: { width: 24, height: 24, borderRadius: 8, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  tick: { color: 'white', fontWeight: '700', fontSize: 13 },
  habit: { flex: 1, marginLeft: 10 },
  habitTitle: { fontSize: 13, fontWeight: '600' },
  streak: { fontSize: 11, marginTop: 3 },
  edit: { paddingHorizontal: 8, paddingVertical: 6 },
  historyRow: { flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 7 },
  historyDay: { width: 52, fontSize: 11 },
  historyMeta: { width: 34, textAlign: 'right', fontSize: 11 },
  foot: { fontSize: 10, marginTop: 6 },
});
