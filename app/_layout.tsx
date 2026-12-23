import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import * as Notifications from 'expo-notifications';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AppState, KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { useRef, useState } from 'react';
import 'react-native-reanimated';

import { AppThemeProvider, useAppTheme } from '@/src/features/settings/appTheme';
import { getLocalSecuritySettings, isLocalUnlockRequired } from '@/src/features/security/localAuth';
import { LocalUnlockScreen } from '@/src/features/security/LocalUnlockScreen';
import { UpdatePrompt } from '@/src/features/updates/UpdatePrompt';
import '@/src/features/fitness/routeTrackingService';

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
  const [securityLoading, setSecurityLoading] = useState(Platform.OS !== 'web');
  const [locked, setLocked] = useState(false);
  const lockEnabled = useRef(false);
  const securityCheckId = useRef(0);

  useEffect(() => {
    if (Platform.OS === 'web') {
      setSecurityLoading(false);
      return;
    }

    void getLocalSecuritySettings()
      .then(async (settings) => {
        const unlockRequired = await isLocalUnlockRequired();
        lockEnabled.current = settings.pinEnabled;
        setLocked(unlockRequired);
      })
      .catch(() => {
        if (Platform.OS !== 'web') setLocked(true);
      })
      .finally(() => setSecurityLoading(false));
  }, []);

  useEffect(() => {
    if (Platform.OS === 'web') return;

    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      const checkId = ++securityCheckId.current;
      void Promise.all([getLocalSecuritySettings(), isLocalUnlockRequired()])
        .then(([settings, unlockRequired]) => {
          if (securityCheckId.current !== checkId) return;
          lockEnabled.current = settings.pinEnabled;
          setLocked(unlockRequired);
        })
        .catch(() => {
          if (securityCheckId.current === checkId && lockEnabled.current) setLocked(true);
        });
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const timer = setInterval(() => {
      void isLocalUnlockRequired()
        .then((unlockRequired) => {
          if (unlockRequired) setLocked(true);
        })
        .catch(() => {
          if (lockEnabled.current) setLocked(true);
        });
    }, 60_000);
    return () => clearInterval(timer);
  }, []);

  return (
    <ThemeProvider value={isDark ? DarkTheme : DefaultTheme}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <View style={styles.root}>
        <KeyboardAvoidingView
          style={styles.root}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0}
        >
        <Stack
          screenOptions={{
            contentStyle: { backgroundColor: Platform.OS === 'web' ? '#08120F' : colors.bg },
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
          <Stack.Screen name="fitness/tracker" options={{ title: 'Walk & ride tracker' }} />
          <Stack.Screen name="workouts/index" options={{ title: 'Workout Plans' }} />
          <Stack.Screen name="workouts/session" options={{ title: 'Workout Session' }} />
          <Stack.Screen name="settings/notifications" options={{ title: 'Reminders' }} />
          <Stack.Screen name="settings/health-connect" options={{ title: 'Health Connect' }} />
          <Stack.Screen name="settings/updates" options={{ title: 'App updates' }} />
          <Stack.Screen name="settings/security" options={{ title: 'Security & app lock' }} />
          <Stack.Screen name="assistant" options={{ title: 'FocusFlow Assistant' }} />
        </Stack>
        <UpdatePrompt enabled={!securityLoading && !locked} />
        {securityLoading ? <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.bg }]} /> : null}
        {!securityLoading && locked ? (
          <LocalUnlockScreen onUnlock={() => setLocked(false)} />
        ) : null}
        </KeyboardAvoidingView>
      </View>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
