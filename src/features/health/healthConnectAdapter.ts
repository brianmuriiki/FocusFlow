import { Platform } from 'react-native';

export type HealthConnectMetric =
  | 'Steps'
  | 'Exercise sessions'
  | 'Distance'
  | 'Active calories'
  | 'Sleep sessions'
  | 'Weight';

export type HealthConnectStatus = {
  available: boolean;
  connected: boolean;
  reason: string;
  supportedMetrics: { metric: HealthConnectMetric; purpose: string }[];
  requiresDevelopmentBuild: boolean;
};

export const HEALTH_CONNECT_METRICS: { metric: HealthConnectMetric; purpose: string }[] = [
  { metric: 'Steps', purpose: 'Display daily step counts separately from manual logs.' },
  { metric: 'Exercise sessions', purpose: 'Show workouts recorded by other connected apps.' },
  { metric: 'Distance', purpose: 'Show walk, run, and cycling distances with provenance.' },
  { metric: 'Active calories', purpose: 'Summarize active energy alongside workout duration.' },
  { metric: 'Sleep sessions', purpose: 'Import sleep timing when you opt in.' },
  { metric: 'Weight', purpose: 'Import weight readings marked with their source app.' },
];

/**
 * Pure adapter status check for Android Health Connect.
 * FocusFlow never requests Health Connect permissions automatically, and never mixes
 * imported records silently with manual entries.
 */
export function getHealthConnectStatus(): HealthConnectStatus {
  if (Platform.OS !== 'android') {
    return {
      available: false,
      connected: false,
      requiresDevelopmentBuild: true,
      supportedMetrics: HEALTH_CONNECT_METRICS,
      reason: 'Android Health Connect is only available on Android devices with an installed Health Connect native build.',
    };
  }
  return {
    available: false,
    connected: false,
    requiresDevelopmentBuild: true,
    supportedMetrics: HEALTH_CONNECT_METRICS,
    reason:
      'Health Connect requires the react-native-health-connect native module, Android manifest permissions, and an EAS development build. It is not active in Expo Go or until explicitly enabled and built.',
  };
}

export async function checkHealthConnectAvailability(): Promise<HealthConnectStatus> {
  if (Platform.OS !== 'android') return getHealthConnectStatus();
  try {
    const health = await import('react-native-health-connect');
    const sdk = await health.getSdkStatus();
    const available = sdk === health.SdkAvailabilityStatus.SDK_AVAILABLE;
    return {
      ...getHealthConnectStatus(),
      available,
      reason: available
        ? 'Health Connect is available. Choose which read permissions to grant below.'
        : sdk === health.SdkAvailabilityStatus.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED
          ? 'Install or update Health Connect from Google Play, then check again.'
          : 'Health Connect is not available on this device.',
    };
  } catch {
    return { ...getHealthConnectStatus(), reason: 'Health Connect could not be reached. Rebuild and open FocusFlow on Android.' };
  }
}

const HEALTH_PERMISSIONS = [
  { accessType: 'read' as const, recordType: 'Steps' as const },
  { accessType: 'read' as const, recordType: 'ExerciseSession' as const },
  { accessType: 'read' as const, recordType: 'Distance' as const },
  { accessType: 'read' as const, recordType: 'ActiveCaloriesBurned' as const },
  { accessType: 'read' as const, recordType: 'SleepSession' as const },
  { accessType: 'read' as const, recordType: 'Weight' as const },
];

export async function requestHealthConnectAccess() {
  if (Platform.OS !== 'android') throw new Error('Health Connect is only available on Android.');
  const health = await import('react-native-health-connect');
  if (!(await health.initialize())) throw new Error('Health Connect could not initialize. Install or update it on this device.');
  return health.requestPermission(HEALTH_PERMISSIONS);
}

export async function getHealthConnectGrantedPermissions() {
  if (Platform.OS !== 'android') return [];
  const health = await import('react-native-health-connect');
  if (!(await health.initialize())) return [];
  return health.getGrantedPermissions();
}

export type HealthConnectSnapshot = { label: string; value: string }[];

export async function readHealthConnectSnapshot(grantedPermissions?: { recordType: string; accessType: string }[]): Promise<HealthConnectSnapshot> {
  if (Platform.OS !== 'android') throw new Error('Health Connect is only available on Android.');
  const health = await import('react-native-health-connect');
  if (!(await health.initialize())) throw new Error('Health Connect could not initialize.');

  const now = new Date();
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const weekAgo = new Date(now);
  weekAgo.setDate(weekAgo.getDate() - 7);
  const monthAgo = new Date(now);
  monthAgo.setDate(monthAgo.getDate() - 30);
  const range = (start: Date) => ({
    timeRangeFilter: { operator: 'between' as const, startTime: start.toISOString(), endTime: now.toISOString() },
  });

  const allowed = new Set(grantedPermissions?.filter((permission) => permission.accessType === 'read').map((permission) => permission.recordType));
  const canRead = (recordType: string) => !grantedPermissions || allowed.has(recordType);
  const safeRead = async (recordType: 'Steps' | 'ExerciseSession' | 'Distance' | 'ActiveCaloriesBurned' | 'SleepSession' | 'Weight', from: Date) => {
    if (!canRead(recordType)) return [] as Record<string, any>[];
    try {
      const response = await health.readRecords(recordType, range(from));
      return response.records as Record<string, any>[];
    } catch {
      return [] as Record<string, any>[];
    }
  };
  const [steps, exercises, distances, calories, sleep, weights] = await Promise.all([
    safeRead('Steps', today),
    safeRead('ExerciseSession', weekAgo),
    safeRead('Distance', weekAgo),
    safeRead('ActiveCaloriesBurned', today),
    safeRead('SleepSession', weekAgo),
    safeRead('Weight', monthAgo),
  ]);
  const latestWeight = weights.sort((a, b) => String(b.time).localeCompare(String(a.time)))[0];
  const stepsTotal = steps.reduce((sum, item) => sum + Number(item.count ?? 0), 0);
  const distanceMetres = distances.reduce((sum, item) => sum + Number(item.distance?.inMeters ?? 0), 0);
  const activeKcal = calories.reduce((sum, item) => sum + Number(item.energy?.inKilocalories ?? 0), 0);

  return [
    { label: 'Steps today', value: canRead('Steps') ? String(stepsTotal) : 'No access' },
    { label: 'Exercise sessions · 7 days', value: canRead('ExerciseSession') ? String(exercises.length) : 'No access' },
    { label: 'Distance · 7 days', value: canRead('Distance') ? `${(distanceMetres / 1000).toFixed(1)} km` : 'No access' },
    { label: 'Active calories today', value: canRead('ActiveCaloriesBurned') ? `${Math.round(activeKcal)} kcal` : 'No access' },
    { label: 'Sleep sessions · 7 days', value: canRead('SleepSession') ? String(sleep.length) : 'No access' },
    { label: 'Latest weight · 30 days', value: !canRead('Weight') ? 'No access' : latestWeight ? `${latestWeight.weight.inKilograms.toFixed(1)} kg` : 'No records' },
  ];
}

/**
 * Deduplication helper for future Health Connect imports.
 * Ensures re-syncing the same external record ID never creates duplicate local entries.
 */
export function buildExternalRecordKey(source: string, externalId: string): string {
  return `${source.trim().toLowerCase()}:${externalId.trim()}`;
}
