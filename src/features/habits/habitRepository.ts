import * as SQLite from 'expo-sqlite';
import { initializeLocalDatabase } from '@/src/database/localDatabase';
import { calculateScheduledStreak } from '@/src/features/habits/streak';
import { generateId } from '@/src/utils/id';
import { toLocalDateKey } from '@/src/utils/date';

export type Habit = {
  id: string;
  title: string;
  scheduleDays: number[];
  doneToday: boolean;
  streak: number;
  longestStreak: number;
  completedDates: string[];
};

export type HabitHistory = { localDate: string; completedCount: number; totalCount: number };

const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
export const HABIT_DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const dateKey = toLocalDateKey;

const parseDays = (value: string) => {
  const days = value
    .split(',')
    .map((item) => Number(item))
    .filter((item) => Number.isInteger(item) && item >= 0 && item <= 6);
  return days.length ? [...new Set(days)].sort((a, b) => a - b) : ALL_DAYS;
};

export const isHabitScheduled = (scheduleDays: number[], date = new Date()) =>
  scheduleDays.includes(date.getDay());

export async function listHabits(): Promise<Habit[]> {
  const database = await initializeLocalDatabase();
  const rows = await database.getAllAsync<{
    id: string;
    title: string;
    schedule_days: string;
    done_today: number;
    dates: string;
  }>(
    `SELECT h.id,h.title,h.schedule_days,
      COALESCE((SELECT completed FROM habit_logs WHERE habit_id=h.id AND local_date=?),0) AS done_today,
      COALESCE((SELECT group_concat(local_date, ',') FROM (SELECT local_date FROM habit_logs WHERE habit_id=h.id AND completed=1 ORDER BY local_date DESC LIMIT 366)), '') AS dates
     FROM habits h WHERE h.archived=0 ORDER BY h.created_at`,
    dateKey()
  );
  return rows.map((row) => {
    const completedDates = row.dates ? row.dates.split(',').filter(Boolean) : [];
    const scheduleDays = parseDays(row.schedule_days ?? '0,1,2,3,4,5,6');
    const { current, longest } = calculateScheduledStreak(completedDates, scheduleDays);
    return {
      id: row.id,
      title: row.title,
      scheduleDays,
      doneToday: row.done_today === 1,
      streak: current,
      longestStreak: longest,
      completedDates,
    };
  });
}

export async function createHabit(title: string, scheduleDays: number[] = ALL_DAYS) {
  const value = title.trim();
  if (!value) throw new Error('Enter a habit name.');
  const days = [...new Set(scheduleDays.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort(
    (a, b) => a - b
  );
  if (days.length === 0) throw new Error('Select at least one day.');
  const database = await initializeLocalDatabase();
  await database.runAsync(
    'INSERT INTO habits(id,title,schedule_days,created_at) VALUES(?,?,?,?)',
    generateId(),
    value,
    days.join(','),
    new Date().toISOString()
  );
}

export async function updateHabitSchedule(id: string, scheduleDays: number[]) {
  const days = [...new Set(scheduleDays.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort(
    (a, b) => a - b
  );
  if (days.length === 0) throw new Error('Select at least one day.');
  const database = await initializeLocalDatabase();
  await database.runAsync('UPDATE habits SET schedule_days=? WHERE id=?', days.join(','), id);
}

export async function updateHabit(id: string, title: string, scheduleDays: number[]) {
  const value = title.trim();
  if (!value) throw new Error('Enter a habit name.');
  const days = [...new Set(scheduleDays.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort(
    (a, b) => a - b
  );
  if (days.length === 0) throw new Error('Select at least one day.');
  const database = await initializeLocalDatabase();
  await database.runAsync('UPDATE habits SET title=?,schedule_days=? WHERE id=?', value, days.join(','), id);
}

export async function toggleHabit(habit: Habit, localDate = dateKey()) {
  const database = await initializeLocalDatabase();
  const date = new Date(`${localDate}T12:00:00`);
  if (Number.isNaN(date.getTime())) throw new Error('Invalid date.');
  if (!isHabitScheduled(habit.scheduleDays, date)) {
    throw new Error('This habit is not scheduled for that day.');
  }
  const existing = await database.getFirstAsync<{ id: string }>(
    'SELECT id FROM habit_logs WHERE habit_id=? AND local_date=?',
    habit.id,
    localDate
  );
  if (existing) {
    await database.runAsync('DELETE FROM habit_logs WHERE habit_id=? AND local_date=?', habit.id, localDate);
  } else {
    await database.runAsync(
      'INSERT OR IGNORE INTO habit_logs(id,habit_id,local_date,completed,created_at) VALUES(?,?,?,?,?)',
      generateId(),
      habit.id,
      localDate,
      1,
      new Date().toISOString()
    );
  }
}

export async function removeHabit(id: string) {
  const database: SQLite.SQLiteDatabase = await initializeLocalDatabase();
  await database.runAsync('DELETE FROM habits WHERE id=?', id);
}

export async function getHabitHistory(days = 14): Promise<HabitHistory[]> {
  const database = await initializeLocalDatabase();
  const habits = await database.getAllAsync<{ id: string; schedule_days: string }>(
    'SELECT id,schedule_days FROM habits WHERE archived=0'
  );
  const parsed = habits.map((row) => ({
    id: row.id,
    schedule: parseDays(row.schedule_days ?? '0,1,2,3,4,5,6'),
  }));
  const startDate = new Date();
  startDate.setHours(0, 0, 0, 0);
  startDate.setDate(startDate.getDate() - (days - 1));
  const logs = await database.getAllAsync<{ habit_id: string; local_date: string }>(
    'SELECT habit_id,local_date FROM habit_logs WHERE completed=1 AND local_date>=?',
    dateKey(startDate)
  );
  const logByDate = new Map<string, Set<string>>();
  for (const log of logs) {
    if (!logByDate.has(log.local_date)) logByDate.set(log.local_date, new Set());
    logByDate.get(log.local_date)!.add(log.habit_id);
  }

  const result: HabitHistory[] = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - i);
    const key = dateKey(date);
    const scheduled = parsed.filter((h) => isHabitScheduled(h.schedule, date));
    const completedSet = logByDate.get(key) ?? new Set<string>();
    const completedCount = scheduled.filter((h) => completedSet.has(h.id)).length;
    result.push({ localDate: key, completedCount, totalCount: scheduled.length });
  }
  return result;
}
