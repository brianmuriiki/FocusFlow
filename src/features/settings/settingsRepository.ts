import { initializeLocalDatabase, reseedCatalogRecords } from '@/src/database/localDatabase';

export type ThemeMode = 'system' | 'light' | 'dark';

export type NotificationPreferences = {
  tasks: boolean;
  focus: boolean;
  habits: boolean;
  workouts: boolean;
  water: boolean;
  events: boolean;
  waterIntervalHours: number;
  dailyDigestTime: string;
};

export type Preferences = {
  displayName: string;
  weightUnit: 'kg' | 'lb';
  distanceUnit: 'km' | 'mi';
  themeMode: ThemeMode;
  newsCategories: string[];
  activityPersonalization: boolean;
};

export type NutritionGoals = { calories: number; proteinG: number; carbsG: number; fatG: number };
export type FocusDurations = {
  focus: number;
  shortBreak: number;
  longBreak: number;
  sessionsBeforeLongBreak: number;
};

export const DEFAULT_NEWS_CATEGORIES = ['Technology', 'Business', 'Science', 'Health', 'Productivity'];

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  tasks: true,
  focus: true,
  habits: true,
  workouts: false,
  water: false,
  events: true,
  waterIntervalHours: 2,
  dailyDigestTime: '08:00',
};

const defaults: Preferences = {
  displayName: '',
  weightUnit: 'kg',
  distanceUnit: 'km',
  themeMode: 'system',
  newsCategories: DEFAULT_NEWS_CATEGORIES,
  activityPersonalization: false,
};

type SettingKey =
  | 'display_name'
  | 'weight_unit'
  | 'distance_unit'
  | 'theme_mode'
  | 'news_categories'
  | 'news_activity_personalization'
  | 'notification_preferences';

export async function getPreferences(): Promise<Preferences> {
  const db = await initializeLocalDatabase();
  const rows = await db.getAllAsync<{ key: string; value: string }>(
    "SELECT key,value FROM local_settings WHERE key IN ('display_name','weight_unit','distance_unit','theme_mode','news_categories','news_activity_personalization')"
  );
  const values = Object.fromEntries(rows.map((row) => [row.key, row.value]));
  const themeMode: ThemeMode = values.theme_mode === 'dark' || values.theme_mode === 'light' ? values.theme_mode : 'system';
  let newsCategories = defaults.newsCategories;
  if (values.news_categories) {
    try {
      const parsed = JSON.parse(values.news_categories);
      if (Array.isArray(parsed)) newsCategories = parsed.filter((v): v is string => typeof v === 'string');
    } catch {
      /* keep default */
    }
  }
  return {
    displayName: values.display_name ?? defaults.displayName,
    weightUnit: values.weight_unit === 'lb' ? 'lb' : 'kg',
    distanceUnit: values.distance_unit === 'mi' ? 'mi' : 'km',
    themeMode,
    newsCategories: newsCategories.length ? newsCategories : defaults.newsCategories,
    activityPersonalization: values.news_activity_personalization === '1',
  };
}

export async function updatePreference(key: SettingKey, value: string) {
  const db = await initializeLocalDatabase();
  await db.runAsync(
    'INSERT INTO local_settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value',
    key,
    value.trim()
  );
}

export async function saveNewsCategories(categories: string[]) {
  const clean = [...new Set(categories.map((v) => v.trim()).filter(Boolean))];
  if (clean.length === 0) throw new Error('Select at least one news topic.');
  await updatePreference('news_categories', JSON.stringify(clean));
}

export async function getNotificationPreferences(): Promise<NotificationPreferences> {
  const db = await initializeLocalDatabase();
  const row = await db.getFirstAsync<{ value: string }>(
    "SELECT value FROM local_settings WHERE key='notification_preferences'"
  );
  if (!row?.value) return { ...DEFAULT_NOTIFICATION_PREFERENCES };
  try {
    const parsed = JSON.parse(row.value) as Partial<NotificationPreferences>;
    return {
      tasks: typeof parsed.tasks === 'boolean' ? parsed.tasks : DEFAULT_NOTIFICATION_PREFERENCES.tasks,
      focus: typeof parsed.focus === 'boolean' ? parsed.focus : DEFAULT_NOTIFICATION_PREFERENCES.focus,
      habits: typeof parsed.habits === 'boolean' ? parsed.habits : DEFAULT_NOTIFICATION_PREFERENCES.habits,
      workouts: typeof parsed.workouts === 'boolean' ? parsed.workouts : DEFAULT_NOTIFICATION_PREFERENCES.workouts,
      water: typeof parsed.water === 'boolean' ? parsed.water : DEFAULT_NOTIFICATION_PREFERENCES.water,
      events: typeof parsed.events === 'boolean' ? parsed.events : DEFAULT_NOTIFICATION_PREFERENCES.events,
      waterIntervalHours:
        typeof parsed.waterIntervalHours === 'number' && parsed.waterIntervalHours >= 1 && parsed.waterIntervalHours <= 8
          ? Math.round(parsed.waterIntervalHours)
          : DEFAULT_NOTIFICATION_PREFERENCES.waterIntervalHours,
      dailyDigestTime:
        typeof parsed.dailyDigestTime === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(parsed.dailyDigestTime)
          ? parsed.dailyDigestTime
          : DEFAULT_NOTIFICATION_PREFERENCES.dailyDigestTime,
    };
  } catch {
    return { ...DEFAULT_NOTIFICATION_PREFERENCES };
  }
}

export async function saveNotificationPreferences(prefs: NotificationPreferences) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(prefs.dailyDigestTime)) {
    throw new Error('Use 24-hour HH:MM format for reminder time.');
  }
  if (!Number.isInteger(prefs.waterIntervalHours) || prefs.waterIntervalHours < 1 || prefs.waterIntervalHours > 8) {
    throw new Error('Water reminder interval must be 1 to 8 hours.');
  }
  await updatePreference('notification_preferences', JSON.stringify(prefs));
}

export async function getFocusDurations(): Promise<FocusDurations> {
  const db = await initializeLocalDatabase();
  const rows = await db.getAllAsync<{ key: string; value: string }>(
    "SELECT key,value FROM local_settings WHERE key IN ('focus_minutes','short_break_minutes','long_break_minutes','sessions_before_long_break')"
  );
  const values = Object.fromEntries(rows.map((row) => [row.key, Number(row.value)]));
  return {
    focus: values.focus_minutes || 25,
    shortBreak: values.short_break_minutes || 5,
    longBreak: values.long_break_minutes || 15,
    sessionsBeforeLongBreak: values.sessions_before_long_break || 4,
  };
}

export async function saveFocusDurations(durations: FocusDurations) {
  if (![durations.focus, durations.shortBreak, durations.longBreak].every((value) => Number.isInteger(value) && value >= 1 && value <= 180)) {
    throw new Error('Each duration must be a whole number from 1 to 180 minutes.');
  }
  if (!Number.isInteger(durations.sessionsBeforeLongBreak) || durations.sessionsBeforeLongBreak < 1 || durations.sessionsBeforeLongBreak > 12) {
    throw new Error('Focus sessions before a long break must be from 1 to 12.');
  }
  const db = await initializeLocalDatabase();
  await db.withTransactionAsync(async () => {
    await db.runAsync("INSERT INTO local_settings(key,value) VALUES('focus_minutes',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value", String(durations.focus));
    await db.runAsync("INSERT INTO local_settings(key,value) VALUES('short_break_minutes',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value", String(durations.shortBreak));
    await db.runAsync("INSERT INTO local_settings(key,value) VALUES('long_break_minutes',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value", String(durations.longBreak));
    await db.runAsync("INSERT INTO local_settings(key,value) VALUES('sessions_before_long_break',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value", String(durations.sessionsBeforeLongBreak));
  });
}

export async function getNutritionGoals(): Promise<NutritionGoals> {
  const db = await initializeLocalDatabase();
  const rows = await db.getAllAsync<{ key: string; value: string }>(
    "SELECT key,value FROM local_settings WHERE key IN ('nutrition_calories','nutrition_protein_g','nutrition_carbs_g','nutrition_fat_g')"
  );
  const values = Object.fromEntries(rows.map((row) => [row.key, Number(row.value)]));
  return {
    calories: values.nutrition_calories > 0 ? values.nutrition_calories : 2000,
    proteinG: values.nutrition_protein_g > 0 ? values.nutrition_protein_g : 120,
    carbsG: values.nutrition_carbs_g > 0 ? values.nutrition_carbs_g : 250,
    fatG: values.nutrition_fat_g > 0 ? values.nutrition_fat_g : 70,
  };
}

export async function saveNutritionGoals(goals: NutritionGoals) {
  const entries: [string, number][] = [
    ['nutrition_calories', goals.calories],
    ['nutrition_protein_g', goals.proteinG],
    ['nutrition_carbs_g', goals.carbsG],
    ['nutrition_fat_g', goals.fatG],
  ];
  if (entries.some(([, value]) => !Number.isFinite(value) || value <= 0 || value > 20000)) {
    throw new Error('Nutrition goals must be positive numbers.');
  }
  const db = await initializeLocalDatabase();
  await db.withTransactionAsync(async () => {
    for (const [key, value] of entries) {
      await db.runAsync(
        'INSERT INTO local_settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value',
        key,
        String(Math.round(value))
      );
    }
  });
}

export async function deleteAllLocalData() {
  const db = await initializeLocalDatabase();
  await db.withTransactionAsync(async () => {
    await db.execAsync(`
      DELETE FROM tasks;
      DELETE FROM projects;
      DELETE FROM focus_sessions;
      DELETE FROM focus_timer;
      DELETE FROM calendar_events;
      DELETE FROM goal_milestones;
      DELETE FROM goals;
      DELETE FROM habit_logs;
      DELETE FROM habits;
      DELETE FROM water_logs;
      DELETE FROM health_metrics;
      DELETE FROM sleep_sessions;
      DELETE FROM wellness_logs;
      DELETE FROM health_goals;
      DELETE FROM meal_plans;
      DELETE FROM meal_entries;
      DELETE FROM foods WHERE source='custom';
      DELETE FROM workout_sets;
      DELETE FROM workout_sessions;
      DELETE FROM workout_plan_exercises;
      DELETE FROM workout_plans;
      DELETE FROM exercises WHERE source='custom';
      DELETE FROM activity_records;
      DELETE FROM news_reads;
      DELETE FROM news_articles;
      DELETE FROM local_settings;
    `);
  });
  await reseedCatalogRecords();
}
