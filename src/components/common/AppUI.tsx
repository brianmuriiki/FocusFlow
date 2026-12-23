import { ReactNode } from 'react';
import {
  Pressable,
  ScrollView,
  Image,
  Platform,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { useThemeColors } from '@/src/features/settings/appTheme';

export function AppCard({
  children,
  style,
  tinted = false,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  tinted?: boolean;
}) {
  const c = useThemeColors();
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: tinted ? c.tint : c.surface,
          borderColor: tinted ? c.track : c.border,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function BrandLockup({ style }: { style?: StyleProp<ViewStyle> }) {
  const c = useThemeColors();
  return (
    <View style={[styles.brandLockup, style]}>
      <Image
        source={require('../../../assets/images/icon.png')}
        accessibilityLabel="FocusFlow brand mark"
        style={styles.brandMark}
      />
      <Text style={[styles.brandName, { color: c.accentText }]}>FocusFlow</Text>
    </View>
  );
}

export function SectionHeader({
  title,
  actionLabel,
  onAction,
}: {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const c = useThemeColors();
  return (
    <View style={styles.sectionHeader}>
      <Text style={[styles.sectionTitle, { color: c.text }]}>{title}</Text>
      {actionLabel && onAction ? (
        <Pressable accessibilityRole="button" onPress={onAction} hitSlop={8}>
          <Text style={[styles.sectionAction, { color: c.accentText }]}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function ProgressBar({
  value,
  max,
  height = 7,
  color,
}: {
  value: number;
  max: number;
  height?: number;
  color?: string;
}) {
  const c = useThemeColors();
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <View style={[styles.track, { height, borderRadius: height / 2, backgroundColor: c.track }]}>
      <View
        style={{
          width: `${pct}%`,
          height,
          borderRadius: height / 2,
          backgroundColor: color ?? c.accent,
        }}
      />
    </View>
  );
}

export function AppButton({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  style,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const c = useThemeColors();
  const bg =
    variant === 'primary'
      ? c.accent
      : variant === 'danger'
      ? c.dangerSoft
      : c.accentSoft;
  const fg =
    variant === 'primary'
      ? '#FFFFFF'
      : variant === 'danger'
      ? c.danger
      : c.accentText;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: bg, opacity: disabled ? 0.5 : pressed ? 0.85 : 1 },
        style,
      ]}
    >
      <Text style={[styles.buttonText, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

export function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const c = useThemeColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={[
        styles.chip,
        {
          backgroundColor: selected ? c.accentSoft : c.surface,
          borderColor: selected ? c.accentSoft : c.border,
        },
      ]}
    >
      <Text
        style={[
          styles.chipText,
          { color: selected ? c.accentText : c.textMuted, fontWeight: selected ? '700' : '500' },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function StatTile({
  value,
  label,
  sublabel,
  accent,
}: {
  value: string;
  label: string;
  sublabel?: string;
  accent?: string;
}) {
  const c = useThemeColors();
  return (
    <View style={[styles.statTile, { backgroundColor: c.surface, borderColor: c.border }]}>
      <Text style={[styles.statValue, { color: accent ?? c.text }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: c.textMuted }]}>{label}</Text>
      {sublabel ? <Text style={[styles.statSub, { color: c.textMuted }]}>{sublabel}</Text> : null}
    </View>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const c = useThemeColors();
  return (
    <View style={[styles.emptyCard, { backgroundColor: c.surface, borderColor: c.border }]}>
      <Text style={[styles.emptyTitle, { color: c.text }]}>{title}</Text>
      <Text style={[styles.emptyBody, { color: c.textMuted }]}>{description}</Text>
      {actionLabel && onAction ? (
        <AppButton label={actionLabel} onPress={onAction} variant="secondary" style={{ marginTop: 12 }} />
      ) : null}
    </View>
  );
}

export type BarChartDatum = {
  label: string;
  value: number | null;
  valueLabel?: string;
};

export function BarChart({
  data,
  unit = '',
  height = 104,
  barColor,
}: {
  data: BarChartDatum[];
  unit?: string;
  height?: number;
  barColor?: string;
}) {
  const c = useThemeColors();
  const maxVal = Math.max(1, ...data.map((d) => (d.value !== null && d.value > 0 ? d.value : 0)));
  const hasAnyData = data.some((d) => d.value !== null && d.value > 0);
  return (
    <View style={styles.chartWrap}>
      <View style={[styles.chartBars, { height }]}>
        {data.map((point, index) => {
          const val = point.value ?? 0;
          const barHeight = val > 0 ? Math.max(6, Math.round((val / maxVal) * (height - 26))) : 3;
          return (
            <View key={`${point.label}-${index}`} style={styles.chartCol}>
              <Text style={[styles.chartVal, { color: c.textMuted }]} numberOfLines={1}>
                {point.valueLabel ?? (point.value === null ? '—' : point.value > 0 ? `${Math.round(point.value)}${unit}` : '')}
              </Text>
              <View
                style={{
                  width: '62%',
                  maxWidth: 28,
                  height: barHeight,
                  borderRadius: 5,
                  backgroundColor: val > 0 ? (barColor ?? c.accent) : c.track,
                }}
              />
            </View>
          );
        })}
      </View>
      <View style={styles.chartLabels}>
        {data.map((point, index) => (
          <Text key={`${point.label}-lbl-${index}`} style={[styles.chartLabel, { color: c.textMuted }]} numberOfLines={1}>
            {point.label}
          </Text>
        ))}
      </View>
      {!hasAnyData ? (
        <Text style={[styles.chartEmptyNote, { color: c.textMuted }]}>No recorded entries in this range yet.</Text>
      ) : null}
    </View>
  );
}

export function PageScroll({
  eyebrow,
  title,
  subtitle,
  children,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  const c = useThemeColors();
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.bg }}
      contentContainerStyle={styles.pageContent}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
      automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
    >
      <Text style={[styles.eyebrow, { color: c.accentText }]}>{eyebrow}</Text>
      <Text style={[styles.pageTitle, { color: c.text }]}>{title}</Text>
      {subtitle ? <Text style={[styles.pageSubtitle, { color: c.textMuted }]}>{subtitle}</Text> : null}
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  brandLockup: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  brandMark: { width: 28, height: 28, borderRadius: 9 },
  brandName: { fontSize: 16, fontWeight: '800', letterSpacing: -0.2 },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 15,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 22,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  sectionAction: {
    fontSize: 12,
    fontWeight: '700',
  },
  track: {
    width: '100%',
    overflow: 'hidden',
  },
  button: {
    borderRadius: 11,
    minHeight: 44,
    paddingVertical: 11,
    paddingHorizontal: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    fontSize: 13,
    fontWeight: '700',
  },
  chip: {
    minHeight: 44,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 9,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12,
  },
  statTile: {
    width: '47%',
    flexGrow: 1,
    borderRadius: 14,
    borderWidth: 1,
    padding: 13,
  },
  statValue: {
    fontSize: 21,
    fontWeight: '700',
  },
  statLabel: {
    fontSize: 12,
    marginTop: 3,
  },
  statSub: {
    fontSize: 11,
    marginTop: 2,
  },
  emptyCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 18,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  emptyBody: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 5,
  },
  chartWrap: {
    paddingTop: 6,
  },
  chartBars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 4,
  },
  chartCol: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  chartVal: {
    fontSize: 9,
    marginBottom: 4,
  },
  chartLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  chartLabel: {
    flex: 1,
    textAlign: 'center',
    fontSize: 11,
  },
  chartEmptyNote: {
    fontSize: 11,
    textAlign: 'center',
    marginTop: 8,
  },
  pageContent: {
    width: '100%',
    maxWidth: 980,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 40,
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  pageTitle: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '800',
    letterSpacing: -0.5,
    marginTop: 5,
  },
  pageSubtitle: {
    fontSize: 13,
    lineHeight: 20,
    marginTop: 6,
    marginBottom: 18,
  },
});
