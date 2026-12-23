# FocusFlow architecture

## Principles

- Independent Android-first app. There is no Supabase requirement, account system, or app-data sync. The shared AI assistant uses a small hosted API route.
- SQLite is the source of truth on the device (`focusflow.db` via `expo-sqlite`). Domain repositories isolate database operations from screens.
- External data integrations are opt-in adapters. Health Connect permissions and RSS article retrieval are explicit and transparent; no private API credentials are embedded in the app.
- All dashboards and analytics read saved records. Empty and unavailable data are displayed as `—`, never fabricated as zero.

## Current structure

- **Routes (`app/`)**: Expo Router with six primary tabs (`Home`, `Tasks`, `News`, `Health`, `Fitness`, `Profile`) and stack screens for `Focus Timer`, `Calendar`, `Habits`, `Goals`, `Nutrition & Meals`, `Analytics`, `Sleep`, `Weight`, `Wellness Check-in`, `Exercise Library`, `Workout Plans`, `Workout Session`, `Reminders`, `Health Connect`, `App updates`, `Security & app lock`, and `AI Assistant`.
- **Shared UI (`src/components/common/AppUI.tsx`)**: Reusable theme-aware components (`AppCard`, `SectionHeader`, `ProgressBar`, `AppButton`, `Chip`, `StatTile`, `EmptyState`, `BarChart`, `PageScroll`).
- **Theme (`src/features/settings/appTheme.tsx`)**: System / light / dark theme tokens persisted in SQLite (`useThemeColors` and `useThemedStyles`).
- **Utilities (`src/utils/`)**: Hermes-safe UUID generator (`generateId`), local date helpers (`toLocalDateKey`, `parseLocalDateInput`, `getGreeting`, `getDaysInMonth`), and unit conversion/formatting helpers (`kg`/`lb`, `km`/`mi`, durations).
- **Domain modules (`src/features/<domain>`)**:
  - `tasks`: tasks (with `not_started`, `in_progress`, `completed`, `cancelled` statuses), projects with colors and completion counts, search/filtering.
  - `productivity`: calendar repository combining dated tasks, focus sessions, manual activities, workout sessions, meal plans, and custom events.
  - `focus`: timestamp-based durable timer recovery and focus session history.
  - `habits`: weekday scheduling, 14-day history, current and longest scheduled streak math.
  - `goals`: measurable goals, categories, target dates, progress updates, and milestones.
  - `fitness`: starter exercise library + custom exercises, workout plans/exercises, live workout sessions/sets, volume/PR math, manual activity records with pace and unit conversion.
  - `health`: hydration (daily + 7-day history), sleep sessions + goal, weight entries + editing + goal, optional mood/energy check-ins, and a Health Connect adapter status module.
  - `nutrition`: starter approximate food catalog + custom foods (strict provenance separation), meal entries with immutable nutrition snapshots, date navigation, editing, daily goals, and meal planning.
  - `news`: on-device RSS fetch & cache across 12 topics, saved articles, reading history, optional local-only personalization (`For you` feed).
  - `analytics`: Today / 7-day / 30-day summaries and chart series from stored SQLite records.
  - `settings`: preferences, notification category preferences, theme mode, versioned JSON backup/restore (v1 backward-compatible, v2 full schema), full local data wipe.
  - `assistant`: OpenRouter chat completions through a server-only API route; the provider key is never shipped in the app, users have no key setup, requests use a bounded message format and the free-model router, and local records are never attached automatically.
  - `security`: SecureStore-backed app PIN, persistent attempt throttling, device biometric availability, and operating-system biometric authentication. Biometric templates are never read by the app.

## Native integrations

EAS profiles support Android development clients, preview APKs, and production AABs.
- **Health Connect**: Android-only, opt-in reads behind `src/features/health/healthConnectAdapter.ts`. Summaries remain separate from manual records. Requires a native build with `react-native-health-connect`.
- **OS Notifications**: Reminder preferences are persisted in SQLite and scheduled through `expo-notifications`. Native builds are required for OS delivery.
- **OTA Updates**: EAS Update serves code and asset bundles on `preview` and `production` channels. The app version is the runtime compatibility key; native changes require a new binary.
- **AI service**: Expo Hosting serves `app/api/assistant+api.ts`; `OPENROUTER_API_KEY` is a sensitive server environment variable. The route uses `openrouter/free`, bounds message sizes, and applies a best-effort per-instance request throttle. Provider free-tier limits still apply.
