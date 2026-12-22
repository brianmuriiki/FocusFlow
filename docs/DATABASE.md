# Local database

FocusFlow is independent of Supabase and other hosted backends. Its primary store is an on-device SQLite database (`focusflow.db`) managed through `expo-sqlite` with schema version `2` (`PRAGMA user_version = 2`). Records stay on the device unless a user explicitly exports a JSON backup.

## Tables

### Productivity & Planning
- `projects`: local project name, color, creation timestamp.
- `tasks`: UUID, title, notes, category, priority (`low`|`medium`|`high`|`urgent`), status (`not_started`|`in_progress`|`completed`|`cancelled`), optional due date, optional `project_id` FK (`ON DELETE SET NULL`), `completed` mirror flag, UTC timestamps.
- `focus_sessions` & `focus_timer`: durable active timer state (timestamp-based) and completed/ended session history.
- `habits` & `habit_logs`: weekday schedules (`0..6`), unique `(habit_id, local_date)` check-ins with cascading delete.
- `goals` & `goal_milestones`: measurable goals, categories, target dates, progress, cascading milestones.
- `calendar_events`: user-created calendar events with title, notes, `event_type`, start/end UTC timestamps.

### Fitness
- `exercises`: starter catalog (`source='catalog'`, seeded idempotently via `INSERT OR IGNORE`) and user-created custom exercises (`source='custom'`).
- `workout_plans` & `workout_plan_exercises`: custom plans, weekday schedule, ordered exercises with target sets/reps/rest seconds.
- `workout_sessions` & `workout_sets`: logged workout sessions and per-set reps/weight (`kg` internally)/rest/notes; completing a session also records a connected entry in `activity_records`.
- `activity_records`: manual walk/run/cycle/workout records with duration, optional `distance_km`, and `source`.

### Health & Wellness
- `water_logs`: manual water intake entries in millilitres.
- `health_metrics`: weight entries stored in `kg` internally with provenance `source`.
- `sleep_sessions`: sleep start/wake UTC timestamps, duration in minutes, provenance `source`.
- `wellness_logs`: optional mood (1–5), energy (1–5), and private notes.
- `health_goals`: metric-specific targets (e.g., `weight_kg`).

### Nutrition
- `foods`: shared starter reference catalog (`source='catalog'`, labeled `"Typical estimate"`) separated from user-created foods (`source='custom'`).
- `meal_entries`: quantity, serving unit, immutable calculated nutrition snapshots, `source_label`, consumed timestamp.
- `meal_plans`: planned future meals with date, meal type, nutrition snapshot, and `logged` state.

### News & Settings
- `news_articles` & `news_reads`: cached RSS headline metadata, publisher URLs, saved flag, and local reading timestamps.
- `local_settings`: key/value store for display name, units (`kg`/`lb`, `km`/`mi`), theme mode, news topics, reading-activity personalization toggle, notification category preferences, water target, sleep goal, focus durations, and nutrition goals.

## Backup & recovery

**Profile & settings → Backup and restore** exports a versioned JSON backup (`format: "focusflow-local-backup"`, `version: 2`). Restore supports both legacy `version: 1` backups (auto-reseeding starter exercise and food catalogs) and `version: 2` backups inside an atomic SQLite transaction.

**Delete all local data** wipes all user records and settings while reseeding the starter exercise and food catalogs.
