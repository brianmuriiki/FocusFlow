import { createContext, PropsWithChildren, useContext, useEffect, useMemo, useState } from 'react';
import { ColorSchemeName, StyleSheet, useColorScheme } from 'react-native';
import { getPreferences, ThemeMode, updatePreference } from '@/src/features/settings/settingsRepository';

export type ThemeColors = {
  bg: string;
  surface: string;
  surfaceMuted: string;
  tint: string;
  border: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentText: string;
  accentSoft: string;
  track: string;
  danger: string;
  dangerSoft: string;
  warning: string;
  warningSoft: string;
  info: string;
  infoSoft: string;
};

export const LIGHT_COLORS: ThemeColors = {
  bg: '#F5F8F6',
  surface: '#FFFFFF',
  surfaceMuted: '#EEF3F0',
  tint: '#E7F4EE',
  border: '#E5ECE7',
  text: '#172720',
  textSecondary: '#52655B',
  textMuted: '#66736C',
  accent: '#16856A',
  accentText: '#16785F',
  accentSoft: '#DDF0E6',
  track: '#D9EAE1',
  danger: '#B3403A',
  dangerSoft: '#FBECEB',
  warning: '#986411',
  warningSoft: '#FDF4E3',
  info: '#3B6EA8',
  infoSoft: '#EAF1FA',
};

export const DARK_COLORS: ThemeColors = {
  bg: '#111814',
  surface: '#1B2520',
  surfaceMuted: '#222F28',
  tint: '#1D392D',
  border: '#2D3A33',
  text: '#EDF5EF',
  textSecondary: '#B9C6BE',
  textMuted: '#8F9C94',
  accent: '#1E9E7F',
  accentText: '#58C69A',
  accentSoft: '#1D392D',
  track: '#2B4337',
  danger: '#E3837D',
  dangerSoft: '#3A2322',
  warning: '#E5B45D',
  warningSoft: '#3A2E19',
  info: '#79ACE4',
  infoSoft: '#1E2D3D',
};

type ThemeContextValue = {
  mode: ThemeMode;
  isDark: boolean;
  colors: ThemeColors;
  setMode: (mode: ThemeMode) => Promise<void>;
};

const ThemeContext = createContext<ThemeContextValue>({
  mode: 'system',
  isDark: false,
  colors: LIGHT_COLORS,
  setMode: async () => undefined,
});

export function AppThemeProvider({ children }: PropsWithChildren) {
  const systemScheme = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>('system');
  useEffect(() => {
    void getPreferences()
      .then((preferences) => setModeState(preferences.themeMode))
      .catch(() => undefined);
  }, []);
  const setMode = async (next: ThemeMode) => {
    const previous = mode;
    setModeState(next);
    try {
      await updatePreference('theme_mode', next);
    } catch {
      setModeState(previous);
      throw new Error('Theme preference could not be saved.');
    }
  };
  const isDark = mode === 'dark' || (mode === 'system' && systemScheme === 'dark');
  const value = useMemo(
    () => ({ mode, isDark, colors: isDark ? DARK_COLORS : LIGHT_COLORS, setMode }),
    [mode, isDark]
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppTheme() {
  return useContext(ThemeContext);
}

export function useThemeColors(): ThemeColors {
  return useContext(ThemeContext).colors;
}

function mapColor(color: unknown, property: string): unknown {
  if (typeof color !== 'string') return color;
  const value = color.toLowerCase();
  if (property === 'backgroundColor') {
    if (value === 'white' || value === '#ffffff' || value === '#fff') return '#1B2520';
    if (value === '#f5f8f6') return '#111814';
    if (value === '#eef3f0' || value === '#f1f4f2' || value === '#edf2ef') return '#222F28';
    if (['#e7f4ee', '#ddf0e6', '#e0f1e8', '#d9ece2', '#ddefe8'].includes(value)) return '#1D392D';
    if (value === '#cfe5d8' || value === '#e8efeb' || value === '#e9efeb') return '#2B4337';
    if (value === '#16856a') return '#16856A';
  }
  if (property === 'color') {
    if (value === '#172720') return '#EDF5EF';
    if (['#52655b', '#637168', '#748179', '#75827b', '#66736c'].includes(value)) return '#B9C6BE';
    if (value === '#89958f') return '#8F9C94';
    if (value === '#16856a' || value === '#16785f') return '#58C69A';
    if (value === '#a04740') return '#E3837D';
  }
  if (property === 'borderColor' || property === 'borderTopColor' || property === 'borderBottomColor') {
    if (value.startsWith('#e') || value === '#d6e7de' || value === '#c8d4cd' || value === '#f0f3f1') return '#2D3A33';
  }
  return color;
}

export function useThemedStyles<T extends Record<string, unknown>>(base: T): T {
  const { isDark } = useAppTheme();
  return useMemo(() => {
    if (!isDark) return base;
    const result: Record<string, unknown> = {};
    for (const [name, registeredStyle] of Object.entries(base)) {
      const flattened = StyleSheet.flatten(registeredStyle as never) as Record<string, unknown>;
      const themed: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(flattened)) {
        themed[key] = mapColor(value, key);
      }
      result[name] = themed;
    }
    return result as T;
  }, [base, isDark]);
}

export function getNativeDarkMode(mode: ThemeMode, system: ColorSchemeName) {
  return mode === 'dark' || (mode === 'system' && system === 'dark');
}
