import * as SQLite from 'expo-sqlite';
import { initializeLocalDatabase } from '@/src/database/localDatabase';
import { generateId } from '@/src/utils/id';
import { addDays, localDayBounds, startOfLocalDay } from '@/src/utils/date';

export type SessionType = 'focus' | 'short_break' | 'long_break';
export type TimerState = {
  status: 'idle' | 'running' | 'paused';
  startedAtMs: number | null;
  remainingMs: number;
  durationMs: number;
  sessionId: string;
  sessionStartedAt: string;
  sessionType: SessionType;
  taskId: string | null;
  taskTitle: string;
};
export type FocusRecord = {
  id: string;
  startedAt: string;
  endedAt: string;
  durationSeconds: number;
  sessionType: SessionType;
  completed: boolean;
  taskId: string | null;
  taskTitle: string;
};
export type FocusTaskOption = { id: string; title: string; projectName: string | null; dueAt: string | null };
export type FocusTotals = {
  todayMinutes: number;
  weekMinutes: number;
  monthMinutes: number;
  allTimeMinutes: number;
  todayCompletedSessions: number;
};

const DEFAULT_DURATION = 25 * 60 * 1000;

async function db() {
  return initializeLocalDatabase();
}

export async function readTimer(): Promise<TimerState> {
  const database = await db();
  const row = await database.getFirstAsync<{
    status: TimerState['status'];
    started_at_ms: number | null;
    remaining_ms: number;
    duration_ms: number;
    session_id: string;
    session_started_at: string;
    session_type: SessionType;
    task_id: string | null;
    task_title: string;
  }>(
    'SELECT status,started_at_ms,remaining_ms,duration_ms,session_id,session_started_at,session_type,task_id,task_title FROM focus_timer WHERE id=1'
  );
  return row
    ? {
        status: row.status,
        startedAtMs: row.started_at_ms,
        remainingMs: row.remaining_ms,
        durationMs: row.duration_ms,
        sessionId: row.session_id,
        sessionStartedAt: row.session_started_at,
        sessionType: row.session_type,
        taskId: row.task_id,
        taskTitle: row.task_title ?? '',
      }
    : {
        status: 'idle',
        startedAtMs: null,
        remainingMs: DEFAULT_DURATION,
        durationMs: DEFAULT_DURATION,
        sessionId: '',
        sessionStartedAt: '',
        sessionType: 'focus',
        taskId: null,
        taskTitle: '',
      };
}

async function writeTimer(timer: TimerState) {
  const database = await db();
  await database.runAsync(
    'INSERT INTO focus_timer(id,status,started_at_ms,remaining_ms,duration_ms,session_id,session_started_at,session_type,task_id,task_title) VALUES(1,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET status=excluded.status,started_at_ms=excluded.started_at_ms,remaining_ms=excluded.remaining_ms,duration_ms=excluded.duration_ms,session_id=excluded.session_id,session_started_at=excluded.session_started_at,session_type=excluded.session_type,task_id=excluded.task_id,task_title=excluded.task_title',
    timer.status,
    timer.startedAtMs,
    timer.remainingMs,
    timer.durationMs,
    timer.sessionId,
    timer.sessionStartedAt,
    timer.sessionType,
    timer.taskId,
    timer.taskTitle
  );
}

export async function startTimer(
  current: TimerState,
  sessionType: SessionType = 'focus',
  durationMs = DEFAULT_DURATION,
  task: { id: string; title: string } | null = null
) {
  const now = Date.now();
  const id = current.status === 'paused' ? current.sessionId : generateId();
  const activeType = current.status === 'paused' ? current.sessionType : sessionType;
  const activeTask =
    current.status === 'paused'
      ? { id: current.taskId, title: current.taskTitle }
      : sessionType === 'focus'
      ? task
      : null;
  await writeTimer({
    status: 'running',
    startedAtMs: now,
    remainingMs: current.status === 'paused' ? current.remainingMs : durationMs,
    durationMs: current.status === 'paused' ? current.durationMs : durationMs,
    sessionId: id,
    sessionStartedAt: current.status === 'paused' ? current.sessionStartedAt : new Date(now).toISOString(),
    sessionType: activeType,
    taskId: activeTask?.id ?? null,
    taskTitle: activeTask?.title ?? '',
  });
}

export async function pauseTimer(current: TimerState) {
  const remaining = Math.max(0, current.remainingMs - Math.max(0, Date.now() - (current.startedAtMs ?? Date.now())));
  await writeTimer({ ...current, status: 'paused', startedAtMs: null, remainingMs: remaining });
}

export async function finishTimer(current: TimerState, completed: boolean, recordHistory = true) {
  const database = await db();
  if (recordHistory && current.sessionId) {
    const elapsed = Math.max(0, Math.min(current.durationMs, current.durationMs - current.remainingMs));
    const now = new Date().toISOString();
    await database.runAsync(
      'INSERT INTO focus_sessions(id,started_at,ended_at,duration_seconds,session_type,completed,task_id,task_title) VALUES(?,?,?,?,?,?,?,?)',
      current.sessionId,
      current.sessionStartedAt,
      now,
      Math.round(elapsed / 1000),
      current.sessionType,
      completed ? 1 : 0,
      current.taskId,
      current.taskTitle
    );
  }
  await writeTimer({
    status: 'idle',
    startedAtMs: null,
    remainingMs: DEFAULT_DURATION,
    durationMs: DEFAULT_DURATION,
    sessionId: '',
    sessionStartedAt: '',
    sessionType: 'focus',
    taskId: null,
    taskTitle: '',
  });
}

export async function readFocusHistory(): Promise<FocusRecord[]> {
  const database: SQLite.SQLiteDatabase = await db();
  const rows = await database.getAllAsync<{
    id: string;
    started_at: string;
    ended_at: string;
    duration_seconds: number;
    session_type: SessionType;
    completed: number;
    task_id: string | null;
    task_title: string;
  }>(
    'SELECT id,started_at,ended_at,duration_seconds,session_type,completed,task_id,task_title FROM focus_sessions ORDER BY ended_at DESC LIMIT 30'
  );
  return rows.map((row) => ({
    id: row.id,
    startedAt: row.started_at,
    endedAt: row.ended_at,
    durationSeconds: row.duration_seconds,
    sessionType: row.session_type,
    completed: row.completed === 1,
    taskId: row.task_id,
    taskTitle: row.task_title ?? '',
  }));
}

export async function getFocusTotals(): Promise<FocusTotals> {
  const database = await db();
  const [todayStart, todayEnd] = localDayBounds(new Date());
  const weekStart = addDays(startOfLocalDay(new Date()), -6).toISOString();
  const monthStart = addDays(startOfLocalDay(new Date()), -29).toISOString();
  const [todayRow, weekRow, monthRow, allRow] = await Promise.all([
    database.getFirstAsync<{ seconds: number; completedCount: number }>(
      "SELECT COALESCE(SUM(duration_seconds),0) seconds, COALESCE(SUM(CASE WHEN completed=1 THEN 1 ELSE 0 END),0) completedCount FROM focus_sessions WHERE session_type='focus' AND ended_at>=? AND ended_at<?",
      todayStart,
      todayEnd
    ),
    database.getFirstAsync<{ seconds: number }>(
      "SELECT COALESCE(SUM(duration_seconds),0) seconds FROM focus_sessions WHERE session_type='focus' AND ended_at>=? AND ended_at<?",
      weekStart,
      todayEnd
    ),
    database.getFirstAsync<{ seconds: number }>(
      "SELECT COALESCE(SUM(duration_seconds),0) seconds FROM focus_sessions WHERE session_type='focus' AND ended_at>=? AND ended_at<?",
      monthStart,
      todayEnd
    ),
    database.getFirstAsync<{ seconds: number }>(
      "SELECT COALESCE(SUM(duration_seconds),0) seconds FROM focus_sessions WHERE session_type='focus'"
    ),
  ]);
  return {
    todayMinutes: Math.round((todayRow?.seconds ?? 0) / 60),
    weekMinutes: Math.round((weekRow?.seconds ?? 0) / 60),
    monthMinutes: Math.round((monthRow?.seconds ?? 0) / 60),
    allTimeMinutes: Math.round((allRow?.seconds ?? 0) / 60),
    todayCompletedSessions: todayRow?.completedCount ?? 0,
  };
}

export async function listFocusTasks(): Promise<FocusTaskOption[]> {
  const database = await db();
  const rows = await database.getAllAsync<{
    id: string;
    title: string;
    project_name: string | null;
    due_at: string | null;
  }>(
    "SELECT t.id,t.title,p.name project_name,t.due_at FROM tasks t LEFT JOIN projects p ON p.id=t.project_id WHERE t.completed=0 AND t.status<>'cancelled' ORDER BY t.due_at IS NULL,t.due_at,t.created_at DESC LIMIT 100"
  );
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    projectName: row.project_name,
    dueAt: row.due_at,
  }));
}
