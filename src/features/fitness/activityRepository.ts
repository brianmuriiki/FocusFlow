import { initializeLocalDatabase } from '@/src/database/localDatabase';
import { generateId } from '@/src/utils/id';

export type Activity = {
  id: string;
  activityType: string;
  title: string;
  durationMinutes: number;
  distanceKm: number | null;
  performedAt: string;
};

export async function listActivities(): Promise<Activity[]> {
  const db = await initializeLocalDatabase();
  const rows = await db.getAllAsync<{
    id: string;
    activity_type: string;
    title: string;
    duration_minutes: number;
    distance_km: number | null;
    performed_at: string;
  }>(
    'SELECT id,activity_type,title,duration_minutes,distance_km,performed_at FROM activity_records ORDER BY performed_at DESC LIMIT 100'
  );
  return rows.map((row) => ({
    id: row.id,
    activityType: row.activity_type,
    title: row.title,
    durationMinutes: row.duration_minutes,
    distanceKm: row.distance_km,
    performedAt: row.performed_at,
  }));
}

export async function addActivity(input: {
  activityType: string;
  title: string;
  durationMinutes: number;
  distanceKm?: number;
}) {
  if (!input.title.trim()) throw new Error('Enter an activity name.');
  if (!Number.isInteger(input.durationMinutes) || input.durationMinutes < 1 || input.durationMinutes > 1440) {
    throw new Error('Duration must be between 1 and 1440 minutes.');
  }
  if (input.distanceKm !== undefined && (!Number.isFinite(input.distanceKm) || input.distanceKm < 0)) {
    throw new Error('Distance must be zero or more.');
  }
  const db = await initializeLocalDatabase();
  await db.runAsync(
    'INSERT INTO activity_records(id,activity_type,title,duration_minutes,distance_km,performed_at,source) VALUES(?,?,?,?,?,?,?)',
    generateId(),
    input.activityType,
    input.title.trim(),
    input.durationMinutes,
    input.distanceKm ?? null,
    new Date().toISOString(),
    'manual'
  );
}

export async function deleteActivity(id: string) {
  const db = await initializeLocalDatabase();
  await db.runAsync('DELETE FROM activity_records WHERE id=?', id);
}
