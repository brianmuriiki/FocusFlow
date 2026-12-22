import { useCallback, useEffect, useState } from 'react';
import { Alert, Platform, StyleSheet, Text, View } from 'react-native';
import {
  checkHealthConnectAvailability,
  getHealthConnectGrantedPermissions,
  getHealthConnectStatus,
  HealthConnectSnapshot,
  readHealthConnectSnapshot,
  requestHealthConnectAccess,
} from '@/src/features/health/healthConnectAdapter';
import { useThemeColors } from '@/src/features/settings/appTheme';
import { AppButton, AppCard, PageScroll, SectionHeader } from '@/src/components/common/AppUI';

export default function HealthConnectScreen() {
  const c = useThemeColors();
  const [status, setStatus] = useState(getHealthConnectStatus());
  const [snapshot, setSnapshot] = useState<HealthConnectSnapshot>([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const next = await checkHealthConnectAvailability();
      const permissions = next.available ? await getHealthConnectGrantedPermissions() : [];
      setStatus({ ...next, connected: permissions.length > 0 });
      if (permissions.length > 0) setSnapshot(await readHealthConnectSnapshot(permissions));
      else setSnapshot([]);
    } catch (error) {
      Alert.alert('Health Connect unavailable', error instanceof Error ? error.message : 'Could not read Health Connect.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const connect = async () => {
    setLoading(true);
    try {
      const granted = await requestHealthConnectAccess();
      setStatus((current) => ({ ...current, connected: granted.length > 0 }));
      if (granted.length > 0) setSnapshot(await readHealthConnectSnapshot(granted));
      else Alert.alert('No permissions granted', 'You can choose permissions later from Health Connect settings.');
    } catch (error) {
      Alert.alert('Could not connect', error instanceof Error ? error.message : 'Health Connect could not be opened.');
    } finally {
      setLoading(false);
    }
  };

  const openSettings = async () => {
    if (Platform.OS !== 'android') return;
    try {
      const health = await import('react-native-health-connect');
      health.openHealthConnectSettings();
    } catch {
      Alert.alert('Health Connect unavailable', 'Install or update Health Connect on this Android device.');
    }
  };

  return (
    <PageScroll
      eyebrow="INTEGRATION"
      title="Android Health Connect"
      subtitle="Choose read access for the health data you want to see. FocusFlow keeps this summary separate from manual logs."
    >
      <AppCard tinted>
        <Text style={[styles.statusTitle, { color: c.accentText }]}>
          Status: {status.connected ? 'Connected' : status.available ? 'Available' : 'Unavailable'}
        </Text>
        <Text style={[styles.statusBody, { color: c.textSecondary }]}>{status.reason}</Text>
        {status.available && (
          <AppButton
            label={status.connected ? 'Update Health Connect data' : 'Choose Health Connect permissions'}
            onPress={() => (status.connected ? void refresh() : void connect())}
            disabled={loading}
            style={{ marginTop: 12 }}
          />
        )}
        {status.connected && Platform.OS === 'android' && (
          <AppButton label="Manage permissions in Health Connect" variant="secondary" onPress={() => void openSettings()} style={{ marginTop: 8 }} />
        )}
      </AppCard>

      {snapshot.length > 0 && (
        <>
          <SectionHeader title="Health Connect summary" />
          <AppCard>
            {snapshot.map((item, idx) => (
              <View key={item.label} style={[styles.row, idx > 0 && { borderTopWidth: 1, borderTopColor: c.border, paddingTop: 10, marginTop: 10 }]}>
                <Text style={[styles.metric, { color: c.text }]}>{item.label}</Text>
                <Text style={[styles.value, { color: c.textSecondary }]}>{item.value}</Text>
              </View>
            ))}
            <Text style={[styles.footnote, { color: c.textMuted }]}>Read from Health Connect. Not included in FocusFlow manual logs.</Text>
          </AppCard>
        </>
      )}

      <SectionHeader title="Data access requested" />
      <AppCard>
        {status.supportedMetrics.map((item, idx) => (
          <View key={item.metric} style={[styles.row, idx > 0 && { borderTopWidth: 1, borderTopColor: c.border, paddingTop: 10, marginTop: 10 }]}>
            <Text style={[styles.metric, { color: c.text }]}>{item.metric}</Text>
            <Text style={[styles.purpose, { color: c.textMuted }]}>{item.purpose}</Text>
          </View>
        ))}
      </AppCard>

      <AppCard tinted style={{ marginTop: 12 }}>
        <Text style={[styles.statusTitle, { color: c.accentText }]}>Native app required</Text>
        <Text style={[styles.statusBody, { color: c.textSecondary }]}>
          Health Connect is Android only and does not work in Expo Go. Build a development or production app after installing this integration. On Google Play, Health Connect data access must also be declared in Play Console.
        </Text>
      </AppCard>
    </PageScroll>
  );
}

const styles = StyleSheet.create({
  statusTitle: { fontSize: 14, fontWeight: '700' },
  statusBody: { fontSize: 12, lineHeight: 17, marginTop: 5 },
  row: {},
  metric: { fontSize: 13, fontWeight: '700' },
  value: { fontSize: 12, marginTop: 3 },
  purpose: { fontSize: 11, marginTop: 2, lineHeight: 16 },
  footnote: { fontSize: 10, lineHeight: 14, marginTop: 12 },
});
