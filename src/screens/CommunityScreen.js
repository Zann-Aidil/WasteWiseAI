import React, { useState, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  ScrollView, Animated, Dimensions, StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, Typography, Spacing, Radius, Shadow } from '../theme/colors';
import { Avatar, SectionHeader, LiveBadge } from '../components/UIComponents';
import { communityPosts } from '../data/mockData';

const { width } = Dimensions.get('window');

const ProgressBar = ({ value, max, color }) => {
  const pct = Math.min((value / max) * 100, 100);
  return (
    <View style={pb.track}>
      <View style={[pb.fill, { width: `${pct}%`, backgroundColor: color }]} />
    </View>
  );
};
const pb = StyleSheet.create({
  track: { height: 8, backgroundColor: Colors.border, borderRadius: 4, overflow: 'hidden', flex: 1 },
  fill: { height: '100%', borderRadius: 4 },
});

const PostCard = ({ post }) => {
  const [liked, setLiked] = useState(false);
  const [likes, setLikes] = useState(post.likes);
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handleLike = () => {
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 1.3, duration: 100, useNativeDriver: true }),
      Animated.timing(scaleAnim, { toValue: 1, duration: 100, useNativeDriver: true }),
    ]).start();
    setLiked(!liked);
    setLikes(liked ? likes - 1 : likes + 1);
  };

  return (
    <View style={styles.postCard}>
      <View style={styles.postHeader}>
        <Avatar initials={post.initials} color={post.avatarColor} size={40} />
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={styles.postAuthor}>{post.author}</Text>
            {post.trending && (
              <View style={styles.trendBadge}>
                <Text style={styles.trendText}>🔥 Populer</Text>
              </View>
            )}
          </View>
          <Text style={styles.postMeta}>{post.role} · {post.time}</Text>
        </View>
      </View>
      <Text style={styles.postContent}>{post.content}</Text>
      <View style={styles.postFooter}>
        <TouchableOpacity style={styles.reactBtn} onPress={handleLike} activeOpacity={0.8}>
          <Animated.Text style={[styles.reactIcon, { transform: [{ scale: scaleAnim }] }]}>
            {liked ? '❤️' : '🤍'}
          </Animated.Text>
          <Text style={[styles.reactCount, liked && { color: Colors.coral }]}>{likes}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.reactBtn} activeOpacity={0.8}>
          <Text style={styles.reactIcon}>💬</Text>
          <Text style={styles.reactCount}>{post.comments}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.reactBtn} activeOpacity={0.8}>
          <Text style={styles.reactIcon}>↗️</Text>
          <Text style={styles.reactCount}>Bagikan</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const ChallengeCard = () => (
  <LinearGradient colors={['#1B5E20', '#2E7D32']} style={styles.challengeCard}>
    <View style={styles.challengeTop}>
      <View>
        <Text style={styles.challengeLabel}>Kompetisi Juni 2045</Text>
        <Text style={styles.challengeTitle}>RT.05 vs RT.06</Text>
        <Text style={styles.challengeSub}>Siapa yang lebih hijau? 🌱</Text>
      </View>
      <View style={styles.trophyBox}>
        <Text style={{ fontSize: 40 }}>🏆</Text>
        <Text style={styles.countdownText}>3 hari lagi</Text>
      </View>
    </View>
    <View style={styles.challengeScores}>
      {[
        { name: 'RT.05 (Anda)', kg: 87.3, max: 100, isYou: true },
        { name: 'RT.06', kg: 74.1, max: 100, isYou: false },
      ].map((team, i) => (
        <View key={i} style={{ marginBottom: 8 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
            <Text style={[styles.teamName, team.isYou && { color: '#A8E6CF' }]}>{team.name}</Text>
            <Text style={styles.teamKg}>{team.kg} kg</Text>
          </View>
          <ProgressBar
            value={team.kg} max={team.max}
            color={team.isYou ? '#A8E6CF' : 'rgba(255,255,255,0.3)'}
          />
        </View>
      ))}
    </View>
    <View style={styles.challengeFooter}>
      <Text style={styles.challengeFooterText}>Target: 100 kg · Hadiah: 500 poin + Sertifikat</Text>
    </View>
  </LinearGradient>
);

const LeaderboardRow = ({ rank, name, initials, color, pts, isYou }) => (
  <View style={[styles.lbRow, isYou && styles.lbRowYou]}>
    <Text style={styles.lbRank}>
      {rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `#${rank}`}
    </Text>
    <Avatar initials={initials} color={color} size={34} />
    <Text style={[styles.lbName, isYou && { color: Colors.primary, fontWeight: Typography.weightBold }]}>
      {name}{isYou ? ' (Kamu)' : ''}
    </Text>
    <Text style={styles.lbPts}>{pts.toLocaleString()} pts</Text>
  </View>
);

export default function CommunityScreen() {
  const [tab, setTab] = useState('feed');

  const TABS = [
    { key: 'feed', label: '📰 Forum' },
    { key: 'challenge', label: '🏆 Kompetisi' },
    { key: 'leaderboard', label: '📊 Ranking' },
  ];

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Komunitas</Text>
          <Text style={styles.headerSub}>RT.05 · 124 anggota aktif</Text>
        </View>
        <LiveBadge label="Online" />
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        {TABS.map(t => (
          <TouchableOpacity
            key={t.key}
            style={[styles.tab, tab === t.key && styles.tabActive]}
            onPress={() => setTab(t.key)}
            activeOpacity={0.8}
          >
            <Text style={[styles.tabText, tab === t.key && styles.tabTextActive]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>

        {/* FEED */}
        {tab === 'feed' && (
          <>
            {/* Compose prompt */}
            <TouchableOpacity style={styles.composeBox} activeOpacity={0.85}>
              <Avatar initials="BS" color={Colors.teal} size={36} />
              <View style={styles.composePlaceholder}>
                <Text style={styles.composePlaceholderText}>Bagikan info atau tips pengelolaan sampah...</Text>
              </View>
              <View style={[styles.composeBtn, { backgroundColor: Colors.primary }]}>
                <Text style={styles.composeBtnText}>Post</Text>
              </View>
            </TouchableOpacity>

            {communityPosts.map(post => <PostCard key={post.id} post={post} />)}
          </>
        )}

        {/* CHALLENGE */}
        {tab === 'challenge' && (
          <>
            <ChallengeCard />
            <SectionHeader title="Tantangan Aktif" />
            {[
              { emoji: '🌿', title: 'Zero Organic Waste Week', desc: 'Kirim semua sisa makanan ke bank sampah selama 7 hari', pts: 200, progress: 5, total: 7, color: Colors.primary },
              { emoji: '♻️', title: 'Plastic Fighter', desc: 'Pilah dan setor minimal 2 kg plastik bulan ini', pts: 150, progress: 1.2, total: 2, color: Colors.blue },
              { emoji: '⚡', title: 'E-Waste Hero', desc: 'Drop 3 item elektronik ke mitra KLHK', pts: 450, progress: 1, total: 3, color: Colors.purple },
            ].map((c, i) => (
              <View key={i} style={styles.challengeItemCard}>
                <View style={styles.challengeItemLeft}>
                  <View style={[styles.challengeItemIcon, { backgroundColor: c.color + '18' }]}>
                    <Text style={{ fontSize: 22 }}>{c.emoji}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.challengeItemTitle}>{c.title}</Text>
                    <Text style={styles.challengeItemDesc}>{c.desc}</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 }}>
                      <ProgressBar value={c.progress} max={c.total} color={c.color} />
                      <Text style={styles.challengeItemProg}>{c.progress}/{c.total}</Text>
                    </View>
                  </View>
                </View>
                <View style={[styles.challengeItemPts, { backgroundColor: c.color + '18' }]}>
                  <Text style={[styles.challengeItemPtsText, { color: c.color }]}>+{c.pts}</Text>
                  <Text style={[styles.challengeItemPtsLabel, { color: c.color }]}>pts</Text>
                </View>
              </View>
            ))}
          </>
        )}

        {/* LEADERBOARD */}
        {tab === 'leaderboard' && (
          <>
            <View style={styles.lbHeader}>
              <Text style={styles.lbTitle}>Top Eco Heroes</Text>
              <Text style={styles.lbSub}>Kelurahan Medan Baru · Juni 2045</Text>
            </View>
            {[
              { rank: 1, name: 'Rina Wulandari', initials: 'RW', color: '#F59E0B', pts: 4820 },
              { rank: 2, name: 'Ahmad Fauzi', initials: 'AF', color: '#7C3AED', pts: 4105 },
              { rank: 3, name: 'Dewi Lestari', initials: 'DL', color: '#00897B', pts: 3890 },
              { rank: 4, name: 'Budi Santoso', initials: 'BS', color: '#00897B', pts: 1850, isYou: true },
              { rank: 5, name: 'Hendra Gunawan', initials: 'HG', color: '#EF4444', pts: 1620 },
              { rank: 6, name: 'Siti Nurhayati', initials: 'SN', color: '#2563EB', pts: 1490 },
            ].map(row => <LeaderboardRow key={row.rank} {...row} />)}

            <View style={styles.lbFooterNote}>
              <Text style={styles.lbFooterText}>💡 Kamu di posisi #4 dari 124 warga. Tambah 2.255 poin lagi untuk meraih #3!</Text>
            </View>
          </>
        )}

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg, paddingTop: 52, paddingBottom: Spacing.md,
    backgroundColor: Colors.background,
  },
  headerTitle: { fontSize: Typography.fontSizeXL, fontWeight: Typography.weightBold, color: Colors.textPrimary },
  headerSub: { fontSize: Typography.fontSizeSM, color: Colors.textMuted, marginTop: 2 },

  tabs: {
    flexDirection: 'row', paddingHorizontal: Spacing.lg, gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  tab: {
    flex: 1, paddingVertical: 8, borderRadius: Radius.md,
    backgroundColor: Colors.surfaceAlt, alignItems: 'center',
    borderWidth: 0.5, borderColor: Colors.border,
  },
  tabActive: { backgroundColor: Colors.primarySoft, borderColor: Colors.primaryMid },
  tabText: { fontSize: Typography.fontSizeXS, color: Colors.textMuted, fontWeight: Typography.weightMedium },
  tabTextActive: { color: Colors.primary, fontWeight: Typography.weightBold },

  content: { padding: Spacing.lg, paddingBottom: 100 },

  composeBox: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
    backgroundColor: Colors.white, borderRadius: Radius.lg, padding: Spacing.md,
    marginBottom: Spacing.md, borderWidth: 0.5, borderColor: Colors.border, ...Shadow.sm,
  },
  composePlaceholder: {
    flex: 1, paddingVertical: 6, paddingHorizontal: Spacing.sm,
    backgroundColor: Colors.surfaceAlt, borderRadius: Radius.md,
  },
  composePlaceholderText: { fontSize: Typography.fontSizeSM, color: Colors.textMuted },
  composeBtn: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: Radius.md },
  composeBtnText: { fontSize: Typography.fontSizeSM, color: Colors.white, fontWeight: Typography.weightSemiBold },

  postCard: {
    backgroundColor: Colors.white, borderRadius: Radius.xl,
    padding: Spacing.lg, marginBottom: Spacing.md,
    borderWidth: 0.5, borderColor: Colors.border, ...Shadow.sm,
  },
  postHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginBottom: Spacing.md },
  postAuthor: { fontSize: Typography.fontSizeMD, fontWeight: Typography.weightSemiBold, color: Colors.textPrimary },
  postMeta: { fontSize: Typography.fontSizeXS, color: Colors.textMuted, marginTop: 2 },
  trendBadge: {
    backgroundColor: Colors.amberSoft, paddingHorizontal: 6, paddingVertical: 2,
    borderRadius: Radius.full, borderWidth: 0.5, borderColor: Colors.amberLight,
  },
  trendText: { fontSize: 10, color: Colors.amber, fontWeight: Typography.weightSemiBold },
  postContent: {
    fontSize: Typography.fontSizeSM, color: Colors.textSecondary,
    lineHeight: 20, marginBottom: Spacing.md,
  },
  postFooter: { flexDirection: 'row', gap: Spacing.sm },
  reactBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: Radius.md, borderWidth: 0.5, borderColor: Colors.border,
    backgroundColor: Colors.surfaceAlt,
  },
  reactIcon: { fontSize: 13 },
  reactCount: { fontSize: Typography.fontSizeXS, color: Colors.textMuted, fontWeight: Typography.weightMedium },

  challengeCard: {
    borderRadius: Radius.xl, padding: Spacing.lg, marginBottom: Spacing.lg,
    ...Shadow.lg,
  },
  challengeTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: Spacing.lg },
  challengeLabel: { fontSize: Typography.fontSizeXS, color: 'rgba(255,255,255,0.6)', fontWeight: Typography.weightMedium },
  challengeTitle: { fontSize: Typography.fontSizeXL, fontWeight: Typography.weightBlack, color: Colors.white, marginTop: 2 },
  challengeSub: { fontSize: Typography.fontSizeSM, color: 'rgba(255,255,255,0.7)', marginTop: 2 },
  trophyBox: { alignItems: 'center' },
  countdownText: { fontSize: Typography.fontSizeXS, color: 'rgba(255,255,255,0.7)', marginTop: 2 },
  challengeScores: { marginBottom: Spacing.md },
  teamName: { fontSize: Typography.fontSizeSM, color: 'rgba(255,255,255,0.8)', fontWeight: Typography.weightMedium },
  teamKg: { fontSize: Typography.fontSizeSM, color: Colors.white, fontWeight: Typography.weightBold },
  challengeFooter: {
    paddingTop: Spacing.sm, borderTopWidth: 0.5, borderTopColor: 'rgba(255,255,255,0.15)',
  },
  challengeFooterText: { fontSize: Typography.fontSizeXS, color: 'rgba(255,255,255,0.6)' },

  challengeItemCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.white, borderRadius: Radius.lg,
    padding: Spacing.md, marginBottom: Spacing.sm,
    borderWidth: 0.5, borderColor: Colors.border, ...Shadow.sm,
  },
  challengeItemLeft: { flex: 1, flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.md },
  challengeItemIcon: { width: 44, height: 44, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center' },
  challengeItemTitle: { fontSize: Typography.fontSizeSM, fontWeight: Typography.weightSemiBold, color: Colors.textPrimary },
  challengeItemDesc: { fontSize: Typography.fontSizeXS, color: Colors.textMuted, marginTop: 2, lineHeight: 16 },
  challengeItemProg: { fontSize: Typography.fontSizeXS, color: Colors.textMuted, width: 30 },
  challengeItemPts: { alignItems: 'center', padding: 8, borderRadius: Radius.md, marginLeft: Spacing.sm },
  challengeItemPtsText: { fontSize: Typography.fontSizeMD, fontWeight: Typography.weightBlack },
  challengeItemPtsLabel: { fontSize: 9, fontWeight: Typography.weightMedium },

  lbHeader: { marginBottom: Spacing.md },
  lbTitle: { fontSize: Typography.fontSizeXL, fontWeight: Typography.weightBold, color: Colors.textPrimary },
  lbSub: { fontSize: Typography.fontSizeSM, color: Colors.textMuted, marginTop: 2 },
  lbRow: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.md,
    backgroundColor: Colors.white, borderRadius: Radius.lg,
    padding: Spacing.md, marginBottom: Spacing.sm,
    borderWidth: 0.5, borderColor: Colors.border,
  },
  lbRowYou: { backgroundColor: Colors.primarySoft, borderColor: Colors.primaryMid },
  lbRank: { fontSize: Typography.fontSizeLG, width: 30, textAlign: 'center' },
  lbName: { flex: 1, fontSize: Typography.fontSizeSM, color: Colors.textPrimary, fontWeight: Typography.weightMedium },
  lbPts: { fontSize: Typography.fontSizeSM, fontWeight: Typography.weightBold, color: Colors.primary },
  lbFooterNote: {
    backgroundColor: Colors.amberSoft, borderRadius: Radius.lg,
    padding: Spacing.md, marginTop: Spacing.sm,
    borderWidth: 0.5, borderColor: Colors.amberLight,
  },
  lbFooterText: { fontSize: Typography.fontSizeSM, color: Colors.amber, fontWeight: Typography.weightMedium, lineHeight: 18 },
});
