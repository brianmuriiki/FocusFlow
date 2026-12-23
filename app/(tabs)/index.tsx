import { Link, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { getAnalyticsSummary } from '@/src/features/analytics/analyticsRepository';
import { listGoals, Goal } from '@/src/features/goals/goalRepository';
import { listUpcomingTasks, Task } from '@/src/features/tasks/taskRepository';
import { Article, listNews } from '@/src/features/news/newsRepository';
import { getNutritionGoals, getPreferences, NutritionGoals } from '@/src/features/settings/settingsRepository';
import { useThemeColors } from '@/src/features/settings/appTheme';
import { AppCard, BrandLockup, ProgressBar, SectionHeader } from '@/src/components/common/AppUI';
import { formatDuration, formatWeight } from '@/src/utils/units';
import { formatShortDate, getGreeting } from '@/src/utils/date';
import DownloadLandingPage from '@/src/components/common/DownloadLandingPage';

type Summary = Awaited<ReturnType<typeof getAnalyticsSummary>>;

export default function HomeScreen() {
  if (Platform.OS === 'web') return <DownloadLandingPage />;
  return <DashboardHomeScreen />;
}

function DashboardHomeScreen() {
  const c = useThemeColors();
  const [summary, setSummary] = useState<Summary | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [weightUnit, setWeightUnit] = useState<'kg' | 'lb'>('kg');
  const [nutritionGoals, setNutritionGoals] = useState<NutritionGoals>({ calories: 2000, proteinG: 120, carbsG: 250, fatG: 70 });
  const [upcoming, setUpcoming] = useState<Task[]>([]);
  const [activeGoals, setActiveGoals] = useState<Goal[]>([]);
  const [recentNews, setRecentNews] = useState<Article[]>([]);

  const refreshHome = useCallback(() => {
    void Promise.all([
      getAnalyticsSummary(),
      getPreferences(),
      getNutritionGoals(),
      listUpcomingTasks(3),
      listGoals(),
      listNews('Saved', ''),
    ])
      .then(([sum, prefs, goalsCfg, upcomingRows, goalRows, savedNews]) => {
        setSummary(sum);
        setDisplayName(prefs.displayName);
        setWeightUnit(prefs.weightUnit);
        setNutritionGoals(goalsCfg);
        setUpcoming(upcomingRows);
        setActiveGoals(goalRows.filter((g) => !g.completed).slice(0, 2));
        setRecentNews(savedNews.slice(0, 2));
      })
      .catch(() => {
        setSummary(null);
      });
  }, []);

  useFocusEffect(refreshHome);

  const dateLabel = new Intl.DateTimeFormat('en', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(new Date());

  const tasksTotal = summary ? summary.tasksCompletedToday + summary.tasksPending : 0;
  const greeting = getGreeting();

  return (
    <ScrollView style={[styles.screen, { backgroundColor: c.bg }]} contentContainerStyle={styles.content}>
      <View style={styles.topline}>
        <View>
          <BrandLockup style={styles.brand} />
          <Text style={[styles.date, { color: c.textMuted }]}>{dateLabel}</Text>
        </View>
        <Link href="/(tabs)/profile" asChild>
          <Pressable style={[styles.avatar, { backgroundColor: c.accentSoft }]} accessibilityLabel="Open profile">
            <Text style={[styles.avatarText, { color: c.accentText }]}>
              {(displayName.trim()[0] || 'F').toUpperCase()}
            </Text>
          </Pressable>
        </Link>
      </View>

      <Text style={[styles.greeting, { color: c.text }]}>
        {greeting}{displayName ? `, ${displayName}` : ''}
      </Text>
      <Text style={[styles.subtitle, { color: c.textMuted }]}>Plan better. Work smarter. Live healthier.</Text>

      <AppCard tinted style={styles.focusCard}>
        <View style={styles.focusRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.eyebrow, { color: c.accentText }]}>FOCUS SESSION</Text>
            <Text style={[styles.focusTitle, { color: c.text }]}>
              {summary && summary.focusSessions > 0
                ? `${formatDuration(Math.floor(summary.focusSeconds / 60))} focused today`
                : 'Ready when you are'}
            </Text>
          </View>
          <Text style={[styles.focusGlyph, { color: c.accentText }]}>◷</Text>
        </View>
        <Text style={[styles.focusCopy, { color: c.textSecondary }]}>
          {tasksTotal > 0 && summary
            ? `${summary.tasksCompletedToday} of ${tasksTotal} active tasks done today.`
            : 'Start a calm focus block or add a task to get moving.'}
        </Text>
        {tasksTotal > 0 && summary ? (
          <View style={{ marginTop: 11 }}>
            <ProgressBar value={summary.tasksCompletedToday} max={tasksTotal} height={6} />
          </View>
        ) : null}
        <Link href="/focus" asChild>
          <Pressable style={[styles.primary, { backgroundColor: c.accent }]}>
            <Text style={styles.primaryText}>Start a focus session  →</Text>
          </Pressable>
        </Link>
      </AppCard>

      <SectionHeader
        title="Today at a glance"
        actionLabel="Analytics"
        onAction={() => router.push('/analytics')}
      />
      <View style={styles.stats}>
        <SummaryCard
          label="Tasks done"
          value={summary ? String(summary.tasksCompletedToday) : '—'}
          sub={summary ? `${summary.tasksPending} pending` : undefined}
        />
        <SummaryCard
          label="Focus time"
          value={summary && summary.focusSessions > 0 ? formatDuration(Math.floor(summary.focusSeconds / 60)) : '—'}
          sub={summary && summary.focusSessions > 0 ? `${summary.focusSessions} sessions` : 'No sessions yet'}
        />
      </View>
      <View style={[styles.stats, { marginTop: 9 }]}>
        <SummaryCard
          label="Water"
          value={summary ? `${summary.waterMl} ml` : '—'}
          sub={summary && summary.waterMl > 0 ? 'Logged today' : 'Tap Log water'}
        />
        <SummaryCard
          label="Movement"
          value={summary && summary.movementSessions > 0 ? formatDuration(summary.movementMinutes) : '—'}
          sub={summary && summary.movementSessions > 0 ? `${summary.movementSessions} logged` : 'No activity yet'}
        />
      </View>
      <View style={[styles.stats, { marginTop: 9 }]}>
        <SummaryCard
          label="Nutrition"
          value={summary && summary.mealEntries > 0 ? `${Math.round(summary.mealCalories)} kcal` : '—'}
          sub={`Target ${nutritionGoals.calories} kcal`}
        />
        <SummaryCard
          label="Sleep"
          value={summary && summary.sleepSessions > 0 ? formatDuration(summary.sleepMinutes) : '—'}
          sub={summary?.latestWeightKg != null ? formatWeight(summary.latestWeightKg, weightUnit) : 'No sleep logged'}
        />
      </View>

      <SectionHeader
        title="Daily habits"
        actionLabel="Open habits"
        onAction={() => router.push('/habits')}
      />
      <AppCard>
        {summary && summary.habitsTotal > 0 ? (
          <>
            <View style={styles.rowBetween}>
              <Text style={[styles.cardTitle, { color: c.text }]}>
                {summary.habitsCompleted}/{summary.habitsTotal} scheduled today
              </Text>
              <Text style={[styles.pct, { color: c.accentText }]}>
                {Math.round((summary.habitsCompleted / summary.habitsTotal) * 100)}%
              </Text>
            </View>
            <View style={{ marginTop: 9 }}>
              <ProgressBar value={summary.habitsCompleted} max={summary.habitsTotal} />
            </View>
            <Text style={[styles.emptyCopy, { color: c.textMuted }]}>
              {summary.habitsCompleted === summary.habitsTotal
                ? 'All scheduled habits completed today.'
                : 'A quick check-in keeps your streak going.'}
            </Text>
          </>
        ) : (
          <>
            <Text style={[styles.cardTitle, { color: c.text }]}>Your routine starts here</Text>
            <Text style={[styles.emptyCopy, { color: c.textMuted }]}>
              Add a habit to build consistency across your week.
            </Text>
          </>
        )}
      </AppCard>

      {upcoming.length > 0 ? (
        <>
          <SectionHeader
            title="Upcoming deadlines"
            actionLabel="Calendar"
            onAction={() => router.push('/calendar')}
          />
          <AppCard>
            {upcoming.map((task, index) => (
              <View
                key={task.id}
                style={[
                  styles.listItem,
                  index > 0 && { borderTopWidth: 1, borderTopColor: c.border, paddingTop: 10, marginTop: 10 },
                ]}
              >
                <View style={[styles.dot, { backgroundColor: task.priority === 'urgent' ? c.danger : c.accent }]} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.itemTitle, { color: c.text }]} numberOfLines={1}>
                    {task.title}
                  </Text>
                  <Text style={[styles.itemSub, { color: c.textMuted }]}>
                    {task.projectName ?? task.category} · {task.priority}
                  </Text>
                </View>
                <Text style={[styles.itemDate, { color: c.textSecondary }]}>
                  {task.dueAt ? formatShortDate(task.dueAt) : ''}
                </Text>
              </View>
            ))}
          </AppCard>
        </>
      ) : null}

      {activeGoals.length > 0 ? (
        <>
          <SectionHeader
            title="Active goals"
            actionLabel="All goals"
            onAction={() => router.push('/goals')}
          />
          <AppCard>
            {activeGoals.map((goal, index) => (
              <View
                key={goal.id}
                style={index > 0 ? { borderTopWidth: 1, borderTopColor: c.border, paddingTop: 10, marginTop: 10 } : undefined}
              >
                <View style={styles.rowBetween}>
                  <Text style={[styles.itemTitle, { color: c.text }]} numberOfLines={1}>{goal.title}</Text>
                  <Text style={[styles.itemSub, { color: c.accentText, fontWeight: '700' }]}>
                    {goal.current}/{goal.target}{goal.unit ? ` ${goal.unit}` : ''}
                  </Text>
                </View>
                <View style={{ marginTop: 6 }}>
                  <ProgressBar value={goal.current} max={goal.target} height={5} />
                </View>
              </View>
            ))}
          </AppCard>
        </>
      ) : null}

      {recentNews.length > 0 ? (
        <>
          <SectionHeader
            title="Saved reading"
            actionLabel="News"
            onAction={() => router.push('/(tabs)/news')}
          />
          <AppCard>
            {recentNews.map((article, index) => (
              <View
                key={article.id}
                style={index > 0 ? { borderTopWidth: 1, borderTopColor: c.border, paddingTop: 9, marginTop: 9 } : undefined}
              >
                <Text style={[styles.itemSub, { color: c.accentText, fontWeight: '700' }]}>{article.publisher}</Text>
                <Text style={[styles.itemTitle, { color: c.text, marginTop: 2 }]} numberOfLines={2}>
                  {article.title}
                </Text>
              </View>
            ))}
          </AppCard>
        </>
      ) : null}

      <SectionHeader title="Quick actions" />
      <View style={styles.actions}>
        <Action label="Add task" icon="task" href="/(tabs)/tasks" />
        <Action label="Log water" icon="water" href="/(tabs)/health" />
        <Action label="Record meal" icon="meal" href="/meals" />
        <Action label="Workouts" icon="workout" href="/workouts" />
        <Action label="Calendar" icon="calendar" href="/calendar" />
        <Action label="Plan goal" icon="goal" href="/goals" />
        <Action label="Focus timer" icon="focus" href="/focus" />
        <Action label="Ask assistant" icon="assistant" href="/assistant" />
      </View>

      <Text style={[styles.disclaimer, { color: c.textMuted }]}>
        All metrics reflect records stored locally on your device.
      </Text>
    </ScrollView>
  );
}

function SummaryCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  const c = useThemeColors();
  return (
    <View style={[styles.stat, { backgroundColor: c.surface, borderColor: c.border }]}>
      <Text style={[styles.statNumber, { color: c.text }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: c.textSecondary }]}>{label}</Text>
      {sub ? <Text style={[styles.statSub, { color: c.textMuted }]}>{sub}</Text> : null}
    </View>
  );
}

const actionSymbols = {
  task: { ios: 'checklist', android: 'add_task', web: 'add_task' },
  water: { ios: 'drop.fill', android: 'water_drop', web: 'water_drop' },
  meal: { ios: 'fork.knife', android: 'restaurant', web: 'restaurant' },
  workout: { ios: 'figure.run', android: 'fitness_center', web: 'fitness_center' },
  calendar: { ios: 'calendar', android: 'calendar_month', web: 'calendar_month' },
  goal: { ios: 'scope', android: 'flag', web: 'flag' },
  focus: { ios: 'timer', android: 'timer', web: 'timer' },
  assistant: { ios: 'sparkles', android: 'auto_awesome', web: 'auto_awesome' },
} as const;

function Action({ label, icon, href }: { label: string; icon: keyof typeof actionSymbols; href: string }) {
  const c = useThemeColors();
  return (
    <Link href={href as never} asChild>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        style={({ pressed }) => [
          styles.action,
          { backgroundColor: pressed ? c.tint : c.surface, borderColor: pressed ? c.accent : c.border },
        ]}
      >
        <View style={[styles.actionIconWrap, { backgroundColor: c.accentSoft }]}>
          <SymbolView name={actionSymbols[icon]} size={20} tintColor={c.accentText} />
        </View>
        <Text style={[styles.actionText, { color: c.text }]} numberOfLines={2}>{label}</Text>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { width: '100%', maxWidth: 980, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 14, paddingBottom: 40 },
  topline: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 22 },
  brand: { marginBottom: 3 },
  date: { fontSize: 12, marginTop: 2 },
  avatar: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 16, fontWeight: '700' },
  greeting: { fontSize: 28, fontWeight: '700', letterSpacing: -0.7 },
  subtitle: { fontSize: 13, marginTop: 4, marginBottom: 18 },
  focusCard: { padding: 18 },
  focusRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  eyebrow: { fontWeight: '800', fontSize: 10, letterSpacing: 1.2 },
  focusTitle: { fontSize: 19, fontWeight: '700', marginTop: 4 },
  focusGlyph: { fontSize: 28 },
  focusCopy: { fontSize: 13, marginTop: 8 },
  primary: { borderRadius: 12, paddingVertical: 13, alignItems: 'center', marginTop: 15 },
  primaryText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  stats: { flexDirection: 'row', gap: 10 },
  stat: { flex: 1, borderRadius: 16, borderWidth: 1, padding: 14 },
  statNumber: { fontSize: 22, fontWeight: '700' },
  statLabel: { fontSize: 12, fontWeight: '600', marginTop: 4 },
  statSub: { fontSize: 10, marginTop: 2 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontWeight: '700', fontSize: 14 },
  pct: { fontSize: 12, fontWeight: '700' },
  emptyCopy: { fontSize: 12, marginTop: 7, lineHeight: 17 },
  listItem: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  itemTitle: { fontSize: 13, fontWeight: '600' },
  itemSub: { fontSize: 11, marginTop: 2 },
  itemDate: { fontSize: 11, fontWeight: '600' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 10, rowGap: 10 },
  action: { width: '48%', minHeight: 82, borderWidth: 1, borderRadius: 15, paddingHorizontal: 12, paddingVertical: 11, flexDirection: 'row', alignItems: 'center', gap: 10 },
  actionIconWrap: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  actionText: { flex: 1, fontWeight: '700', fontSize: 12, lineHeight: 16 },
  disclaimer: { fontSize: 11, textAlign: 'center', marginTop: 20 },
});
