import * as SQLite from 'expo-sqlite';
import { STARTER_EXERCISES } from '@/src/features/fitness/exerciseCatalog';
import { STARTER_FOODS } from '@/src/features/nutrition/foodCatalog';

export const DATABASE_SCHEMA_VERSION = 3;

let database: SQLite.SQLiteDatabase | null = null;
let initPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function runMigrations(db: SQLite.SQLiteDatabase) {
  await db.execAsync(`
    PRAGMA journal_mode=WAL;
    PRAGMA foreign_keys=ON;

    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      color TEXT NOT NULL DEFAULT '#16856A',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY NOT NULL,
      title TEXT NOT NULL CHECK(length(trim(title))>0),
      notes TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT 'Personal',
      priority TEXT NOT NULL DEFAULT 'medium' CHECK(priority IN ('low','medium','high','urgent')),
      status TEXT NOT NULL DEFAULT 'not_started' CHECK(status IN ('not_started','in_progress','completed','cancelled')),
      due_at TEXT,
      project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
      completed INTEGER NOT NULL DEFAULT 0 CHECK(completed IN (0,1)),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS tasks_due_idx ON tasks(completed,due_at);

    CREATE TABLE IF NOT EXISTS focus_sessions (
      id TEXT PRIMARY KEY NOT NULL,
      started_at TEXT NOT NULL,
      ended_at TEXT NOT NULL,
      duration_seconds INTEGER NOT NULL,
      session_type TEXT NOT NULL DEFAULT 'focus',
      completed INTEGER NOT NULL,
      task_id TEXT,
      task_title TEXT NOT NULL DEFAULT ''
    );
    CREATE INDEX IF NOT EXISTS focus_sessions_ended_idx ON focus_sessions(ended_at);

    CREATE TABLE IF NOT EXISTS focus_timer (
      id INTEGER PRIMARY KEY CHECK(id=1),
      status TEXT NOT NULL,
      started_at_ms INTEGER,
      remaining_ms INTEGER NOT NULL,
      duration_ms INTEGER NOT NULL,
      session_id TEXT NOT NULL,
      session_started_at TEXT NOT NULL,
      session_type TEXT NOT NULL DEFAULT 'focus',
      task_id TEXT,
      task_title TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS habits (
      id TEXT PRIMARY KEY NOT NULL,
      title TEXT NOT NULL,
      schedule_days TEXT NOT NULL DEFAULT '0,1,2,3,4,5,6',
      created_at TEXT NOT NULL,
      archived INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS habit_logs (
      id TEXT PRIMARY KEY NOT NULL,
      habit_id TEXT NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
      local_date TEXT NOT NULL,
      completed INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      UNIQUE(habit_id,local_date)
    );
    CREATE INDEX IF NOT EXISTS habit_logs_date_idx ON habit_logs(local_date);

    CREATE TABLE IF NOT EXISTS goals (
      id TEXT PRIMARY KEY NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL,
      target_value REAL NOT NULL CHECK(target_value>0),
      current_value REAL NOT NULL DEFAULT 0 CHECK(current_value>=0),
      unit TEXT NOT NULL DEFAULT '',
      start_date TEXT NOT NULL,
      target_date TEXT,
      completed INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS goal_milestones (
      id TEXT PRIMARY KEY NOT NULL,
      goal_id TEXT NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      target_value REAL,
      completed INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS water_logs (
      id TEXT PRIMARY KEY NOT NULL,
      amount_ml INTEGER NOT NULL CHECK(amount_ml>0),
      consumed_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS water_time_idx ON water_logs(consumed_at);

    CREATE TABLE IF NOT EXISTS health_metrics (
      id TEXT PRIMARY KEY NOT NULL,
      metric_type TEXT NOT NULL CHECK(metric_type IN ('weight')),
      value_kg REAL NOT NULL CHECK(value_kg>0),
      measured_at TEXT NOT NULL,
      source TEXT NOT NULL DEFAULT 'manual'
    );
    CREATE INDEX IF NOT EXISTS health_metrics_time_idx ON health_metrics(metric_type,measured_at);

    CREATE TABLE IF NOT EXISTS sleep_sessions (
      id TEXT PRIMARY KEY NOT NULL,
      sleep_start TEXT NOT NULL,
      wake_time TEXT NOT NULL,
      duration_minutes INTEGER NOT NULL CHECK(duration_minutes>0),
      source TEXT NOT NULL DEFAULT 'manual'
    );
    CREATE INDEX IF NOT EXISTS sleep_time_idx ON sleep_sessions(wake_time);

    CREATE TABLE IF NOT EXISTS wellness_logs (
      id TEXT PRIMARY KEY NOT NULL,
      mood INTEGER NOT NULL CHECK(mood BETWEEN 1 AND 5),
      energy INTEGER NOT NULL CHECK(energy BETWEEN 1 AND 5),
      notes TEXT NOT NULL DEFAULT '',
      checked_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS health_goals (
      id TEXT PRIMARY KEY NOT NULL,
      metric_type TEXT NOT NULL UNIQUE CHECK(metric_type IN ('weight_kg','sleep_minutes','water_ml','active_minutes')),
      target_value REAL NOT NULL CHECK(target_value>0),
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS local_settings (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS foods (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL CHECK(length(trim(name))>0),
      serving_size REAL NOT NULL CHECK(serving_size>0),
      serving_unit TEXT NOT NULL DEFAULT 'serving',
      calories REAL NOT NULL CHECK(calories>=0),
      protein_g REAL NOT NULL CHECK(protein_g>=0),
      carbs_g REAL NOT NULL CHECK(carbs_g>=0),
      fat_g REAL NOT NULL CHECK(fat_g>=0),
      source TEXT NOT NULL DEFAULT 'custom' CHECK(source IN ('catalog','custom')),
      source_label TEXT NOT NULL DEFAULT 'Custom entry',
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS foods_name_idx ON foods(name);

    CREATE TABLE IF NOT EXISTS meal_entries (
      id TEXT PRIMARY KEY NOT NULL,
      food_name TEXT NOT NULL,
      meal_type TEXT NOT NULL CHECK(meal_type IN ('breakfast','lunch','dinner','snack')),
      quantity REAL NOT NULL CHECK(quantity>0),
      serving_unit TEXT NOT NULL DEFAULT 'serving',
      calories REAL NOT NULL CHECK(calories>=0),
      protein_g REAL NOT NULL CHECK(protein_g>=0),
      carbs_g REAL NOT NULL CHECK(carbs_g>=0),
      fat_g REAL NOT NULL CHECK(fat_g>=0),
      source_label TEXT NOT NULL DEFAULT 'Manual entry',
      consumed_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS meals_time_idx ON meal_entries(consumed_at);

    CREATE TABLE IF NOT EXISTS meal_plans (
      id TEXT PRIMARY KEY NOT NULL,
      planned_date TEXT NOT NULL,
      meal_type TEXT NOT NULL CHECK(meal_type IN ('breakfast','lunch','dinner','snack')),
      food_name TEXT NOT NULL,
      quantity REAL NOT NULL CHECK(quantity>0),
      serving_unit TEXT NOT NULL DEFAULT 'serving',
      calories REAL NOT NULL CHECK(calories>=0),
      protein_g REAL NOT NULL CHECK(protein_g>=0),
      carbs_g REAL NOT NULL CHECK(carbs_g>=0),
      fat_g REAL NOT NULL CHECK(fat_g>=0),
      logged INTEGER NOT NULL DEFAULT 0 CHECK(logged IN (0,1)),
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS meal_plans_date_idx ON meal_plans(planned_date);

    CREATE TABLE IF NOT EXISTS exercises (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL CHECK(length(trim(name))>0),
      category TEXT NOT NULL,
      muscle_group TEXT NOT NULL DEFAULT '',
      equipment TEXT NOT NULL DEFAULT 'Bodyweight',
      difficulty TEXT NOT NULL DEFAULT 'beginner' CHECK(difficulty IN ('beginner','intermediate','advanced')),
      description TEXT NOT NULL DEFAULT '',
      instructions TEXT NOT NULL DEFAULT '',
      source TEXT NOT NULL DEFAULT 'catalog' CHECK(source IN ('catalog','custom')),
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS exercises_category_idx ON exercises(category);

    CREATE TABLE IF NOT EXISTS workout_plans (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL CHECK(length(trim(name))>0),
      description TEXT NOT NULL DEFAULT '',
      schedule_days TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS workout_plan_exercises (
      id TEXT PRIMARY KEY NOT NULL,
      plan_id TEXT NOT NULL REFERENCES workout_plans(id) ON DELETE CASCADE,
      exercise_id TEXT REFERENCES exercises(id) ON DELETE SET NULL,
      exercise_name TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      target_sets INTEGER NOT NULL DEFAULT 3 CHECK(target_sets>=1),
      target_reps TEXT NOT NULL DEFAULT '10',
      rest_seconds INTEGER NOT NULL DEFAULT 60 CHECK(rest_seconds>=0)
    );
    CREATE INDEX IF NOT EXISTS wpe_plan_idx ON workout_plan_exercises(plan_id,sort_order);

    CREATE TABLE IF NOT EXISTS workout_sessions (
      id TEXT PRIMARY KEY NOT NULL,
      plan_id TEXT REFERENCES workout_plans(id) ON DELETE SET NULL,
      title TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      started_at TEXT NOT NULL,
      ended_at TEXT,
      duration_minutes INTEGER NOT NULL DEFAULT 0,
      completed INTEGER NOT NULL DEFAULT 0 CHECK(completed IN (0,1))
    );
    CREATE INDEX IF NOT EXISTS ws_started_idx ON workout_sessions(started_at);

    CREATE TABLE IF NOT EXISTS workout_sets (
      id TEXT PRIMARY KEY NOT NULL,
      session_id TEXT NOT NULL REFERENCES workout_sessions(id) ON DELETE CASCADE,
      exercise_id TEXT REFERENCES exercises(id) ON DELETE SET NULL,
      exercise_name TEXT NOT NULL,
      set_number INTEGER NOT NULL DEFAULT 1,
      reps INTEGER NOT NULL CHECK(reps>=0),
      weight_kg REAL NOT NULL DEFAULT 0 CHECK(weight_kg>=0),
      rest_seconds INTEGER NOT NULL DEFAULT 60,
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS workout_sets_session_idx ON workout_sets(session_id);
    CREATE INDEX IF NOT EXISTS workout_sets_exercise_idx ON workout_sets(exercise_name);

    CREATE TABLE IF NOT EXISTS activity_records (
      id TEXT PRIMARY KEY NOT NULL,
      activity_type TEXT NOT NULL,
      title TEXT NOT NULL,
      duration_minutes INTEGER NOT NULL CHECK(duration_minutes>0),
      distance_km REAL,
      notes TEXT NOT NULL DEFAULT '',
      performed_at TEXT NOT NULL,
      source TEXT NOT NULL DEFAULT 'manual'
    );
    CREATE INDEX IF NOT EXISTS activities_time_idx ON activity_records(performed_at);

    CREATE TABLE IF NOT EXISTS news_articles (
      id TEXT PRIMARY KEY NOT NULL,
      url TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      excerpt TEXT NOT NULL DEFAULT '',
      publisher TEXT NOT NULL,
      category TEXT NOT NULL,
      published_at TEXT,
      fetched_at TEXT NOT NULL,
      saved INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS news_reads (
      article_id TEXT PRIMARY KEY NOT NULL REFERENCES news_articles(id) ON DELETE CASCADE,
      read_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS calendar_events (
      id TEXT PRIMARY KEY NOT NULL,
      title TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      event_type TEXT NOT NULL DEFAULT 'event',
      starts_at TEXT NOT NULL,
      ends_at TEXT,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS calendar_events_start_idx ON calendar_events(starts_at);

    CREATE TABLE IF NOT EXISTS route_sessions (
      id TEXT PRIMARY KEY NOT NULL,
      activity_type TEXT NOT NULL CHECK(activity_type IN ('walk','ride')),
      started_at TEXT NOT NULL,
      ended_at TEXT,
      status TEXT NOT NULL CHECK(status IN ('recording','paused','complete')),
      paused_at TEXT,
      paused_seconds INTEGER NOT NULL DEFAULT 0 CHECK(paused_seconds>=0),
      duration_seconds INTEGER NOT NULL DEFAULT 0 CHECK(duration_seconds>=0),
      distance_m REAL NOT NULL DEFAULT 0 CHECK(distance_m>=0)
    );
    CREATE INDEX IF NOT EXISTS route_sessions_started_idx ON route_sessions(started_at DESC);

    CREATE TABLE IF NOT EXISTS route_points (
      session_id TEXT NOT NULL REFERENCES route_sessions(id) ON DELETE CASCADE,
      sequence INTEGER NOT NULL,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      altitude_m REAL,
      accuracy_m REAL NOT NULL,
      speed_mps REAL,
      recorded_at TEXT NOT NULL,
      PRIMARY KEY(session_id, sequence)
    );
    CREATE INDEX IF NOT EXISTS route_points_session_idx ON route_points(session_id,sequence);
  `);

  // Ensure columns added after initial schema exist on upgraded databases.
  const ensureColumn = async (table: string, column: string, definition: string) => {
    const columns = await db.getAllAsync<{ name: string }>(`PRAGMA table_info(${table})`);
    if (!columns.some((col) => col.name === column)) {
      await db.execAsync(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
    }
  };

  await ensureColumn('habits', 'schedule_days', "TEXT NOT NULL DEFAULT '0,1,2,3,4,5,6'");
  await ensureColumn('tasks', 'project_id', 'TEXT REFERENCES projects(id) ON DELETE SET NULL');
  await ensureColumn('tasks', 'category', "TEXT NOT NULL DEFAULT 'Personal'");
  await ensureColumn('tasks', 'status', "TEXT NOT NULL DEFAULT 'not_started'");
  await ensureColumn('focus_sessions', 'session_type', "TEXT NOT NULL DEFAULT 'focus'");
  await ensureColumn('focus_sessions', 'task_id', 'TEXT');
  await ensureColumn('focus_sessions', 'task_title', "TEXT NOT NULL DEFAULT ''");
  await ensureColumn('focus_timer', 'session_started_at', "TEXT NOT NULL DEFAULT ''");
  await ensureColumn('focus_timer', 'session_type', "TEXT NOT NULL DEFAULT 'focus'");
  await ensureColumn('focus_timer', 'task_id', 'TEXT');
  await ensureColumn('focus_timer', 'task_title', "TEXT NOT NULL DEFAULT ''");
  await ensureColumn('meal_entries', 'source_label', "TEXT NOT NULL DEFAULT 'Manual entry'");
  await ensureColumn('calendar_events', 'event_type', "TEXT NOT NULL DEFAULT 'event'");

  // Backfill task status from completed flag on legacy rows.
  await db.execAsync(
    "UPDATE tasks SET status='completed' WHERE completed=1 AND status='not_started';"
  );

  // Seed starter exercises and foods idempotently.
  const now = new Date().toISOString();
  await db.withTransactionAsync(async () => {
    for (const exercise of STARTER_EXERCISES) {
      await db.runAsync(
        'INSERT OR IGNORE INTO exercises(id,name,category,muscle_group,equipment,difficulty,description,instructions,source,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)',
        exercise.id,
        exercise.name,
        exercise.category,
        exercise.muscleGroup,
        exercise.equipment,
        exercise.difficulty,
        exercise.description,
        exercise.instructions,
        'catalog',
        now
      );
    }
    for (const food of STARTER_FOODS) {
      await db.runAsync(
        'INSERT OR IGNORE INTO foods(id,name,serving_size,serving_unit,calories,protein_g,carbs_g,fat_g,source,source_label,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)',
        food.id,
        food.name,
        food.servingSize,
        food.servingUnit,
        food.calories,
        food.proteinG,
        food.carbsG,
        food.fatG,
        'catalog',
        food.sourceLabel,
        now
      );
    }
  });

  await db.execAsync(`PRAGMA user_version = ${DATABASE_SCHEMA_VERSION};`);
}

export async function initializeLocalDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (database) return database;
  if (!initPromise) {
    initPromise = (async () => {
      const db = await SQLite.openDatabaseAsync('focusflow.db');
      await runMigrations(db);
      database = db;
      return db;
    })().catch((error) => {
      initPromise = null;
      throw error;
    });
  }
  return initPromise;
}

export async function reseedCatalogRecords(): Promise<void> {
  const db = await initializeLocalDatabase();
  const now = new Date().toISOString();
  await db.withTransactionAsync(async () => {
    for (const exercise of STARTER_EXERCISES) {
      await db.runAsync(
        'INSERT OR IGNORE INTO exercises(id,name,category,muscle_group,equipment,difficulty,description,instructions,source,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)',
        exercise.id,
        exercise.name,
        exercise.category,
        exercise.muscleGroup,
        exercise.equipment,
        exercise.difficulty,
        exercise.description,
        exercise.instructions,
        'catalog',
        now
      );
    }
    for (const food of STARTER_FOODS) {
      await db.runAsync(
        'INSERT OR IGNORE INTO foods(id,name,serving_size,serving_unit,calories,protein_g,carbs_g,fat_g,source,source_label,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)',
        food.id,
        food.name,
        food.servingSize,
        food.servingUnit,
        food.calories,
        food.proteinG,
        food.carbsG,
        food.fatG,
        'catalog',
        food.sourceLabel,
        now
      );
    }
  });
}
