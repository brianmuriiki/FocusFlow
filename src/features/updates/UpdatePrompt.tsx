import Constants from 'expo-constants';
import * as Updates from 'expo-updates';
import { useEffect, useRef, useState } from 'react';
import { Alert, Linking, Platform } from 'react-native';

type GithubRelease = {
  tag_name?: string;
  name?: string;
  html_url?: string;
  assets?: Array<{ name?: string; browser_download_url?: string }>;
};

type AppRelease = { version: string; url: string; pageUrl: string };

function parseVersion(value: string) {
  const match = value.trim().replace(/^v/i, '').match(/^(\d+(?:\.\d+)*)/);
  return match ? match[1].split('.').map((part) => Number(part)) : null;
}

function isVersionNewer(candidate: string, installed: string) {
  const remote = parseVersion(candidate);
  const local = parseVersion(installed);
  if (!remote || !local) return false;
  for (let index = 0; index < Math.max(remote.length, local.length); index += 1) {
    const a = remote[index] ?? 0;
    const b = local[index] ?? 0;
    if (a !== b) return a > b;
  }
  return false;
}

async function getLatestAndroidRelease(): Promise<AppRelease | null> {
  if (Platform.OS !== 'android') return null;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch('https://api.github.com/repos/brianmuriiki/FocusFlow/releases/latest', {
      headers: { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' },
      signal: controller.signal,
    });
    if (!response.ok) return null;
    const release = (await response.json()) as GithubRelease;
    const apk = release.assets?.find((asset) => asset.name?.toLowerCase().endsWith('.apk'));
    const version = release.tag_name ?? release.name ?? '';
    if (!apk?.browser_download_url || !version) return null;
    return { version, url: apk.browser_download_url, pageUrl: release.html_url ?? apk.browser_download_url };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export function UpdatePrompt({ enabled }: { enabled: boolean }) {
  const { isUpdateAvailable, isUpdatePending } = Updates.useUpdates();
  const [otaAvailable, setOtaAvailable] = useState(isUpdateAvailable || isUpdatePending);
  const [release, setRelease] = useState<AppRelease | null>(null);
  const [releaseChecked, setReleaseChecked] = useState(false);
  const prompted = useRef(false);

  useEffect(() => {
    if (isUpdateAvailable || isUpdatePending) setOtaAvailable(true);
  }, [isUpdateAvailable, isUpdatePending]);

  useEffect(() => {
    if (!enabled || __DEV__ || !Updates.isEnabled) return;
    let cancelled = false;
    void Promise.all([
      Updates.checkForUpdateAsync().catch(() => ({ isAvailable: false as const, isRollBackToEmbedded: false as const })),
      getLatestAndroidRelease(),
    ]).then(([ota, latestRelease]) => {
      if (cancelled) return;
      if (ota.isAvailable) setOtaAvailable(true);
      const installedVersion = Constants.expoConfig?.version ?? '0.0.0';
      if (latestRelease && isVersionNewer(latestRelease.version, installedVersion)) setRelease(latestRelease);
      setReleaseChecked(true);
    });
    return () => { cancelled = true; };
  }, [enabled]);

  useEffect(() => {
    if (!enabled || !releaseChecked || prompted.current) return;
    if (release) {
      prompted.current = true;
      const version = release.version.replace(/^v/i, '');
      Alert.alert(`FocusFlow ${version} is available`, 'A newer app version is ready to download. Install it to get the latest features and fixes.', [
        { text: 'Later', style: 'cancel' },
        { text: 'Download APK', onPress: () => { void Linking.openURL(release.url).catch(() => Alert.alert('Could not open download', 'Open the GitHub release page and download the Android APK.')); } },
      ]);
      return;
    }
    if (otaAvailable) {
      prompted.current = true;
      Alert.alert('FocusFlow update available', 'A compatible over-the-air update is ready. Download and restart now?', [
        { text: 'Later', style: 'cancel' },
        {
          text: isUpdatePending ? 'Restart now' : 'Update now',
          onPress: () => {
            void (async () => {
              try {
                if (!isUpdatePending) await Updates.fetchUpdateAsync();
                await Updates.reloadAsync();
              } catch {
                Alert.alert('Could not install update', 'Check your internet connection and try again from App Settings → App updates.');
              }
            })();
          },
        },
      ]);
    }
  }, [enabled, isUpdatePending, otaAvailable, release, releaseChecked]);

  return null;
}
