import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Animated,
  Platform,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppIcon } from '../components/AppIcon';
import { BrandLogo } from '../components/BrandLogo';
import {
  DataStateView,
  InsightBanner,
  LiveBadge,
  PickupCard,
  SectionHeader,
  StatCard,
} from '../components/UIComponents';
import { VisualMark } from '../components/VisualMark';
import { useAuth } from '../context/AuthContext';
import { useWasteWise } from '../context/WasteWiseContext';
import { Colors, FontFamily, Radius, Shadow, Spacing, Typography } from '../theme/colors';
import { confirmAction } from '../utils/feedback';
import { useReducedMotion } from '../utils/motion';

const webPointer = Platform.OS === 'web' ? { cursor: 'pointer' } : null;

const XPBar = ({ xp, xpMax, nextLevelLabel, reducedMotion }) => {
  const [trackW, setTrackW] = useState(0);
  const [animVal] = useState(() => new Animated.Value(xpMax > 0 ? Math.min(1, xp / xpMax) : 0));

  useEffect(() => {
    const ratio = xpMax > 0 ? Math.min(1, xp / xpMax) : 0;
    if (reducedMotion) {
      animVal.setValue(ratio);
      return;
    }
    Animated.timing(animVal, {
      toValue: ratio,
      duration: 420,
      useNativeDriver: true,
    }).start();
  }, [xp, xpMax, animVal, reducedMotion]);

  const shiftX = animVal.interpolate({
    inputRange: [0, 1],
    outputRange: [-(trackW || 300), 0],
  });

  return (
    <View>
      <View style={xpStyles.row}>
        <Text style={[xpStyles.label, xpStyles.tabular]}>
          {xp.toLocaleString()} / {xpMax.toLocaleString()} XP
        </Text>
        {nextLevelLabel ? <Text style={xpStyles.label}>Target: {nextLevelLabel}</Text> : null}
      </View>
      <View
        style={xpStyles.track}
        onLayout={(e) => {
          const w = e.nativeEvent.layout.width;
          if (w > 0 && w !== trackW) setTrackW(w);
        }}
      >
        <Animated.View
          style={[
            xpStyles.fill,
            {
              width: trackW || '100%',
              transform: trackW ? [{ translateX: shiftX }] : [],
            },
          ]}
        />
      </View>
    </View>
  );
};

const xpStyles = StyleSheet.create({
  tabular: { fontVariant: ['tabular-nums'] },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6, gap: 8 },
  label: { fontFamily: FontFamily.semiBold, fontSize: 12, color: Colors.textInverseMuted, includeFontPadding: false },
  track: { height: 7, backgroundColor: 'rgba(255,255,255,0.25)', borderRadius: 4, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: Colors.accentSoft, borderRadius: 4 },
});

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const { user, logout } = useAuth();
  const { categories, dashboard, syncing, realtimeConnected, syncError, refreshAll } = useWasteWise();

  const [fadeAnim] = useState(() => new Animated.Value(reducedMotion ? 1 : 0));

  useEffect(() => {
    if (reducedMotion) return;
    Animated.timing(fadeAnim, { toValue: 1, duration: 320, useNativeDriver: true }).start();
  }, [fadeAnim, reducedMotion]);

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
    confirmAction('Keluar Akun', 'Yakin ingin keluar dari akun WasteWise?', logout, 'Keluar');
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.primaryDark} />

      <LinearGradient
        colors={Colors.gradientHero}
        style={[styles.hero, { paddingTop: Math.max(24, insets.top + 16) }]}
      >
        <View style={styles.heroTop}>
          <View style={styles.heroIdentity}>
            <BrandLogo size={38} inverse />
            <View style={{ flex: 1 }}>
              <View style={styles.heroMetaRow}>
                <Text style={styles.heroGreeting}>
                  {displayUser.kelurahan}{displayUser.rt ? `, ${displayUser.rt}` : ''}
                </Text>
                <LiveBadge label={realtimeConnected ? 'Terhubung' : 'Sinkron'} online={realtimeConnected} />
              </View>
              <Text accessibilityRole="header" style={styles.heroName}>
                Halo, {displayUser.name}
              </Text>
            </View>
          </View>
          <View style={styles.heroActions}>
            <View style={styles.levelBadge}>
              <Text style={[styles.levelNum, styles.tabular]}>Lv.{displayUser.level}</Text>
              <Text style={styles.levelLabel}>{displayUser.levelName}</Text>
            </View>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Keluar akun"
              style={[styles.logoutBtn, webPointer]}
              onPress={handleLogout}
              activeOpacity={0.75}
            >
              <AppIcon name="logout" size={14} color={Colors.white} />
              <Text style={styles.logoutText}>Keluar</Text>
            </TouchableOpacity>
          </View>
        </View>

        <XPBar
          xp={displayUser.xp}
          xpMax={displayUser.xpMax}
          nextLevelLabel={displayUser.nextLevel}
          reducedMotion={reducedMotion}
        />

        <View style={styles.statsRow}>
          <StatCard
            value={`${weeklyStats.waste_kg} kg`}
            label="Minggu ini"
            delta={`${weeklyStats.waste_change_pct >= 0 ? 'Naik' : 'Turun'} ${Math.abs(weeklyStats.waste_change_pct)}%`}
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
            label="Estimasi CO₂"
            delta="Kumulatif"
            deltaPositive
          />
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.body}
        contentContainerStyle={[styles.bodyContent, { paddingBottom: Math.max(96, insets.bottom + 84) }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={syncing} onRefresh={() => refreshAll()} colors={[Colors.primary]} />
        }
      >
        <Animated.View style={{ opacity: fadeAnim }}>
          <View style={styles.section}>
            <TouchableOpacity
              accessibilityRole="button"
              style={[styles.primaryScanCta, webPointer]}
              onPress={() => router.push('/(tabs)/scan')}
              activeOpacity={0.85}
            >
              <View style={styles.ctaIconWrap}>
                <AppIcon name="scan" size={20} color={Colors.white} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.ctaTitle}>Catat dan Scan Sampah Baru</Text>
                <Text style={styles.ctaSub}>Pindai barcode, ambil foto, atau input berat setoran</Text>
              </View>
            </TouchableOpacity>

            <View style={styles.secondaryNavRow}>
              {[
                { icon: 'map', label: 'Peta Lokasi', route: '/(tabs)/map' },
                { icon: 'community', label: 'Komunitas', route: '/(tabs)/community' },
                { icon: 'voucher', label: 'Voucher', route: '/(tabs)/reward' },
              ].map((item) => (
                <TouchableOpacity
                  key={item.route}
                  accessibilityRole="button"
                  style={[styles.secondaryChip, webPointer]}
                  onPress={() => router.push(item.route)}
                  activeOpacity={0.8}
                >
                  <AppIcon name={item.icon} size={19} color={Colors.primary} />
                  <Text style={styles.secondaryLabel} numberOfLines={1}>{item.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {syncError ? (
            <View style={styles.section}>
              <DataStateView
                kind="error"
                title="Gagal memuat pembaruan dari server"
                message={syncError}
                actionLabel="Coba Lagi"
                onAction={() => refreshAll()}
              />
            </View>
          ) : null}

          {!dashboard && syncing ? (
            <View style={styles.section}>
              <DataStateView
                kind="loading"
                title="Memuat ringkasan wilayah"
                message="Mengambil data setoran mingguan dan jadwal pengambilan..."
              />
            </View>
          ) : null}

          {dashboard ? (
            <>
              <View style={styles.section}>
                <InsightBanner
                  title={dashboard.insight?.title || 'Ringkasan Wilayah Minggu Ini'}
                  message={dashboard.insight?.message || 'Catat setoran untuk memperbarui progres wilayah.'}
                  tone="primary"
                />
              </View>

              {categories.length > 0 ? (
                <View style={styles.section}>
                  <SectionHeader
                    title="Kategori Sampah"
                    action="Scan"
                    onAction={() => router.push('/(tabs)/scan')}
                  />
                  <View style={styles.ledgerBox}>
                    {categories.map((cat, idx) => (
                      <TouchableOpacity
                        key={cat.id}
                        accessibilityRole="button"
                        accessibilityLabel={`${cat.title}, ${cat.points_per_kg} poin per kilogram`}
                        style={[
                          styles.scanRow,
                          idx < categories.length - 1 && styles.scanRowBorder,
                          webPointer,
                        ]}
                        onPress={() => router.push('/(tabs)/scan')}
                        activeOpacity={0.8}
                      >
                        <VisualMark
                          icon={cat.slug}
                          code={cat.emoji}
                          title={cat.title}
                          size={44}
                        />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.scanTitle}>{cat.title}</Text>
                          <Text style={styles.scanSub} numberOfLines={1}>
                            {cat.subtitle}
                          </Text>
                        </View>
                        <Text style={[styles.catRatePts, styles.tabular]}>
                          {cat.points_per_kg} pts/kg
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              ) : null}

              <View style={styles.section}>
                <SectionHeader
                  title="Aktivitas Scan Terbaru"
                  action="Catat baru"
                  onAction={() => router.push('/(tabs)/scan')}
                />
                {recentScans.length === 0 ? (
                  <DataStateView
                    kind="empty"
                    title="Belum ada catatan scan"
                    message="Mulai pindai atau input setoran sampah untuk mengumpulkan Green Points pertamamu."
                    actionLabel="Buka Scan"
                    onAction={() => router.push('/(tabs)/scan')}
                  />
                ) : (
                  <View style={styles.ledgerBox}>
                    {recentScans.map((scan, idx) => (
                      <View
                        key={scan.id}
                        style={[
                          styles.scanRow,
                          idx < recentScans.length - 1 && styles.scanRowBorder,
                        ]}
                      >
                        <VisualMark
                          title={scan.category_title || scan.item_name}
                          size={40}
                        />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.scanTitle}>{scan.item_name}</Text>
                          <Text style={styles.scanSub}>
                            {scan.category_title} | {scan.weight_kg} kg, {scan.time_label}
                          </Text>
                        </View>
                        <Text style={[styles.scanPts, styles.tabular]}>+{scan.points_earned} pts</Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>

              <View style={styles.section}>
                <SectionHeader
                  title="Jadwal Pengambilan"
                  action="Buka Peta"
                  onAction={() => router.push('/(tabs)/map')}
                />
                {pickups.length === 0 ? (
                  <DataStateView
                    kind="empty"
                    title="Belum ada jadwal pengambilan"
                    message="Jadwal armada wilayah akan tampil di sini begitu tersedia."
                  />
                ) : (
                  pickups.map((item) => (
                    <PickupCard
                      key={item.id}
                      item={item}
                      onPress={() => router.push('/(tabs)/map')}
                    />
                  ))
                )}
              </View>
            </>
          ) : null}
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  tabular: { fontVariant: ['tabular-nums'] },
  hero: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xl,
    gap: Spacing.md,
    ...Shadow.md,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  heroIdentity: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  heroMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 4,
  },
  heroGreeting: {
    fontFamily: FontFamily.medium,
    fontSize: Typography.fontSizeSM,
    color: Colors.textInverseMuted,
    includeFontPadding: false,
  },
  heroName: {
    fontFamily: FontFamily.extraBold,
    fontSize: Typography.fontSize2XL,
    color: Colors.white,
    includeFontPadding: false,
  },
  heroActions: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
    gap: 8,
  },
  levelBadge: {
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: Radius.md,
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.32)',
    minHeight: 44,
    flexShrink: 0,
    justifyContent: 'center',
  },
  levelNum: {
    fontFamily: FontFamily.extraBold,
    fontSize: Typography.fontSizeMD,
    color: Colors.white,
    includeFontPadding: false,
  },
  levelLabel: {
    fontFamily: FontFamily.bold,
    fontSize: 10,
    color: Colors.textInverseMuted,
    includeFontPadding: false,
  },
  logoutBtn: {
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: Radius.md,
    minHeight: 44,
    minWidth: 72,
    paddingHorizontal: 12,
    flexDirection: 'row',
    flexShrink: 0,
    gap: 6,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.32)',
  },
  logoutText: {
    fontFamily: FontFamily.bold,
    color: Colors.white,
    fontSize: 12,
    includeFontPadding: false,
  },
  statsRow: { flexDirection: 'row', gap: Spacing.sm },

  body: { flex: 1 },
  bodyContent: { paddingTop: Spacing.sm },
  section: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.md },

  primaryScanCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.primary,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    minHeight: 68,
    marginBottom: Spacing.sm,
    ...Shadow.md,
  },
  ctaIconWrap: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    backgroundColor: Colors.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaTitle: {
    fontFamily: FontFamily.bold,
    fontSize: Typography.fontSizeLG,
    color: Colors.white,
    includeFontPadding: false,
  },
  ctaSub: {
    fontFamily: FontFamily.regular,
    fontSize: Typography.fontSizeXS,
    color: Colors.textInverseMuted,
    marginTop: 3,
    includeFontPadding: false,
  },

  secondaryNavRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  secondaryChip: {
    flex: 1,
    minHeight: 64,
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.borderControl,
    paddingVertical: 10,
    paddingHorizontal: 6,
  },
  secondaryLabel: {
    fontFamily: FontFamily.bold,
    fontSize: Typography.fontSizeXS,
    color: Colors.textPrimary,
    textAlign: 'center',
    includeFontPadding: false,
  },

  ledgerBox: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  scanRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
    minHeight: 64,
  },
  scanRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  scanTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: Typography.fontSizeMD,
    color: Colors.textPrimary,
    includeFontPadding: false,
  },
  scanSub: {
    fontFamily: FontFamily.regular,
    fontSize: Typography.fontSizeXS,
    color: Colors.textMuted,
    marginTop: 3,
    includeFontPadding: false,
  },
  scanPts: {
    fontFamily: FontFamily.bold,
    fontSize: Typography.fontSizeSM,
    color: Colors.accent,
    flexShrink: 0,
    includeFontPadding: false,
  },
  catRatePts: {
    fontFamily: FontFamily.bold,
    fontSize: Typography.fontSizeXS,
    color: Colors.primary,
    flexShrink: 0,
    minWidth: 70,
    textAlign: 'right',
    includeFontPadding: false,
  },
});
