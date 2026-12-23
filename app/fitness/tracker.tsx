import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, AppState, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Location from 'expo-location';
import { useFocusEffect } from 'expo-router';
import { AppButton, AppCard, EmptyState, PageScroll } from '@/src/components/common/AppUI';
import { RouteMap } from '@/src/components/fitness/RouteMap';
import {
  createRouteSession,
  appendRouteLocations,
  finishRouteSession,
  getRouteDistanceSummary,
  getActiveRouteSession,
  getLiveDurationSeconds,
  getRoutePoints,
  listRouteSessions,
  pauseRouteSession,
  resumeRouteSession,
  RouteActivityType,
  RouteDistanceSummary,
  RoutePoint,
  RouteSession,
} from '@/src/features/fitness/routeRepository';
import { isRouteLocationUpdatesRunning, startRouteLocationUpdates, stopRouteLocationUpdates } from '@/src/features/fitness/routeTrackingService';
import { useThemeColors } from '@/src/features/settings/appTheme';

const LOCATION_OPTIONS = {
  accuracy: Location.Accuracy.BestForNavigation,
  timeInterval: 3000,
  distanceInterval: 4,
};

const EMPTY_DISTANCE_SUMMARY: RouteDistanceSummary = {
  today: { walkKm: 0, rideKm: 0 },
  thisWeek: { walkKm: 0, rideKm: 0 },
  thisMonth: { walkKm: 0, rideKm: 0 },
  allTime: { walkKm: 0, rideKm: 0 },
  lastSevenDays: [],
};

export default function ActivityTrackerScreen() {
  const c = useThemeColors();
  const foregroundSubscription = useRef<Location.LocationSubscription | null>(null);
  const trackingInBackground = useRef(false);
  const [session, setSession] = useState<RouteSession | null>(null);
  const [routes, setRoutes] = useState<RouteSession[]>([]);
  const [distanceSummary, setDistanceSummary] = useState(EMPTY_DISTANCE_SUMMARY);
  const [points, setPoints] = useState<RoutePoint[]>([]);
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [clock, setClock] = useState(Date.now());
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    const [active, history, summary] = await Promise.all([
      getActiveRouteSession(),
      listRouteSessions(30),
      getRouteDistanceSummary(),
    ]);
    setSession(active);
    setRoutes(history);
    setDistanceSummary(summary);
    if (active?.status === 'recording') {
      const serviceRunning = await isRouteLocationUpdatesRunning();
      if (serviceRunning) {
        trackingInBackground.current = true;
      } else if (!foregroundSubscription.current) {
        const foregroundPermission = await Location.getForegroundPermissionsAsync();
        if (foregroundPermission.granted) {
          const backgroundPermission = await Location.getBackgroundPermissionsAsync();
          if (backgroundPermission.granted) {
            await startRouteLocationUpdates();
            trackingInBackground.current = true;
          } else {
            foregroundSubscription.current = await Location.watchPositionAsync(LOCATION_OPTIONS, (location) => {
              void appendRouteLocations(active.id, [location]).catch(() => setError('The latest GPS point could not be saved.'));
            });
          }
        }
      }
    }
    const routeId = active?.id ?? selectedRouteId ?? history[0]?.id ?? null;
    setSelectedRouteId(routeId);
    setPoints(routeId ? await getRoutePoints(routeId) : []);
    return active;
  }, [selectedRouteId]);

  useFocusEffect(useCallback(() => {
    void refresh().catch(() => setError('Your route history could not be loaded from this device.'));
  }, [refresh]));

  useEffect(() => {
    const timer = setInterval(() => setClock(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      void getRouteDistanceSummary().then(setDistanceSummary).catch(() => undefined);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!session) return;
    let cancelled = false;
    const load = async () => {
      const [freshSession, freshPoints] = await Promise.all([getActiveRouteSession(), getRoutePoints(session.id)]);
      if (cancelled) return;
      setSession(freshSession);
      setPoints(freshPoints);
      if (!freshSession && selectedRouteId === session.id) setSelectedRouteId(session.id);
    };
    void load().catch(() => undefined);
    const timer = setInterval(() => void load(), 2000);
    return () => { cancelled = true; clearInterval(timer); };
  }, [session?.id, session?.status, selectedRouteId]);

  useEffect(() => () => {
    foregroundSubscription.current?.remove();
  }, []);

  const openRoute = async (route: RouteSession) => {
    if (session && route.id !== session.id) return;
    setSelectedRouteId(route.id);
    setSession(route.status === 'complete' ? null : route);
    setPoints(await getRoutePoints(route.id));
  };

  const startForeground = async (type: RouteActivityType) => {
    const created = await createRouteSession(type);
    setSession(created);
    setSelectedRouteId(created.id);
    setPoints([]);
    trackingInBackground.current = false;
    foregroundSubscription.current = await Location.watchPositionAsync(LOCATION_OPTIONS, (location) => {
      void appendRouteLocations(created.id, [location]).catch(() => setError('The latest GPS point could not be saved.'));
    });
    await refresh();
  };

  const startInBackground = async (type: RouteActivityType) => {
    const permissions = await Location.requestBackgroundPermissionsAsync();
    if (!permissions.granted) {
      Alert.alert('Background location not enabled', 'FocusFlow can still record your route while you keep the app open.');
      await startForeground(type);
      return;
    }
    const created = await createRouteSession(type);
    setSession(created);
    setSelectedRouteId(created.id);
    setPoints([]);
    try {
      await startRouteLocationUpdates();
      trackingInBackground.current = true;
    } catch (error) {
      await finishRouteSession(created.id);
      setSession(null);
      throw error;
    }
    await refresh();
  };

  const start = async (type: RouteActivityType) => {
    setBusy(true);
    setError('');
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        setError('Allow precise location to record a walk or ride route.');
        setBusy(false);
        return;
      }
      if (Platform.OS === 'web') throw new Error('GPS route tracking requires the Android or iOS app.');
      Alert.alert(
        'Keep recording with the screen off?',
        'FocusFlow saves route points on this device. Background access keeps the GPS trace going when you lock your screen.',
        [
          { text: 'Only while open', onPress: () => { void startForeground(type).catch((e) => setError(e instanceof Error ? e.message : 'Could not start GPS tracking.')).finally(() => setBusy(false)); } },
          { text: 'Allow background', onPress: () => { void startInBackground(type).catch((e) => setError(e instanceof Error ? e.message : 'Could not start GPS tracking.')).finally(() => setBusy(false)); } },
        ],
        { cancelable: true, onDismiss: () => setBusy(false) }
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not start GPS tracking.');
      setBusy(false);
    }
  };

  const pause = async () => {
    if (!session) return;
    setBusy(true);
    try {
      if (trackingInBackground.current) await stopRouteLocationUpdates();
      else foregroundSubscription.current?.remove();
      foregroundSubscription.current = null;
      await pauseRouteSession(session.id);
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not pause route tracking.');
    } finally {
      setBusy(false);
    }
  };

  const resume = async () => {
    if (!session) return;
    setBusy(true);
    try {
      const background = await Location.getBackgroundPermissionsAsync();
      if (trackingInBackground.current || background.granted) {
        await startRouteLocationUpdates();
        trackingInBackground.current = true;
      } else {
        foregroundSubscription.current = await Location.watchPositionAsync(LOCATION_OPTIONS, (location) => {
          void appendRouteLocations(session.id, [location]).catch(() => setError('The latest GPS point could not be saved.'));
        });
      }
      await resumeRouteSession(session.id);
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not resume route tracking.');
    } finally {
      setBusy(false);
    }
  };

  const stop = () => {
    if (!session) return;
    Alert.alert('Finish this route?', 'The route and its GPS trace will be saved on this device.', [
      { text: 'Keep tracking', style: 'cancel' },
      {
        text: 'Finish route',
        onPress: () => {
          void (async () => {
            setBusy(true);
            try {
              await stopRouteLocationUpdates();
              foregroundSubscription.current?.remove();
              foregroundSubscription.current = null;
              trackingInBackground.current = false;
              await finishRouteSession(session.id);
              setSession(null);
              setSelectedRouteId(session.id);
              await refresh();
              setPoints(await getRoutePoints(session.id));
            } catch (e) {
              setError(e instanceof Error ? e.message : 'Could not finish route.');
            } finally {
              setBusy(false);
            }
          })();
        },
      },
    ]);
  };

  const selectedHistory = routes.find((route) => route.id === selectedRouteId) ?? null;
  const visibleSession = session ?? selectedHistory;
  const duration = visibleSession ? getLiveDurationSeconds(visibleSession, clock) : 0;
  const distanceKm = (visibleSession?.distanceM ?? 0) / 1000;
  const activityName = (type: RouteActivityType) => type === 'walk' ? 'Walk' : 'Ride';

  return (
    <PageScroll eyebrow="GPS ACTIVITY" title="Walk & ride tracker" subtitle="Record your route, distance, and time. Route points stay on this device.">
      <DistanceSummary summary={distanceSummary} />
      {session ? (
        <AppCard style={styles.trackingCard}>
          <View style={styles.activeHeader}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.activeTitle, { color: c.text }]}>{session.activityType === 'walk' ? 'Walking' : 'Riding'}</Text>
              <Text style={[styles.activeMeta, { color: c.textMuted }]}>{session.status === 'paused' ? 'Paused' : 'GPS tracking active'}</Text>
            </View>
            <View style={[styles.liveBadge, { backgroundColor: session.status === 'recording' ? c.accentSoft : c.surfaceMuted }]}>
              <Text style={{ color: session.status === 'recording' ? c.accentText : c.textMuted, fontSize: 10, fontWeight: '800' }}>{session.status === 'paused' ? 'PAUSED' : 'LIVE'}</Text>
            </View>
          </View>
          <View style={styles.stats}>
            <Stat label="DISTANCE" value={distanceKm < 1 ? `${Math.round(visibleSession?.distanceM ?? 0)} m` : `${distanceKm.toFixed(2)} km`} />
            <Stat label="DURATION" value={formatClock(duration)} />
            <Stat label="POINTS" value={String(points.length)} />
          </View>
          <View style={styles.controls}>
            {session.status === 'recording' ? (
              <AppButton label="Pause" variant="secondary" onPress={() => void pause()} disabled={busy} style={{ flex: 1 }} />
            ) : (
              <AppButton label="Resume" onPress={() => void resume()} disabled={busy} style={{ flex: 1 }} />
            )}
            <AppButton label="Finish" variant="danger" onPress={stop} disabled={busy} style={{ flex: 1 }} />
          </View>
        </AppCard>
      ) : (
        <View style={styles.startRow}>
          <AppButton label={busy ? 'Starting…' : 'Start a walk'} onPress={() => void start('walk')} disabled={busy} style={{ flex: 1 }} />
          <AppButton label={busy ? 'Starting…' : 'Start a ride'} variant="secondary" onPress={() => void start('ride')} disabled={busy} style={{ flex: 1 }} />
        </View>
      )}

      {error ? <Text accessibilityLiveRegion="polite" style={[styles.error, { color: c.danger }]}>{error}</Text> : null}
      <Text style={[styles.mapLabel, { color: c.text }]}>ROUTE MAP</Text>
      <RouteMap points={points} />
      <Text style={[styles.mapNote, { color: c.textMuted }]}>Map tiles are provided by OpenStreetMap. Your GPS trace is stored locally; viewing the map requests tiles for this area.</Text>

      {routes.length ? (
        <View style={styles.history}>
          <Text style={[styles.mapLabel, { color: c.text }]}>RECENT ROUTES</Text>
          {routes.map((route) => {
            const selected = route.id === selectedRouteId;
            return (
              <Pressable key={route.id} onPress={() => void openRoute(route)} style={[styles.historyItem, { backgroundColor: selected ? c.tint : c.surface, borderColor: selected ? c.accent : c.border }]}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.historyTitle, { color: c.text }]}>{activityName(route.activityType)} · {new Date(route.startedAt).toLocaleDateString()}</Text>
                  <Text style={[styles.historyMeta, { color: c.textMuted }]}>{(route.distanceM / 1000).toFixed(2)} km · {formatClock(route.durationSeconds)} · {route.status === 'complete' ? 'Saved' : route.status}</Text>
                </View>
                <Text style={[styles.chevron, { color: c.accentText }]}>›</Text>
              </Pressable>
            );
          })}
        </View>
      ) : !session ? (
        <EmptyState title="Your route history will appear here" description="Start a walk or ride to save a GPS trace and review it on the map." />
      ) : null}
    </PageScroll>
  );
}

function DistanceSummary({ summary }: { summary: RouteDistanceSummary }) {
  const c = useThemeColors();
  const periods = [
    { title: 'Today', value: summary.today },
    { title: 'This week', value: summary.thisWeek },
    { title: 'This month', value: summary.thisMonth },
    { title: 'All time', value: summary.allTime },
  ];
  const maxDailyDistance = Math.max(0.01, ...summary.lastSevenDays.map((day) => day.walkKm + day.rideKm));

  return (
    <AppCard style={styles.distanceCard}>
      <View style={styles.distanceHeader}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.distanceTitle, { color: c.text }]}>Distance totals</Text>
          <Text style={[styles.distanceSubtitle, { color: c.textMuted }]}>Tracked routes and manually logged walks or rides</Text>
        </View>
        <Text style={[styles.distanceUnit, { color: c.accentText }]}>KM</Text>
      </View>
      <View style={styles.periodGrid}>
        {periods.map((period) => (
          <View key={period.title} style={[styles.periodTile, { backgroundColor: c.bg, borderColor: c.border }]}>
            <Text style={[styles.periodLabel, { color: c.textMuted }]}>{period.title}</Text>
            <Text style={[styles.periodWalk, { color: c.text }]}>{period.value.walkKm.toFixed(2)} <Text style={[styles.periodUnit, { color: c.textMuted }]}>km walked</Text></Text>
            <Text style={[styles.periodRide, { color: c.textSecondary }]}>{period.value.rideKm.toFixed(2)} km ridden</Text>
          </View>
        ))}
      </View>
      <Text style={[styles.dailyTitle, { color: c.text }]}>Last 7 days</Text>
      <View style={styles.legend}>
        <View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: c.accent }]} /><Text style={[styles.legendText, { color: c.textMuted }]}>Walked</Text></View>
        <View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: c.accentSoft }]} /><Text style={[styles.legendText, { color: c.textMuted }]}>Ridden</Text></View>
      </View>
      <View style={styles.dailyList}>
        {summary.lastSevenDays.map((day, index) => {
          const walkedWidth = Math.min(100, (day.walkKm / maxDailyDistance) * 100);
          const riddenWidth = Math.min(100 - walkedWidth, (day.rideKm / maxDailyDistance) * 100);
          const isToday = index === summary.lastSevenDays.length - 1;
          return (
            <View key={day.date} style={styles.dailyRow}>
              <Text style={[styles.dailyLabel, { color: isToday ? c.text : c.textMuted }]}>{isToday ? 'Today' : day.label}</Text>
              <View style={[styles.dailyTrack, { backgroundColor: c.track }]}>
                {walkedWidth > 0 ? <View style={[styles.dailyBar, { width: `${walkedWidth}%`, backgroundColor: c.accent }]} /> : null}
                {riddenWidth > 0 ? <View style={[styles.dailyBar, { width: `${riddenWidth}%`, backgroundColor: c.accentSoft }]} /> : null}
              </View>
              <Text style={[styles.dailyValue, { color: c.textSecondary }]}>{(day.walkKm + day.rideKm).toFixed(2)}</Text>
            </View>
          );
        })}
      </View>
      <Text style={[styles.distanceFootnote, { color: c.textMuted }]}>Daily totals use your phone’s local date. Manual walk and cycle entries are included.</Text>
    </AppCard>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  const c = useThemeColors();
  return <View style={styles.stat}><Text style={[styles.statLabel, { color: c.textMuted }]}>{label}</Text><Text style={[styles.statValue, { color: c.text }]}>{value}</Text></View>;
}

function formatClock(seconds: number) {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

const styles = StyleSheet.create({
  distanceCard: { marginBottom: 16 },
  distanceHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  distanceTitle: { fontSize: 16, fontWeight: '800' },
  distanceSubtitle: { fontSize: 11, lineHeight: 16, marginTop: 3 },
  distanceUnit: { fontSize: 10, letterSpacing: 1, fontWeight: '900', paddingTop: 3 },
  periodGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  periodTile: { width: '48%', flexGrow: 1, borderWidth: 1, borderRadius: 12, padding: 10, minWidth: 120 },
  periodLabel: { fontSize: 10, fontWeight: '700', marginBottom: 5 },
  periodWalk: { fontSize: 16, fontWeight: '800', fontVariant: ['tabular-nums'] },
  periodUnit: { fontSize: 10, fontWeight: '600' },
  periodRide: { fontSize: 10, marginTop: 3 },
  dailyTitle: { fontSize: 12, fontWeight: '800', marginTop: 17 },
  legend: { flexDirection: 'row', gap: 14, marginTop: 7 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 7, height: 7, borderRadius: 4 },
  legendText: { fontSize: 9 },
  dailyList: { gap: 8, marginTop: 11 },
  dailyRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  dailyLabel: { width: 38, fontSize: 10 },
  dailyTrack: { flex: 1, height: 7, borderRadius: 5, flexDirection: 'row', overflow: 'hidden' },
  dailyBar: { height: '100%', borderRadius: 5 },
  dailyValue: { width: 43, textAlign: 'right', fontSize: 10, fontVariant: ['tabular-nums'] },
  distanceFootnote: { fontSize: 9, lineHeight: 13, marginTop: 10 },
  trackingCard: { marginBottom: 15 },
  activeHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  activeTitle: { fontSize: 17, fontWeight: '800' },
  activeMeta: { fontSize: 12, marginTop: 3 },
  liveBadge: { borderRadius: 8, paddingHorizontal: 9, paddingVertical: 6 },
  stats: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, marginTop: 18 },
  stat: { flex: 1 },
  statLabel: { fontSize: 9, fontWeight: '800', letterSpacing: 0.7 },
  statValue: { fontSize: 16, fontWeight: '800', marginTop: 5, fontVariant: ['tabular-nums'] },
  controls: { flexDirection: 'row', gap: 9, marginTop: 15 },
  startRow: { flexDirection: 'row', gap: 10, marginBottom: 16, flexWrap: 'wrap' },
  error: { fontSize: 12, lineHeight: 18, marginBottom: 12 },
  mapLabel: { fontSize: 10, fontWeight: '800', letterSpacing: 1, marginBottom: 9 },
  mapNote: { fontSize: 11, lineHeight: 16, marginTop: 8, marginBottom: 18 },
  history: { marginTop: 16 },
  historyItem: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 12, paddingHorizontal: 13, paddingVertical: 10, marginBottom: 8 },
  historyTitle: { fontSize: 13, fontWeight: '700' },
  historyMeta: { fontSize: 11, marginTop: 3 },
  chevron: { fontSize: 22 },
});
