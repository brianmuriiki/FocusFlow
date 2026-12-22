import { initializeLocalDatabase } from '@/src/database/localDatabase';
import { ExerciseCategory, ExerciseDifficulty } from '@/src/features/fitness/exerciseCatalog';
import { calculateSessionTotals, computePersonalRecords, ExercisePR } from '@/src/features/fitness/workoutMath';
import { generateId } from '@/src/utils/id';

export type Exercise = {
  id: string;
  name: string;
  category: ExerciseCategory | string;
  muscleGroup: string;
  equipment: string;
  difficulty: ExerciseDifficulty;
  description: string;
  instructions: string;
  source: 'catalog' | 'custom';
};

export type WorkoutPlanExercise = {
  id: string;
  planId: string;
  exerciseId: string | null;
  exerciseName: string;
  sortOrder: number;
  targetSets: number;
  targetReps: string;
  restSeconds: number;
};

export type WorkoutPlan = {
  id: string;
  name: string;
  description: string;
  scheduleDays: number[];
  exercises: WorkoutPlanExercise[];
  createdAt: string;
  updatedAt: string;
};

export type WorkoutSet = {
  id: string;
  sessionId: string;
  exerciseId: string | null;
  exerciseName: string;
  setNumber: number;
  reps: number;
  weightKg: number;
  restSeconds: number;
  notes: string;
  createdAt: string;
};

export type WorkoutSession = {
  id: string;
  planId: string | null;
  title: string;
  notes: string;
  startedAt: string;
  endedAt: string | null;
  durationMinutes: number;
  completed: boolean;
  sets: WorkoutSet[];
  totalSets: number;
  totalReps: number;
  totalVolumeKg: number;
};

const parseSchedule = (value: string) =>
  value
    .split(',')
    .filter(Boolean)
    .map(Number)
    .filter((n) => Number.isInteger(n) && n >= 0 && n <= 6)
    .sort((a, b) => a - b);

export async function listExercises(filters: { category?: string; query?: string } = {}): Promise<Exercise[]> {
  const db = await initializeLocalDatabase();
  const clauses: string[] = [];
  const params: string[] = [];
  if (filters.category && filters.category !== 'All') {
    clauses.push('category=?');
    params.push(filters.category);
  }
  if (filters.query?.trim()) {
    const term = `%${filters.query.trim()}%`;
    clauses.push('(name LIKE ? OR muscle_group LIKE ? OR equipment LIKE ?)');
    params.push(term, term, term);
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const rows = await db.getAllAsync<{
    id: string;
    name: string;
    category: string;
    muscle_group: string;
    equipment: string;
    difficulty: ExerciseDifficulty;
    description: string;
    instructions: string;
    source: 'catalog' | 'custom';
  }>(
    `SELECT id,name,category,muscle_group,equipment,difficulty,description,instructions,source
     FROM exercises ${where} ORDER BY source DESC, category, name LIMIT 200`,
    ...params
  );
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    category: row.category,
    muscleGroup: row.muscle_group,
    equipment: row.equipment,
    difficulty: row.difficulty,
    description: row.description,
    instructions: row.instructions,
    source: row.source,
  }));
}

export async function createCustomExercise(input: {
  name: string;
  category: string;
  muscleGroup?: string;
  equipment?: string;
  difficulty?: ExerciseDifficulty;
  description?: string;
  instructions?: string;
}) {
  const name = input.name.trim();
  if (!name) throw new Error('Enter an exercise name.');
  const db = await initializeLocalDatabase();
  const id = generateId();
  await db.runAsync(
    'INSERT INTO exercises(id,name,category,muscle_group,equipment,difficulty,description,instructions,source,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)',
    id,
    name,
    input.category.trim() || 'Full body',
    (input.muscleGroup ?? '').trim(),
    (input.equipment ?? '').trim() || 'Bodyweight',
    input.difficulty ?? 'beginner',
    (input.description ?? '').trim(),
    (input.instructions ?? '').trim(),
    'custom',
    new Date().toISOString()
  );
  return id;
}

export async function deleteCustomExercise(id: string) {
  const db = await initializeLocalDatabase();
  await db.runAsync("DELETE FROM exercises WHERE id=? AND source='custom'", id);
}

export async function listWorkoutPlans(): Promise<WorkoutPlan[]> {
  const db = await initializeLocalDatabase();
  const plans = await db.getAllAsync<{
    id: string;
    name: string;
    description: string;
    schedule_days: string;
    created_at: string;
    updated_at: string;
  }>('SELECT id,name,description,schedule_days,created_at,updated_at FROM workout_plans ORDER BY updated_at DESC');

  const items = await db.getAllAsync<{
    id: string;
    plan_id: string;
    exercise_id: string | null;
    exercise_name: string;
    sort_order: number;
    target_sets: number;
    target_reps: string;
    rest_seconds: number;
  }>(
    'SELECT id,plan_id,exercise_id,exercise_name,sort_order,target_sets,target_reps,rest_seconds FROM workout_plan_exercises ORDER BY sort_order, rowid'
  );

  return plans.map((plan) => ({
    id: plan.id,
    name: plan.name,
    description: plan.description,
    scheduleDays: parseSchedule(plan.schedule_days ?? ''),
    createdAt: plan.created_at,
    updatedAt: plan.updated_at,
    exercises: items
      .filter((item) => item.plan_id === plan.id)
      .map((item) => ({
        id: item.id,
        planId: item.plan_id,
        exerciseId: item.exercise_id,
        exerciseName: item.exercise_name,
        sortOrder: item.sort_order,
        targetSets: item.target_sets,
        targetReps: item.target_reps,
        restSeconds: item.rest_seconds,
      })),
  }));
}

export async function createWorkoutPlan(input: {
  name: string;
  description?: string;
  scheduleDays?: number[];
}) {
  const name = input.name.trim();
  if (!name) throw new Error('Enter a plan name.');
  const now = new Date().toISOString();
  const days = [...new Set((input.scheduleDays ?? []).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort(
    (a, b) => a - b
  );
  const id = generateId();
  const db = await initializeLocalDatabase();
  await db.runAsync(
    'INSERT INTO workout_plans(id,name,description,schedule_days,created_at,updated_at) VALUES(?,?,?,?,?,?)',
    id,
    name,
    (input.description ?? '').trim(),
    days.join(','),
    now,
    now
  );
  return id;
}

export async function deleteWorkoutPlan(id: string) {
  const db = await initializeLocalDatabase();
  await db.runAsync('DELETE FROM workout_plans WHERE id=?', id);
}

export async function addExerciseToPlan(input: {
  planId: string;
  exerciseId?: string | null;
  exerciseName: string;
  targetSets?: number;
  targetReps?: string;
  restSeconds?: number;
}) {
  const name = input.exerciseName.trim();
  if (!name) throw new Error('Select an exercise.');
  const targetSets = input.targetSets ?? 3;
  if (!Number.isInteger(targetSets) || targetSets < 1 || targetSets > 20) {
    throw new Error('Target sets must be between 1 and 20.');
  }
  const restSeconds = input.restSeconds ?? 60;
  if (!Number.isInteger(restSeconds) || restSeconds < 0 || restSeconds > 600) {
    throw new Error('Rest duration must be between 0 and 600 seconds.');
  }
  const db = await initializeLocalDatabase();
  const row = await db.getFirstAsync<{ maxOrder: number }>(
    'SELECT COALESCE(MAX(sort_order),-1) maxOrder FROM workout_plan_exercises WHERE plan_id=?',
    input.planId
  );
  await db.runAsync(
    'INSERT INTO workout_plan_exercises(id,plan_id,exercise_id,exercise_name,sort_order,target_sets,target_reps,rest_seconds) VALUES(?,?,?,?,?,?,?,?)',
    generateId(),
    input.planId,
    input.exerciseId ?? null,
    name,
    (row?.maxOrder ?? -1) + 1,
    targetSets,
    (input.targetReps ?? '10').trim() || '10',
    restSeconds
  );
  await db.runAsync('UPDATE workout_plans SET updated_at=? WHERE id=?', new Date().toISOString(), input.planId);
}

export async function removeExerciseFromPlan(itemId: string) {
  const db = await initializeLocalDatabase();
  await db.runAsync('DELETE FROM workout_plan_exercises WHERE id=?', itemId);
}

export async function createWorkoutSession(input: {
  planId?: string | null;
  title: string;
  notes?: string;
  startedAt?: string;
}): Promise<string> {
  const title = input.title.trim();
  if (!title) throw new Error('Enter a workout title.');
  const id = generateId();
  const db = await initializeLocalDatabase();
  await db.runAsync(
    'INSERT INTO workout_sessions(id,plan_id,title,notes,started_at,duration_minutes,completed) VALUES(?,?,?,?,?,0,0)',
    id,
    input.planId ?? null,
    title,
    (input.notes ?? '').trim(),
    input.startedAt ?? new Date().toISOString()
  );
  return id;
}

export async function getWorkoutSession(id: string): Promise<WorkoutSession | null> {
  const db = await initializeLocalDatabase();
  const row = await db.getFirstAsync<{
    id: string;
    plan_id: string | null;
    title: string;
    notes: string;
    started_at: string;
    ended_at: string | null;
    duration_minutes: number;
    completed: number;
  }>(
    'SELECT id,plan_id,title,notes,started_at,ended_at,duration_minutes,completed FROM workout_sessions WHERE id=?',
    id
  );
  if (!row) return null;
  const setRows = await db.getAllAsync<{
    id: string;
    session_id: string;
    exercise_id: string | null;
    exercise_name: string;
    set_number: number;
    reps: number;
    weight_kg: number;
    rest_seconds: number;
    notes: string;
    created_at: string;
  }>(
    'SELECT id,session_id,exercise_id,exercise_name,set_number,reps,weight_kg,rest_seconds,notes,created_at FROM workout_sets WHERE session_id=? ORDER BY created_at, set_number',
    id
  );
  const sets: WorkoutSet[] = setRows.map((s) => ({
    id: s.id,
    sessionId: s.session_id,
    exerciseId: s.exercise_id,
    exerciseName: s.exercise_name,
    setNumber: s.set_number,
    reps: s.reps,
    weightKg: s.weight_kg,
    restSeconds: s.rest_seconds,
    notes: s.notes,
    createdAt: s.created_at,
  }));
  const totals = calculateSessionTotals(sets);
  return {
    id: row.id,
    planId: row.plan_id,
    title: row.title,
    notes: row.notes,
    startedAt: row.started_at,
    endedAt: row.ended_at,
    durationMinutes: row.duration_minutes,
    completed: row.completed === 1,
    sets,
    ...totals,
  };
}

export async function logWorkoutSet(input: {
  sessionId: string;
  exerciseId?: string | null;
  exerciseName: string;
  reps: number;
  weightKg: number;
  restSeconds?: number;
  notes?: string;
}) {
  const name = input.exerciseName.trim();
  if (!name) throw new Error('Enter an exercise name.');
  if (!Number.isInteger(input.reps) || input.reps < 0 || input.reps > 500) {
    throw new Error('Reps must be a whole number between 0 and 500.');
  }
  if (!Number.isFinite(input.weightKg) || input.weightKg < 0 || input.weightKg > 1500) {
    throw new Error('Weight must be zero or greater.');
  }
  const db = await initializeLocalDatabase();
  const countRow = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) count FROM workout_sets WHERE session_id=? AND exercise_name=?',
    input.sessionId,
    name
  );
  await db.runAsync(
    'INSERT INTO workout_sets(id,session_id,exercise_id,exercise_name,set_number,reps,weight_kg,rest_seconds,notes,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)',
    generateId(),
    input.sessionId,
    input.exerciseId ?? null,
    name,
    (countRow?.count ?? 0) + 1,
    input.reps,
    input.weightKg,
    input.restSeconds ?? 60,
    (input.notes ?? '').trim(),
    new Date().toISOString()
  );
}

export async function deleteWorkoutSet(setId: string) {
  const db = await initializeLocalDatabase();
  await db.runAsync('DELETE FROM workout_sets WHERE id=?', setId);
}

export async function completeWorkoutSession(sessionId: string, notes?: string) {
  const db = await initializeLocalDatabase();
  const session = await db.getFirstAsync<{ started_at: string; title: string }>(
    'SELECT started_at,title FROM workout_sessions WHERE id=?',
    sessionId
  );
  if (!session) throw new Error('Workout session not found.');
  const now = new Date();
  const durationMinutes = Math.max(
    1,
    Math.round((now.getTime() - new Date(session.started_at).getTime()) / 60000)
  );
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      'UPDATE workout_sessions SET completed=1,ended_at=?,duration_minutes=?,notes=COALESCE(?,notes) WHERE id=?',
      now.toISOString(),
      durationMinutes,
      notes !== undefined ? notes.trim() : null,
      sessionId
    );
    // Also record into activity_records so daily movement summaries stay connected.
    await db.runAsync(
      'INSERT INTO activity_records(id,activity_type,title,duration_minutes,distance_km,notes,performed_at,source) VALUES(?,?,?,?,NULL,?,?,?)',
      generateId(),
      'workout',
      session.title,
      durationMinutes,
      'Logged from Workout Session',
      now.toISOString(),
      'manual'
    );
  });
}

export async function deleteWorkoutSession(id: string) {
  const db = await initializeLocalDatabase();
  await db.runAsync('DELETE FROM workout_sessions WHERE id=?', id);
}

export async function listWorkoutHistory(limit = 30): Promise<WorkoutSession[]> {
  const db = await initializeLocalDatabase();
  const rows = await db.getAllAsync<{
    id: string;
    plan_id: string | null;
    title: string;
    notes: string;
    started_at: string;
    ended_at: string | null;
    duration_minutes: number;
    completed: number;
  }>(
    'SELECT id,plan_id,title,notes,started_at,ended_at,duration_minutes,completed FROM workout_sessions ORDER BY started_at DESC LIMIT ?',
    limit
  );
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.id);
  const placeholders = ids.map(() => '?').join(',');
  const setRows = await db.getAllAsync<{
    id: string;
    session_id: string;
    exercise_id: string | null;
    exercise_name: string;
    set_number: number;
    reps: number;
    weight_kg: number;
    rest_seconds: number;
    notes: string;
    created_at: string;
  }>(
    `SELECT id,session_id,exercise_id,exercise_name,set_number,reps,weight_kg,rest_seconds,notes,created_at
     FROM workout_sets WHERE session_id IN (${placeholders}) ORDER BY created_at, set_number`,
    ...ids
  );
  return rows.map((row) => {
    const sets: WorkoutSet[] = setRows
      .filter((s) => s.session_id === row.id)
      .map((s) => ({
        id: s.id,
        sessionId: s.session_id,
        exerciseId: s.exercise_id,
        exerciseName: s.exercise_name,
        setNumber: s.set_number,
        reps: s.reps,
        weightKg: s.weight_kg,
        restSeconds: s.rest_seconds,
        notes: s.notes,
        createdAt: s.created_at,
      }));
    const totals = calculateSessionTotals(sets);
    return {
      id: row.id,
      planId: row.plan_id,
      title: row.title,
      notes: row.notes,
      startedAt: row.started_at,
      endedAt: row.ended_at,
      durationMinutes: row.duration_minutes,
      completed: row.completed === 1,
      sets,
      ...totals,
    };
  });
}

export async function listPersonalRecords(): Promise<ExercisePR[]> {
  const db = await initializeLocalDatabase();
  const rows = await db.getAllAsync<{ exercise_name: string; reps: number; weight_kg: number }>(
    'SELECT exercise_name,reps,weight_kg FROM workout_sets'
  );
  return computePersonalRecords(
    rows.map((r) => ({ exerciseName: r.exercise_name, reps: r.reps, weightKg: r.weight_kg }))
  );
}
