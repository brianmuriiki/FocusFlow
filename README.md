# FocusFlow

**Plan better. Work smarter. Live healthier.** FocusFlow is an independent, Android-first Expo and TypeScript app. Personal records are stored locally in SQLite (`focusflow.db`); there is no Supabase requirement or mandatory account.

## Run locally

1. Install Node.js 22 or another supported release.
2. Run `npm ci --legacy-peer-deps`.
3. Run `npx expo start` and open in Expo Go or an Android development build.

## Implemented modules

- **Home dashboard**: time-of-day greeting, productivity progress, today's tasks/focus/water/movement/nutrition/sleep/weight summaries, habits progress, upcoming deadlines, active goals, saved reading, and quick actions.
- **Tasks & Projects**: create, edit, delete, complete/reopen, statuses (`not_started`, `in_progress`, `completed`, `cancelled`), priorities, categories, due dates, search/filtering, and color-coded projects with completion counts.
- **Calendar**: Day / Week / Month views combining tasks, focus sessions, manual activities, workouts, planned meals, and custom events.
- **Focus Timer**: customizable Pomodoro durations, sessions before long break, task linking, timestamp-based background recovery, and session history.
- **Habits & Goals**: weekday habit scheduling, 14-day history, current & longest streaks, categorized goals, target dates, progress updates, and milestones.
- **Fitness**: starter exercise library (24 exercises) + custom exercises, workout plans with schedules, active workout session logger (sets/reps/weight/rest/notes), workout history, personal records (PRs), and manual walk/run/cycle/workout logging with pace and `km`/`mi` units.
- **Health & Wellness**: hydration tracking (quick + custom ml, 7-day chart), sleep logging + goal, weight logging/editing + goal + trend chart, optional mood/energy check-ins, and a Health Connect adapter status screen.
- **Nutrition**: starter food catalog (`Typical estimate`) + custom foods, meal logging with immutable nutrition snapshots, date navigation, editing, daily calorie/macro targets, and future meal planning.
- **Personalized News**: on-device RSS fetch across 12 topics, offline cache, search, saved stories, publisher links, share, `Read` indicators, and local-only `For you` ranking (never uses health records).
- **AI Assistant**: chat with a shared OpenRouter free-model service for planning and general wellness support. FocusFlow owns the provider connection; users do not need an API key. Conversation text is sent to the FocusFlow AI service, and app records are not attached.
- **Local App Lock**: six-digit PIN in encrypted device secure storage, optional enrolled fingerprint/face unlock through the operating system, background/reopen locking, and a timed wait after five incorrect PIN attempts. No biometric data leaves the phone.
- **Analytics**: Today / 7-day / 30-day summaries and bar charts across productivity, focus, fitness, health, nutrition, and goals. Missing data displays `—`.
- **Settings, Backup & Privacy**: light/dark/system theme, `kg`/`lb` & `km`/`mi` units, reminder category preferences, reading-history deletion, versioned JSON backup export/restore (v1 backward-compatible, v2 full schema), full local data wipe, and manual OTA update checks.

## Checks

- `npm run typecheck` — TypeScript strict check
- `npm test` — Jest unit tests
- `npx expo export --platform android` — Verify Android JS bundle builds cleanly

## Android builds & native integrations

The `eas.json` profiles provide a development client, preview APK, and production AAB. Preview and production use matching EAS Update channels with the app version as the runtime compatibility key. Replace `com.focusflow.app` in `app.json` with an Android package identifier you own before publishing.

### Download the Android preview

[Download FocusFlow for Android](releases/FocusFlow-preview.apk) (APK, 49 MB · version 1.0.2 · build 3). Install it on an Android device that supports 32-bit or 64-bit ARM. The build checks for OTA updates on launch; the Profile screen also has a manual update check.

Native integrations:
- **Android Health Connect**: opt-in read access for steps, exercise, distance, active calories, sleep, and weight. Requires an Android development or production build; Expo Go is unsupported. See `/settings/health-connect` in the app.
- **OS-level Reminders**: local reminder schedules use `expo-notifications`; delivery requires an Android or iOS native build.
- **OTA Updates**: `expo-updates` checks on launch and the Profile screen provides a manual check, download, and restart flow. Native code and permission changes still require a new build.
- **AI Assistant**: open **Profile → AI Assistant** and chat. FocusFlow supplies the OpenRouter connection; the service uses the free-model router and applies request-size and burst limits. OpenRouter’s free-model availability and rate limits still apply.
- **Local app lock**: open **Profile → Security & app lock** to create a six-digit PIN and enable biometric unlock when the phone has an enrolled fingerprint or face. The app locks when it is put in the background and when reopened.

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Local database](docs/DATABASE.md)
- [Development progress](docs/DEVELOPMENT_PROGRESS.md)
