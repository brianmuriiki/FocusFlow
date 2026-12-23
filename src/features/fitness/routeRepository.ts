import type { LocationObject } from 'expo-location';
import { initializeLocalDatabase } from '@/src/database/localDatabase';
import { generateId } from '@/src/utils/id';

export type RouteActivityType = 'walk' | 'ride';
export type RouteSessionStatus = 'recording' | 'paused' | 'complete';

export type RoutePoint = {
  sequence: number;
  latitude: number;
  longitude: number;
  altitudeM: number | null;
  accuracyM: number;
  speedMps: number | null;
  recordedAt: string;
};

export type RouteSession = {
  id: string;
  activityType: RouteActivityType;
  startedAt: string;
  endedAt: string | null;
  status: RouteSessionStatus;
  pausedAt: string | null;
  pausedSeconds: number;
  durationSeconds: number;
  distanceM: number;
};

export type RouteDistanceTotals = { walkKm: number; rideKm: number };
export type RouteDailyDistance = RouteDistanceTotals & { date: string; label: string };
export type RouteDistanceSummary = {
  today: RouteDistanceTotals;
  thisWeek: RouteDistanceTotals;
  thisMonth: RouteDistanceTotals;
  allTime: RouteDistanceTotals;
  lastSevenDays: RouteDailyDistance[];
};

type RouteSessionRow = {
  id: string;
  activity_type: RouteActivityType;
  started_at: string;
  ended_at: string | null;
  status: RouteSessionStatus;
  paused_at: string | null;
  paused_seconds: number;
  duration_seconds: number;
  distance_m: number;
};

const toSession = (row: RouteSessionRow): RouteSession => ({
  id: row.id,
  activityType: row.activity_type,
  startedAt: row.started_at,
  endedAt: row.ended_at,
  status: row.status,
  pausedAt: row.paused_at,
  pausedSeconds: row.paused_seconds,
  durationSeconds: row.duration_seconds,
  distanceM: row.distance_m,
});

function distanceBetween(a: Pick<RoutePoint, 'latitude' | 'longitude'>, b: Pick<RoutePoint, 'latitude' | 'longitude'>) {
  const radians = (degrees: number) => degrees * Math.PI / 180;
  const dLat = radians(b.latitude - a.latitude);
  const dLon = radians(b.longitude - a.longitude);
  const lat1 = radians(a.latitude);
  const lat2 = radians(b.latitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 6_371_000 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

function durationAt(session: RouteSession, nowMs: number) {
  const startedMs = new Date(session.startedAt).getTime();
  const activePauseSeconds = session.status === 'paused' && session.pausedAt
    ? Math.floor(Math.max(0, nowMs - new Date(session.pausedAt).getTime()) / 1000)
    : 0;
  return Math.max(0, Math.floor((nowMs - startedMs) / 1000) - session.pausedSeconds - activePauseSeconds);
}

export async function createRouteSession(activityType: RouteActivityType) {
  const db = await initializeLocalDatabase();
  const active = await getActiveRouteSession();
  if (active) throw new Error('Finish or resume the current route before starting another one.');
  const session: RouteSession = {
    id: generateId(),
    activityType,
    startedAt: new Date().toISOString(),
    endedAt: null,
    status: 'recording',
    pausedAt: null,
    pausedSeconds: 0,
    durationSeconds: 0,
    distanceM: 0,
  };
  await db.runAsync(
    'INSERT INTO route_sessions(id,activity_type,started_at,status,paused_seconds,duration_seconds,distance_m) VALUES(?,?,?,?,?,?,?)',
    session.id, session.activityType, session.startedAt, session.status, 0, 0, 0
  );
  return session;
}

export async function getActiveRouteSession(): Promise<RouteSession | null> {
  const db = await initializeLocalDatabase();
  const row = await db.getFirstAsync<RouteSessionRow>(
    "SELECT * FROM route_sessions WHERE status IN ('recording','paused') ORDER BY started_at DESC LIMIT 1"
  );
  return row ? toSession(row) : null;
}

export async function getRouteSession(id: string): Promise<RouteSession | null> {
  const db = await initializeLocalDatabase();
  const row = await db.getFirstAsync<RouteSessionRow>('SELECT * FROM route_sessions WHERE id=?', id);
  return row ? toSession(row) : null;
}

export async function listRouteSessions(limit = 20): Promise<RouteSession[]> {
  const db = await initializeLocalDatabase();
  const rows = await db.getAllAsync<RouteSessionRow>('SELECT * FROM route_sessions ORDER BY started_at DESC LIMIT ?', limit);
  return rows.map(toSession);
}

export async function getRouteDistanceSummary(now = new Date()): Promise<RouteDistanceSummary> {
  const db = await initializeLocalDatabase();
  const [routeRows, manualRows] = await Promise.all([
    db.getAllAsync<{ activity_type: RouteActivityType; started_at: string; distance_m: number }>(
      'SELECT activity_type,started_at,distance_m FROM route_sessions'
    ),
    db.getAllAsync<{ activity_type: string; performed_at: string; distance_km: number | null }>(
      'SELECT activity_type,performed_at,distance_km FROM activity_records WHERE distance_km IS NOT NULL'
    ),
  ]);

  const dayKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  const todayKey = dayKey(now);
  const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));
  const weekStartKey = dayKey(weekStart);
  const monthPrefix = todayKey.slice(0, 7);
  const makeTotals = (): RouteDistanceTotals => ({ walkKm: 0, rideKm: 0 });
  const today = makeTotals();
  const thisWeek = makeTotals();
  const thisMonth = makeTotals();
  const allTime = makeTotals();
  const daily = new Map<string, RouteDistanceTotals>();

  const add = (activity: string, timestamp: string, km: number) => {
    if (!Number.isFinite(km) || km <= 0) return;
    const kind = activity === 'walk' ? 'walkKm' : activity === 'ride' || activity === 'cycle' ? 'rideKm' : null;
    if (!kind) return;
    const date = new Date(timestamp);
    if (!Number.isFinite(date.getTime())) return;
    const key = dayKey(date);
    allTime[kind] += km;
    const dateTotals = daily.get(key) ?? makeTotals();
    dateTotals[kind] += km;
    daily.set(key, dateTotals);
    if (key === todayKey) today[kind] += km;
    if (key >= weekStartKey && key <= todayKey) thisWeek[kind] += km;
    if (key.slice(0, 7) === monthPrefix) thisMonth[kind] += km;
  };

  routeRows.forEach((row) => add(row.activity_type, row.started_at, row.distance_m / 1000));
  manualRows.forEach((row) => add(row.activity_type, row.performed_at, row.distance_km ?? 0));

  const lastSevenDays = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (6 - index));
    const key = dayKey(date);
    return {
      date: key,
      label: date.toLocaleDateString(undefined, { weekday: 'short' }),
      ...(daily.get(key) ?? makeTotals()),
    };
  });

  return { today, thisWeek, thisMonth, allTime, lastSevenDays };
}

export async function getRoutePoints(sessionId: string): Promise<RoutePoint[]> {
  const db = await initializeLocalDatabase();
  const rows = await db.getAllAsync<{
    sequence: number; latitude: number; longitude: number; altitude_m: number | null;
    accuracy_m: number; speed_mps: number | null; recorded_at: string;
  }>('SELECT * FROM route_points WHERE session_id=? ORDER BY sequence', sessionId);
  return rows.map((row) => ({
    sequence: row.sequence,
    latitude: row.latitude,
    longitude: row.longitude,
    altitudeM: row.altitude_m,
    accuracyM: row.accuracy_m,
    speedMps: row.speed_mps,
    recordedAt: row.recorded_at,
  }));
}

export async function appendRouteLocations(sessionId: string, locations: LocationObject[]) {
  if (!locations.length) return;
  const db = await initializeLocalDatabase();
  await db.withTransactionAsync(async () => {
    const row = await db.getFirstAsync<RouteSessionRow>('SELECT * FROM route_sessions WHERE id=?', sessionId);
    if (!row || row.status !== 'recording') return;
    const session = toSession(row);
    const last = await db.getFirstAsync<{ sequence: number; latitude: number; longitude: number; recorded_at: string }>(
      'SELECT sequence,latitude,longitude,recorded_at FROM route_points WHERE session_id=? ORDER BY sequence DESC LIMIT 1', sessionId
    );
    let previous = last ? { latitude: last.latitude, longitude: last.longitude, recordedAt: last.recorded_at } : null;
    let sequence = last?.sequence ?? 0;
    let addedDistance = 0;

    for (const location of locations) {
      const coords = location.coords;
      if (!Number.isFinite(coords.latitude) || !Number.isFinite(coords.longitude) || (coords.accuracy ?? 0) > 60) continue;
      const next = { latitude: coords.latitude, longitude: coords.longitude, recordedAt: new Date(location.timestamp).toISOString() };
      if (previous) {
        const delta = distanceBetween(previous, next);
        const elapsed = Math.max(0.1, (new Date(next.recordedAt).getTime() - new Date(previous.recordedAt).getTime()) / 1000);
        const maxSpeed = session.activityType === 'walk' ? 10 : 45;
        if (delta < 2.5 || delta / elapsed > maxSpeed) continue;
        addedDistance += delta;
      }
      sequence += 1;
      await db.runAsync(
        'INSERT INTO route_points(session_id,sequence,latitude,longitude,altitude_m,accuracy_m,speed_mps,recorded_at) VALUES(?,?,?,?,?,?,?,?)',
        sessionId,
        sequence,
        coords.latitude,
        coords.longitude,
        coords.altitude,
        coords.accuracy ?? 0,
        coords.speed,
        next.recordedAt,
      );
      previous = next;
    }

    if (sequence !== (last?.sequence ?? 0)) {
      await db.runAsync('UPDATE route_sessions SET distance_m=distance_m+? WHERE id=?', addedDistance, sessionId);
    }
  });
}

export async function pauseRouteSession(sessionId: string) {
  const db = await initializeLocalDatabase();
  await db.runAsync("UPDATE route_sessions SET status='paused',paused_at=? WHERE id=? AND status='recording'", new Date().toISOString(), sessionId);
}

export async function resumeRouteSession(sessionId: string) {
  const db = await initializeLocalDatabase();
  const session = await getRouteSession(sessionId);
  if (!session || session.status !== 'paused') return;
  const pausedSeconds = session.pausedAt
    ? Math.floor(Math.max(0, Date.now() - new Date(session.pausedAt).getTime()) / 1000)
    : 0;
  await db.runAsync(
    "UPDATE route_sessions SET status='recording',paused_at=NULL,paused_seconds=paused_seconds+? WHERE id=? AND status='paused'",
    pausedSeconds, sessionId
  );
}

export async function finishRouteSession(sessionId: string) {
  const db = await initializeLocalDatabase();
  const session = await getRouteSession(sessionId);
  if (!session || session.status === 'complete') return;
  const now = new Date();
  const endedAt = now.toISOString();
  const finalSession = { ...session, status: session.status };
  const activePause = session.status === 'paused' && session.pausedAt
    ? Math.floor(Math.max(0, now.getTime() - new Date(session.pausedAt).getTime()) / 1000)
    : 0;
  const durationSeconds = durationAt(finalSession, now.getTime());
  await db.runAsync(
    "UPDATE route_sessions SET status='complete',ended_at=?,paused_at=NULL,paused_seconds=paused_seconds+?,duration_seconds=? WHERE id=?",
    endedAt, activePause, durationSeconds, sessionId
  );
}

export async function deleteRouteSession(sessionId: string) {
  const db = await initializeLocalDatabase();
  await db.runAsync('DELETE FROM route_sessions WHERE id=? AND status=\'complete\'', sessionId);
}

export function getLiveDurationSeconds(session: RouteSession, nowMs = Date.now()) {
  return session.status === 'complete' ? session.durationSeconds : durationAt(session, nowMs);
}
