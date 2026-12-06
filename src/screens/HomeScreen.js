import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  Animated,
  Dimensions,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  AIInsightBanner,
  LiveBadge,
  PickupCard,
  SectionHeader,
  StatCard,
} from '../components/UIComponents';
import { useAuth } from '../context/AuthContext';
import { useWasteWise } from '../context/WasteWiseContext';
import { Colors, Radius, Shadow, Spacing, Typography } from '../theme/colors';
import { confirmAction } from '../utils/feedback';

const { width } = Dimensions.get('window');

const XPBar = ({ xp, xpMax, nextLevelLabel }) => {
  const [animVal] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const ratio = xpMax > 0 ? Math.min(1, xp / xpMax) : 0;
    Animated.timing(animVal, {
      toValue: ratio,
      duration: 900,
      useNativeDriver: false,
    }).start();
  }, [xp, xpMax, animVal]);

  const barWidth = animVal.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <View>
      <View style={xpStyles.row}>
        <Text style={xpStyles.label}>{xp.toLocaleString()} / {xpMax.toLocaleString()} XP</Text>
        {nextLevelLabel ? <Text style={xpStyles.label}>Menuju {nextLevelLabel}</Text> : null}
      </View>
      <View style={xpStyles.track}>
        <Animated.View style={[xpStyles.fill, { width: barWidth }]} />
      </View>
    </View>
  );
};

const xpStyles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 },
  label: { fontSize: 11, color: 'rgba(255,255,255,0.8)' },
  track: { height: 6, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 3, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: '#A8E6CF', borderRadius: 3 },
});

export default function HomeScreen() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const { dashboard, syncing, realtimeConnected, syncError, refreshAll } = useWasteWise();

  const [fadeAnim] = useState(() => new Animated.Value(0));
  const [slideAnim] = useState(() => new Animated.Value(20));

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 500, useNativeDriver: true }),
    ]).start();
  }, [fadeAnim, slideAnim]);

  const activeUser = dashboard?.user || user;
  const displayUser = activeUser
    ? {
        name: activeUser.name,
        level: activeUser.level || 1,
        levelName: activeUser.level_name || 'Eco Starter',
        nextLevel: activeUser.next_level || 'Eco Mover',
        xp: activeUser.xp || 0,
        xpMax: activeUser.xp_max || 500,
        greenPoints: activeUser.green_points || 0,
        kelurahan: activeUser.kelurahan || 'Komunitas WasteWise',
        rt: activeUser.rt || '',
      }
    : {
        name: 'Pengguna',
        level: 1,
        levelName: 'Eco Starter',
        nextLevel: 'Eco Mover',
        xp: 0,
        xpMax: 500,
        greenPoints: 0,
        kelurahan: 'WasteWise',
        rt: '',
      };

  const weeklyStats = dashboard?.weekly_stats || {
    waste_kg: 0,
    waste_change_pct: 0,
    co2_saved: 0,
    points_today: 0,
  };
  const pickups = dashboard?.pickups || [];
  const recentScans = dashboard?.recent_scans || [];

  const handleLogout = () => {
    confirmAction('Keluar Akun', 'Yakin ingin keluar dari WasteWise?', logout, 'Keluar');
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.primary} />

      <LinearGradient colors={Colors.gradientHero} style={styles.hero}>
        <View style={styles.heroTop}>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <Text style={styles.heroGreeting}>
                {displayUser.kelurahan}{displayUser.rt ? ` · ${displayUser.rt}` : ''}
              </Text>
              <LiveBadge label={realtimeConnected ? 'Live DB' : 'Sync'} online={realtimeConnected} />
            </View>
            <Text style={styles.heroName}>Halo, {displayUser.name} 👋</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={styles.levelBadge}>
              <Text style={styles.levelNum}>Lv.{displayUser.level}</Text>
              <Text style={styles.levelLabel}>{displayUser.levelName.toUpperCase()}</Text>
            </View>
            <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout} activeOpacity={0.7}>
              <Text style={{ fontSize: 16 }}>🚪</Text>
            </TouchableOpacity>
          </View>
        </View>

        <XPBar xp={displayUser.xp} xpMax={displayUser.xpMax} nextLevelLabel={displayUser.nextLevel} />

        <View style={styles.statsRow}>
          <StatCard
            value={`${weeklyStats.waste_kg} kg`}
            label="Minggu ini"
            delta={`${Math.abs(weeklyStats.waste_change_pct)}% vs lalu`}
            deltaPositive={weeklyStats.waste_change_pct >= 0}
          />
          <StatCard
            value={displayUser.greenPoints.toLocaleString()}
            label="Green Points"
            delta={`+${weeklyStats.points_today} hari ini`}
            deltaPositive
          />
          <StatCard
            value={`${weeklyStats.co2_saved} kg`}
            label="CO₂ dihemat"
            delta="kumulatif"
            deltaPositive
          />
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.body}
        contentContainerStyle={styles.bodyContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={syncing} onRefresh={() => refreshAll()} colors={[Colors.primary]} />
        }
      >
        <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
          {syncError ? (
            <View style={styles.syncErrorBox}>
              <Text style={styles.syncErrorText}>{syncError}</Text>
            </View>
          ) : null}

          <View style={styles.section}>
            <AIInsightBanner
              title={dashboard?.insight?.title || 'Ringkasan Pintar Hari Ini'}
              message={
                dashboard?.insight?.message ||
                'Lakukan scan sampah pertamamu untuk memperbarui poin, analitik, dan peringkat RT secara real-time!'
              }
              icon="✦"
            />
          </View>

          <View style={styles.section}>
            <SectionHeader title="Aksi Cepat" />
            <View style={styles.quickGrid}>
              {[
                { icon: '📸', label: 'Scan\nSampah', color: Colors.primarySoft, textColor: Colors.primary, route: '/(tabs)/scan' },
                { icon: '🗺️', label: 'Lihat\nPeta', color: Colors.tealSoft, textColor: Colors.teal, route: '/(tabs)/map' },
                { icon: '🏆', label: 'Forum &\nRanking', color: Colors.amberSoft, textColor: Colors.amber, route: '/(tabs)/community' },
                { icon: '🎁', label: 'Tukar\nReward', color: Colors.purpleSoft, textColor: Colors.purple, route: '/(tabs)/reward' },
              ].map((q, i) => (
                <TouchableOpacity
                  key={i}
                  style={[styles.quickItem, { backgroundColor: q.color }]}
                  activeOpacity={0.8}
                  onPress={() => router.push(q.route)}
                >
                  <Text style={{ fontSize: 24 }}>{q.icon}</Text>
                  <Text style={[styles.quickLabel, { color: q.textColor }]}>{q.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.section}>
            <SectionHeader
              title="Aktivitas Scan Terbaru"
              action="Scan baru →"
              onAction={() => router.push('/(tabs)/scan')}
            />
            {recentScans.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyText}>Belum ada riwayat scan. Mulai scan di tab Scan!</Text>
              </View>
            ) : (
              recentScans.map((scan) => (
                <View key={scan.id} style={styles.scanRow}>
                  <View style={[styles.scanIconBox, { backgroundColor: scan.color_soft }]}>
                    <Text style={{ fontSize: 20 }}>{scan.emoji}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.scanTitle}>{scan.item_name}</Text>
                    <Text style={styles.scanSub}>
                      {scan.category_title} · {scan.weight_kg} kg · {scan.time_label}
                    </Text>
                  </View>
                  <Text style={styles.scanPts}>+{scan.points_earned} pts</Text>
                </View>
              ))
            )}
          </View>

          <View style={styles.section}>
            <SectionHeader
              title="Jadwal Pengambilan"
              action="Peta →"
              onAction={() => router.push('/(tabs)/map')}
            />
            {pickups.map((item) => (
              <PickupCard key={item.id} item={item} onPress={() => router.push('/(tabs)/map')} />
            ))}
          </View>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  hero: {
    paddingTop: 52,
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xl,
    gap: Spacing.lg,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  heroGreeting: {
    fontSize: Typography.fontSizeSM,
    color: 'rgba(255,255,255,0.8)',
  },
  heroName: {
    fontSize: Typography.fontSizeXL,
    fontWeight: Typography.weightBold,
    color: Colors.white,
  },
  levelBadge: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  levelNum: {
    fontSize: Typography.fontSizeXL,
    fontWeight: Typography.weightBlack,
    color: Colors.white,
  },
  levelLabel: {
    fontSize: 9,
    fontWeight: Typography.weightBold,
    color: 'rgba(255,255,255,0.75)',
    letterSpacing: 0.5,
  },
  logoutBtn: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: Radius.md,
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  statsRow: { flexDirection: 'row', gap: Spacing.sm },
  body: { flex: 1 },
  bodyContent: { paddingBottom: 100 },
  section: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.lg },

  syncErrorBox: {
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.md,
    padding: Spacing.md,
    backgroundColor: Colors.dangerSoft,
    borderRadius: Radius.md,
    borderWidth: 0.5,
    borderColor: Colors.coralLight,
  },
  syncErrorText: { fontSize: 12, color: Colors.danger },

  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  quickItem: {
    width: (width - Spacing.lg * 2 - Spacing.sm) / 2,
    padding: Spacing.lg,
    borderRadius: Radius.lg,
    alignItems: 'flex-start',
    gap: Spacing.sm,
    ...Shadow.sm,
  },
  quickLabel: {
    fontSize: Typography.fontSizeSM,
    fontWeight: Typography.weightSemiBold,
    lineHeight: 18,
  },

  emptyCard: {
    backgroundColor: Colors.white,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 0.5,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  emptyText: { fontSize: Typography.fontSizeSM, color: Colors.textMuted },
  scanRow: {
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
  scanIconBox: {
    width: 42,
    height: 42,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanTitle: { fontSize: Typography.fontSizeMD, fontWeight: Typography.weightSemiBold, color: Colors.textPrimary },
  scanSub: { fontSize: Typography.fontSizeXS, color: Colors.textMuted, marginTop: 2 },
  scanPts: { fontSize: Typography.fontSizeSM, fontWeight: Typography.weightBold, color: Colors.primary },
});
