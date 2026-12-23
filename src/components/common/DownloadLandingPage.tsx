import { Link } from 'expo-router';
import { ScrollView, StyleSheet, Text, useWindowDimensions } from 'react-native';

const DOWNLOAD_URL = 'https://expo.dev/artifacts/eas/z2UHLh1pOK2jd0ZURI0lkNCuJNsI8yFijpYE8JyHZe8.apk';
const REPOSITORY_URL = 'https://github.com/brianmuriiki/FocusFlow';

export default function DownloadLandingPage() {
  const compact = useWindowDimensions().width < 520;

  return (
    <ScrollView style={styles.page} contentContainerStyle={[styles.content, compact && styles.contentCompact]}>
      <Link
        href={DOWNLOAD_URL}
        target="_blank"
        rel="noopener noreferrer"
        download="FocusFlow-1.0.4.apk"
        style={[styles.link, styles.downloadLink, compact && styles.compactLink]}
        accessibilityLabel="Download FocusFlow Android APK version 1.0.4"
      >
        <Text style={styles.downloadText}>Download APK</Text>
      </Link>
      <Link
        href={REPOSITORY_URL}
        target="_blank"
        rel="noopener noreferrer"
        style={[styles.link, styles.repositoryLink, compact && styles.compactLink]}
        accessibilityLabel="Open FocusFlow GitHub repository"
      >
        <Text style={styles.repositoryText}>GitHub repository</Text>
      </Link>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#08120F' },
  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
    paddingHorizontal: 24,
    paddingVertical: 36,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 14,
  },
  contentCompact: { flexDirection: 'column', gap: 12 },
  link: {
    minWidth: 220,
    minHeight: 56,
    paddingHorizontal: 22,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compactLink: { width: '100%', maxWidth: 360 },
  downloadLink: { backgroundColor: '#A0E9B9' },
  downloadText: { color: '#0D3027', fontSize: 15, fontWeight: '800' },
  repositoryLink: { backgroundColor: '#17271D', borderWidth: 1, borderColor: '#355443' },
  repositoryText: { color: '#D8EEE0', fontSize: 15, fontWeight: '700' },
});
