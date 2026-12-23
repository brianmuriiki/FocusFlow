import { useState } from 'react';
import { Alert, StyleSheet, Text } from 'react-native';
import * as Updates from 'expo-updates';
import { AppButton, AppCard, PageScroll } from '@/src/components/common/AppUI';
import { useThemeColors } from '@/src/features/settings/appTheme';

export default function AppUpdatesScreen() {
  const c = useThemeColors();
  const [checking, setChecking] = useState(false);
  const supportsOta = Updates.isEnabled && !__DEV__;

  const checkForUpdates = async () => {
    if (!supportsOta) {
      Alert.alert('Updates unavailable', 'App updates are available in installed preview and production builds, not Expo Go or development mode.');
      return;
    }

    setChecking(true);
    try {
      const result = await Updates.checkForUpdateAsync();
      if (!result.isAvailable) {
        Alert.alert('You are up to date', 'The latest FocusFlow update is already installed.');
        return;
      }

      await Updates.fetchUpdateAsync();
      Alert.alert('Update ready', 'Restart FocusFlow to apply the latest update.', [
        { text: 'Later', style: 'cancel' },
        { text: 'Restart now', onPress: () => void Updates.reloadAsync() },
      ]);
    } catch {
      Alert.alert('Could not check for updates', 'Check your internet connection and try again.');
    } finally {
      setChecking(false);
    }
  };

  return (
    <PageScroll
      eyebrow="APP SETTINGS"
      title="App updates"
      subtitle="FocusFlow can download compatible improvements over the air. Updates install after you restart the app."
    >
      <AppCard>
        <Text style={[styles.heading, { color: c.text }]}>Update status</Text>
        <Text style={[styles.body, { color: c.textSecondary }]}>
          {supportsOta ? 'Over-the-air updates are enabled for this build.' : 'Over-the-air updates are not active in this development session.'}
        </Text>
        <Text style={[styles.meta, { color: c.textMuted }]}>Channel: {Updates.channel ?? 'Development / embedded'}</Text>
        <Text style={[styles.meta, { color: c.textMuted }]}>Runtime: {Updates.runtimeVersion ?? 'Unavailable'}</Text>
        <AppButton
          label={checking ? 'Checking…' : 'Check for updates'}
          onPress={() => void checkForUpdates()}
          disabled={checking}
          style={{ marginTop: 14 }}
        />
      </AppCard>

      <AppCard tinted style={{ marginTop: 12 }}>
        <Text style={[styles.heading, { color: c.accentText }]}>What OTA updates include</Text>
        <Text style={[styles.body, { color: c.textSecondary }]}>Screen changes, bug fixes, and bundled assets can arrive without reinstalling the app. Changes to native features, permissions, or dependencies still require an app store or APK update.</Text>
      </AppCard>
    </PageScroll>
  );
}

const styles = StyleSheet.create({
  heading: { fontSize: 14, fontWeight: '700' },
  body: { fontSize: 12, lineHeight: 18, marginTop: 5 },
  meta: { fontSize: 12, marginTop: 8 },
});
