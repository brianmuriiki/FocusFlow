import { Linking, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { BrandLockup } from '@/src/components/common/AppUI';

const DOWNLOAD_URL = 'https://github.com/brianmuriiki/FocusFlow/blob/main/releases/FocusFlow-preview.apk?raw=1';
const REPOSITORY_URL = 'https://github.com/brianmuriiki/FocusFlow';

const features = [
  { number: '01', icon: '◎', title: 'Make room for deep work', body: 'A thoughtful focus timer, flexible task lists, projects, and a calendar that bring your day into focus.' },
  { number: '02', icon: '↗', title: 'Build momentum that lasts', body: 'Track habits, goals, workouts, and the small wins that add up to meaningful progress.' },
  { number: '03', icon: '⌂', title: 'Keep your life in balance', body: 'Bring wellness, meals, sleep, hydration, and useful daily insight into one calm workspace.' },
];

export default function DownloadLandingPage() {
  const compact = useWindowDimensions().width < 760;
  const open = (url: string) => void Linking.openURL(url).catch(() => undefined);

  return (
    <ScrollView style={[styles.page, { backgroundColor: '#F5F7F1' }]} contentContainerStyle={styles.pageContent}>
      <View style={[styles.shell, compact && styles.shellCompact]}>
        <View style={styles.nav}>
          <BrandLockup />
          <Pressable accessibilityRole="link" onPress={() => open(REPOSITORY_URL)} style={styles.repoLink}>
            <Text style={styles.repoLinkText}>Explore the project  ↗</Text>
          </Pressable>
        </View>

        <View style={[styles.hero, compact && styles.heroCompact]}>
          <View style={styles.heroGlow} />
          <View style={styles.heroCopy}>
            <View style={styles.eyebrowPill}><View style={styles.liveDot} /><Text style={styles.eyebrow}>YOUR DAY, IN BETTER FLOW</Text></View>
            <Text style={[styles.heroTitle, compact && styles.heroTitleCompact]}>Make space for{ '\n' }what matters.</Text>
            <Text style={styles.heroBody}>One considered workspace for focus, wellbeing, and steady progress. Designed to help you do meaningful work and still feel good at the end of the day.</Text>
            <View style={styles.heroActions}>
              <Pressable accessibilityRole="link" onPress={() => open(DOWNLOAD_URL)} style={({ pressed }) => [styles.downloadButton, pressed && styles.pressed]}>
                <Text style={styles.downloadIcon}>↓</Text>
                <View>
                  <Text style={styles.downloadLabel}>Download for Android</Text>
                  <Text style={styles.downloadMeta}>Version 1.0.2  ·  49 MB APK</Text>
                </View>
              </Pressable>
              <Text style={styles.compatibility}>Free to download · ARM Android phones</Text>
            </View>
            <View style={styles.proofRow}>
              <Proof icon="◉" title="Private by design" detail="Your records stay on your phone" />
              <View style={styles.proofDivider} />
              <Proof icon="✦" title="AI included" detail="No personal API key required" />
            </View>
          </View>

          <View style={[styles.visualWrap, compact && styles.visualWrapCompact]}>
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

        <View style={styles.featureSection}>
          <View style={[styles.sectionHeading, compact && styles.sectionHeadingCompact]}>
            <View><Text style={styles.sectionEyebrow}>ONE APP. A MORE GROUNDED DAY.</Text><Text style={styles.sectionTitle}>The tools to move forward.{ '\n' }The space to do it well.</Text></View>
            <Text style={styles.sectionIntro}>Thoughtfully connected parts of life, all in one place. Choose what matters to you and make it your own.</Text>
          </View>
          <View style={[styles.featureGrid, compact && styles.featureGridCompact]}>
            {features.map((feature) => (
              <View key={feature.number} style={[styles.featureCard, compact && styles.featureCardCompact]}>
                <View style={styles.featureTop}><Text style={styles.featureIcon}>{feature.icon}</Text><Text style={styles.featureNumber}>{feature.number}</Text></View>
                <Text style={styles.featureTitle}>{feature.title}</Text>
                <Text style={styles.featureBody}>{feature.body}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={[styles.privacyBand, compact && styles.privacyBandCompact]}>
          <View style={styles.privacyMark}><Text style={styles.privacyMarkText}>◉</Text></View>
          <View style={styles.privacyCopy}><Text style={styles.privacyTitle}>Your goals are personal. Your data should be, too.</Text><Text style={styles.privacyBody}>FocusFlow keeps your tasks, routines, and wellness records on your device. No account setup. No data-selling. Just your own workspace.</Text></View>
          <Pressable accessibilityRole="link" onPress={() => open(DOWNLOAD_URL)} style={styles.privacyCta}><Text style={styles.privacyCtaText}>Get FocusFlow  →</Text></Pressable>
        </View>

        <View style={[styles.footer, compact && styles.footerCompact]}>
          <BrandLockup />
          <Text style={styles.footerCopy}>Plan better. Work smarter. Live healthier.</Text>
          <Text style={styles.footerCopyright}>© 2026 FocusFlow</Text>
        </View>
      </View>
    </ScrollView>
  );
}

function Proof({ icon, title, detail }: { icon: string; title: string; detail: string }) {
  return <View style={styles.proof}><Text style={styles.proofIcon}>{icon}</Text><View><Text style={styles.proofTitle}>{title}</Text><Text style={styles.proofDetail}>{detail}</Text></View></View>;
}

function PhoneStat({ title, value, icon }: { title: string; value: string; icon: string }) {
  return <View style={styles.phoneStat}><Text style={styles.phoneStatIcon}>{icon}</Text><Text style={styles.phoneStatTitle}>{title}</Text><Text style={styles.phoneStatValue}>{value}</Text></View>;
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  pageContent: { paddingBottom: 24 },
  shell: { width: '100%', maxWidth: 1240, alignSelf: 'center', paddingHorizontal: 42 },
  shellCompact: { paddingHorizontal: 18 },
  nav: { height: 82, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  repoLink: { paddingVertical: 10, paddingHorizontal: 13 },
  repoLinkText: { color: '#38534A', fontSize: 13, fontWeight: '700' },
  hero: { minHeight: 610, borderRadius: 30, backgroundColor: '#0D3027', flexDirection: 'row', alignItems: 'center', overflow: 'hidden', paddingLeft: 66, paddingRight: 44, position: 'relative' },
  heroCompact: { minHeight: 0, flexDirection: 'column', alignItems: 'stretch', paddingHorizontal: 24, borderRadius: 22 },
  heroGlow: { position: 'absolute', width: 540, height: 540, borderRadius: 270, backgroundColor: '#164D3C', right: 52, top: 20, opacity: 0.42 },
  heroCopy: { flex: 1, zIndex: 1, paddingVertical: 52 },
  eyebrowPill: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: '#3D6654', borderRadius: 99, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: '#153B2F' },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#A8EAC7' },
  eyebrow: { color: '#B5D4C2', fontSize: 10, letterSpacing: 1.15, fontWeight: '800' },
  heroTitle: { color: '#F2F7EF', fontSize: 62, lineHeight: 67, fontWeight: '800', letterSpacing: -2.5, marginTop: 24 },
  heroTitleCompact: { fontSize: 43, lineHeight: 49, letterSpacing: -1.7 },
  heroBody: { color: '#C0D2C7', maxWidth: 490, fontSize: 16, lineHeight: 26, marginTop: 16 },
  heroActions: { marginTop: 26, alignItems: 'flex-start' },
  downloadButton: { minHeight: 66, flexDirection: 'row', alignItems: 'center', gap: 13, backgroundColor: '#B7F0D0', borderRadius: 15, paddingHorizontal: 20, paddingVertical: 11, shadowColor: '#8CE0B4', shadowOpacity: 0.18, shadowRadius: 16, shadowOffset: { width: 0, height: 5 } },
  pressed: { opacity: 0.84, transform: [{ scale: 0.98 }] },
  downloadIcon: { color: '#0C3327', fontSize: 26, fontWeight: '700' },
  downloadLabel: { color: '#0D3027', fontSize: 15, fontWeight: '800' },
  downloadMeta: { color: '#3D6350', fontSize: 11, marginTop: 3, fontWeight: '600' },
  compatibility: { color: '#A7C0B1', fontSize: 11, marginTop: 10, paddingLeft: 3 },
  proofRow: { flexDirection: 'row', alignItems: 'center', gap: 18, marginTop: 34 },
  proof: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  proofIcon: { color: '#A8EAC7', fontSize: 18 },
  proofTitle: { color: '#E5F0E8', fontSize: 11, fontWeight: '700' },
  proofDetail: { color: '#9FB6A7', fontSize: 10, marginTop: 3 },
  proofDivider: { width: 1, height: 30, backgroundColor: '#436152' },
  visualWrap: { flex: 0.9, minHeight: 570, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  visualWrapCompact: { flex: 0, width: '100%', minHeight: 560 },
  orbit: { position: 'absolute', width: 430, height: 430, borderRadius: 215, borderWidth: 1, borderColor: '#46705B', opacity: 0.42 },
  orbitInner: { width: 340, height: 340, borderRadius: 170, borderColor: '#5B846C', opacity: 0.25 },
  phone: { width: 258, height: 506, padding: 7, borderRadius: 34, backgroundColor: '#DCE7DE', shadowColor: '#000000', shadowOpacity: 0.3, shadowRadius: 32, shadowOffset: { width: 0, height: 18 }, elevation: 20, transform: [{ rotate: '3deg' }] },
  phoneNotch: { position: 'absolute', top: 12, alignSelf: 'center', width: 72, height: 17, borderRadius: 12, backgroundColor: '#0D3027', zIndex: 2 },
  phoneScreen: { flex: 1, borderRadius: 28, backgroundColor: '#F7F9F6', paddingHorizontal: 15, paddingTop: 31, overflow: 'hidden' },
  phoneHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  phoneBrand: { color: '#16785F', fontSize: 13, fontWeight: '800' },
  phoneAvatar: { width: 23, height: 23, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: '#DBEEE3' },
  phoneAvatarText: { color: '#16785F', fontSize: 11, fontWeight: '700' },
  phoneDate: { color: '#6E8275', fontSize: 7, letterSpacing: 1, fontWeight: '800', marginTop: 18 },
  phoneGreeting: { color: '#1A3025', fontSize: 19, fontWeight: '800', marginTop: 5, letterSpacing: -0.6 },
  phoneSub: { color: '#75837A', fontSize: 8, marginTop: 3 },
  phoneFocus: { marginTop: 15, borderRadius: 15, backgroundColor: '#E4F2E9', borderWidth: 1, borderColor: '#D1E4D7', padding: 12 },
  phoneOverline: { color: '#16856A', fontSize: 7, fontWeight: '800', letterSpacing: 1 },
  phoneFocusTitle: { color: '#20372B', fontSize: 13, fontWeight: '800', marginTop: 5 },
  phoneFocusBody: { color: '#6A7C70', fontSize: 8, lineHeight: 12, marginTop: 4 },
  phoneStart: { alignSelf: 'flex-start', marginTop: 9, borderRadius: 8, backgroundColor: '#16856A', paddingHorizontal: 10, paddingVertical: 6 },
  phoneStartText: { color: 'white', fontSize: 8, fontWeight: '800' },
  phoneStats: { flexDirection: 'row', gap: 8, marginTop: 9 },
  phoneStat: { flex: 1, borderWidth: 1, borderColor: '#E4EAE5', backgroundColor: '#FFFFFF', padding: 8, borderRadius: 10 },
  phoneStatIcon: { color: '#16856A', fontSize: 11 },
  phoneStatTitle: { color: '#7D8981', fontSize: 7, marginTop: 4 },
  phoneStatValue: { color: '#25382C', fontSize: 9, fontWeight: '800', marginTop: 2 },
  phoneSection: { color: '#748278', fontSize: 7, fontWeight: '800', letterSpacing: 0.8, marginTop: 14, marginBottom: 7 },
  phoneTask: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 9, borderRadius: 9, borderWidth: 1, borderColor: '#E6ECE7', backgroundColor: '#FFFFFF' },
  taskCheck: { width: 14, height: 14, borderRadius: 5, borderWidth: 1, borderColor: '#A9BAAE' },
  phoneTaskTitle: { color: '#32453A', fontSize: 8, fontWeight: '700' },
  phoneTaskSub: { color: '#8A978E', fontSize: 7, marginTop: 3 },
  phoneTabs: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 34, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', borderTopWidth: 1, borderTopColor: '#E6ECE7', backgroundColor: '#FFFFFF', color: '#97A39B', fontSize: 13 },
  activeTab: { color: '#16856A' },
  floatCardTop: { position: 'absolute', top: 52, right: -4, zIndex: 3, width: 188, borderRadius: 15, backgroundColor: '#FFFFFF', padding: 14, shadowColor: '#000000', shadowOpacity: 0.12, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 7 },
  floatKicker: { color: '#769083', fontSize: 8, fontWeight: '800', letterSpacing: 0.9 },
  floatMetric: { color: '#15362A', fontSize: 16, fontWeight: '800', marginTop: 6 },
  progressTrack: { height: 5, borderRadius: 4, backgroundColor: '#E4ECE6', marginTop: 12, overflow: 'hidden' },
  progressFill: { width: '68%', height: 5, backgroundColor: '#57B98B', borderRadius: 4 },
  floatSub: { color: '#819187', fontSize: 8, marginTop: 6 },
  floatCardBottom: { position: 'absolute', bottom: 50, left: -18, zIndex: 3, flexDirection: 'row', alignItems: 'center', gap: 9, padding: 12, borderRadius: 14, backgroundColor: '#FFFFFF', shadowColor: '#000000', shadowOpacity: 0.12, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 7 },
  sparkle: { width: 29, height: 29, borderRadius: 10, backgroundColor: '#E3F3E9', alignItems: 'center', justifyContent: 'center' },
  sparkleText: { color: '#16856A', fontSize: 17 },
  floatBottomTitle: { color: '#234033', fontSize: 9, fontWeight: '800' },
  floatBottomSub: { color: '#829187', fontSize: 8, marginTop: 3 },
  featureSection: { paddingTop: 82, paddingBottom: 76 },
  sectionHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', gap: 30, marginBottom: 26 },
  sectionHeadingCompact: { flexDirection: 'column', alignItems: 'stretch', gap: 14 },
  sectionEyebrow: { color: '#47826A', fontSize: 10, letterSpacing: 1.2, fontWeight: '800', marginBottom: 12 },
  sectionTitle: { color: '#18382A', fontSize: 34, lineHeight: 41, fontWeight: '800', letterSpacing: -1.2 },
  sectionIntro: { color: '#68776D', maxWidth: 360, fontSize: 14, lineHeight: 23, paddingBottom: 3 },
  featureGrid: { flexDirection: 'row', gap: 14 },
  featureGridCompact: { flexWrap: 'wrap' },
  featureCard: { flex: 1, minHeight: 208, borderRadius: 19, borderWidth: 1, borderColor: '#E1E8DF', backgroundColor: '#FFFFFF', padding: 20 },
  featureCardCompact: { flexBasis: '100%' },
  featureTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  featureIcon: { color: '#14755A', fontSize: 22, width: 42, height: 42, textAlign: 'center', textAlignVertical: 'center', borderRadius: 14, overflow: 'hidden', backgroundColor: '#E4F1E6' },
  featureNumber: { color: '#A0ADA1', fontSize: 11, fontWeight: '800', letterSpacing: 0.5 },
  featureTitle: { color: '#20382B', fontSize: 16, fontWeight: '800' },
  featureBody: { color: '#6B7B70', fontSize: 12, lineHeight: 19, marginTop: 7 },
  privacyBand: { borderRadius: 22, backgroundColor: '#E4EEE3', paddingHorizontal: 25, paddingVertical: 22, flexDirection: 'row', alignItems: 'center', gap: 17 },
  privacyBandCompact: { flexWrap: 'wrap', paddingHorizontal: 20 },
  privacyMark: { width: 46, height: 46, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: '#D0E5D5' },
  privacyMarkText: { color: '#176A50', fontSize: 23 },
  privacyCopy: { flex: 1 },
  privacyTitle: { color: '#1E3B2D', fontSize: 14, fontWeight: '800' },
  privacyBody: { color: '#64786A', maxWidth: 690, fontSize: 11, lineHeight: 17, marginTop: 4 },
  privacyCta: { paddingVertical: 11, paddingHorizontal: 14 },
  privacyCtaText: { color: '#176A50', fontSize: 12, fontWeight: '800' },
  footer: { minHeight: 94, flexDirection: 'row', alignItems: 'center', gap: 15 },
  footerCompact: { flexWrap: 'wrap', paddingVertical: 20 },
  footerCopy: { flex: 1, color: '#728075', fontSize: 11 },
  footerCopyright: { color: '#89948A', fontSize: 10 },
});
