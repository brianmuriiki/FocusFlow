import { initializeLocalDatabase } from '@/src/database/localDatabase';
import { addDays, localDayBounds, startOfLocalDay, toLocalDateKey } from '@/src/utils/date';

export async function getAnalyticsSummary() {
  const db = await initializeLocalDatabase();
  const [start, end] = localDayBounds(new Date());
  const tasks = await db.getFirstAsync<{ total: number; completedToday: number; pending: number; overdue: number }>(
    `SELECT COUNT(*) total,
      COALESCE(SUM(CASE WHEN completed=1 AND updated_at>=? AND updated_at<? THEN 1 ELSE 0 END),0) completedToday,
      COALESCE(SUM(CASE WHEN completed=0 AND status<>'cancelled' THEN 1 ELSE 0 END),0) pending,
      COALESCE(SUM(CASE WHEN completed=0 AND status<>'cancelled' AND due_at IS NOT NULL AND due_at<? THEN 1 ELSE 0 END),0) overdue
     FROM tasks`,
    start,
    end,
    new Date().toISOString()
  );
  const focus = await db.getFirstAsync<{ seconds: number; sessions: number }>(
    "SELECT COALESCE(SUM(duration_seconds),0) seconds,COUNT(*) sessions FROM focus_sessions WHERE session_type='focus' AND ended_at>=? AND ended_at<?",
    start,
    end
  );
  const water = await db.getFirstAsync<{ ml: number }>(
    'SELECT COALESCE(SUM(amount_ml),0) ml FROM water_logs WHERE consumed_at>=? AND consumed_at<?',
    start,
    end
  );
  const movement = await db.getFirstAsync<{ minutes: number; sessions: number; distanceKm: number }>(
    'SELECT COALESCE(SUM(duration_minutes),0) minutes,COUNT(*) sessions,COALESCE(SUM(distance_km),0) distanceKm FROM activity_records WHERE performed_at>=? AND performed_at<?',
    start,
    end
  );
  const meals = await db.getFirstAsync<{ entries: number; calories: number; protein: number; carbs: number; fat: number }>(
    'SELECT COUNT(*) entries,COALESCE(SUM(calories),0) calories,COALESCE(SUM(protein_g),0) protein,COALESCE(SUM(carbs_g),0) carbs,COALESCE(SUM(fat_g),0) fat FROM meal_entries WHERE consumed_at>=? AND consumed_at<?',
    start,
    end
  );
  const sleep = await db.getFirstAsync<{ minutes: number; sessions: number }>(
    'SELECT COALESCE(SUM(duration_minutes),0) minutes,COUNT(*) sessions FROM sleep_sessions WHERE wake_time>=? AND wake_time<?',
    start,
    end
  );
  const latestWeight = await db.getFirstAsync<{ kg: number }>(
    "SELECT value_kg kg FROM health_metrics WHERE metric_type='weight' ORDER BY measured_at DESC LIMIT 1"
  );
  const today = new Date();
  const todayKey = toLocalDateKey(today);
  const habitRows = await db.getAllAsync<{ schedule_days: string; done: number }>(
    'SELECT h.schedule_days, COALESCE((SELECT completed FROM habit_logs WHERE habit_id=h.id AND local_date=?),0) done FROM habits h WHERE h.archived=0',
    todayKey
  );
  const scheduled = habitRows.filter((row) =>
    (row.schedule_days || '0,1,2,3,4,5,6')
      .split(',')
      .filter(Boolean)
      .map(Number)
      .includes(today.getDay())
  );
  return {
    tasksTotal: tasks?.total ?? 0,
    tasksCompletedToday: tasks?.completedToday ?? 0,
    tasksPending: tasks?.pending ?? 0,
    tasksOverdue: tasks?.overdue ?? 0,
    focusSeconds: focus?.seconds ?? 0,
    focusSessions: focus?.sessions ?? 0,
    waterMl: water?.ml ?? 0,
    movementMinutes: movement?.minutes ?? 0,
    movementSessions: movement?.sessions ?? 0,
    distanceKm: movement?.distanceKm ?? 0,
    mealEntries: meals?.entries ?? 0,
    mealCalories: meals?.calories ?? 0,
    proteinG: meals?.protein ?? 0,
    carbsG: meals?.carbs ?? 0,
    fatG: meals?.fat ?? 0,
    sleepMinutes: sleep?.minutes ?? 0,
    sleepSessions: sleep?.sessions ?? 0,
    latestWeightKg: latestWeight?.kg ?? null,
    habitsTotal: scheduled.length,
    habitsCompleted: scheduled.filter((row) => row.done === 1).length,
  };
}

export type TrendPoint = {
  localDate: string;
  label: string;
  value: number | null;
};

export type RangeAnalytics = {
  days: number;
  tasksCompleted: number;
  tasksPending: number;
  tasksOverdue: number;
  completionRate: number | null;
  focusMinutes: number;
  focusSessions: number;
  workoutsCompleted: number;
  movementMinutes: number;
  distanceKm: number;
  waterTotalMl: number;
  waterDaysLogged: number;
  sleepAvgMinutes: number | null;
  sleepDaysLogged: number;
  caloriesAvg: number | null;
  mealDaysLogged: number;
  latestWeightKg: number | null;
  goalsActive: number;
  goalsCompleted: number;
  focusSeries: TrendPoint[];
  waterSeries: TrendPoint[];
  movementSeries: TrendPoint[];
  caloriesSeries: TrendPoint[];
};

export async function getRangeAnalytics(days: 1 | 7 | 30): Promise<RangeAnalytics> {
  const db = await initializeLocalDatabase();
  const today = startOfLocalDay(new Date());
  const from = addDays(today, -(days - 1));
  const to = addDays(today, 1);
  const startIso = from.toISOString();
  const endIso = to.toISOString();

  const [
    taskStats,
    focusRows,
    waterRows,
    movementRows,
    workoutCount,
    sleepRows,
    mealRows,
    latestWeight,
    goalStats,
  ] = await Promise.all([
    db.getFirstAsync<{ completed: number; pending: number; overdue: number }>(
      `SELECT
        COALESCE(SUM(CASE WHEN completed=1 AND updated_at>=? AND updated_at<? THEN 1 ELSE 0 END),0) completed,
        COALESCE(SUM(CASE WHEN completed=0 AND status<>'cancelled' THEN 1 ELSE 0 END),0) pending,
        COALESCE(SUM(CASE WHEN completed=0 AND status<>'cancelled' AND due_at IS NOT NULL AND due_at<? THEN 1 ELSE 0 END),0) overdue
       FROM tasks`,
      startIso,
      endIso,
      new Date().toISOString()
    ),
    db.getAllAsync<{ ended_at: string; duration_seconds: number }>(
      "SELECT ended_at,duration_seconds FROM focus_sessions WHERE session_type='focus' AND ended_at>=? AND ended_at<?",
      startIso,
      endIso
    ),
    db.getAllAsync<{ consumed_at: string; amount_ml: number }>(
      'SELECT consumed_at,amount_ml FROM water_logs WHERE consumed_at>=? AND consumed_at<?',
      startIso,
      endIso
    ),
    db.getAllAsync<{ performed_at: string; duration_minutes: number; distance_km: number | null }>(
      'SELECT performed_at,duration_minutes,distance_km FROM activity_records WHERE performed_at>=? AND performed_at<?',
      startIso,
      endIso
    ),
    db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) count FROM workout_sessions WHERE completed=1 AND started_at>=? AND started_at<?',
      startIso,
      endIso
    ),
    db.getAllAsync<{ wake_time: string; duration_minutes: number }>(
      'SELECT wake_time,duration_minutes FROM sleep_sessions WHERE wake_time>=? AND wake_time<?',
      startIso,
      endIso
    ),
    db.getAllAsync<{ consumed_at: string; calories: number }>(
      'SELECT consumed_at,calories FROM meal_entries WHERE consumed_at>=? AND consumed_at<?',
      startIso,
      endIso
    ),
    db.getFirstAsync<{ kg: number }>(
      "SELECT value_kg kg FROM health_metrics WHERE metric_type='weight' ORDER BY measured_at DESC LIMIT 1"
    ),
    db.getFirstAsync<{ active: number; completed: number }>(
      'SELECT COALESCE(SUM(CASE WHEN completed=0 THEN 1 ELSE 0 END),0) active, COALESCE(SUM(CASE WHEN completed=1 THEN 1 ELSE 0 END),0) completed FROM goals'
    ),
  ]);

  const bucketFocus = new Map<string, number>();
  const bucketWater = new Map<string, number>();
  const bucketMove = new Map<string, number>();
  const bucketCalories = new Map<string, number>();

  for (const r of focusRows) {
    const key = toLocalDateKey(new Date(r.ended_at));
    bucketFocus.set(key, (bucketFocus.get(key) ?? 0) + r.duration_seconds / 60);
  }
  for (const r of waterRows) {
    const key = toLocalDateKey(new Date(r.consumed_at));
    bucketWater.set(key, (bucketWater.get(key) ?? 0) + r.amount_ml);
  }
  for (const r of movementRows) {
    const key = toLocalDateKey(new Date(r.performed_at));
    bucketMove.set(key, (bucketMove.get(key) ?? 0) + r.duration_minutes);
  }
  for (const r of mealRows) {
    const key = toLocalDateKey(new Date(r.consumed_at));
    bucketCalories.set(key, (bucketCalories.get(key) ?? 0) + r.calories);
  }

  // Always show at most 7 clean columns in bar charts (group 30 days into 6 5-day buckets or last 7 days).
  const chartDays = Math.min(days, 7);
  const focusSeries: TrendPoint[] = [];
  const waterSeries: TrendPoint[] = [];
  const movementSeries: TrendPoint[] = [];
  const caloriesSeries: TrendPoint[] = [];

  for (let i = chartDays - 1; i >= 0; i -= 1) {
    const d = addDays(today, -i);
    const key = toLocalDateKey(d);
    const label = chartDays === 1 ? 'Today' : d.toLocaleDateString([], { weekday: 'short' });
    focusSeries.push({ localDate: key, label, value: bucketFocus.has(key) ? Math.round(bucketFocus.get(key)!) : null });
    waterSeries.push({ localDate: key, label, value: bucketWater.has(key) ? bucketWater.get(key)! : null });
    movementSeries.push({ localDate: key, label, value: bucketMove.has(key) ? bucketMove.get(key)! : null });
    caloriesSeries.push({ localDate: key, label, value: bucketCalories.has(key) ? Math.round(bucketCalories.get(key)!) : null });
  }

  const completed = taskStats?.completed ?? 0;
  const pending = taskStats?.pending ?? 0;
  const completionRate = completed + pending > 0 ? Math.round((completed / (completed + pending)) * 100) : null;

  const sleepMinutesTotal = sleepRows.reduce((s, r) => s + r.duration_minutes, 0);
  const mealCaloriesTotal = [...bucketCalories.values()].reduce((s, v) => s + v, 0);

  return {
    days,
    tasksCompleted: completed,
    tasksPending: pending,
    tasksOverdue: taskStats?.overdue ?? 0,
    completionRate,
    focusMinutes: Math.round(focusRows.reduce((s, r) => s + r.duration_seconds / 60, 0)),
    focusSessions: focusRows.length,
    workoutsCompleted: workoutCount?.count ?? 0,
    movementMinutes: movementRows.reduce((s, r) => s + r.duration_minutes, 0),
    distanceKm: movementRows.reduce((s, r) => s + (r.distance_km ?? 0), 0),
    waterTotalMl: waterRows.reduce((s, r) => s + r.amount_ml, 0),
    waterDaysLogged: bucketWater.size,
    sleepAvgMinutes: sleepRows.length > 0 ? Math.round(sleepMinutesTotal / sleepRows.length) : null,
    sleepDaysLogged: sleepRows.length,
    caloriesAvg: bucketCalories.size > 0 ? Math.round(mealCaloriesTotal / bucketCalories.size) : null,
    mealDaysLogged: bucketCalories.size,
    latestWeightKg: latestWeight?.kg ?? null,
    goalsActive: goalStats?.active ?? 0,
    goalsCompleted: goalStats?.completed ?? 0,
    focusSeries,
    waterSeries,
    movementSeries,
    caloriesSeries,
  };
}
