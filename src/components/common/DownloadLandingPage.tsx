import { Link } from 'expo-router';
import { Image, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

const DOWNLOAD_URL = 'https://github.com/brianmuriiki/FocusFlow/blob/main/releases/FocusFlow-preview.apk?raw=1';
const REPOSITORY_URL = 'https://github.com/brianmuriiki/FocusFlow';

const features = [
  { number: '01', icon: '◎', title: 'Make room for deep work', body: 'A thoughtful focus timer, flexible task lists, projects, and a calendar that bring your day into focus.' },
  { number: '02', icon: '↗', title: 'Build momentum that lasts', body: 'Track habits, goals, workouts, and the small wins that add up to meaningful progress.' },
  { number: '03', icon: '⌂', title: 'Keep your life in balance', body: 'Bring wellness, meals, sleep, hydration, and useful daily insight into one calm workspace.' },
];

export default function DownloadLandingPage() {
  const compact = useWindowDimensions().width < 760;

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent}>
      <View nativeID="ff-shell" style={[styles.shell, compact && styles.shellCompact]}>
        <View nativeID="ff-nav" style={styles.nav}>
          <BrandMark />
          <Link href={REPOSITORY_URL} target="_blank" rel="noopener noreferrer" style={styles.repoLink}>
            <Text style={styles.repoLinkText}>Explore the project  ↗</Text>
          </Link>
        </View>

        <View nativeID="ff-hero" style={[styles.hero, compact && styles.heroCompact]}>
          <View style={styles.heroGlow} />
          <View nativeID="ff-hero-copy" style={styles.heroCopy}>
            <View style={styles.eyebrowPill}><View style={styles.liveDot} /><Text style={styles.eyebrow}>YOUR DAY, IN BETTER FLOW</Text></View>
            <Text nativeID="ff-hero-title" style={[styles.heroTitle, compact && styles.heroTitleCompact]}>Make space for{ '\n' }what matters.</Text>
            <Text style={styles.heroBody}>One considered workspace for focus, wellbeing, and steady progress. Designed to help you do meaningful work and still feel good at the end of the day.</Text>
            <View style={styles.heroActions}>
              <Link href={DOWNLOAD_URL} target="_blank" rel="noopener noreferrer" download="FocusFlow-preview.apk" style={styles.downloadButton}>
                <Text style={styles.downloadIcon}>↓</Text>
                <View>
                  <Text style={styles.downloadLabel}>Download for Android</Text>
                  <Text style={styles.downloadMeta}>Version 1.0.2  ·  49 MB APK</Text>
                </View>
              </Link>
              <Text style={styles.compatibility}>Free to download · ARM Android phones</Text>
            </View>
            <View nativeID="ff-proof-row" style={styles.proofRow}>
              <Proof icon="◉" title="Private by design" detail="Your records stay on your phone" />
              <View style={styles.proofDivider} />
              <Proof icon="✦" title="AI included" detail="No personal API key required" />
            </View>
          </View>

          <View nativeID="ff-visual-wrap" style={[styles.visualWrap, compact && styles.visualWrapCompact]}>
            <View style={styles.orbit} />
            <View style={[styles.orbit, styles.orbitInner]} />
            <View style={styles.floatCardTop}>
              <Text style={styles.floatKicker}>TODAY'S FOCUS</Text>
              <Text style={styles.floatMetric}>Make it count.</Text>
              <View style={styles.progressTrack}><View style={styles.progressFill} /></View>
              <Text style={styles.floatSub}>One good session at a time</Text>
            </View>
            <View style={styles.phone}>
              <View style={styles.phoneNotch} />
              <View style={styles.phoneScreen}>
                <View style={styles.phoneHeader}><Text style={styles.phoneBrand}>FocusFlow</Text><View style={styles.phoneAvatar}><Text style={styles.phoneAvatarText}>B</Text></View></View>
                <Text style={styles.phoneDate}>TUESDAY · YOUR PLAN</Text>
                <Text style={styles.phoneGreeting}>Good morning.</Text>
                <Text style={styles.phoneSub}>A clear start changes everything.</Text>
                <View style={styles.phoneFocus}>
                  <Text style={styles.phoneOverline}>FOCUS SESSION</Text>
                  <Text style={styles.phoneFocusTitle}>Ready when you are</Text>
                  <Text style={styles.phoneFocusBody}>Start a calm focus block or add a task to get moving.</Text>
                  <View style={styles.phoneStart}><Text style={styles.phoneStartText}>Start focus  →</Text></View>
                </View>
                <View style={styles.phoneStats}>
                  <PhoneStat title="Focus" value="25 min" icon="◷" />
                  <PhoneStat title="Wellbeing" value="On track" icon="♡" />
                </View>
                <Text style={styles.phoneSection}>A LITTLE MOMENTUM</Text>
                <View style={styles.phoneTask}><View style={styles.taskCheck} /><View><Text style={styles.phoneTaskTitle}>Review today's priorities</Text><Text style={styles.phoneTaskSub}>Your next clear step</Text></View></View>
                <View style={styles.phoneTabs}><Text style={styles.activeTab}>⌂</Text><Text>☑</Text><Text>▤</Text><Text>♡</Text><Text>◉</Text></View>
              </View>
            </View>
            <View style={styles.floatCardBottom}><View style={styles.sparkle}><Text style={styles.sparkleText}>✦</Text></View><View><Text style={styles.floatBottomTitle}>A calmer kind of productive</Text><Text style={styles.floatBottomSub}>Built for the whole person</Text></View></View>
          </View>
        </View>

        <View nativeID="ff-feature-section" style={styles.featureSection}>
          <View nativeID="ff-section-heading" style={[styles.sectionHeading, compact && styles.sectionHeadingCompact]}>
            <View><Text style={styles.sectionEyebrow}>ONE APP. A MORE GROUNDED DAY.</Text><Text style={styles.sectionTitle}>The tools to move forward.{ '\n' }The space to do it well.</Text></View>
            <Text style={styles.sectionIntro}>Thoughtfully connected parts of life, all in one place. Choose what matters to you and make it your own.</Text>
          </View>
          <View nativeID="ff-feature-grid" style={[styles.featureGrid, compact && styles.featureGridCompact]}>
            {features.map((feature) => (
              <View key={feature.number} nativeID={`ff-feature-${feature.number}`} style={[styles.featureCard, compact && styles.featureCardCompact]}>
                <View style={styles.featureTop}><Text style={styles.featureIcon}>{feature.icon}</Text><Text style={styles.featureNumber}>{feature.number}</Text></View>
                <Text style={styles.featureTitle}>{feature.title}</Text>
                <Text style={styles.featureBody}>{feature.body}</Text>
              </View>
            ))}
          </View>
        </View>

        <View nativeID="ff-privacy" style={[styles.privacyBand, compact && styles.privacyBandCompact]}>
          <View style={styles.privacyMark}><Text style={styles.privacyMarkText}>◉</Text></View>
          <View nativeID="ff-privacy-copy" style={styles.privacyCopy}><Text style={styles.privacyTitle}>Your goals are personal. Your data should be, too.</Text><Text style={styles.privacyBody}>FocusFlow keeps your tasks, routines, and wellness records on your device. No account setup. No data-selling. Just your own workspace.</Text></View>
          <Link href={DOWNLOAD_URL} target="_blank" rel="noopener noreferrer" download="FocusFlow-preview.apk" style={styles.privacyCta}><Text style={styles.privacyCtaText}>Get FocusFlow  →</Text></Link>
        </View>

        <View nativeID="ff-footer" style={[styles.footer, compact && styles.footerCompact]}>
          <BrandMark />
          <Text style={styles.footerCopy}>Plan better. Work smarter. Live healthier.</Text>
          <Text style={styles.footerCopyright}>© 2026 FocusFlow</Text>
        </View>
      </View>
    </ScrollView>
  );
}

function BrandMark() {
  return (
    <View style={styles.brandLockup}>
      <Image source={require('../../../assets/images/icon.png')} accessibilityLabel="FocusFlow brand mark" style={styles.brandImage} />
      <Text style={styles.brandText}>FocusFlow</Text>
    </View>
  );
}

function Proof({ icon, title, detail }: { icon: string; title: string; detail: string }) {
  return <View style={styles.proof}><Text style={styles.proofIcon}>{icon}</Text><View><Text style={styles.proofTitle}>{title}</Text><Text style={styles.proofDetail}>{detail}</Text></View></View>;
}

function PhoneStat({ title, value, icon }: { title: string; value: string; icon: string }) {
  return <View style={styles.phoneStat}><Text style={styles.phoneStatIcon}>{icon}</Text><Text style={styles.phoneStatTitle}>{title}</Text><Text style={styles.phoneStatValue}>{value}</Text></View>;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#08120F' },
  pageContent: { paddingBottom: 24 },
  shell: { width: '100%', maxWidth: 1240, alignSelf: 'center', paddingHorizontal: 42 },
  shellCompact: { paddingHorizontal: 18 },
  brandLockup: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  brandImage: { width: 34, height: 34, borderRadius: 11 },
  brandText: { color: '#87D9A8', fontSize: 17, fontWeight: '800', letterSpacing: -0.4 },
  nav: { height: 82, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  repoLink: { paddingVertical: 10, paddingHorizontal: 13 },
  repoLinkText: { color: '#A7D8BB', fontSize: 13, fontWeight: '700' },
  hero: { minHeight: 610, borderRadius: 30, backgroundColor: '#0B281E', flexDirection: 'row', alignItems: 'center', overflow: 'hidden', paddingLeft: 66, paddingRight: 44, position: 'relative', borderWidth: 1, borderColor: '#193D2D' },
  heroCompact: { minHeight: 0, flexDirection: 'column', alignItems: 'stretch', paddingHorizontal: 24, borderRadius: 22 },
  heroGlow: { position: 'absolute', width: 540, height: 540, borderRadius: 270, backgroundColor: '#145B3F', right: 52, top: 20, opacity: 0.42 },
  heroCopy: { flex: 1, zIndex: 1, paddingVertical: 52 },
  eyebrowPill: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: '#32684D', borderRadius: 99, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: '#103727' },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#9BE8B7' },
  eyebrow: { color: '#B9DCC6', fontSize: 10, letterSpacing: 1.15, fontWeight: '800' },
  heroTitle: { color: '#F1F8F2', fontSize: 62, lineHeight: 67, fontWeight: '800', letterSpacing: -2.5, marginTop: 24 },
  heroTitleCompact: { fontSize: 43, lineHeight: 49, letterSpacing: -1.7 },
  heroBody: { color: '#B5CDBD', maxWidth: 490, fontSize: 16, lineHeight: 26, marginTop: 16 },
  heroActions: { marginTop: 26, alignItems: 'flex-start' },
  downloadButton: { minHeight: 66, flexDirection: 'row', alignItems: 'center', gap: 13, backgroundColor: '#A0E9B9', borderRadius: 15, paddingHorizontal: 20, paddingVertical: 11, shadowColor: '#8CE0B4', shadowOpacity: 0.18, shadowRadius: 16, shadowOffset: { width: 0, height: 5 } },
  pressed: { opacity: 0.84, transform: [{ scale: 0.98 }] },
  downloadIcon: { color: '#0C3327', fontSize: 26, fontWeight: '700' },
  downloadLabel: { color: '#0D3027', fontSize: 15, fontWeight: '800' },
  downloadMeta: { color: '#3D6350', fontSize: 11, marginTop: 3, fontWeight: '600' },
  compatibility: { color: '#9AB7A5', fontSize: 11, marginTop: 10, paddingLeft: 3 },
  proofRow: { flexDirection: 'row', alignItems: 'center', gap: 18, marginTop: 34 },
  proof: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  proofIcon: { color: '#A8EAC7', fontSize: 18 },
  proofTitle: { color: '#E5F0E8', fontSize: 11, fontWeight: '700' },
  proofDetail: { color: '#9FB6A7', fontSize: 10, marginTop: 3 },
  proofDivider: { width: 1, height: 30, backgroundColor: '#365445' },
  visualWrap: { flex: 0.9, minHeight: 570, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  visualWrapCompact: { flex: 0, width: '100%', minHeight: 560 },
  orbit: { position: 'absolute', width: 430, height: 430, borderRadius: 215, borderWidth: 1, borderColor: '#46705B', opacity: 0.42 },
  orbitInner: { width: 340, height: 340, borderRadius: 170, borderColor: '#5B846C', opacity: 0.25 },
  phone: { width: 258, height: 506, padding: 7, borderRadius: 34, backgroundColor: '#263D31', shadowColor: '#000000', shadowOpacity: 0.38, shadowRadius: 32, shadowOffset: { width: 0, height: 18 }, elevation: 20, transform: [{ rotate: '3deg' }] },
  phoneNotch: { position: 'absolute', top: 12, alignSelf: 'center', width: 72, height: 17, borderRadius: 12, backgroundColor: '#0D3027', zIndex: 2 },
  phoneScreen: { flex: 1, borderRadius: 28, backgroundColor: '#111D17', paddingHorizontal: 15, paddingTop: 31, overflow: 'hidden' },
  phoneHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  phoneBrand: { color: '#77DBA5', fontSize: 13, fontWeight: '800' },
  phoneAvatar: { width: 23, height: 23, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: '#234534' },
  phoneAvatarText: { color: '#9BE8B7', fontSize: 11, fontWeight: '700' },
  phoneDate: { color: '#8BA394', fontSize: 7, letterSpacing: 1, fontWeight: '800', marginTop: 18 },
  phoneGreeting: { color: '#E9F4EB', fontSize: 19, fontWeight: '800', marginTop: 5, letterSpacing: -0.6 },
  phoneSub: { color: '#9EAEA3', fontSize: 8, marginTop: 3 },
  phoneFocus: { marginTop: 15, borderRadius: 15, backgroundColor: '#1A3225', borderWidth: 1, borderColor: '#2C4B37', padding: 12 },
  phoneOverline: { color: '#72DCA4', fontSize: 7, fontWeight: '800', letterSpacing: 1 },
  phoneFocusTitle: { color: '#E7F3EA', fontSize: 13, fontWeight: '800', marginTop: 5 },
  phoneFocusBody: { color: '#A1B2A6', fontSize: 8, lineHeight: 12, marginTop: 4 },
  phoneStart: { alignSelf: 'flex-start', marginTop: 9, borderRadius: 8, backgroundColor: '#23835D', paddingHorizontal: 10, paddingVertical: 6 },
  phoneStartText: { color: 'white', fontSize: 8, fontWeight: '800' },
  phoneStats: { flexDirection: 'row', gap: 8, marginTop: 9 },
  phoneStat: { flex: 1, borderWidth: 1, borderColor: '#2C3C31', backgroundColor: '#17251B', padding: 8, borderRadius: 10 },
  phoneStatIcon: { color: '#72DCA4', fontSize: 11 },
  phoneStatTitle: { color: '#97A89A', fontSize: 7, marginTop: 4 },
  phoneStatValue: { color: '#DDECE0', fontSize: 9, fontWeight: '800', marginTop: 2 },
  phoneSection: { color: '#8FA092', fontSize: 7, fontWeight: '800', letterSpacing: 0.8, marginTop: 14, marginBottom: 7 },
  phoneTask: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 9, borderRadius: 9, borderWidth: 1, borderColor: '#2C3C31', backgroundColor: '#17251B' },
  taskCheck: { width: 14, height: 14, borderRadius: 5, borderWidth: 1, borderColor: '#6E8775' },
  phoneTaskTitle: { color: '#CFDFD2', fontSize: 8, fontWeight: '700' },
  phoneTaskSub: { color: '#8FA092', fontSize: 7, marginTop: 3 },
  phoneTabs: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 34, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', borderTopWidth: 1, borderTopColor: '#29392F', backgroundColor: '#131F18', color: '#829488', fontSize: 13 },
  activeTab: { color: '#72DCA4' },
  floatCardTop: { position: 'absolute', top: 52, right: -4, zIndex: 3, width: 188, borderRadius: 15, backgroundColor: '#17271D', borderWidth: 1, borderColor: '#294334', padding: 14, shadowColor: '#000000', shadowOpacity: 0.28, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 7 },
  floatKicker: { color: '#8BAD97', fontSize: 8, fontWeight: '800', letterSpacing: 0.9 },
  floatMetric: { color: '#E1F0E5', fontSize: 16, fontWeight: '800', marginTop: 6 },
  progressTrack: { height: 5, borderRadius: 4, backgroundColor: '#2A3E31', marginTop: 12, overflow: 'hidden' },
  progressFill: { width: '68%', height: 5, backgroundColor: '#57B98B', borderRadius: 4 },
  floatSub: { color: '#95A99A', fontSize: 8, marginTop: 6 },
  floatCardBottom: { position: 'absolute', bottom: 50, left: -18, zIndex: 3, flexDirection: 'row', alignItems: 'center', gap: 9, padding: 12, borderRadius: 14, backgroundColor: '#17271D', borderWidth: 1, borderColor: '#294334', shadowColor: '#000000', shadowOpacity: 0.28, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 7 },
  sparkle: { width: 29, height: 29, borderRadius: 10, backgroundColor: '#203E2C', alignItems: 'center', justifyContent: 'center' },
  sparkleText: { color: '#80DCA7', fontSize: 17 },
  floatBottomTitle: { color: '#DBEADF', fontSize: 9, fontWeight: '800' },
  floatBottomSub: { color: '#93A698', fontSize: 8, marginTop: 3 },
  featureSection: { paddingTop: 82, paddingBottom: 76 },
  sectionHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', gap: 30, marginBottom: 26 },
  sectionHeadingCompact: { flexDirection: 'column', alignItems: 'stretch', gap: 14 },
  sectionEyebrow: { color: '#72C999', fontSize: 10, letterSpacing: 1.2, fontWeight: '800', marginBottom: 12 },
  sectionTitle: { color: '#E6F1E9', fontSize: 34, lineHeight: 41, fontWeight: '800', letterSpacing: -1.2 },
  sectionIntro: { color: '#A7B7AC', maxWidth: 360, fontSize: 14, lineHeight: 23, paddingBottom: 3 },
  featureGrid: { flexDirection: 'row', gap: 14 },
  featureGridCompact: { flexWrap: 'wrap' },
  featureCard: { flex: 1, minHeight: 208, borderRadius: 19, borderWidth: 1, borderColor: '#24392D', backgroundColor: '#101C16', padding: 20 },
  featureCardCompact: { flexBasis: '100%' },
  featureTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  featureIcon: { color: '#7BDBA2', fontSize: 22, width: 42, height: 42, textAlign: 'center', textAlignVertical: 'center', borderRadius: 14, overflow: 'hidden', backgroundColor: '#1B3525' },
  featureNumber: { color: '#809287', fontSize: 11, fontWeight: '800', letterSpacing: 0.5 },
  featureTitle: { color: '#E2EEE5', fontSize: 16, fontWeight: '800' },
  featureBody: { color: '#A4B3A8', fontSize: 12, lineHeight: 19, marginTop: 7 },
  privacyBand: { borderRadius: 22, backgroundColor: '#12231A', borderWidth: 1, borderColor: '#23392B', paddingHorizontal: 25, paddingVertical: 22, flexDirection: 'row', alignItems: 'center', gap: 17 },
  privacyBandCompact: { flexWrap: 'wrap', paddingHorizontal: 20 },
  privacyMark: { width: 46, height: 46, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: '#1D3B29' },
  privacyMarkText: { color: '#82D9A3', fontSize: 23 },
  privacyCopy: { flex: 1 },
  privacyTitle: { color: '#E2EEE5', fontSize: 14, fontWeight: '800' },
  privacyBody: { color: '#A5B5AA', maxWidth: 690, fontSize: 11, lineHeight: 17, marginTop: 4 },
  privacyCta: { paddingVertical: 11, paddingHorizontal: 14 },
  privacyCtaText: { color: '#7ED8A0', fontSize: 12, fontWeight: '800' },
  footer: { minHeight: 94, flexDirection: 'row', alignItems: 'center', gap: 15 },
  footerCompact: { flexWrap: 'wrap', paddingVertical: 20 },
  footerCopy: { flex: 1, color: '#9EAEA2', fontSize: 11 },
  footerCopyright: { color: '#7E8F82', fontSize: 10 },
});
