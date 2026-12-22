import { initializeLocalDatabase } from '@/src/database/localDatabase';
import { generateId } from '@/src/utils/id';
import { unitToKg } from '@/src/utils/units';

export type WeightRecord = { id: string; kg: number; measuredAt: string; source: string };
export type SleepRecord = { id: string; startedAt: string; wokeAt: string; durationMinutes: number; source: string };
export type WellnessRecord = { id: string; mood: number; energy: number; notes: string; checkedAt: string };

export async function listWeights(): Promise<WeightRecord[]> {
  const db = await initializeLocalDatabase();
  const rows = await db.getAllAsync<{ id: string; value_kg: number; measured_at: string; source: string }>(
    "SELECT id,value_kg,measured_at,source FROM health_metrics WHERE metric_type='weight' ORDER BY measured_at DESC LIMIT 100"
  );
  return rows.map((row) => ({ id: row.id, kg: row.value_kg, measuredAt: row.measured_at, source: row.source }));
}

export async function addWeight(value: number, unit: 'kg' | 'lb') {
  if (!Number.isFinite(value) || value < 1 || value > 700) {
    throw new Error('Enter a weight between 1 and 700.');
  }
  const kg = unitToKg(value, unit);
  const db = await initializeLocalDatabase();
  await db.runAsync(
    "INSERT INTO health_metrics(id,metric_type,value_kg,measured_at,source) VALUES(?,'weight',?,?, 'manual')",
    generateId(),
    kg,
    new Date().toISOString()
  );
}

export async function updateWeight(id: string, value: number, unit: 'kg' | 'lb') {
  if (!Number.isFinite(value) || value < 1 || value > 700) {
    throw new Error('Enter a weight between 1 and 700.');
  }
  const kg = unitToKg(value, unit);
  const db = await initializeLocalDatabase();
  await db.runAsync("UPDATE health_metrics SET value_kg=? WHERE id=? AND metric_type='weight'", kg, id);
}

export async function deleteWeight(id: string) {
  const db = await initializeLocalDatabase();
  await db.runAsync('DELETE FROM health_metrics WHERE id=?', id);
}

export async function readWeightGoalKg(): Promise<number | null> {
  const db = await initializeLocalDatabase();
  const row = await db.getFirstAsync<{ target_value: number }>(
    "SELECT target_value FROM health_goals WHERE metric_type='weight_kg'"
  );
  return row ? row.target_value : null;
}

export async function saveWeightGoal(value: number, unit: 'kg' | 'lb') {
  if (!Number.isFinite(value) || value < 1 || value > 700) {
    throw new Error('Enter a target weight between 1 and 700.');
  }
  const kg = unitToKg(value, unit);
  const db = await initializeLocalDatabase();
  await db.runAsync(
    "INSERT INTO health_goals(id,metric_type,target_value,updated_at) VALUES(?,'weight_kg',?,?) ON CONFLICT(metric_type) DO UPDATE SET target_value=excluded.target_value,updated_at=excluded.updated_at",
    generateId(),
    kg,
    new Date().toISOString()
  );
}

export async function listSleep(): Promise<SleepRecord[]> {
  const db = await initializeLocalDatabase();
  const rows = await db.getAllAsync<{
    id: string;
    sleep_start: string;
    wake_time: string;
    duration_minutes: number;
    source: string;
  }>('SELECT id,sleep_start,wake_time,duration_minutes,source FROM sleep_sessions ORDER BY wake_time DESC LIMIT 90');
  return rows.map((row) => ({
    id: row.id,
    startedAt: row.sleep_start,
    wokeAt: row.wake_time,
    durationMinutes: row.duration_minutes,
    source: row.source,
  }));
}

export async function addSleep(startedAt: Date, wokeAt: Date) {
  const durationMinutes = Math.round((wokeAt.getTime() - startedAt.getTime()) / 60000);
  if (durationMinutes < 1 || durationMinutes > 24 * 60) {
    throw new Error('Sleep duration must be between 1 minute and 24 hours.');
  }
  const db = await initializeLocalDatabase();
  await db.runAsync(
    'INSERT INTO sleep_sessions(id,sleep_start,wake_time,duration_minutes,source) VALUES(?,?,?,?,?)',
    generateId(),
    startedAt.toISOString(),
    wokeAt.toISOString(),
    durationMinutes,
    'manual'
  );
}

export async function deleteSleep(id: string) {
  const db = await initializeLocalDatabase();
  await db.runAsync('DELETE FROM sleep_sessions WHERE id=?', id);
}

export async function readSleepGoal() {
  const db = await initializeLocalDatabase();
  const row = await db.getFirstAsync<{ value: string }>(
    "SELECT value FROM local_settings WHERE key='sleep_goal_minutes'"
  );
  return Number(row?.value ?? '480');
}

export async function saveSleepGoal(minutes: number) {
  if (!Number.isInteger(minutes) || minutes < 60 || minutes > 1440) {
    throw new Error('Sleep goal must be between 60 and 1440 minutes.');
  }
  const db = await initializeLocalDatabase();
  await db.runAsync(
    "INSERT INTO local_settings(key,value) VALUES('sleep_goal_minutes',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
    String(minutes)
  );
}

export async function createWellnessLog(mood: number, energy: number, notes: string) {
  if (!Number.isInteger(mood) || mood < 1 || mood > 5 || !Number.isInteger(energy) || energy < 1 || energy > 5) {
    throw new Error('Choose a mood and energy level from 1 to 5.');
  }
  const db = await initializeLocalDatabase();
  await db.runAsync(
    'INSERT INTO wellness_logs(id,mood,energy,notes,checked_at) VALUES(?,?,?,?,?)',
    generateId(),
    mood,
    energy,
    notes.trim(),
    new Date().toISOString()
  );
}

export async function listWellness(): Promise<WellnessRecord[]> {
  const db = await initializeLocalDatabase();
  const rows = await db.getAllAsync<{
    id: string;
    mood: number;
    energy: number;
    notes: string;
    checked_at: string;
  }>('SELECT id,mood,energy,notes,checked_at FROM wellness_logs ORDER BY checked_at DESC LIMIT 60');
  return rows.map((row) => ({
    id: row.id,
    mood: row.mood,
    energy: row.energy,
    notes: row.notes,
    checkedAt: row.checked_at,
  }));
}

export async function deleteWellness(id: string) {
  const db = await initializeLocalDatabase();
  await db.runAsync('DELETE FROM wellness_logs WHERE id=?', id);
}
