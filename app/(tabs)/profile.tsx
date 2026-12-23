import { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import {
  deleteAllLocalData,
  getPreferences,
  Preferences,
  ThemeMode,
  updatePreference,
} from '@/src/features/settings/settingsRepository';
import { clearReadingHistory } from '@/src/features/news/newsRepository';
import { createLocalBackup, restoreLocalBackup } from '@/src/features/settings/backupRepository';
import { useAppTheme, useThemeColors } from '@/src/features/settings/appTheme';
import { AppButton, AppCard, BrandLockup } from '@/src/components/common/AppUI';

export default function ProfileScreen() {
  const c = useThemeColors();
  const { mode, setMode } = useAppTheme();
  const [preferences, setPreferences] = useState<Preferences>({
    displayName: '',
    weightUnit: 'kg',
    distanceUnit: 'km',
    themeMode: 'system',
    newsCategories: [],
    activityPersonalization: false,
  });
  const [name, setName] = useState('');
  const [backupBusy, setBackupBusy] = useState(false);

  const refresh = useCallback(async () => {
    const value = await getPreferences();
    setPreferences(value);
    setName(value.displayName);
  }, []);

  useEffect(() => {
    void refresh().catch(() => Alert.alert('Storage unavailable', 'Your local preferences could not be loaded.'));
  }, [refresh]);

  const change = async (key: 'weight_unit' | 'distance_unit', value: string) => {
    await updatePreference(key, value);
    await refresh();
  };

  const erase = () =>
    Alert.alert(
      'Delete all FocusFlow data?',
      'This permanently removes tasks, habits, focus history, workouts, meals, wellness, and activity records from this device.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete all data',
          style: 'destructive',
          onPress: async () => {
            await deleteAllLocalData();
            await refresh();
            Alert.alert('Data deleted', 'Local records were removed.');
          },
        },
      ]
    );

  const exportBackup = async () => {
    setBackupBusy(true);
    try {
      const json = await createLocalBackup();
      const uri = `${FileSystem.cacheDirectory}focusflow-backup-${new Date().toISOString().slice(0, 10)}.json`;
      await FileSystem.writeAsStringAsync(uri, json, { encoding: FileSystem.EncodingType.UTF8 });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/json',
          dialogTitle: 'Save or share your FocusFlow backup',
        });
      } else {
        Alert.alert('Sharing unavailable', 'This device cannot open the share sheet.');
      }
    } catch {
      Alert.alert('Export failed', 'FocusFlow could not create a backup file.');
    } finally {
      setBackupBusy(false);
    }
  };

  const importBackup = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/json', 'text/json'],
        copyToCacheDirectory: true,
      });
      if (result.canceled) return;
      const asset = result.assets[0];
      Alert.alert(
        'Replace local data?',
        `Restoring “${asset.name}” replaces the FocusFlow records currently on this device.`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Restore backup',
            style: 'destructive',
            onPress: async () => {
              setBackupBusy(true);
              try {
                const json = await FileSystem.readAsStringAsync(asset.uri, {
                  encoding: FileSystem.EncodingType.UTF8,
                });
                await restoreLocalBackup(json);
                await refresh();
                Alert.alert('Backup restored', 'Your FocusFlow records were restored on this device.');
              } catch (error) {
                Alert.alert('Restore failed', error instanceof Error ? error.message : 'The backup could not be restored.');
              } finally {
                setBackupBusy(false);
              }
            },
          },
        ]
      );
    } catch {
      Alert.alert('Could not open file', 'FocusFlow could not read the selected backup.');
    }
  };

  return (
    <ScrollView style={[styles.page, { backgroundColor: c.bg }]} contentContainerStyle={styles.content}>
      <BrandLockup style={styles.brand} />
      <Text style={[styles.label, { color: c.accentText }]}>YOUR SPACE</Text>
      <Text style={[styles.title, { color: c.text }]}>Profile & settings</Text>
      <Text style={[styles.subtitle, { color: c.textMuted }]}>Your preferences and records stay on this device.</Text>

      <AppCard style={styles.card}>
        <Text style={[styles.cardTitle, { color: c.text }]}>Display name</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="How should we greet you?"
          placeholderTextColor={c.textMuted}
          style={[styles.input, { borderColor: c.border, color: c.text, backgroundColor: c.bg }]}
          maxLength={60}
        />
        <AppButton
          label="Save name"
          onPress={async () => {
            await updatePreference('display_name', name);
            await refresh();
            Alert.alert('Saved', 'Your display name was updated.');
          }}
          style={{ marginTop: 9 }}
        />
      </AppCard>

      <AppCard style={styles.card}>
        <Text style={[styles.cardTitle, { color: c.text }]}>Appearance</Text>
        <Text style={[styles.body, { color: c.textMuted }]}>Choose a theme or follow your device setting.</Text>
        <Unit
          label="Theme"
          values={['system', 'light', 'dark']}
          selected={mode}
          onSelect={(value) => {
            void setMode(value as ThemeMode).catch((error) => Alert.alert('Could not save theme', error.message));
          }}
        />
      </AppCard>

      <AppCard style={styles.card}>
        <Text style={[styles.cardTitle, { color: c.text }]}>Preferred units</Text>
        <Unit
          label="Weight"
          values={['kg', 'lb']}
          selected={preferences.weightUnit}
          onSelect={(value) => void change('weight_unit', value)}
        />
        <Unit
          label="Distance"
          values={['km', 'mi']}
          selected={preferences.distanceUnit}
          onSelect={(value) => void change('distance_unit', value)}
        />
      </AppCard>

      <AppCard style={styles.card}>
        <Text style={[styles.cardTitle, { color: c.text }]}>Modules & integrations</Text>
        <View style={styles.shortcutGrid}>
          <AppButton label="Reminders" variant="secondary" onPress={() => router.push('/settings/notifications')} style={styles.shortcut} />
          <AppButton label="Health Connect" variant="secondary" onPress={() => router.push('/settings/health-connect')} style={styles.shortcut} />
          <AppButton label="Analytics" variant="secondary" onPress={() => router.push('/analytics')} style={styles.shortcut} />
          <AppButton label="Workouts" variant="secondary" onPress={() => router.push('/workouts')} style={styles.shortcut} />
          <AppButton label="App updates" variant="secondary" onPress={() => router.push('/settings/updates')} style={styles.shortcut} />
          <AppButton label="Security & app lock" variant="secondary" onPress={() => router.push('/settings/security')} style={styles.shortcut} />
          <AppButton label="AI Assistant" variant="secondary" onPress={() => router.push('/assistant')} style={styles.shortcut} />
        </View>
      </AppCard>

      <AppCard tinted style={styles.card}>
        <Text style={[styles.cardTitle, { color: c.accentText }]}>Independent by design</Text>
        <Text style={[styles.body, { color: c.textSecondary }]}>
          FocusFlow does not require an account and does not sync records to a server.
        </Text>
      </AppCard>

      <AppCard style={styles.card}>
        <Text style={[styles.cardTitle, { color: c.text }]}>Reading history</Text>
        <Text style={[styles.body, { color: c.textMuted }]}>
          Only article links and the time you opened them are saved.
        </Text>
        <AppButton
          label="Clear reading history"
          variant="danger"
          onPress={() =>
            Alert.alert('Clear reading history?', 'Saved articles will remain available.', [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Clear history',
                style: 'destructive',
                onPress: async () => {
                  await clearReadingHistory();
                  Alert.alert('History cleared');
                },
              },
            ])
          }
          style={{ alignSelf: 'flex-start', marginTop: 10 }}
        />
      </AppCard>

      <AppCard style={styles.card}>
        <Text style={[styles.cardTitle, { color: c.text }]}>Backup and restore</Text>
        <Text style={[styles.body, { color: c.textMuted }]}>
          Export a versioned JSON backup (v2) outside the app, or restore a v1/v2 backup. Restoring replaces all current local records.
        </Text>
        <AppButton
          label={backupBusy ? 'Working…' : 'Export local backup'}
          disabled={backupBusy}
          onPress={() => void exportBackup()}
          style={{ marginTop: 10 }}
        />
        <AppButton
          label="Choose backup to restore"
          variant="secondary"
          disabled={backupBusy}
          onPress={() => void importBackup()}
          style={{ marginTop: 8 }}
        />
      </AppCard>

      <AppCard style={styles.card}>
        <Text style={[styles.cardTitle, { color: c.text }]}>Data on this device</Text>
        <Text style={[styles.body, { color: c.textMuted }]}>
          Deleting local data cannot be undone. Starter exercise and food catalogs will be kept.
        </Text>
        <AppButton label="Delete all local data" variant="danger" onPress={erase} style={{ alignSelf: 'flex-start', marginTop: 10 }} />
      </AppCard>

      <Text style={[styles.version, { color: c.textMuted }]}>FocusFlow · Local-first Android edition</Text>
    </ScrollView>
  );
}

function Unit({
  label,
  values,
  selected,
  onSelect,
}: {
  label: string;
  values: string[];
  selected: string;
  onSelect: (value: string) => void;
}) {
  const c = useThemeColors();
  return (
    <View style={styles.unitRow}>
      <Text style={[styles.unitLabel, { color: c.textSecondary }]}>{label}</Text>
      <View style={styles.options}>
        {values.map((value) => {
          const active = selected === value;
          return (
            <Pressable
              key={value}
              onPress={() => onSelect(value)}
              style={[styles.option, { backgroundColor: active ? c.accentSoft : c.bg }]}
            >
              <Text
                style={{
                  color: active ? c.accentText : c.textMuted,
                  fontSize: 12,
                  fontWeight: active ? '700' : '500',
                  textTransform: 'capitalize',
                }}
              >
                {value}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: { width: '100%', maxWidth: 980, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 14, paddingBottom: 40 },
  brand: { marginBottom: 16 },
  label: { fontSize: 10, fontWeight: '800', letterSpacing: 1.1 },
  title: { fontSize: 27, fontWeight: '700', marginTop: 4 },
  subtitle: { fontSize: 12, marginTop: 4 },
  card: { marginTop: 12 },
  cardTitle: { fontSize: 14, fontWeight: '700' },
  input: { borderWidth: 1, borderRadius: 10, fontSize: 13, padding: 10, marginTop: 9 },
  unitRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 13 },
  unitLabel: { fontSize: 13 },
  options: { flexDirection: 'row', gap: 6 },
  option: { paddingHorizontal: 13, paddingVertical: 7, borderRadius: 8 },
  shortcutGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  shortcut: { width: '48%', flexGrow: 1 },
  body: { fontSize: 12, marginTop: 5, lineHeight: 17 },
  version: { fontSize: 11, textAlign: 'center', marginTop: 20 },
});
