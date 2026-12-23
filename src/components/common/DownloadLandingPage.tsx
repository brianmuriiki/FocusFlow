import { Link } from 'expo-router';
import { Image, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

const DOWNLOAD_URL = 'https://expo.dev/artifacts/eas/z2UHLh1pOK2jd0ZURI0lkNCuJNsI8yFijpYE8JyHZe8.apk';
const REPOSITORY_URL = 'https://github.com/brianmuriiki/FocusFlow';

const highlights = [
  'Focus sessions, tasks, and calendar planning',
  'Habits, goals, wellness, and nutrition tracking',
  'GPS walk and ride routes with distance summaries',
];

export default function DownloadLandingPage() {
  const compact = useWindowDimensions().width < 600;

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent}>
      <View style={[styles.hero, compact && styles.heroCompact]}>
        <View style={styles.brand}>
          <Image source={require('../../../assets/images/icon.png')} accessibilityLabel="FocusFlow app icon" style={styles.logo} />
          <Text style={styles.brandName}>FocusFlow</Text>
        </View>

        <Text style={styles.eyebrow}>FOCUS · WELLBEING · PROGRESS</Text>
        <Text style={[styles.title, compact && styles.titleCompact]}>Make space for what matters.</Text>
        <Text style={[styles.description, compact && styles.descriptionCompact]}>
          A calmer workspace for planning your day, building healthy routines, and keeping your progress moving.
        </Text>

        <View style={styles.highlights}>
          {highlights.map((highlight) => (
            <View key={highlight} style={styles.highlightRow}>
              <View style={styles.bullet} />
              <Text style={styles.highlightText}>{highlight}</Text>
            </View>
          ))}
        </View>

        <View style={[styles.actions, compact && styles.actionsCompact]}>
          <Link
            href={DOWNLOAD_URL}
            target="_blank"
            rel="noopener noreferrer"
            download="FocusFlow-1.0.4.apk"
            style={[styles.action, styles.downloadAction, compact && styles.actionCompact]}
            accessibilityLabel="Download FocusFlow Android APK version 1.0.4"
          >
            <Text style={styles.downloadText}>Download APK</Text>
            <Text style={styles.downloadMeta}>Android · Version 1.0.4</Text>
          </Link>
          <Link
            href={REPOSITORY_URL}
            target="_blank"
            rel="noopener noreferrer"
            style={[styles.action, styles.repositoryAction, compact && styles.actionCompact]}
            accessibilityLabel="Open FocusFlow GitHub repository"
          >
            <Text style={styles.repositoryText}>GitHub repository</Text>
          </Link>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#08120F' },
  pageContent: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 980,
    alignSelf: 'center',
    paddingHorizontal: 24,
    paddingVertical: 32,
    justifyContent: 'center',
  },
  hero: {
    width: '100%',
    alignSelf: 'center',
    maxWidth: 760,
    paddingHorizontal: 58,
    paddingVertical: 54,
    borderWidth: 1,
    borderColor: '#234332',
    borderRadius: 28,
    backgroundColor: '#0D241A',
  },
  heroCompact: { paddingHorizontal: 22, paddingVertical: 34, borderRadius: 22 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logo: { width: 38, height: 38, borderRadius: 12 },
  brandName: { color: '#91E2AD', fontSize: 17, fontWeight: '800', letterSpacing: -0.3 },
  eyebrow: { color: '#83D6A3', fontSize: 10, fontWeight: '800', letterSpacing: 1.25, marginTop: 36 },
  title: { maxWidth: 620, color: '#F0F7F1', fontSize: 52, lineHeight: 59, fontWeight: '800', letterSpacing: -2, marginTop: 12 },
  titleCompact: { fontSize: 37, lineHeight: 43, letterSpacing: -1.25 },
  description: { maxWidth: 590, color: '#B4C9BB', fontSize: 16, lineHeight: 25, marginTop: 13 },
  descriptionCompact: { fontSize: 14, lineHeight: 22 },
  highlights: { gap: 12, marginTop: 24 },
  highlightRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  bullet: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#79D99D' },
  highlightText: { flex: 1, color: '#D5E6DA', fontSize: 13, lineHeight: 19 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 30 },
  actionsCompact: { flexDirection: 'column' },
  action: {
    minWidth: 218,
    minHeight: 58,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionCompact: { width: '100%' },
  downloadAction: { backgroundColor: '#A0E9B9' },
  downloadText: { color: '#0D3027', fontSize: 15, fontWeight: '800' },
  downloadMeta: { color: '#3D6350', fontSize: 10, fontWeight: '600', marginTop: 3 },
  repositoryAction: { backgroundColor: '#17271D', borderWidth: 1, borderColor: '#3C5A47' },
  repositoryText: { color: '#D8EEE0', fontSize: 14, fontWeight: '700' },
});
