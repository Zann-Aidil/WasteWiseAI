import { Image } from 'expo-image';
import {
  ActivityIndicator,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Colors, FontFamily, Radius, Spacing, Typography } from '../theme/colors';

const AVATAR_ASSETS = [
  require('../../assets/avatars/avatar_1.svg'),
  require('../../assets/avatars/avatar_2.svg'),
  require('../../assets/avatars/avatar_3.svg'),
  require('../../assets/avatars/avatar_4.svg'),
  require('../../assets/avatars/avatar_5.svg'),
  require('../../assets/avatars/avatar_6.svg'),
  require('../../assets/avatars/avatar_7.svg'),
  require('../../assets/avatars/avatar_8.svg'),
];

function resolveAvatarSource({ userId, name, initials }) {
  const numericId = Number(userId);
  if (Number.isInteger(numericId) && numericId > 0) {
    return AVATAR_ASSETS[(numericId - 1) % AVATAR_ASSETS.length];
  }
  const seed = String(name || initials || 'WW').trim().toLowerCase();
  let hash = 5381;
  for (let i = 0; i < seed.length; i += 1) {
    hash = ((hash * 33) + seed.charCodeAt(i)) >>> 0;
  }
  return AVATAR_ASSETS[hash % AVATAR_ASSETS.length];
}

const webPointer = Platform.OS === 'web' ? { cursor: 'pointer' } : null;

// ─── STAT CARD ────────────────────────────────────────────────
export const StatCard = ({ value, label, delta, deltaPositive = true }) => (
  <View style={styles.statCard}>
    <Text style={[styles.statValue, styles.tabular]}>{value}</Text>
    <Text style={styles.statLabel}>{label}</Text>
    {delta ? (
      <Text style={[styles.statDelta, { color: deltaPositive ? Colors.success : Colors.danger }]}>
        {delta}
      </Text>
    ) : null}
  </View>
);

// ─── SUMMARY NOTICE BANNER ────────────────────────────────────
export const InsightBanner = ({ title, message, tone = 'primary' }) => {
  const toneStyles = {
    primary: { bg: Colors.primarySoft, border: Colors.primaryMid, titleColor: Colors.primary },
    warning: { bg: Colors.accentSoft, border: Colors.accentBorder, titleColor: Colors.accent },
    danger: { bg: Colors.dangerSoft, border: Colors.dangerBorder, titleColor: Colors.danger },
  }[tone] || { bg: Colors.primarySoft, border: Colors.primaryMid, titleColor: Colors.primary };

  return (
    <View style={[styles.insightBanner, { backgroundColor: toneStyles.bg, borderColor: toneStyles.border }]}>
      <Text style={[styles.insightTitle, { color: toneStyles.titleColor }]}>{title}</Text>
      <Text style={styles.insightMsg}>{message}</Text>
    </View>
  );
};

// ─── SECTION HEADER ───────────────────────────────────────────
export const SectionHeader = ({ title, action, onAction }) => (
  <View style={styles.sectionHeader}>
    <Text accessibilityRole="header" style={styles.sectionTitle}>{title}</Text>
    {action && onAction ? (
      <TouchableOpacity
        accessibilityRole="button"
        onPress={onAction}
        style={[styles.sectionActionBtn, webPointer]}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <Text style={styles.sectionAction}>{action}</Text>
      </TouchableOpacity>
    ) : null}
  </View>
);

// ─── STATUS PILL (color paired with explicit status text) ─────
export const StatusPill = ({ status, label }) => {
  const config = {
    scheduled: { bg: Colors.infoSoft, text: Colors.info },
    processing: { bg: Colors.accentSoft, text: Colors.accent },
    done: { bg: Colors.successSoft, text: Colors.success },
    critical: { bg: Colors.dangerSoft, text: Colors.danger },
  };
  const c = config[status] || config.done;
  return (
    <View style={[styles.pill, { backgroundColor: c.bg }]}>
      <Text style={[styles.pillText, { color: c.text }]}>{label}</Text>
    </View>
  );
};

// ─── PICKUP ROW ───────────────────────────────────────────────
export const PickupCard = ({ item, onPress }) => (
  <TouchableOpacity
    accessibilityRole="button"
    accessibilityLabel={`${item.type}, ${item.driver}, status ${item.statusLabel}`}
    style={[styles.pickupCard, webPointer]}
    onPress={onPress}
    activeOpacity={0.85}
  >
    <View style={styles.pickupLeft}>
      <Text style={styles.pickupTitle}>{item.type}</Text>
      <Text style={styles.pickupSub}>{item.driver}</Text>
      <StatusPill status={item.status} label={item.statusLabel} />
    </View>
    <View style={styles.pickupRight}>
      <Text style={[styles.pickupPoints, styles.tabular]}>+{item.points} pts</Text>
      <Text style={styles.pickupTime}>{item.time}</Text>
      {item.weight ? <Text style={styles.pickupWeight}>{item.weight}</Text> : null}
    </View>
  </TouchableOpacity>
);

// ─── AVATAR ───────────────────────────────────────────────────
export const Avatar = ({
  initials = 'WW',
  name = '',
  userId = null,
  color = Colors.primary,
  size = 40,
}) => {
  const source = resolveAvatarSource({ userId, name, initials });
  return (
    <View
      accessible={Boolean(name)}
      accessibilityLabel={name ? `Avatar ${name}` : undefined}
      style={[
        styles.avatar,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: Colors.primarySoft,
          borderColor: color,
        },
      ]}
    >
      <Image
        source={source}
        style={{ width: '100%', height: '100%' }}
        contentFit="cover"
      />
    </View>
  );
};

// ─── LIVE STATUS INDICATOR (marks real WebSocket connection) ───
export const LiveBadge = ({ label = 'Terhubung', online = true }) => (
  <View
    accessibilityLabel={`Status koneksi: ${label}`}
    style={[
      styles.liveBadge,
      online
        ? { backgroundColor: Colors.successSoft, borderColor: Colors.primaryMid }
        : { backgroundColor: Colors.accentSoft, borderColor: Colors.accentBorder },
    ]}
  >
    <View
      style={[
        styles.liveDot,
        { backgroundColor: online ? Colors.success : Colors.accent },
      ]}
    />
    <Text style={[styles.liveText, { color: online ? Colors.success : Colors.accent }]}>
      {label}
    </Text>
  </View>
);

// ─── DATA STATES: LOADING / ERROR / EMPTY (R-27) ─────────────
export const DataStateView = ({
  kind = 'empty', // 'loading' | 'error' | 'empty'
  title,
  message,
  actionLabel,
  onAction,
}) => (
  <View
    accessibilityLiveRegion="polite"
    style={[
      styles.stateBox,
      kind === 'error' && { borderColor: Colors.dangerBorder, backgroundColor: Colors.dangerSoft },
    ]}
  >
    {kind === 'loading' ? (
      <ActivityIndicator size="small" color={Colors.primary} style={{ marginBottom: 8 }} />
    ) : null}
    <Text style={[styles.stateTitle, kind === 'error' && { color: Colors.danger }]}>{title}</Text>
    {message ? (
      <Text style={[styles.stateMsg, kind === 'error' && { color: Colors.textPrimary }]}>{message}</Text>
    ) : null}
    {actionLabel && onAction ? (
      <TouchableOpacity
        accessibilityRole="button"
        onPress={onAction}
        style={[styles.stateBtn, kind === 'error' && { backgroundColor: Colors.danger }, webPointer]}
      >
        <Text style={styles.stateBtnText}>{actionLabel}</Text>
      </TouchableOpacity>
    ) : null}
  </View>
);

const styles = StyleSheet.create({
  tabular: {
    fontVariant: ['tabular-nums'],
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statValue: {
    fontFamily: FontFamily.bold,
    fontSize: Typography.fontSizeLG,
    color: Colors.textPrimary,
    includeFontPadding: false,
  },
  statLabel: {
    fontFamily: FontFamily.medium,
    fontSize: Typography.fontSizeXS,
    color: Colors.textMuted,
    marginTop: 2,
    includeFontPadding: false,
  },
  statDelta: {
    fontFamily: FontFamily.semiBold,
    fontSize: Typography.fontSizeXS,
    marginTop: 2,
    includeFontPadding: false,
  },

  insightBanner: {
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    marginBottom: Spacing.md,
  },
  insightTitle: {
    fontFamily: FontFamily.bold,
    fontSize: Typography.fontSizeMD,
    marginBottom: 4,
    includeFontPadding: false,
  },
  insightMsg: {
    fontFamily: FontFamily.regular,
    fontSize: Typography.fontSizeSM,
    color: Colors.textPrimary,
    lineHeight: 20,
    includeFontPadding: false,
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
    marginTop: Spacing.sm,
    minHeight: 36,
  },
  sectionTitle: {
    fontFamily: FontFamily.bold,
    fontSize: Typography.fontSizeMD,
    color: Colors.textPrimary,
    flexShrink: 1,
    includeFontPadding: false,
  },
  sectionActionBtn: {
    minHeight: 44,
    flexShrink: 0,
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  sectionAction: {
    fontFamily: FontFamily.bold,
    fontSize: Typography.fontSizeSM,
    color: Colors.primary,
    includeFontPadding: false,
  },

  pill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.sm,
    marginTop: 6,
  },
  pillText: {
    fontFamily: FontFamily.semiBold,
    fontSize: Typography.fontSizeXS,
    includeFontPadding: false,
  },

  pickupCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    minHeight: 68,
  },
  pickupLeft: { flex: 1, minWidth: 0 },
  pickupRight: { alignItems: 'flex-end', flexShrink: 0 },
  pickupTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: Typography.fontSizeMD,
    color: Colors.textPrimary,
    includeFontPadding: false,
  },
  pickupSub: {
    fontFamily: FontFamily.regular,
    fontSize: Typography.fontSizeXS,
    color: Colors.textMuted,
    marginTop: 2,
    includeFontPadding: false,
  },
  pickupPoints: {
    fontFamily: FontFamily.bold,
    fontSize: Typography.fontSizeSM,
    color: Colors.accent,
    includeFontPadding: false,
  },
  pickupTime: {
    fontFamily: FontFamily.regular,
    fontSize: Typography.fontSizeXS,
    color: Colors.textMuted,
    marginTop: 2,
    includeFontPadding: false,
  },
  pickupWeight: {
    fontFamily: FontFamily.medium,
    fontSize: Typography.fontSizeXS,
    color: Colors.textSecondary,
    includeFontPadding: false,
  },

  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    overflow: 'hidden',
  },

  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  liveText: {
    fontFamily: FontFamily.bold,
    fontSize: 11,
    includeFontPadding: false,
  },

  stateBox: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    marginVertical: Spacing.sm,
  },
  stateTitle: {
    fontFamily: FontFamily.bold,
    fontSize: Typography.fontSizeMD,
    color: Colors.textPrimary,
    textAlign: 'center',
    includeFontPadding: false,
  },
  stateMsg: {
    fontFamily: FontFamily.regular,
    fontSize: Typography.fontSizeSM,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 20,
    includeFontPadding: false,
  },
  stateBtn: {
    marginTop: Spacing.md,
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.lg,
    minHeight: 44,
    borderRadius: Radius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stateBtnText: {
    fontFamily: FontFamily.bold,
    color: Colors.white,
    fontSize: Typography.fontSizeSM,
    includeFontPadding: false,
  },
});
