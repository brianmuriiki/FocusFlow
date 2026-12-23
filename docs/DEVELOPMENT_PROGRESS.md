# Development progress

Updated 22 December 2026.

## Implemented in the local-first application

### Foundation & Architecture
- Expo SDK 58, React Native 0.88, Expo Router, TypeScript (`strict: true`), six-tab navigation, clean stack screen titles, and EAS build profiles (`development`, `preview` APK, `production` AAB).
- Independent on-device SQLite database (`focusflow.db`, schema version `2` with idempotent migrations and catalog seeding). No Supabase credentials or mandatory account required.
- Theme system (`system`, `light`, `dark`) with shared color tokens (`useThemeColors`) and backward-compatible `useThemedStyles`; shared page gutters, tablet content widths, safe-area tab layout, accessible controls, and FocusFlow brand assets.
- Reusable UI library in `src/components/common/AppUI.tsx` (`AppCard`, `SectionHeader`, `ProgressBar`, `AppButton`, `Chip`, `StatTile`, `EmptyState`, `BarChart`, `PageScroll`).
- Hermes-safe UUID generator (`src/utils/id.ts`), timezone-safe local date helpers (`src/utils/date.ts`), and unit conversion utilities (`src/utils/units.ts`).
- Home dashboard with time-of-day greeting, daily productivity progress bar, tasks/focus/water/movement/nutrition/sleep/weight summary cards, habits progress, upcoming deadlines, active goals, saved reading snippet, and quick actions.

### Productivity & Planning
- **Tasks & Projects**: create, edit, delete, complete/reopen, task status (`not_started`, `in_progress`, `completed`, `cancelled`), priorities, categories, optional descriptions, timezone-safe YYYY-MM-DD due dates, overdue detection, search/filtering, and color-coded projects with completion ratios.
- **Calendar**: Day / Week / Month views combining dated tasks, focus sessions, manual activities, workout sessions, planned meals, and custom events; create, edit, and delete events.
- **Focus Timer**: customizable focus, short-break, long-break durations, sessions before long break, skip-break control, task linking, timestamp-based background recovery, today/7-day/30-day/all-time focus totals, and session history.
- **Habits**: weekday scheduling, title and schedule editing, daily check-ins, 14-day history with completion percentage, current streak and longest streak calculation (correctly handling off-days and unfinished today).
- **Goals & Weekly Plan**: categorized goals, timezone-safe target dates, progress updates, checkable milestones, and a Weekly Plan view combining active goals with upcoming/high-priority tasks for the next 7 days.

### Fitness (Advanced Module)
- **Exercise Library (`/exercises`)**: 24 seeded starter exercises across Chest, Back, Shoulders, Arms, Legs, Core, Cardio, and Full body; search, category filter, expandable instructions, plus create/delete custom exercises.
- **Workout Plans (`/workouts`)**: create/delete custom workout plans with weekday schedules, add/remove exercises with target sets/reps/rest seconds, start workouts from a plan or freestyle.
- **Workout Session Logger (`/workouts/session`)**: log sets, reps, weight (in preferred kg/lb unit), rest duration, and notes; completing a session saves history and records a connected entry in `activity_records`.
- **History & Personal Records**: session history with total sets/volume, plus computed PRs per exercise (max weight, most reps, best set volume).
- **Manual Activities (`/(tabs)/fitness`)**: walk, run, cycle, and workout logging with pace calculation and preferred `km`/`mi` unit display; no GPS location collected.

### Health & Wellness
- **Water (`/(tabs)/health`)**: editable daily target, 250/500 ml quick buttons, custom ml input, daily entry list with deletion, and 7-day hydration bar chart.
- **Sleep (`/health/sleep`)**: bedtime/wake time logging, editable sleep goal, 7-night duration bar chart with average, history, and deletion.
- **Weight (`/health/weight`)**: kg/lb display preference, add/edit/delete measurements, personal weight target (`health_goals`), and recent trend bar chart.
- **Wellness check-ins (`/health/check-in`)**: optional mood/energy ratings, recent average tiles, and private notes.
- **Health Connect (`/settings/health-connect`)**: Android availability check, user-triggered read permission flow for steps, exercise, distance, active calories, sleep, and weight, plus a read-only summary kept separate from manual logs.

### Nutrition
- **Food database (`/meals` → Foods)**: 20 seeded starter foods (clearly labeled `"Typical estimate"`) separated from user-created custom foods (`"Custom food"`), search, create/edit/delete custom foods, one-tap load into meal log.
- **Meal logging (`/meals` → Log)**: date switcher (`Prev / Today / Next`), add/edit/delete meals with immutable nutrition snapshots, serving units, provenance labels, editable daily calorie/macro goals and progress bars.
- **Meal planning (`/meals` → Meal Plan)**: plan meals for future YYYY-MM-DD dates and one-tap log them into today's meals.

### Personalized News
- On-device RSS refresh across 12 topic filters, local offline cache, search, saved stories, publisher links, share action, `Read` indicators, and reading-history deletion.
- **Local-only “For you” ranking**: prioritizes explicitly chosen topics and optionally boosts saved-topic affinity while pushing already-read articles lower (toggleable in News Preferences). Never uses sensitive health records. No fabricated AI summaries.

### Analytics, Preferences & Backup
- **Analytics (`/analytics`)**: Today / Last 7 days / Last 30 days summaries across Productivity, Focus, Fitness, Health, Nutrition, and Goals with bar charts; missing data displays `—` rather than zero.
- **Reminders (`/settings/notifications`)**: per-category reminder toggles, daily check-in scheduling, repeating water reminders, Android notification channel, and local preference storage. Delivery requires a rebuilt native app; the daily check-in is a general prompt and does not summarize database contents.
- **Backup & restore (`/(tabs)/profile`)**: versioned JSON export (`version: 2`) and transactional restore supporting both legacy v1 and v2 backups.
- **OTA updates (`/settings/updates`)**: EAS Update configured with preview and production channels, app-version runtime compatibility, automatic launch checks, and a manual check/download/restart screen.
- **AI Assistant (`/assistant`)**: shared OpenRouter free-model service through a server API route, bounded conversation input, server-held provider key, conversation-only context, per-instance throttling, and local screen-session history.
- **AI service deployment**: production endpoint hosted on Expo Hosting at `https://techie254-focusflow.expo.app/api/assistant`; provider credentials are kept in the EAS production environment and are excluded from app bundles.
- **Local App Lock (`/settings/security`)**: six-digit PIN stored in SecureStore, optional Android fingerprint/iOS Face ID or Touch ID prompt, app lock at launch/background, and a one-minute wait after five invalid PIN attempts.

## Visual identity and layout

- FocusFlow has a custom focus-and-flow app mark, adaptive Android foreground, monochrome icon, splash image, and web favicon. Source artwork lives in `assets/brand/`.
- Tab screens respect the device top safe area. Shared screens use consistent 20 dp side gutters and a 980 dp content width cap so layouts remain readable on tablets.
- The Android launcher icon is part of the native app package; installing a build made before the new identity will continue to show the previous icon until the app is rebuilt.

## Release verification

- **Native device verification**: Build and run an Android development client to verify Health Connect permissions and scheduled notification delivery on hardware. Expo Go cannot exercise Health Connect.
- **Store publication**: The app can be built locally or with EAS. Google Play requires a Health Connect data access declaration before publishing; no publishing credentials are configured in this workspace.
