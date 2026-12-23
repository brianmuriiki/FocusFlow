import { useCallback, useEffect, useState } from 'react';
import { Alert, AppState, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { AppButton, AppCard, PageScroll } from '@/src/components/common/AppUI';
import { useThemeColors } from '@/src/features/settings/appTheme';
import {
  disableLocalLock,
  getLocalSecuritySettings,
  LocalSecuritySettings,
  saveLocalPin,
  setBiometricUnlockEnabled,
} from '@/src/features/security/localAuth';

const EMPTY_SETTINGS: LocalSecuritySettings = {
  pinEnabled: false,
  biometricEnabled: false,
  available: false,
  method: 'none',
};

export default function SecuritySettingsScreen() {
  const c = useThemeColors();
  const [settings, setSettings] = useState(EMPTY_SETTINGS);
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    setSettings(await getLocalSecuritySettings());
  }, []);

  useEffect(() => {
    void refresh().catch(() => Alert.alert('Security unavailable', 'Secure storage could not be opened on this device.'));
  }, [refresh]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void refresh().catch(() => Alert.alert('Security unavailable', 'Security settings could not be refreshed.'));
      }
    });
    return () => subscription.remove();
  }, [refresh]);

  const savePin = async () => {
    if (!/^\d{6}$/.test(newPin)) {
      Alert.alert('PIN needs six digits', 'Choose a six-digit number for your app PIN.');
      return;
    }
    if (newPin !== confirmPin) {
      Alert.alert('PINs do not match', 'Enter the same six digits in both fields.');
      return;
    }
    setBusy(true);
    try {
      await saveLocalPin(newPin);
      setNewPin('');
      setConfirmPin('');
      await refresh();
      Alert.alert(settings.pinEnabled ? 'PIN changed' : 'App lock enabled', 'FocusFlow will ask for your PIN or enabled biometrics after 24 hours.');
    } catch (error) {
      Alert.alert('Could not save PIN', error instanceof Error ? error.message : 'Secure storage is unavailable.');
    } finally {
      setBusy(false);
    }
  };

  const changeBiometric = async (enabled: boolean) => {
    try {
      await setBiometricUnlockEnabled(enabled);
      await refresh();
    } catch (error) {
      Alert.alert('Fingerprint unlock unavailable', error instanceof Error ? error.message : 'Check your phone biometric settings.');
    }
  };

  const removeLock = () =>
    Alert.alert('Turn off app lock?', 'Anyone holding your unlocked phone will be able to open FocusFlow.', [
      { text: 'Keep app lock', style: 'cancel' },
      {
        text: 'Turn off lock',
        style: 'destructive',
        onPress: async () => {
          try {
            await disableLocalLock();
            setNewPin('');
            setConfirmPin('');
            await refresh();
          } catch {
            Alert.alert('Could not turn off app lock', 'Secure storage is unavailable right now. Try again.');
          }
        },
      },
    ]);

  const biometricName = settings.method === 'fingerprint' ? 'Fingerprint unlock' : settings.method === 'face' ? 'Face unlock' : 'Biometric unlock';

  return (
    <PageScroll
      eyebrow="PRIVACY & ACCESS"
      title="Security & app lock"
      subtitle="Protect FocusFlow on this phone with a private PIN and, when available, fingerprint or face unlock. Authentication is requested once every 24 hours."
    >
      <AppCard style={styles.card}>
        <View style={styles.row}>
          <View style={styles.copy}>
            <Text style={[styles.cardTitle, { color: c.text }]}>Six-digit app PIN</Text>
            <Text style={[styles.body, { color: c.textMuted }]}>
              {settings.pinEnabled ? 'A PIN is set. FocusFlow asks for it once every 24 hours.' : 'Set a PIN to protect FocusFlow once every 24 hours.'}
            </Text>
          </View>
          <View style={[styles.status, { backgroundColor: settings.pinEnabled ? c.accentSoft : c.surfaceMuted }]}>
            <Text style={{ color: settings.pinEnabled ? c.accentText : c.textMuted, fontSize: 11, fontWeight: '800' }}>
              {settings.pinEnabled ? 'ON' : 'OFF'}
            </Text>
          </View>
        </View>

        <TextInput
          value={newPin}
          onChangeText={(value) => setNewPin(value.replace(/\D/g, '').slice(0, 6))}
          placeholder={settings.pinEnabled ? 'New six-digit PIN' : 'Create a six-digit PIN'}
          placeholderTextColor={c.textMuted}
          keyboardType="number-pad"
          secureTextEntry
          maxLength={6}
          textContentType="newPassword"
          style={[styles.pinInput, { color: c.text, backgroundColor: c.bg, borderColor: c.border }]}
        />
        <TextInput
          value={confirmPin}
          onChangeText={(value) => setConfirmPin(value.replace(/\D/g, '').slice(0, 6))}
          placeholder="Confirm PIN"
          placeholderTextColor={c.textMuted}
          keyboardType="number-pad"
          secureTextEntry
          maxLength={6}
          textContentType="newPassword"
          style={[styles.pinInput, { color: c.text, backgroundColor: c.bg, borderColor: c.border }]}
        />
        <AppButton
          label={busy ? 'Saving…' : settings.pinEnabled ? 'Change app PIN' : 'Enable app PIN'}
          onPress={() => void savePin()}
          disabled={busy || newPin.length !== 6 || confirmPin.length !== 6}
          style={{ marginTop: 11 }}
        />
      </AppCard>

      <AppCard style={styles.card}>
        <View style={styles.row}>
          <View style={styles.copy}>
            <Text style={[styles.cardTitle, { color: c.text }]}>{biometricName}</Text>
            <Text style={[styles.body, { color: c.textMuted }]}>
              {settings.available
                ? 'Use the biometrics enrolled in your phone settings. Your fingerprint or face data stays with the operating system.'
                : 'Enroll a fingerprint or face in your phone settings to make biometric unlock available.'}
            </Text>
          </View>
          <Switch
            value={settings.biometricEnabled}
            onValueChange={(value) => void changeBiometric(value)}
            disabled={!settings.pinEnabled || !settings.available}
            trackColor={{ false: c.border, true: c.accent }}
            thumbColor="#FFFFFF"
            accessibilityLabel="Enable biometric unlock"
          />
        </View>
        {!settings.pinEnabled ? <Text style={[styles.inlineNote, { color: c.textMuted }]}>Set an app PIN first. It remains available as a fallback.</Text> : null}
      </AppCard>

      <AppCard tinted style={styles.card}>
        <Text style={[styles.cardTitle, { color: c.accentText }]}>Private to this device</Text>
        <Text style={[styles.body, { color: c.textSecondary }]}>Your PIN is stored in the phone’s encrypted secure storage. FocusFlow asks you to authenticate once every 24 hours, including while the app stays open. Fingerprint or face data stays with your phone. Five incorrect PIN attempts trigger a one-minute wait.</Text>
      </AppCard>

      {settings.pinEnabled ? (
        <AppButton label="Turn off app lock" variant="danger" onPress={removeLock} style={{ alignSelf: 'flex-start', marginTop: 16 }} />
      ) : null}
    </PageScroll>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  copy: { flex: 1 },
  cardTitle: { fontSize: 15, fontWeight: '800' },
  body: { fontSize: 13, lineHeight: 19, marginTop: 4 },
  status: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  pinInput: { borderWidth: 1, borderRadius: 11, minHeight: 48, paddingHorizontal: 14, marginTop: 10, fontSize: 16, letterSpacing: 4 },
  inlineNote: { fontSize: 12, lineHeight: 17, marginTop: 10 },
});
