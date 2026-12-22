import { initializeLocalDatabase } from '@/src/database/localDatabase';
import { generateId } from '@/src/utils/id';
import { toLocalDateKey } from '@/src/utils/date';

export type CalendarItemKind = 'task' | 'activity' | 'focus' | 'event' | 'workout' | 'meal';

export type CalendarItem = {
  id: string;
  title: string;
  kind: CalendarItemKind;
  at: string;
  endAt?: string | null;
  completed?: boolean;
  notes?: string;
};

export type CalendarEvent = {
  id: string;
  title: string;
  notes: string;
  eventType: string;
  startsAt: string;
  endsAt: string | null;
};

export async function listCalendarItems(from: Date, to: Date): Promise<CalendarItem[]> {
  const db = await initializeLocalDatabase();
  const start = from.toISOString();
  const end = to.toISOString();
  const fromDateKey = toLocalDateKey(from);
  const toDateKey = toLocalDateKey(to);

  const [tasks, activities, focus, events, workouts, mealPlans] = await Promise.all([
    db.getAllAsync<{ id: string; title: string; due_at: string; completed: number }>(
      'SELECT id,title,due_at,completed FROM tasks WHERE due_at>=? AND due_at<?',
      start,
      end
    ),
    db.getAllAsync<{ id: string; title: string; performed_at: string }>(
      'SELECT id,title,performed_at FROM activity_records WHERE performed_at>=? AND performed_at<?',
      start,
      end
    ),
    db.getAllAsync<{ id: string; started_at: string; task_title: string }>(
      "SELECT id,started_at,task_title FROM focus_sessions WHERE session_type='focus' AND started_at>=? AND started_at<?",
      start,
      end
    ),
    db.getAllAsync<{ id: string; title: string; notes: string; event_type: string; starts_at: string; ends_at: string | null }>(
      'SELECT id,title,notes,event_type,starts_at,ends_at FROM calendar_events WHERE starts_at>=? AND starts_at<? ORDER BY starts_at',
      start,
      end
    ),
    db.getAllAsync<{ id: string; title: string; started_at: string; completed: number }>(
      'SELECT id,title,started_at,completed FROM workout_sessions WHERE started_at>=? AND started_at<?',
      start,
      end
    ),
    db.getAllAsync<{ id: string; food_name: string; meal_type: string; planned_date: string; logged: number }>(
      'SELECT id,food_name,meal_type,planned_date,logged FROM meal_plans WHERE planned_date>=? AND planned_date<?',
      fromDateKey,
      toDateKey
    ),
  ]);

  return [
    ...tasks.map((item) => ({
      id: item.id,
      title: item.title,
      kind: 'task' as const,
      at: item.due_at,
      completed: item.completed === 1,
    })),
    ...activities.map((item) => ({
      id: item.id,
      title: item.title,
      kind: 'activity' as const,
      at: item.performed_at,
    })),
    ...focus.map((item) => ({
      id: item.id,
      title: item.task_title ? `Focus · ${item.task_title}` : 'Focus session',
      kind: 'focus' as const,
      at: item.started_at,
    })),
    ...events.map((item) => ({
      id: item.id,
      title: item.title,
      notes: item.notes,
      kind: 'event' as const,
      at: item.starts_at,
      endAt: item.ends_at,
    })),
    ...workouts.map((item) => ({
      id: item.id,
      title: `Workout · ${item.title}`,
      kind: 'workout' as const,
      at: item.started_at,
      completed: item.completed === 1,
    })),
    ...mealPlans.map((item) => ({
      id: item.id,
      title: `${item.meal_type}: ${item.food_name}`,
      kind: 'meal' as const,
      at: `${item.planned_date}T12:00:00`,
      completed: item.logged === 1,
    })),
  ].sort((a, b) => a.at.localeCompare(b.at));
}

export async function createCalendarEvent(input: {
  title: string;
  notes?: string;
  eventType?: string;
  startsAt: string;
  endsAt?: string | null;
}) {
  const title = input.title.trim();
  if (!title) throw new Error('Enter an event title.');
  const starts = new Date(input.startsAt);
  if (Number.isNaN(starts.getTime())) throw new Error('Enter a valid start date and time.');
  const ends = input.endsAt ? new Date(input.endsAt) : null;
  if (ends && Number.isNaN(ends.getTime())) throw new Error('Enter a valid end time.');
  if (ends && ends.getTime() < starts.getTime()) throw new Error('End time must be after start time.');
  const db = await initializeLocalDatabase();
  await db.runAsync(
    'INSERT INTO calendar_events(id,title,notes,event_type,starts_at,ends_at,created_at) VALUES(?,?,?,?,?,?,?)',
    generateId(),
    title,
    (input.notes ?? '').trim(),
    input.eventType ?? 'event',
    starts.toISOString(),
    ends ? ends.toISOString() : null,
    new Date().toISOString()
  );
}

export async function updateCalendarEvent(
  id: string,
  input: { title: string; notes?: string; startsAt: string; endsAt?: string | null }
) {
  const title = input.title.trim();
  if (!title) throw new Error('Enter an event title.');
  const starts = new Date(input.startsAt);
  if (Number.isNaN(starts.getTime())) throw new Error('Enter a valid start date and time.');
  const ends = input.endsAt ? new Date(input.endsAt) : null;
  if (ends && Number.isNaN(ends.getTime())) throw new Error('Enter a valid end time.');
  if (ends && ends.getTime() < starts.getTime()) throw new Error('End time must be after start time.');
  const db = await initializeLocalDatabase();
  await db.runAsync(
    'UPDATE calendar_events SET title=?,notes=?,starts_at=?,ends_at=? WHERE id=?',
    title,
    (input.notes ?? '').trim(),
    starts.toISOString(),
    ends ? ends.toISOString() : null,
    id
  );
}

export async function deleteCalendarEvent(id: string) {
  const db = await initializeLocalDatabase();
  await db.runAsync('DELETE FROM calendar_events WHERE id=?', id);
}
