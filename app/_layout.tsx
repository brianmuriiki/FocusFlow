import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import * as Notifications from 'expo-notifications';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import 'react-native-reanimated';

import { AppThemeProvider, useAppTheme } from '@/src/features/settings/appTheme';

export { ErrorBoundary } from 'expo-router';

export const unstable_settings = { anchor: '(tabs)' };

SplashScreen.preventAutoHideAsync();
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export default function RootLayout() {
  const [loaded, error] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
  });

  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync();
    }
  }, [loaded]);

  if (!loaded) {
    return null;
  }

  return (
    <AppThemeProvider>
      <RootLayoutNav />
    </AppThemeProvider>
  );
}

function RootLayoutNav() {
  const { isDark, colors } = useAppTheme();

  return (
    <ThemeProvider value={isDark ? DarkTheme : DefaultTheme}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.surface },
          headerTintColor: colors.text,
          headerShadowVisible: false,
          headerBackTitle: 'Back',
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="focus" options={{ title: 'Focus Timer' }} />
        <Stack.Screen name="calendar/index" options={{ title: 'Calendar' }} />
        <Stack.Screen name="habits/index" options={{ title: 'Habits' }} />
        <Stack.Screen name="goals/index" options={{ title: 'Goals' }} />
        <Stack.Screen name="meals/index" options={{ title: 'Nutrition & Meals' }} />
        <Stack.Screen name="analytics" options={{ title: 'Analytics' }} />
        <Stack.Screen name="health/sleep" options={{ title: 'Sleep' }} />
        <Stack.Screen name="health/weight" options={{ title: 'Weight' }} />
        <Stack.Screen name="health/check-in" options={{ title: 'Wellness Check-in' }} />
        <Stack.Screen name="exercises/index" options={{ title: 'Exercise Library' }} />
        <Stack.Screen name="workouts/index" options={{ title: 'Workout Plans' }} />
        <Stack.Screen name="workouts/session" options={{ title: 'Workout Session' }} />
        <Stack.Screen name="settings/notifications" options={{ title: 'Reminders' }} />
        <Stack.Screen name="settings/health-connect" options={{ title: 'Health Connect' }} />
        <Stack.Screen name="settings/updates" options={{ title: 'App updates' }} />
        <Stack.Screen name="assistant" options={{ title: 'FocusFlow Assistant' }} />
      </Stack>
    </ThemeProvider>
  );
}
