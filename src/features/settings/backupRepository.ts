import { initializeLocalDatabase, reseedCatalogRecords } from '@/src/database/localDatabase';

const tableColumns = {
  projects: ['id', 'name', 'color', 'created_at'],
  tasks: ['id', 'title', 'notes', 'category', 'priority', 'status', 'due_at', 'project_id', 'completed', 'created_at', 'updated_at'],
  focus_sessions: ['id', 'started_at', 'ended_at', 'duration_seconds', 'session_type', 'completed', 'task_id', 'task_title'],
  focus_timer: ['id', 'status', 'started_at_ms', 'remaining_ms', 'duration_ms', 'session_id', 'session_started_at', 'session_type', 'task_id', 'task_title'],
  habits: ['id', 'title', 'schedule_days', 'created_at', 'archived'],
  goals: ['id', 'title', 'description', 'category', 'target_value', 'current_value', 'unit', 'start_date', 'target_date', 'completed', 'created_at'],
  goal_milestones: ['id', 'goal_id', 'title', 'target_value', 'completed'],
  habit_logs: ['id', 'habit_id', 'local_date', 'completed', 'created_at'],
  water_logs: ['id', 'amount_ml', 'consumed_at'],
  health_metrics: ['id', 'metric_type', 'value_kg', 'measured_at', 'source'],
  sleep_sessions: ['id', 'sleep_start', 'wake_time', 'duration_minutes', 'source'],
  wellness_logs: ['id', 'mood', 'energy', 'notes', 'checked_at'],
  health_goals: ['id', 'metric_type', 'target_value', 'updated_at'],
  local_settings: ['key', 'value'],
  foods: ['id', 'name', 'serving_size', 'serving_unit', 'calories', 'protein_g', 'carbs_g', 'fat_g', 'source', 'source_label', 'created_at'],
  meal_entries: ['id', 'food_name', 'meal_type', 'quantity', 'serving_unit', 'calories', 'protein_g', 'carbs_g', 'fat_g', 'source_label', 'consumed_at'],
  meal_plans: ['id', 'planned_date', 'meal_type', 'food_name', 'quantity', 'serving_unit', 'calories', 'protein_g', 'carbs_g', 'fat_g', 'logged', 'created_at'],
  exercises: ['id', 'name', 'category', 'muscle_group', 'equipment', 'difficulty', 'description', 'instructions', 'source', 'created_at'],
  workout_plans: ['id', 'name', 'description', 'schedule_days', 'created_at', 'updated_at'],
  workout_plan_exercises: ['id', 'plan_id', 'exercise_id', 'exercise_name', 'sort_order', 'target_sets', 'target_reps', 'rest_seconds'],
  workout_sessions: ['id', 'plan_id', 'title', 'notes', 'started_at', 'ended_at', 'duration_minutes', 'completed'],
  workout_sets: ['id', 'session_id', 'exercise_id', 'exercise_name', 'set_number', 'reps', 'weight_kg', 'rest_seconds', 'notes', 'created_at'],
  activity_records: ['id', 'activity_type', 'title', 'duration_minutes', 'distance_km', 'notes', 'performed_at', 'source'],
  news_articles: ['id', 'url', 'title', 'excerpt', 'publisher', 'category', 'published_at', 'fetched_at', 'saved'],
  news_reads: ['article_id', 'read_at'],
  calendar_events: ['id', 'title', 'notes', 'event_type', 'starts_at', 'ends_at', 'created_at'],
} as const;

type TableName = keyof typeof tableColumns;
const V1_REQUIRED_TABLES: TableName[] = [
  'projects', 'tasks', 'focus_sessions', 'focus_timer', 'habits', 'goals',
  'goal_milestones', 'habit_logs', 'water_logs', 'health_metrics', 'sleep_sessions',
  'wellness_logs', 'local_settings', 'meal_entries', 'activity_records',
  'news_articles', 'news_reads', 'calendar_events',
];

type Backup = {
  format: 'focusflow-local-backup';
  version: 1 | 2;
  exportedAt: string;
  tables: Partial<Record<TableName, Record<string, unknown>[]>>;
};

const tableNames = Object.keys(tableColumns) as TableName[];

export async function createLocalBackup(): Promise<string> {
  const db = await initializeLocalDatabase();
  const tables: Backup['tables'] = {};
  for (const name of tableNames) {
    tables[name] = await db.getAllAsync<Record<string, unknown>>(`SELECT * FROM ${name}`);
  }
  const backup: Backup = {
    format: 'focusflow-local-backup',
    version: 2,
    exportedAt: new Date().toISOString(),
    tables,
  };
  return JSON.stringify(backup, null, 2);
}

export async function restoreLocalBackup(json: string) {
  if (json.length > 50_000_000) throw new Error('This backup is larger than the 50 MB limit.');
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    throw new Error('The selected file is not valid JSON.');
  }
  if (!parsed || typeof parsed !== 'object') throw new Error('This file is not a FocusFlow backup.');
  const backup = parsed as Partial<Backup>;
  if (
    backup.format !== 'focusflow-local-backup' ||
    (backup.version !== 1 && backup.version !== 2) ||
    !backup.tables ||
    typeof backup.tables !== 'object'
  ) {
    throw new Error('This file is not a supported FocusFlow backup.');
  }

  const tables = backup.tables;
  const required = backup.version === 1 ? V1_REQUIRED_TABLES : tableNames;
  for (const name of required) {
    if (!Array.isArray(tables[name])) throw new Error(`The backup is missing the ${name} table.`);
  }

  for (const name of tableNames) {
    const rows = tables[name];
    if (!rows) continue;
    if (!Array.isArray(rows)) throw new Error(`The backup has an invalid ${name} table.`);
    const allowed = new Set<string>(tableColumns[name]);
    for (const row of rows) {
      if (
        !row ||
        typeof row !== 'object' ||
        Array.isArray(row) ||
        Object.keys(row).some((key) => !allowed.has(key))
      ) {
        throw new Error(`The backup contains an invalid ${name} record.`);
      }
    }
  }

  const db = await initializeLocalDatabase();
  await db.withTransactionAsync(async () => {
    await db.execAsync(`
      DELETE FROM news_reads;
      DELETE FROM news_articles;
      DELETE FROM calendar_events;
      DELETE FROM focus_timer;
      DELETE FROM focus_sessions;
      DELETE FROM workout_sets;
      DELETE FROM workout_sessions;
      DELETE FROM workout_plan_exercises;
      DELETE FROM workout_plans;
      DELETE FROM exercises;
      DELETE FROM goal_milestones;
      DELETE FROM habit_logs;
      DELETE FROM tasks;
      DELETE FROM projects;
      DELETE FROM goals;
      DELETE FROM habits;
      DELETE FROM water_logs;
      DELETE FROM health_metrics;
      DELETE FROM sleep_sessions;
      DELETE FROM wellness_logs;
      DELETE FROM health_goals;
      DELETE FROM meal_plans;
      DELETE FROM meal_entries;
      DELETE FROM foods;
      DELETE FROM activity_records;
      DELETE FROM local_settings;
    `);
    for (const name of tableNames) {
      const rows = tables[name];
      if (!rows) continue;
      for (const row of rows) {
        const columns = tableColumns[name].filter((column) =>
          Object.prototype.hasOwnProperty.call(row, column)
        );
        if (columns.length === 0) throw new Error(`The backup contains an empty ${name} record.`);
        const placeholders = columns.map(() => '?').join(',');
        await db.runAsync(
          `INSERT INTO ${name}(${columns.join(',')}) VALUES(${placeholders})`,
          ...columns.map((column) => row[column] as string | number | null)
        );
      }
    }
  });

  // Restore starter catalogs if a v1 backup didn't contain them.
  if (backup.version === 1) {
    await reseedCatalogRecords();
  }
}
