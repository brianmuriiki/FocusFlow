import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SymbolView } from 'expo-symbols';
import { AppButton, BrandLockup } from '@/src/components/common/AppUI';
import { useThemeColors } from '@/src/features/settings/appTheme';
import { authenticateWithBiometrics, getLocalSecuritySettings, verifyLocalPin } from '@/src/features/security/localAuth';

export function LocalUnlockScreen({ onUnlock }: { onUnlock: () => void }) {
  const c = useThemeColors();
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('Enter your app PIN to continue.');
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [biometricName, setBiometricName] = useState('Use fingerprint');
  const autoAttempted = useRef(false);

  useEffect(() => {
    void getLocalSecuritySettings().then((settings) => {
      setBiometricEnabled(settings.biometricEnabled && settings.available);
      setBiometricName(settings.method === 'face' ? 'Use face unlock' : 'Use fingerprint');
    }).catch(() => setMessage('Secure storage is unavailable. Restart the app and try again.'));
  }, []);

  const unlockBiometric = async () => {
    setBusy(true);
    const success = await authenticateWithBiometrics();
    setBusy(false);
    if (success) onUnlock();
    else setMessage('Biometric verification was not completed. Enter your PIN or try again.');
  };

  useEffect(() => {
    if (biometricEnabled && !autoAttempted.current) {
      autoAttempted.current = true;
      void unlockBiometric();
    }
  }, [biometricEnabled]);

  const unlockPin = async () => {
    setBusy(true);
    try {
      const result = await verifyLocalPin(pin);
      if (result.success) {
        onUnlock();
      } else {
        setMessage(result.message);
        setPin('');
      }
    } catch {
      setMessage('Secure storage could not verify this PIN. Try again or restart the app.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={[StyleSheet.absoluteFill, styles.overlay, { backgroundColor: c.bg }]}>
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView style={styles.keyboard} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={[styles.panel, { backgroundColor: c.surface, borderColor: c.border }]}>
            <BrandLockup style={{ alignSelf: 'center', marginBottom: 28 }} />
            <View style={[styles.lockIcon, { backgroundColor: c.accentSoft }]}>
              <SymbolView
                name={{ ios: 'lock.fill', android: 'lock', web: 'lock' }}
                size={28}
                tintColor={c.accentText}
                accessibilityLabel="App locked"
              />
            </View>
            <Text style={[styles.title, { color: c.text }]}>Welcome back</Text>
            <Text style={[styles.body, { color: c.textMuted }]}>Unlock FocusFlow to continue to your private workspace.</Text>
            <TextInput
              value={pin}
              onChangeText={(value) => setPin(value.replace(/\D/g, '').slice(0, 6))}
              placeholder="Six-digit PIN"
              placeholderTextColor={c.textMuted}
              keyboardType="number-pad"
              secureTextEntry
              maxLength={6}
              accessibilityLabel="Six-digit app PIN"
              returnKeyType="done"
              onSubmitEditing={() => void unlockPin()}
              style={[styles.input, { color: c.text, backgroundColor: c.bg, borderColor: c.border }]}
            />
            <Text accessibilityLiveRegion="polite" style={[styles.message, { color: c.textMuted }]}>{message}</Text>
            <AppButton label={busy ? 'Verifying…' : 'Unlock with PIN'} onPress={() => void unlockPin()} disabled={busy || pin.length !== 6} style={{ marginTop: 14 }} />
            {biometricEnabled ? (
              <AppButton label={biometricName} variant="secondary" onPress={() => void unlockBiometric()} disabled={busy} style={{ marginTop: 9 }} />
            ) : null}
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { zIndex: 1000, elevation: 1000 },
  safeArea: { flex: 1, justifyContent: 'center', paddingHorizontal: 20 },
  keyboard: { width: '100%', maxWidth: 440, alignSelf: 'center' },
  panel: { borderWidth: 1, borderRadius: 24, padding: 24 },
  lockIcon: { alignSelf: 'center', width: 58, height: 58, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  title: { textAlign: 'center', fontSize: 24, fontWeight: '800', letterSpacing: -0.4 },
  body: { textAlign: 'center', fontSize: 13, lineHeight: 19, marginTop: 6 },
  input: { height: 54, borderWidth: 1, borderRadius: 13, paddingHorizontal: 16, marginTop: 20, fontSize: 18, letterSpacing: 5, textAlign: 'center' },
  message: { textAlign: 'center', minHeight: 34, fontSize: 12, lineHeight: 17, marginTop: 10 },
});
