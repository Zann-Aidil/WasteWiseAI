import React from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Colors, Radius, Shadow, Spacing, Typography } from '../theme/colors';

// ─── STAT CARD ────────────────────────────────────────────────
export const StatCard = ({ value, label, delta, deltaPositive = true }) => (
  <View style={styles.statCard}>
    <Text style={styles.statValue}>{value}</Text>
    <Text style={styles.statLabel}>{label}</Text>
    {delta ? (
      <Text style={[styles.statDelta, { color: deltaPositive ? Colors.success : Colors.danger }]}>
        {deltaPositive ? '↑' : '↓'} {delta}
      </Text>
    ) : null}
  </View>
);

// ─── INSIGHT BANNER ───────────────────────────────────────────
export const AIInsightBanner = ({ title, message, icon = '✦', color = Colors.primary }) => (
  <View style={[styles.insightBanner, { borderColor: color + '40' }]}>
    <View style={[styles.insightIconBox, { backgroundColor: color + '18' }]}>
      <Text style={[styles.insightIcon, { color }]}>{icon}</Text>
    </View>
    <View style={{ flex: 1 }}>
      <Text style={[styles.insightTitle, { color }]}>{title}</Text>
      <Text style={styles.insightMsg}>{message}</Text>
    </View>
  </View>
);

// ─── SECTION HEADER ───────────────────────────────────────────
export const SectionHeader = ({ title, action, onAction }) => (
  <View style={styles.sectionHeader}>
    <Text style={styles.sectionTitle}>{title}</Text>
    {action ? (
      <TouchableOpacity onPress={onAction}>
        <Text style={styles.sectionAction}>{action}</Text>
      </TouchableOpacity>
    ) : null}
  </View>
);

// ─── STATUS PILL ──────────────────────────────────────────────
export const StatusPill = ({ status, label }) => {
  const config = {
    scheduled: { bg: Colors.blueSoft, text: Colors.blue },
    processing: { bg: Colors.amberSoft, text: Colors.amber },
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

// ─── PICKUP CARD ──────────────────────────────────────────────
export const PickupCard = ({ item, onPress }) => (
  <TouchableOpacity style={styles.pickupCard} onPress={onPress} activeOpacity={0.85}>
    <View style={[styles.pickupIconBox, { backgroundColor: item.colorSoft }]}>
      <Text style={{ fontSize: 20 }}>
        {item.icon === 'leaf' ? '🌿' : item.icon === 'recycle' ? '♻️' : '⚡'}
      </Text>
    </View>
    <View style={{ flex: 1 }}>
      <Text style={styles.pickupTitle}>{item.type}</Text>
      <Text style={styles.pickupSub}>{item.driver}</Text>
      <StatusPill status={item.status} label={item.statusLabel} />
    </View>
    <View style={{ alignItems: 'flex-end' }}>
      <Text style={styles.pickupPoints}>+{item.points} pts</Text>
      <Text style={styles.pickupTime}>{item.time}</Text>
      {item.weight ? <Text style={styles.pickupWeight}>{item.weight}</Text> : null}
    </View>
  </TouchableOpacity>
);

// ─── AVATAR ───────────────────────────────────────────────────
export const Avatar = ({ initials, color = Colors.teal, size = 40 }) => (
  <View
    style={[
      styles.avatar,
      {
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color + '22',
      },
    ]}
  >
    <Text style={[styles.avatarText, { color, fontSize: size * 0.35 }]}>{initials}</Text>
  </View>
);

// ─── LIVE BADGE ───────────────────────────────────────────────
export const LiveBadge = ({ label = 'Live', online = true }) => (
  <View
    style={[
      styles.liveBadge,
      online
        ? { backgroundColor: Colors.successSoft, borderColor: Colors.primaryMid }
        : { backgroundColor: Colors.amberSoft, borderColor: Colors.amberLight },
    ]}
  >
    <View
      style={[
        styles.liveDot,
        { backgroundColor: online ? Colors.success : Colors.amber },
      ]}
    />
    <Text style={[styles.liveText, { color: online ? Colors.success : Colors.warning }]}>
      {label}
    </Text>
  </View>
);

// ─── POINTS BANNER ────────────────────────────────────────────
export const PointsBanner = ({ points, onHistory }) => (
  <View style={styles.pointsBanner}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <View style={styles.coinBox}>
        <Text style={{ fontSize: 20 }}>🪙</Text>
      </View>
      <View>
        <Text style={styles.pointsValue}>{points.toLocaleString()} pts</Text>
        <Text style={styles.pointsLabel}>Green Points tersedia</Text>
      </View>
    </View>
    <TouchableOpacity onPress={onHistory}>
      <Text style={styles.pointsHistory}>Riwayat →</Text>
    </TouchableOpacity>
  </View>
);

const styles = StyleSheet.create({
  statCard: {
    flex: 1,
    backgroundColor: Colors.white,
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: 0.5,
    borderColor: Colors.border,
    ...Shadow.sm,
  },
  statValue: {
    fontSize: Typography.fontSizeXL,
    fontWeight: Typography.weightBold,
    color: Colors.textPrimary,
  },
  statLabel: {
    fontSize: Typography.fontSizeXS,
    color: Colors.textMuted,
    marginTop: 2,
  },
  statDelta: {
    fontSize: Typography.fontSizeXS,
    fontWeight: Typography.weightMedium,
    marginTop: 2,
  },

  insightBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
    backgroundColor: Colors.primarySoft,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    marginBottom: Spacing.lg,
  },
  insightIconBox: {
    width: 36,
    height: 36,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  insightIcon: {
    fontSize: 18,
    fontWeight: Typography.weightBold,
  },
  insightTitle: {
    fontSize: Typography.fontSizeSM,
    fontWeight: Typography.weightSemiBold,
    marginBottom: 3,
  },
  insightMsg: {
    fontSize: Typography.fontSizeSM,
    color: Colors.textSecondary,
    lineHeight: 18,
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
    marginTop: Spacing.sm,
  },
  sectionTitle: {
    fontSize: Typography.fontSizeSM,
    fontWeight: Typography.weightSemiBold,
    color: Colors.textMuted,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  sectionAction: {
    fontSize: Typography.fontSizeSM,
    color: Colors.primary,
    fontWeight: Typography.weightMedium,
  },

  pill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.full,
    marginTop: 4,
  },
  pillText: {
    fontSize: 10,
    fontWeight: Typography.weightSemiBold,
  },

  pickupCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.white,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    borderWidth: 0.5,
    borderColor: Colors.border,
    ...Shadow.sm,
  },
  pickupIconBox: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickupTitle: {
    fontSize: Typography.fontSizeMD,
    fontWeight: Typography.weightSemiBold,
    color: Colors.textPrimary,
  },
  pickupSub: {
    fontSize: Typography.fontSizeXS,
    color: Colors.textMuted,
    marginTop: 1,
  },
  pickupPoints: {
    fontSize: Typography.fontSizeSM,
    fontWeight: Typography.weightSemiBold,
    color: Colors.primary,
  },
  pickupTime: {
    fontSize: Typography.fontSizeXS,
    color: Colors.textMuted,
    marginTop: 2,
  },
  pickupWeight: {
    fontSize: Typography.fontSizeXS,
    color: Colors.textMuted,
  },

  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontWeight: Typography.weightBold,
  },

  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
    borderWidth: 0.5,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  liveText: {
    fontSize: 10,
    fontWeight: Typography.weightSemiBold,
  },

  pointsBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
    borderWidth: 0.5,
    borderColor: Colors.border,
  },
  coinBox: {
    width: 40,
    height: 40,
    backgroundColor: Colors.amberSoft,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 0.5,
    borderColor: Colors.amberLight,
  },
  pointsValue: {
    fontSize: Typography.fontSizeXL,
    fontWeight: Typography.weightBold,
    color: Colors.textPrimary,
  },
  pointsLabel: {
    fontSize: Typography.fontSizeXS,
    color: Colors.textMuted,
    marginTop: 1,
  },
  pointsHistory: {
    fontSize: Typography.fontSizeSM,
    color: Colors.primary,
    fontWeight: Typography.weightSemiBold,
  },
});
