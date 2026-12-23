import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';

const PIN_KEY = 'focusflow_local_pin';
const BIOMETRIC_KEY = 'focusflow_local_biometric_unlock';
const ATTEMPTS_KEY = 'focusflow_local_pin_attempts';
const LAST_UNLOCK_KEY = 'focusflow_local_last_unlock_at';
const REAUTH_INTERVAL_MS = 24 * 60 * 60 * 1000;
const PIN_LENGTH = 6;
const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 60_000;

type PinAttempts = { count: number; lockedUntil: number };

export type DeviceBiometricInfo = {
  available: boolean;
  method: 'fingerprint' | 'face' | 'biometric' | 'none';
};

export type LocalSecuritySettings = DeviceBiometricInfo & {
  pinEnabled: boolean;
  biometricEnabled: boolean;
};

export function validatePin(pin: string) {
  return /^\d{6}$/.test(pin);
}

export async function getDeviceBiometricInfo(): Promise<DeviceBiometricInfo> {
  if (!(await SecureStore.isAvailableAsync())) return { available: false, method: 'none' };
  try {
    const [hasHardware, enrolled, types] = await Promise.all([
      LocalAuthentication.hasHardwareAsync(),
      LocalAuthentication.isEnrolledAsync(),
      LocalAuthentication.supportedAuthenticationTypesAsync(),
    ]);
    const available = hasHardware && enrolled;
    const method = types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)
      ? 'fingerprint'
      : types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)
        ? 'face'
        : available
          ? 'biometric'
          : 'none';
    return { available, method: available ? method : 'none' };
  } catch {
    return { available: false, method: 'none' };
  }
}

export async function getLocalSecuritySettings(): Promise<LocalSecuritySettings> {
  if (!(await SecureStore.isAvailableAsync())) {
    return { pinEnabled: false, biometricEnabled: false, available: false, method: 'none' };
  }
  const [pin, biometric, device] = await Promise.all([
    SecureStore.getItemAsync(PIN_KEY),
    SecureStore.getItemAsync(BIOMETRIC_KEY),
    getDeviceBiometricInfo(),
  ]);
  return {
    pinEnabled: Boolean(pin),
    biometricEnabled: biometric === '1' && Boolean(pin),
    available: device.available,
    method: device.method,
  };
}

export async function isLocalUnlockRequired(now = Date.now()) {
  if (!(await SecureStore.isAvailableAsync())) throw new Error('Secure storage is not available on this device.');
  const [pin, lastUnlock] = await Promise.all([
    SecureStore.getItemAsync(PIN_KEY),
    SecureStore.getItemAsync(LAST_UNLOCK_KEY),
  ]);
  if (!pin) return false;
  if (!lastUnlock) return true;
  const lastUnlockAt = Number(lastUnlock);
  return !Number.isFinite(lastUnlockAt) || now - lastUnlockAt >= REAUTH_INTERVAL_MS;
}

async function recordSuccessfulUnlock() {
  await SecureStore.setItemAsync(LAST_UNLOCK_KEY, String(Date.now()), {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
}

export async function saveLocalPin(pin: string) {
  if (!validatePin(pin)) throw new Error('Your PIN must contain exactly six digits.');
  if (!(await SecureStore.isAvailableAsync())) throw new Error('Secure storage is not available on this device.');
  await SecureStore.setItemAsync(PIN_KEY, pin, {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
  await Promise.all([
    SecureStore.deleteItemAsync(ATTEMPTS_KEY),
    recordSuccessfulUnlock(),
  ]);
}

export async function setBiometricUnlockEnabled(enabled: boolean) {
  if (enabled) {
    const info = await getDeviceBiometricInfo();
    if (!info.available) throw new Error('Enroll a fingerprint or face in your phone settings first.');
    await SecureStore.setItemAsync(BIOMETRIC_KEY, '1');
  } else {
    await SecureStore.deleteItemAsync(BIOMETRIC_KEY);
  }
}

export async function authenticateWithBiometrics() {
  try {
    const settings = await getLocalSecuritySettings();
    if (!settings.pinEnabled || !settings.biometricEnabled || !settings.available) return false;
    const method = settings.method === 'fingerprint' ? 'fingerprint' : settings.method === 'face' ? 'face' : 'biometrics';
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: `Unlock FocusFlow with ${method}`,
      cancelLabel: 'Use PIN',
      fallbackLabel: 'Use PIN',
      disableDeviceFallback: true,
    });
    if (result.success) await recordSuccessfulUnlock();
    return result.success;
  } catch {
    return false;
  }
}

export async function verifyLocalPin(pin: string) {
  if (!validatePin(pin)) return { success: false, message: 'Enter your six-digit PIN.' };
  const storedPin = await SecureStore.getItemAsync(PIN_KEY);
  if (!storedPin) return { success: false, message: 'No app PIN is set. Contact the device owner.' };

  let attempts: PinAttempts = { count: 0, lockedUntil: 0 };
  const rawAttempts = await SecureStore.getItemAsync(ATTEMPTS_KEY);
  if (rawAttempts) {
    try {
      const parsed = JSON.parse(rawAttempts) as Partial<PinAttempts>;
      attempts = {
        count: Number.isInteger(parsed.count) && (parsed.count ?? 0) >= 0 ? parsed.count! : 0,
        lockedUntil: Number.isFinite(parsed.lockedUntil) && (parsed.lockedUntil ?? 0) > 0 ? parsed.lockedUntil! : 0,
      };
    } catch {
      attempts = { count: 0, lockedUntil: 0 };
    }
  }

  const now = Date.now();
  if (attempts.lockedUntil > now) {
    const seconds = Math.ceil((attempts.lockedUntil - now) / 1000);
    return { success: false, message: `Too many attempts. Try again in ${seconds} seconds.` };
  }
  if (storedPin !== pin) {
    const count = attempts.count + 1;
    const lockedUntil = count >= MAX_ATTEMPTS ? now + LOCKOUT_MS : 0;
    await SecureStore.setItemAsync(ATTEMPTS_KEY, JSON.stringify({ count: lockedUntil ? 0 : count, lockedUntil }));
    return {
      success: false,
      message: lockedUntil ? 'Too many incorrect PINs. Wait one minute before trying again.' : 'That PIN is incorrect.',
    };
  }

  await SecureStore.deleteItemAsync(ATTEMPTS_KEY);
  await recordSuccessfulUnlock();
  return { success: true, message: '' };
}

export async function disableLocalLock() {
  await Promise.all([
    SecureStore.deleteItemAsync(PIN_KEY),
    SecureStore.deleteItemAsync(BIOMETRIC_KEY),
    SecureStore.deleteItemAsync(ATTEMPTS_KEY),
    SecureStore.deleteItemAsync(LAST_UNLOCK_KEY),
  ]);
}
