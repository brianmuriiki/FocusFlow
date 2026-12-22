import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, AppState, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import {
  finishTimer,
  FocusRecord,
  FocusTaskOption,
  FocusTotals,
  getFocusTotals,
  listFocusTasks,
  pauseTimer,
  readFocusHistory,
  readTimer,
  SessionType,
  startTimer,
  TimerState,
} from '@/src/features/focus/focusRepository';
import { remainingMilliseconds } from '@/src/features/focus/timerMath';
import { FocusDurations, getFocusDurations, saveFocusDurations } from '@/src/features/settings/settingsRepository';
import { useThemeColors } from '@/src/features/settings/appTheme';
import { AppButton, AppCard, Chip, EmptyState, PageScroll, ProgressBar, SectionHeader, StatTile } from '@/src/components/common/AppUI';
import { formatDuration } from '@/src/utils/units';

const defaults: FocusDurations = { focus: 25, shortBreak: 5, longBreak: 15, sessionsBeforeLongBreak: 4 };
const blank: TimerState = {
  status: 'idle',
  startedAtMs: null,
  remainingMs: 25 * 60 * 1000,
  durationMs: 25 * 60 * 1000,
  sessionId: '',
  sessionStartedAt: '',
  sessionType: 'focus',
  taskId: null,
  taskTitle: '',
};
const types: SessionType[] = ['focus', 'short_break', 'long_break'];
const labels: Record<SessionType, string> = {
  focus: 'Focus',
  short_break: 'Short break',
  long_break: 'Long break',
};
const minutesFor = (type: SessionType, durations: FocusDurations) =>
  type === 'focus' ? durations.focus : type === 'short_break' ? durations.shortBreak : durations.longBreak;
const getRemaining = (timer: TimerState, now: number) =>
  remainingMilliseconds(timer.status, timer.remainingMs, timer.startedAtMs, now);
const clock = (ms: number) => {
  const seconds = Math.ceil(ms / 1000);
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
};

export default function FocusScreen() {
  const c = useThemeColors();
  const [timer, setTimer] = useState<TimerState>(blank);
  const [selectedType, setSelectedType] = useState<SessionType>('focus');
  const [remaining, setRemaining] = useState(blank.remainingMs);
  const [history, setHistory] = useState<FocusRecord[]>([]);
  const [totals, setTotals] = useState<FocusTotals | null>(null);
  const [durations, setDurations] = useState(defaults);
  const [durationInputs, setDurationInputs] = useState({
    focus: '25',
    shortBreak: '5',
    longBreak: '15',
    sessionsBeforeLongBreak: '4',
  });
  const [ready, setReady] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const finishing = useRef(false);
  const [tasks, setTasks] = useState<FocusTaskOption[]>([]);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

  const refreshStats = useCallback(async () => {
    const [hist, sum] = await Promise.all([readFocusHistory(), getFocusTotals()]);
    setHistory(hist);
    setTotals(sum);
  }, []);

  useEffect(() => {
    void Promise.all([readTimer(), refreshStats(), getFocusDurations(), listFocusTasks()])
      .then(([value, , savedDurations, openTasks]) => {
        setTimer(value);
        setSelectedType(value.sessionType);
        setRemaining(getRemaining(value, Date.now()));
        setSelectedTaskId(value.taskId);
        setDurations(savedDurations);
        setDurationInputs({
          focus: String(savedDurations.focus),
          shortBreak: String(savedDurations.shortBreak),
          longBreak: String(savedDurations.longBreak),
          sessionsBeforeLongBreak: String(savedDurations.sessionsBeforeLongBreak ?? 4),
        });
        setTasks(openTasks);
        setReady(true);
      })
      .catch(() => Alert.alert('Storage unavailable', 'Focus timer could not open its local database.'));
  }, [refreshStats]);

  const complete = useCallback(
    async (state: TimerState) => {
      if (finishing.current) return;
      finishing.current = true;
      try {
        await finishTimer({ ...state, status: 'running', remainingMs: 0 }, true);
        const saved = await getFocusDurations();
        const updatedTotals = await getFocusTotals();
        const nextType: SessionType =
          state.sessionType === 'focus'
            ? updatedTotals.todayCompletedSessions > 0 &&
              updatedTotals.todayCompletedSessions % (saved.sessionsBeforeLongBreak || 4) === 0
              ? 'long_break'
              : 'short_break'
            : 'focus';
        const nextDuration = minutesFor(nextType, saved) * 60 * 1000;
        setTimer({ ...blank, durationMs: nextDuration, remainingMs: nextDuration, sessionType: nextType });
        setSelectedType(nextType);
        setRemaining(nextDuration);
        await refreshStats();
        setTasks(await listFocusTasks());
        Alert.alert(
          `${labels[state.sessionType]} complete`,
          state.sessionType === 'focus'
            ? `${state.taskTitle ? `Finished focus for “${state.taskTitle}”. ` : ''}Suggested next: ${labels[nextType].toLowerCase()}.`
            : 'Break complete. Return when you are ready.'
        );
      } catch {
        Alert.alert('Could not save session', 'Your session could not be written to local storage.');
      } finally {
        finishing.current = false;
      }
    },
    [refreshStats]
  );

  useEffect(() => {
    if (!ready || timer.status !== 'running') return;
    const tick = () => {
      const value = getRemaining(timer, Date.now());
      setRemaining(value);
      if (value <= 0) void complete(timer);
    };
    tick();
    const interval = setInterval(tick, 500);
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active') tick();
    });
    return () => {
      clearInterval(interval);
      listener.remove();
    };
  }, [timer, ready, complete]);

  const begin = async () => {
    try {
      const task = selectedType === 'focus' ? tasks.find((item) => item.id === selectedTaskId) ?? null : null;
      await startTimer(
        timer,
        selectedType,
        minutesFor(selectedType, durations) * 60 * 1000,
        task ? { id: task.id, title: task.title } : null
      );
      const next = await readTimer();
      setTimer(next);
      setSelectedType(next.sessionType);
      setRemaining(next.remainingMs);
    } catch {
      Alert.alert('Could not start timer', 'Try again in a moment.');
    }
  };

  const pause = async () => {
    const latest = { ...timer, remainingMs: getRemaining(timer, Date.now()) };
    await pauseTimer(timer);
    const next = { ...latest, status: 'paused' as const, startedAtMs: null };
    setTimer(next);
    setRemaining(next.remainingMs);
  };

  const skipBreak = async () => {
    await finishTimer(timer, false, false);
    const saved = await getFocusDurations();
    const nextMs = saved.focus * 60 * 1000;
    setTimer({ ...blank, durationMs: nextMs, remainingMs: nextMs, sessionType: 'focus' });
    setSelectedType('focus');
    setRemaining(nextMs);
  };

  const end = () =>
    Alert.alert('End this session?', 'Elapsed time will be saved as an incomplete session.', [
      { text: 'Keep going', style: 'cancel' },
      {
        text: 'End session',
        style: 'destructive',
        onPress: async () => {
          const latest = { ...timer, remainingMs: getRemaining(timer, Date.now()) };
          await finishTimer(latest, false);
          const saved = await getFocusDurations();
          setTimer({ ...blank, durationMs: saved.focus * 60000, remainingMs: saved.focus * 60000 });
          setSelectedType('focus');
          setRemaining(saved.focus * 60 * 1000);
          setSelectedTaskId(null);
          await refreshStats();
          setTasks(await listFocusTasks());
        },
      },
    ]);

  const saveDurations = async () => {
    try {
      const next: FocusDurations = {
        focus: Number(durationInputs.focus),
        shortBreak: Number(durationInputs.shortBreak),
        longBreak: Number(durationInputs.longBreak),
        sessionsBeforeLongBreak: Number(durationInputs.sessionsBeforeLongBreak),
      };
      await saveFocusDurations(next);
      setDurations(next);
      if (timer.status === 'idle') {
        const ms = minutesFor(selectedType, next) * 60 * 1000;
        setRemaining(ms);
        setTimer((curr) => ({ ...curr, durationMs: ms, remainingMs: ms }));
      }
      setShowSettings(false);
      Alert.alert('Saved', 'Timer settings apply to the next session.');
    } catch (error) {
      Alert.alert('Invalid durations', error instanceof Error ? error.message : 'Check the values and try again.');
    }
  };

  const activeType = timer.status === 'idle' ? selectedType : timer.sessionType;
  const activeDurationMs = timer.status === 'idle' ? minutesFor(selectedType, durations) * 60 * 1000 : timer.durationMs;
  const elapsedMs = Math.max(0, activeDurationMs - remaining);

  return (
    <PageScroll
      eyebrow="FOCUS TIMER"
      title="One thing at a time."
      subtitle={`${minutesFor(activeType, durations)} min ${labels[activeType].toLowerCase()} · recovers accurately if the app goes to background.`}
    >
      <View style={styles.modes}>
        {types.map((type) => (
          <Pressable
            key={type}
            disabled={timer.status !== 'idle'}
            onPress={() => {
              const ms = minutesFor(type, durations) * 60 * 1000;
              setSelectedType(type);
              setRemaining(ms);
            }}
            style={[
              styles.mode,
              {
                backgroundColor: activeType === type ? c.accentSoft : c.surface,
                borderColor: activeType === type ? c.accentSoft : c.border,
                opacity: timer.status !== 'idle' && activeType !== type ? 0.5 : 1,
              },
            ]}
          >
            <Text style={{ color: activeType === type ? c.accentText : c.textMuted, fontSize: 12, fontWeight: activeType === type ? '700' : '500' }}>
              {labels[type]}
            </Text>
          </Pressable>
        ))}
      </View>

      <AppCard style={styles.timerCard}>
        <View style={[styles.ring, { borderColor: activeType === 'focus' ? c.accentSoft : c.infoSoft }]}>
          <Text style={[styles.time, { color: c.text }]}>{clock(remaining)}</Text>
          <Text style={[styles.ringLabel, { color: c.textMuted }]}>{labels[activeType]}</Text>
        </View>
        <Text style={[styles.caption, { color: c.textSecondary }]}>
          {timer.status === 'running'
            ? `${labels[timer.sessionType]} in progress`
            : timer.status === 'paused'
            ? 'Paused'
            : 'Ready when you are'}
        </Text>
        {activeType === 'focus' && (timer.taskTitle || selectedTaskId) ? (
          <Text style={[styles.linked, { color: c.accentText }]}>
            Task: {timer.taskTitle || tasks.find((item) => item.id === selectedTaskId)?.title || 'Selected task'}
          </Text>
        ) : null}
        <View style={{ width: '100%', marginTop: 14 }}>
          <ProgressBar
            value={elapsedMs}
            max={activeDurationMs}
            height={6}
            color={activeType === 'focus' ? c.accent : c.info}
          />
        </View>
        <View style={styles.controls}>
          {timer.status === 'running' ? (
            <>
              <AppButton label="Pause" onPress={() => void pause()} style={{ minWidth: 120 }} />
              {timer.sessionType !== 'focus' ? (
                <AppButton label="Skip break" variant="secondary" onPress={() => void skipBreak()} />
              ) : (
                <AppButton label="End" variant="danger" onPress={end} />
              )}
            </>
          ) : (
            <>
              <AppButton
                disabled={!ready}
                label={
                  timer.status === 'paused'
                    ? `Resume ${labels[timer.sessionType].toLowerCase()}`
                    : `Start ${labels[selectedType].toLowerCase()}`
                }
                onPress={() => void begin()}
                style={{ minWidth: 165 }}
              />
              {timer.status === 'paused' ? (
                <AppButton
                  label={timer.sessionType !== 'focus' ? 'Skip break' : 'End'}
                  variant={timer.sessionType !== 'focus' ? 'secondary' : 'danger'}
                  onPress={timer.sessionType !== 'focus' ? () => void skipBreak() : end}
                />
              ) : null}
            </>
          )}
        </View>
      </AppCard>

      {timer.status === 'idle' && selectedType === 'focus' ? (
        <AppCard style={{ marginTop: 11 }}>
          <Text style={[styles.cardTitle, { color: c.text }]}>Link a task (optional)</Text>
          {tasks.length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.taskRow}>
              <Chip label="No task" selected={selectedTaskId === null} onPress={() => setSelectedTaskId(null)} />
              {tasks.map((task) => (
                <Chip
                  key={task.id}
                  label={task.title}
                  selected={selectedTaskId === task.id}
                  onPress={() => setSelectedTaskId(task.id)}
                />
              ))}
            </ScrollView>
          ) : (
            <Text style={[styles.hint, { color: c.textMuted }]}>Open tasks will appear here so you can focus on one.</Text>
          )}
        </AppCard>
      ) : null}

      <SectionHeader
        title="Focus summary"
        actionLabel={showSettings ? 'Close settings' : 'Customize timer'}
        onAction={() => setShowSettings((v) => !v)}
      />
      <View style={styles.statsGrid}>
        <StatTile
          value={totals ? formatDuration(totals.todayMinutes) : '—'}
          label="Today"
          sublabel={totals ? `${totals.todayCompletedSessions} completed` : undefined}
        />
        <StatTile value={totals ? formatDuration(totals.weekMinutes) : '—'} label="Last 7 days" />
        <StatTile value={totals ? formatDuration(totals.monthMinutes) : '—'} label="Last 30 days" />
        <StatTile value={totals ? formatDuration(totals.allTimeMinutes) : '—'} label="All time" />
      </View>

      {showSettings ? (
        <AppCard style={{ marginTop: 12 }}>
          <Text style={[styles.cardTitle, { color: c.text }]}>Pomodoro preferences</Text>
          <View style={styles.durationRow}>
            <DurationInput
              label="Focus (m)"
              value={durationInputs.focus}
              onChange={(value) => setDurationInputs((old) => ({ ...old, focus: value }))}
            />
            <DurationInput
              label="Short break"
              value={durationInputs.shortBreak}
              onChange={(value) => setDurationInputs((old) => ({ ...old, shortBreak: value }))}
            />
            <DurationInput
              label="Long break"
              value={durationInputs.longBreak}
              onChange={(value) => setDurationInputs((old) => ({ ...old, longBreak: value }))}
            />
          </View>
          <View style={{ marginTop: 8 }}>
            <DurationInput
              label="Focus sessions before long break (1–12)"
              value={durationInputs.sessionsBeforeLongBreak}
              onChange={(value) => setDurationInputs((old) => ({ ...old, sessionsBeforeLongBreak: value }))}
            />
          </View>
          <AppButton label="Save preferences" onPress={() => void saveDurations()} style={{ marginTop: 11 }} />
        </AppCard>
      ) : null}

      <SectionHeader title={`Recent sessions (${history.length})`} />
      {history.length ? (
        history.map((record) => (
          <View key={record.id} style={[styles.history, { backgroundColor: c.surface, borderColor: c.border }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.historyTitle, { color: c.text }]}>
                {Math.max(1, Math.round(record.durationSeconds / 60))} min {labels[record.sessionType].toLowerCase()}
                {record.taskTitle ? ` · ${record.taskTitle}` : ''}
              </Text>
              <Text style={[styles.historyDate, { color: c.textMuted }]}>
                {new Date(record.endedAt).toLocaleString()}
              </Text>
            </View>
            <View
              style={[
                styles.badge,
                { backgroundColor: record.completed ? c.accentSoft : c.surfaceMuted },
              ]}
            >
              <Text style={{ color: record.completed ? c.accentText : c.textMuted, fontSize: 10, fontWeight: '700' }}>
                {record.completed ? 'Complete' : 'Ended'}
              </Text>
            </View>
          </View>
        ))
      ) : (
        <EmptyState
          title="No focus sessions yet"
          description="Completed and ended focus or break sessions will appear here."
        />
      )}
    </PageScroll>
  );
}

function DurationInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const c = useThemeColors();
  return (
    <View style={{ flex: 1 }}>
      <Text style={{ color: c.textMuted, fontSize: 10, marginBottom: 4 }}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        keyboardType="number-pad"
        style={{ backgroundColor: c.bg, borderRadius: 9, color: c.text, fontSize: 13, paddingHorizontal: 10, paddingVertical: 8 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  modes: { flexDirection: 'row', gap: 7, marginTop: 4 },
  mode: { flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: 10, borderWidth: 1 },
  timerCard: { alignItems: 'center', marginTop: 12, paddingVertical: 22 },
  ring: { width: 204, height: 204, borderRadius: 102, borderWidth: 10, justifyContent: 'center', alignItems: 'center' },
  time: { fontSize: 46, fontWeight: '700', fontVariant: ['tabular-nums'] },
  ringLabel: { fontSize: 11, fontWeight: '600', marginTop: 4 },
  caption: { fontSize: 13, marginTop: 14 },
  linked: { fontSize: 12, fontWeight: '600', marginTop: 6, textAlign: 'center' },
  controls: { flexDirection: 'row', justifyContent: 'center', gap: 10, marginTop: 18, flexWrap: 'wrap' },
  cardTitle: { fontSize: 13, fontWeight: '700', marginBottom: 6 },
  taskRow: { gap: 6, paddingVertical: 4 },
  hint: { fontSize: 12, marginTop: 4 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  durationRow: { flexDirection: 'row', gap: 8, marginTop: 6 },
  history: { borderRadius: 13, padding: 13, borderWidth: 1, marginBottom: 7, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  historyTitle: { fontSize: 13, fontWeight: '600' },
  historyDate: { fontSize: 10, marginTop: 3 },
  badge: { paddingHorizontal: 9, paddingVertical: 5, borderRadius: 8 },
});
