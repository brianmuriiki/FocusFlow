import { Platform } from 'react-native';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { appendRouteLocations, getActiveRouteSession } from '@/src/features/fitness/routeRepository';

export const ROUTE_LOCATION_TASK = 'focusflow-route-location-updates';

if (Platform.OS === 'android' || Platform.OS === 'ios') {
  TaskManager.defineTask(ROUTE_LOCATION_TASK, async ({ data, error }) => {
    if (error || !data) return;
    const locations = (data as { locations?: Location.LocationObject[] }).locations ?? [];
    if (!locations.length) return;
    try {
      const session = await getActiveRouteSession();
      if (session?.status === 'recording') await appendRouteLocations(session.id, locations);
    } catch {
      // Keep the OS location task alive; the app can report storage errors when reopened.
    }
  });
}

export async function startRouteLocationUpdates() {
  if (Platform.OS === 'web') throw new Error('GPS route tracking is available in the Android and iOS app.');
  const alreadyStarted = await TaskManager.isTaskRegisteredAsync(ROUTE_LOCATION_TASK);
  if (alreadyStarted) await Location.stopLocationUpdatesAsync(ROUTE_LOCATION_TASK);
  await Location.startLocationUpdatesAsync(ROUTE_LOCATION_TASK, {
    accuracy: Location.Accuracy.BestForNavigation,
    timeInterval: 3000,
    distanceInterval: 4,
    deferredUpdatesDistance: 0,
    deferredUpdatesInterval: 0,
    activityType: Location.ActivityType.Fitness,
    pausesUpdatesAutomatically: false,
    showsBackgroundLocationIndicator: true,
    foregroundService: {
      notificationTitle: 'FocusFlow is recording your route',
      notificationBody: 'Your walk or ride is being saved on this device.',
      notificationColor: '#16856A',
      killServiceOnDestroy: false,
    },
  });
}

export async function stopRouteLocationUpdates() {
  if (Platform.OS === 'web') return;
  if (await TaskManager.isTaskRegisteredAsync(ROUTE_LOCATION_TASK)) {
    await Location.stopLocationUpdatesAsync(ROUTE_LOCATION_TASK);
  }
}

export async function isRouteLocationUpdatesRunning() {
  if (Platform.OS === 'web') return false;
  return TaskManager.isTaskRegisteredAsync(ROUTE_LOCATION_TASK);
}
