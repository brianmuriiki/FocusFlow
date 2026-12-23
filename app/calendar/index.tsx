import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import {
  CalendarItem,
  CalendarItemKind,
  createCalendarEvent,
  deleteCalendarEvent,
  listCalendarItems,
  updateCalendarEvent,
} from '@/src/features/productivity/calendarRepository';
import { useThemeColors } from '@/src/features/settings/appTheme';
import { AppButton, AppCard, Chip, EmptyState } from '@/src/components/common/AppUI';
import { addDays, getDaysInMonth, startOfLocalDay, toLocalDateKey } from '@/src/utils/date';

type ViewMode = 'day' | 'week' | 'month';

const startOfWeekMonday = (value: Date) => {
  const date = startOfLocalDay(value);
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  return date;
};

const pad = (n: number) => String(n).padStart(2, '0');
const timeInput = (iso: string) => {
  const d = new Date(iso);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export default function CalendarScreen() {
  const c = useThemeColors();
  const [view, setView] = useState<ViewMode>('week');
  const [selected, setSelected] = useState(() => startOfLocalDay(new Date()));
  const [items, setItems] = useState<CalendarItem[]>([]);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [time, setTime] = useState('09:00');
  const [endTime, setEndTime] = useState('');

  const { rangeStart, rangeEnd } = useMemo(() => {
    if (view === 'day') {
      return { rangeStart: startOfLocalDay(selected), rangeEnd: addDays(startOfLocalDay(selected), 1) };
    }
    if (view === 'month') {
      const first = new Date(selected.getFullYear(), selected.getMonth(), 1, 0, 0, 0, 0);
      const last = new Date(selected.getFullYear(), selected.getMonth() + 1, 1, 0, 0, 0, 0);
      return { rangeStart: first, rangeEnd: last };
    }
    const start = startOfWeekMonday(selected);
    return { rangeStart: start, rangeEnd: addDays(start, 7) };
  }, [view, selected]);

  const refresh = useCallback(async () => {
    try {
      setItems(await listCalendarItems(rangeStart, rangeEnd));
    } catch {
      Alert.alert('Storage unavailable', 'Calendar entries could not be loaded.');
    }
  }, [rangeStart, rangeEnd]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const weekDays = useMemo(() => {
    const start = startOfWeekMonday(selected);
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }, [selected]);

  const monthDays = useMemo(
    () => getDaysInMonth(selected.getFullYear(), selected.getMonth()),
    [selected]
  );

  const selectedKey = toLocalDateKey(selected);
  const dayItems = items.filter((item) => toLocalDateKey(new Date(item.at)) === selectedKey);

  const shiftRange = (direction: -1 | 1) => {
    if (view === 'day') setSelected((d) => addDays(d, direction));
    else if (view === 'week') setSelected((d) => addDays(d, direction * 7));
    else setSelected((d) => new Date(d.getFullYear(), d.getMonth() + direction, 1));
  };

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setNotes('');
    setTime('09:00');
    setEndTime('');
  };

  const save = async () => {
    try {
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time) || (endTime && !/^([01]\d|2[0-3]):[0-5]\d$/.test(endTime))) {
        throw new Error('Use 24-hour times in HH:MM format.');
      }
      const dateStr = toLocalDateKey(selected);
      const startsAt = `${dateStr}T${time}:00`;
      const endsAt = endTime ? `${dateStr}T${endTime}:00` : null;
      if (editingId) {
        await updateCalendarEvent(editingId, { title, notes, startsAt, endsAt });
      } else {
        await createCalendarEvent({ title, notes, startsAt, endsAt });
      }
      resetForm();
      await refresh();
    } catch (error) {
      Alert.alert('Could not save event', error instanceof Error ? error.message : 'Try again.');
    }
  };

  const kindColor = (kind: CalendarItemKind) => {
    if (kind === 'task') return c.accent;
    if (kind === 'activity' || kind === 'workout') return c.info;
    if (kind === 'focus') return c.warning;
    if (kind === 'meal') return '#9B6CC9';
    return '#3AA69F';
  };

  const rangeLabel =
    view === 'day'
      ? selected.toLocaleDateString([], { weekday: 'short', month: 'long', day: 'numeric' })
      : view === 'month'
      ? selected.toLocaleDateString([], { month: 'long', year: 'numeric' })
      : `${rangeStart.toLocaleDateString([], { month: 'short', day: 'numeric' })} – ${addDays(rangeEnd, -1).toLocaleDateString([], { month: 'short', day: 'numeric' })}`;

  const leadingBlanks = (new Date(selected.getFullYear(), selected.getMonth(), 1).getDay() + 6) % 7;

  return (
    <ScrollView
      style={[styles.page, { backgroundColor: c.bg }]}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={[styles.label, { color: c.accentText }]}>PLAN YOUR TIME</Text>
      <Text style={[styles.title, { color: c.text }]}>Calendar</Text>

      <View style={styles.viewTabs}>
        <Chip label="Day" selected={view === 'day'} onPress={() => setView('day')} />
        <Chip label="Week" selected={view === 'week'} onPress={() => setView('week')} />
        <Chip label="Month" selected={view === 'month'} onPress={() => setView('month')} />
        <Pressable
          onPress={() => setSelected(startOfLocalDay(new Date()))}
          style={[styles.todayBtn, { backgroundColor: c.accentSoft, marginLeft: 'auto' }]}
        >
          <Text style={{ color: c.accentText, fontSize: 11, fontWeight: '700' }}>Today</Text>
        </Pressable>
      </View>

      <View style={styles.navRow}>
        <Pressable onPress={() => shiftRange(-1)} style={[styles.navBtn, { backgroundColor: c.surface, borderColor: c.border }]}>
          <Text style={[styles.navText, { color: c.accentText }]}>‹</Text>
        </Pressable>
        <Text style={[styles.rangeText, { color: c.text }]}>{rangeLabel}</Text>
        <Pressable onPress={() => shiftRange(1)} style={[styles.navBtn, { backgroundColor: c.surface, borderColor: c.border }]}>
          <Text style={[styles.navText, { color: c.accentText }]}>›</Text>
        </Pressable>
      </View>

      {view === 'week' ? (
        <View style={styles.daysRow}>
          {weekDays.map((day) => {
            const key = toLocalDateKey(day);
            const isSelected = key === selectedKey;
            const hasItems = items.some((i) => toLocalDateKey(new Date(i.at)) === key);
            return (
              <Pressable
                key={key}
                onPress={() => setSelected(day)}
                style={[styles.dayCell, { backgroundColor: isSelected ? c.accent : c.surface }]}
              >
                <Text style={[styles.dayName, { color: isSelected ? '#DDF0E6' : c.textMuted }]}>
                  {day.toLocaleDateString([], { weekday: 'short' })}
                </Text>
                <Text style={[styles.dayNum, { color: isSelected ? '#FFFFFF' : c.text }]}>{day.getDate()}</Text>
                <View style={[styles.dot, { backgroundColor: hasItems ? (isSelected ? '#FFFFFF' : c.accent) : 'transparent' }]} />
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {view === 'month' ? (
        <AppCard style={{ marginTop: 10 }}>
          <View style={styles.monthHeader}>
            {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
              <Text key={`${d}-${i}`} style={[styles.monthDayLabel, { color: c.textMuted }]}>{d}</Text>
            ))}
          </View>
          <View style={styles.monthGrid}>
            {Array.from({ length: leadingBlanks }).map((_, i) => (
              <View key={`blank-${i}`} style={styles.monthCell} />
            ))}
            {monthDays.map((day) => {
              const key = toLocalDateKey(day);
              const isSelected = key === selectedKey;
              const hasItems = items.some((i) => toLocalDateKey(new Date(i.at)) === key);
              return (
                <Pressable
                  key={key}
                  onPress={() => setSelected(day)}
                  style={[styles.monthCell, isSelected && { backgroundColor: c.accent, borderRadius: 9 }]}
                >
                  <Text style={{ fontSize: 12, fontWeight: isSelected ? '700' : '500', color: isSelected ? '#FFFFFF' : c.text }}>
                    {day.getDate()}
                  </Text>
                  <View style={[styles.dotSmall, { backgroundColor: hasItems ? (isSelected ? '#FFFFFF' : c.accent) : 'transparent' }]} />
                </Pressable>
              );
            })}
          </View>
        </AppCard>
      ) : null}

      <Text style={[styles.section, { color: c.text }]}>
        {selected.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}
      </Text>

      {dayItems.length ? (
        dayItems.map((item) => (
          <View key={`${item.kind}-${item.id}`} style={[styles.item, { backgroundColor: c.surface, borderColor: c.border }]}>
            <View style={[styles.kindMark, { backgroundColor: kindColor(item.kind) }]} />
            <Pressable
              style={{ flex: 1 }}
              disabled={item.kind !== 'event'}
              onPress={() => {
                if (item.kind === 'event') {
                  setEditingId(item.id);
                  setTitle(item.title);
                  setNotes(item.notes ?? '');
                  setTime(timeInput(item.at));
                  setEndTime(item.endAt ? timeInput(item.endAt) : '');
                }
              }}
            >
              <Text style={[styles.itemTitle, { color: c.text }]}>{item.title}</Text>
              <Text style={[styles.itemMeta, { color: c.textMuted }]}>
                {item.kind}
                {item.completed ? ' · done' : ''}
                {item.notes ? ` · ${item.notes}` : ''}
              </Text>
            </Pressable>
            <Text style={[styles.itemTime, { color: c.textSecondary }]}>
              {new Date(item.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
            </Text>
            {item.kind === 'event' ? (
              <Pressable
                accessibilityLabel={`Delete ${item.title}`}
                onPress={() =>
                  Alert.alert('Delete event?', 'This event will be removed from this device.', [
                    { text: 'Cancel', style: 'cancel' },
                    {
                      text: 'Delete',
                      style: 'destructive',
                      onPress: async () => {
                        await deleteCalendarEvent(item.id);
                        await refresh();
                      },
                    },
                  ])
                }
              >
                <Text style={[styles.remove, { color: c.textMuted }]}>×</Text>
              </Pressable>
            ) : null}
          </View>
        ))
      ) : (
        <EmptyState
          title="Nothing scheduled for this day"
          description="Dated tasks, focus sessions, workouts, planned meals, activities, and events appear here."
        />
      )}

      <AppCard style={{ marginTop: 16 }}>
        <Text style={[styles.formTitle, { color: c.text }]}>
          {editingId ? 'Edit event' : 'Add event for selected day'}
        </Text>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="Event title"
          placeholderTextColor={c.textMuted}
          style={[styles.input, { borderColor: c.border, color: c.text, backgroundColor: c.bg }]}
        />
        <View style={styles.timeRow}>
          <TextInput
            value={time}
            onChangeText={setTime}
            placeholder="Start HH:MM"
            placeholderTextColor={c.textMuted}
            style={[styles.input, { flex: 1, borderColor: c.border, color: c.text, backgroundColor: c.bg }]}
          />
          <TextInput
            value={endTime}
            onChangeText={setEndTime}
            placeholder="End HH:MM (opt)"
            placeholderTextColor={c.textMuted}
            style={[styles.input, { flex: 1, borderColor: c.border, color: c.text, backgroundColor: c.bg }]}
          />
        </View>
        <TextInput
          value={notes}
          onChangeText={setNotes}
          placeholder="Notes (optional)"
          placeholderTextColor={c.textMuted}
          style={[styles.input, { borderColor: c.border, color: c.text, backgroundColor: c.bg }]}
        />
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
          <AppButton label={editingId ? 'Update event' : 'Save event'} onPress={() => void save()} style={{ flex: 1 }} />
          {editingId ? <AppButton label="Cancel" variant="secondary" onPress={resetForm} /> : null}
        </View>
      </AppCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: { width: '100%', maxWidth: 980, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 14, paddingBottom: 40 },
  label: { fontSize: 10, fontWeight: '800', letterSpacing: 1.2 },
  title: { fontSize: 27, fontWeight: '700', marginTop: 4 },
  viewTabs: { flexDirection: 'row', gap: 6, marginTop: 12, alignItems: 'center' },
  todayBtn: { borderRadius: 9, paddingHorizontal: 11, paddingVertical: 7 },
  navRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14 },
  rangeText: { fontSize: 14, fontWeight: '700' },
  navBtn: { width: 34, height: 34, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  navText: { fontSize: 22 },
  daysRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 5, marginTop: 10 },
  dayCell: { flex: 1, borderRadius: 11, paddingVertical: 8, alignItems: 'center' },
  dayName: { fontSize: 9 },
  dayNum: { fontSize: 14, fontWeight: '700', marginTop: 4 },
  dot: { width: 5, height: 5, borderRadius: 3, marginTop: 4 },
  monthHeader: { flexDirection: 'row', marginBottom: 6 },
  monthDayLabel: { width: '14.28%', textAlign: 'center', fontSize: 10, fontWeight: '700' },
  monthGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  monthCell: { width: '14.28%', aspectRatio: 1, alignItems: 'center', justifyContent: 'center' },
  dotSmall: { width: 4, height: 4, borderRadius: 2, marginTop: 2 },
  section: { fontSize: 15, fontWeight: '700', marginTop: 20, marginBottom: 9 },
  item: { borderRadius: 12, borderWidth: 1, padding: 12, marginBottom: 7, flexDirection: 'row', alignItems: 'center', gap: 10 },
  kindMark: { width: 8, height: 8, borderRadius: 4 },
  itemTitle: { fontSize: 13, fontWeight: '600' },
  itemMeta: { fontSize: 10, textTransform: 'capitalize', marginTop: 2 },
  itemTime: { fontSize: 11 },
  remove: { fontSize: 19, paddingLeft: 6 },
  formTitle: { fontSize: 13, fontWeight: '700', marginBottom: 8 },
  input: { borderWidth: 1, borderRadius: 9, fontSize: 12, padding: 10, marginBottom: 7 },
  timeRow: { flexDirection: 'row', gap: 7 },
});
