import React, { useRef, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, Alert,
  StyleSheet, Animated, StatusBar, Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, Typography, Spacing, Radius, Shadow } from '../theme/colors';
import {
  StatCard, AIInsightBanner, SectionHeader, PickupCard,
} from '../components/UIComponents';
import { weeklyStats, pickupSchedule } from '../data/mockData';
import { useAuth } from '../context/AuthContext';

const { width } = Dimensions.get('window');

const XPBar = ({ xp, xpMax, nextLevelLabel }) => {
  const animVal = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(animVal, {
      toValue: xpMax > 0 ? xp / xpMax : 0,
      duration: 1200,
      useNativeDriver: false,
    }).start();
  }, [xp, xpMax]);
  const barWidth = animVal.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });
  return (
    <View>
      <View style={xpStyles.row}>
        <Text style={xpStyles.label}>{xp.toLocaleString()} / {xpMax.toLocaleString()} XP</Text>
        {nextLevelLabel ? <Text style={xpStyles.label}>{nextLevelLabel}</Text> : null}
      </View>
      <View style={xpStyles.track}>
        <Animated.View style={[xpStyles.fill, { width: barWidth }]} />
      </View>
    </View>
  );
};

const xpStyles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 },
  label: { fontSize: 11, color: 'rgba(255,255,255,0.75)' },
  track: { height: 6, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 3, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: '#A8E6CF', borderRadius: 3 },
});

const PartnerChip = ({ icon, label }) => (
  <TouchableOpacity style={styles.partnerChip} activeOpacity={0.8}>
    <Text style={{ fontSize: 14 }}>{icon}</Text>
    <Text style={styles.partnerLabel}>{label}</Text>
  </TouchableOpacity>
);

export default function HomeScreen({ navigation }) {
  const { user, logout } = useAuth();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  // Use real user data or fallback to defaults
  const displayUser = user ? {
    name: user.name,
    avatar: user.avatar,
    level: user.level,
    levelName: user.level_name,
    xp: user.xp,
    xpMax: user.xp_max,
    greenPoints: user.green_points,
    kelurahan: user.kelurahan || 'Komunitas',
    rt: user.rt || '',
    nextLevel: 'Level Berikutnya',
  } : { name: 'Pengguna', avatar: 'U', level: 1, levelName: 'Eco Starter', xp: 0, xpMax: 500, greenPoints: 0, kelurahan: '', rt: '', nextLevel: 'Eco Mover' };

  const handleLogout = () => {
    Alert.alert(
      'Keluar Akun',
      'Yakin ingin keluar dari WasteWise AI?',
      [
        { text: 'Batal', style: 'cancel' },
        { text: 'Keluar', style: 'destructive', onPress: logout },
      ]
    );
  };

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 600, useNativeDriver: true }),
    ]).start();
  }, []);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.primary} />

      {/* ── Hero Header ── */}
      <LinearGradient colors={Colors.gradientHero} style={styles.hero}>
        <View style={styles.heroTop}>
          <View style={{ flex: 1 }}>
            <Text style={styles.heroGreeting}>
              {displayUser.kelurahan ? displayUser.kelurahan : 'WasteWise AI'}
            </Text>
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
        <XPBar xp={displayUser.xp} xpMax={displayUser.xpMax} />

        {/* Stat row */}
        <View style={styles.statsRow}>
          <StatCard
            value={`${weeklyStats.wasteKg} kg`}
            label="Dipilah minggu ini"
            delta={`${weeklyStats.wasteChange}% vs lalu`}
          />
          <StatCard
            value={displayUser.greenPoints.toLocaleString()}
            label="Green Points"
            delta="120 hari ini"
          />
          <StatCard
            value={`${weeklyStats.co2Saved} kg`}
            label="CO₂ dihemat"
            delta="sejak awal"
          />
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.body}
        contentContainerStyle={styles.bodyContent}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>

          {/* AI Insight */}
          <View style={styles.section}>
            <AIInsightBanner
              title="AI Insight hari ini"
              message="Kelurahan Anda mencapai 89% target pemilahan! Tambah 0,3 kg organik lagi untuk bonus 50 poin komunitas. Jadwal pengambilan besok 07.00–09.00."
              icon="✦"
            />
          </View>

          {/* Pickup Schedule */}
          <View style={styles.section}>
            <SectionHeader title="Jadwal Pengambilan" action="Lihat semua" />
            {pickupSchedule.map(item => (
              <PickupCard key={item.id} item={item} onPress={() => {}} />
            ))}
          </View>

          {/* Partners */}
          <View style={styles.section}>
            <SectionHeader title="Mitra Terdekat" />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -Spacing.lg }}>
              <View style={styles.partnerRow}>
                <PartnerChip icon="🏦" label="Bank Sampah RT.05" />
                <PartnerChip icon="🏢" label="TPS 3R Sudirman" />
                <PartnerChip icon="🚛" label="Armada Digital A-07" />
                <PartnerChip icon="♻️" label="Daur Ulang Nusantara" />
                <PartnerChip icon="🌱" label="Compostech Hub" />
              </View>
            </ScrollView>
          </View>

          {/* Quick actions */}
          <View style={styles.section}>
            <SectionHeader title="Aksi Cepat" />
            <View style={styles.quickGrid}>
              {[
                { icon: '📸', label: 'Scan\nSampah', color: Colors.primarySoft, textColor: Colors.primary, tab: 'ScanAI' },
                { icon: '🗺️', label: 'Lihat\nPeta', color: Colors.tealSoft, textColor: Colors.teal, tab: 'Map' },
                { icon: '🏆', label: 'Komunitas', color: Colors.amberSoft, textColor: Colors.amber, tab: 'Community' },
                { icon: '🎁', label: 'Tukar\nPoin', color: Colors.purpleSoft, textColor: Colors.purple, tab: 'Reward' },
              ].map((q, i) => (
                <TouchableOpacity
                  key={i}
                  style={[styles.quickItem, { backgroundColor: q.color }]}
                  activeOpacity={0.8}
                  onPress={() => navigation.navigate(q.tab)}
                >
                  <Text style={{ fontSize: 24 }}>{q.icon}</Text>
                  <Text style={[styles.quickLabel, { color: q.textColor }]}>{q.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },

  // Hero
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
    color: 'rgba(255,255,255,0.7)',
  },
  heroName: {
    fontSize: Typography.fontSizeXL,
    fontWeight: Typography.weightBold,
    color: Colors.white,
    marginTop: 2,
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
    color: 'rgba(255,255,255,0.7)',
    letterSpacing: 0.5,
  },
  logoutBtn: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: Radius.md,
    width: 42, height: 42,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  statsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },

  // Body
  body: { flex: 1 },
  bodyContent: { paddingBottom: 100 },
  section: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
  },

  // Partners
  partnerRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
  },
  partnerChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: Colors.white,
    borderRadius: Radius.full,
    borderWidth: 0.5,
    borderColor: Colors.border,
    ...Shadow.sm,
  },
  partnerLabel: {
    fontSize: Typography.fontSizeXS,
    color: Colors.textSecondary,
    fontWeight: Typography.weightMedium,
  },

  // Quick Actions
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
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
});
