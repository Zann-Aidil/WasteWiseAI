import React, { useState } from 'react';
import {
  Animated,
  Modal,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Avatar, LiveBadge, SectionHeader } from '../components/UIComponents';
import { useAuth } from '../context/AuthContext';
import { useWasteWise } from '../context/WasteWiseContext';
import { Colors, Radius, Shadow, Spacing, Typography } from '../theme/colors';
import { showNotice } from '../utils/feedback';

const POST_TAGS = ['Diskusi', 'Tips Pilah', 'Pengumuman', 'Aksi Hijau'];

const ProgressBar = ({ value, max, color }) => {
  const pct = max > 0 ? Math.min((value / max) * 100, 100) : 0;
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

const PostCard = ({ post, onLike, onOpenComments }) => {
  const [scaleAnim] = useState(() => new Animated.Value(1));

  const handleLikePress = () => {
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 1.3, duration: 90, useNativeDriver: true }),
      Animated.timing(scaleAnim, { toValue: 1, duration: 90, useNativeDriver: true }),
    ]).start();
    onLike(post.id);
  };

  return (
    <View style={styles.postCard}>
      <View style={styles.postHeader}>
        <Avatar initials={post.initials} color={post.avatarColor} size={40} />
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <Text style={styles.postAuthor}>{post.author}</Text>
            {post.trending ? (
              <View style={styles.trendBadge}>
                <Text style={styles.trendText}>🔥 Populer</Text>
              </View>
            ) : null}
          </View>
          <Text style={styles.postMeta}>{post.role} · {post.time}</Text>
        </View>
      </View>

      <Text style={styles.postContent}>{post.content}</Text>

      <View style={styles.postFooter}>
        <TouchableOpacity style={styles.reactBtn} onPress={handleLikePress} activeOpacity={0.8}>
          <Animated.Text style={[styles.reactIcon, { transform: [{ scale: scaleAnim }] }]}>
            {post.liked ? '❤️' : '🤍'}
          </Animated.Text>
          <Text style={[styles.reactCount, post.liked && { color: Colors.coral }]}>{post.likes}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.reactBtn} onPress={() => onOpenComments(post)} activeOpacity={0.8}>
          <Text style={styles.reactIcon}>💬</Text>
          <Text style={styles.reactCount}>{post.comments_count}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const ChallengeCard = ({ challenge }) => {
  const teams = challenge?.teams || [];
  return (
    <LinearGradient colors={['#1B5E20', '#2E7D32']} style={styles.challengeCard}>
      <View style={styles.challengeTop}>
        <View style={{ flex: 1 }}>
          <Text style={styles.challengeLabel}>Kompetisi Berjalan</Text>
          <Text style={styles.challengeTitle}>{challenge?.title || 'Kompetisi RT Terhijau'}</Text>
          <Text style={styles.challengeSub}>{challenge?.subtitle || 'Dihitung real-time dari scan warga'}</Text>
        </View>
        <View style={styles.trophyBox}>
          <Text style={{ fontSize: 38 }}>🏆</Text>
        </View>
      </View>

      <View style={styles.challengeScores}>
        {teams.map((team, i) => (
          <View key={i} style={{ marginBottom: 8 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
              <Text style={[styles.teamName, team.isYou && { color: '#A8E6CF' }]}>{team.name}</Text>
              <Text style={styles.teamKg}>{team.kg} kg</Text>
            </View>
            <ProgressBar
              value={team.kg}
              max={team.max || 30}
              color={team.isYou ? '#A8E6CF' : 'rgba(255,255,255,0.3)'}
            />
          </View>
        ))}
      </View>

      <View style={styles.challengeFooter}>
        <Text style={styles.challengeFooterText}>
          Target RT: {challenge?.target_kg || 30} kg · Diperbarui otomatis setiap kali warga scan
        </Text>
      </View>
    </LinearGradient>
  );
};

const LeaderboardRow = ({ rank, name, initials, rt, color, pts, isYou }) => (
  <View style={[styles.lbRow, isYou && styles.lbRowYou]}>
    <Text style={styles.lbRank}>
      {rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `#${rank}`}
    </Text>
    <Avatar initials={initials} color={color} size={34} />
    <View style={{ flex: 1 }}>
      <Text style={[styles.lbName, isYou && { color: Colors.primary, fontWeight: Typography.weightBold }]}>
        {name}{isYou ? ' (Kamu)' : ''}
      </Text>
      <Text style={styles.lbRt}>{rt}</Text>
    </View>
    <Text style={styles.lbPts}>{pts.toLocaleString()} pts</Text>
  </View>
);

export default function CommunityScreen() {
  const { user } = useAuth();
  const { community, syncing, realtimeConnected, refreshAll, createPost, toggleLike, addComment } = useWasteWise();

  const [tab, setTab] = useState('feed');
  const [composeOpen, setComposeOpen] = useState(false);
  const [postText, setPostText] = useState('');
  const [postTag, setPostTag] = useState('Diskusi');
  const [posting, setPosting] = useState(false);

  const [commentPost, setCommentPost] = useState(null);
  const [commentText, setCommentText] = useState('');
  const [commenting, setCommenting] = useState(false);

  const TABS = [
    { key: 'feed', label: '📰 Forum' },
    { key: 'challenge', label: '🏆 Kompetisi' },
    { key: 'leaderboard', label: '📊 Ranking' },
  ];

  const feed = community?.feed || [];
  const challenge = community?.challenge;
  const leaderboard = community?.leaderboard || { rows: [], my_rank: 1, total_members: 1 };

  const handleCreatePost = async () => {
    if (!postText.trim()) {
      showNotice('Teks Kosong', 'Tulis informasi atau tips terlebih dahulu.');
      return;
    }
    setPosting(true);
    try {
      await createPost({ content: postText.trim(), tag: postTag });
      setPostText('');
      setComposeOpen(false);
    } catch (err) {
      showNotice('Gagal Mengirim Post', err.message);
    } finally {
      setPosting(false);
    }
  };

  const handleSendComment = async () => {
    if (!commentPost || !commentText.trim()) return;
    setCommenting(true);
    try {
      const updated = await addComment(commentPost.id, commentText.trim());
      setCommentPost(updated);
      setCommentText('');
    } catch (err) {
      showNotice('Gagal Mengirim Komentar', err.message);
    } finally {
      setCommenting(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Komunitas</Text>
          <Text style={styles.headerSub}>
            {community?.user_rt || user?.rt || 'RT.05'} · {community?.member_count || 1} warga terdaftar
          </Text>
        </View>
        <LiveBadge label={realtimeConnected ? 'Live' : 'Sync'} online={realtimeConnected} />
      </View>

      <View style={styles.tabs}>
        {TABS.map((t) => (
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

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={syncing} onRefresh={() => refreshAll()} colors={[Colors.primary]} />
        }
      >
        {tab === 'feed' ? (
          <>
            <TouchableOpacity style={styles.composeBox} activeOpacity={0.85} onPress={() => setComposeOpen(true)}>
              <Avatar initials={user?.avatar || 'WW'} color={Colors.teal} size={36} />
              <View style={styles.composePlaceholder}>
                <Text style={styles.composePlaceholderText}>Bagikan info atau aksi pilah sampahmu...</Text>
              </View>
              <View style={[styles.composeBtn, { backgroundColor: Colors.primary }]}>
                <Text style={styles.composeBtnText}>Post</Text>
              </View>
            </TouchableOpacity>

            {feed.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                onLike={toggleLike}
                onOpenComments={(p) => setCommentPost(p)}
              />
            ))}
          </>
        ) : null}

        {tab === 'challenge' ? (
          <>
            <ChallengeCard challenge={challenge} />
            <SectionHeader title="Tantangan Pribadi Aktif" />
            {(challenge?.personal_challenges || []).map((c, i) => (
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
        ) : null}

        {tab === 'leaderboard' ? (
          <>
            <View style={styles.lbHeader}>
              <Text style={styles.lbTitle}>Top Eco Heroes</Text>
              <Text style={styles.lbSub}>
                {user?.kelurahan || 'Kel. Medan Baru'} · Peringkat Real-time DB
              </Text>
            </View>
            {leaderboard.rows.map((row) => (
              <LeaderboardRow key={row.user_id} {...row} />
            ))}
            <View style={styles.lbFooterNote}>
              <Text style={styles.lbFooterText}>
                💡 Kamu berada di posisi #{leaderboard.my_rank} dari {leaderboard.total_members} warga terdaftar. Lakukan scan untuk naik peringkat!
              </Text>
            </View>
          </>
        ) : null}
      </ScrollView>

      {/* Compose Post Modal */}
      <Modal visible={composeOpen} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Buat Postingan Komunitas</Text>
            <View style={styles.tagRow}>
              {POST_TAGS.map((tg) => (
                <TouchableOpacity
                  key={tg}
                  style={[styles.tagChip, postTag === tg && styles.tagChipActive]}
                  onPress={() => setPostTag(tg)}
                >
                  <Text style={[styles.tagChipText, postTag === tg && styles.tagChipTextActive]}>{tg}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TextInput
              style={styles.modalInput}
              placeholder="Tulis info jadwal, tips pilah sampah, atau laporan komunitas..."
              multiline
              value={postText}
              onChangeText={setPostText}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.modalCancel} onPress={() => setComposeOpen(false)}>
                <Text style={styles.modalCancelText}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalSave} onPress={handleCreatePost} disabled={posting}>
                <Text style={styles.modalSaveText}>{posting ? 'Mengirim...' : 'Publikasikan'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Comments Modal */}
      <Modal visible={!!commentPost} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <Text style={styles.modalTitle}>Komentar ({commentPost?.comments?.length || 0})</Text>
              <TouchableOpacity onPress={() => setCommentPost(null)}>
                <Text style={{ fontSize: 18, color: Colors.textMuted }}>✕</Text>
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 220, marginBottom: 12 }}>
              {(commentPost?.comments || []).length === 0 ? (
                <Text style={{ fontSize: 13, color: Colors.textMuted, paddingVertical: 12 }}>
                  Belum ada komentar. Jadilah yang pertama!
                </Text>
              ) : (
                (commentPost?.comments || []).map((c) => (
                  <View key={c.id} style={styles.commentRow}>
                    <Text style={styles.commentAuthor}>
                      {c.author} <Text style={styles.commentTime}>· {c.time}</Text>
                    </Text>
                    <Text style={styles.commentText}>{c.content}</Text>
                  </View>
                ))
              )}
            </ScrollView>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TextInput
                style={[styles.modalInput, { flex: 1, height: 44, marginBottom: 0 }]}
                placeholder="Tulis komentar..."
                value={commentText}
                onChangeText={setCommentText}
              />
              <TouchableOpacity style={styles.sendCommentBtn} onPress={handleSendComment} disabled={commenting}>
                <Text style={{ color: '#fff', fontWeight: '700', fontSize: 13 }}>
                  {commenting ? '...' : 'Kirim'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingTop: 52,
    paddingBottom: Spacing.md,
    backgroundColor: Colors.background,
  },
  headerTitle: { fontSize: Typography.fontSizeXL, fontWeight: Typography.weightBold, color: Colors.textPrimary },
  headerSub: { fontSize: Typography.fontSizeSM, color: Colors.textMuted, marginTop: 2 },

  tabs: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.lg,
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  tab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceAlt,
    alignItems: 'center',
    borderWidth: 0.5,
    borderColor: Colors.border,
  },
  tabActive: { backgroundColor: Colors.primarySoft, borderColor: Colors.primaryMid },
  tabText: { fontSize: Typography.fontSizeXS, color: Colors.textMuted, fontWeight: Typography.weightMedium },
  tabTextActive: { color: Colors.primary, fontWeight: Typography.weightBold },

  content: { padding: Spacing.lg, paddingBottom: 100 },

  composeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.white,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 0.5,
    borderColor: Colors.border,
    ...Shadow.sm,
  },
  composePlaceholder: {
    flex: 1,
    paddingVertical: 6,
    paddingHorizontal: Spacing.sm,
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.md,
  },
  composePlaceholderText: { fontSize: Typography.fontSizeSM, color: Colors.textMuted },
  composeBtn: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: Radius.md },
  composeBtnText: { fontSize: Typography.fontSizeSM, color: Colors.white, fontWeight: Typography.weightSemiBold },

  postCard: {
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    borderWidth: 0.5,
    borderColor: Colors.border,
    ...Shadow.sm,
  },
  postHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginBottom: Spacing.md },
  postAuthor: { fontSize: Typography.fontSizeMD, fontWeight: Typography.weightSemiBold, color: Colors.textPrimary },
  postMeta: { fontSize: Typography.fontSizeXS, color: Colors.textMuted, marginTop: 2 },
  trendBadge: {
    backgroundColor: Colors.amberSoft,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.full,
    borderWidth: 0.5,
    borderColor: Colors.amberLight,
  },
  trendText: { fontSize: 10, color: Colors.amber, fontWeight: Typography.weightSemiBold },
  postContent: {
    fontSize: Typography.fontSizeSM,
    color: Colors.textSecondary,
    lineHeight: 20,
    marginBottom: Spacing.md,
  },
  postFooter: { flexDirection: 'row', gap: Spacing.sm },
  reactBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.md,
    borderWidth: 0.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceAlt,
  },
  reactIcon: { fontSize: 13 },
  reactCount: { fontSize: Typography.fontSizeXS, color: Colors.textMuted, fontWeight: Typography.weightMedium },

  challengeCard: { borderRadius: Radius.xl, padding: Spacing.lg, marginBottom: Spacing.lg, ...Shadow.lg },
  challengeTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: Spacing.lg },
  challengeLabel: { fontSize: Typography.fontSizeXS, color: 'rgba(255,255,255,0.65)', fontWeight: Typography.weightMedium },
  challengeTitle: { fontSize: Typography.fontSizeXL, fontWeight: Typography.weightBlack, color: Colors.white, marginTop: 2 },
  challengeSub: { fontSize: Typography.fontSizeSM, color: 'rgba(255,255,255,0.75)', marginTop: 2 },
  trophyBox: { alignItems: 'center' },
  challengeScores: { marginBottom: Spacing.md },
  teamName: { fontSize: Typography.fontSizeSM, color: 'rgba(255,255,255,0.8)', fontWeight: Typography.weightMedium },
  teamKg: { fontSize: Typography.fontSizeSM, color: Colors.white, fontWeight: Typography.weightBold },
  challengeFooter: { paddingTop: Spacing.sm, borderTopWidth: 0.5, borderTopColor: 'rgba(255,255,255,0.15)' },
  challengeFooterText: { fontSize: Typography.fontSizeXS, color: 'rgba(255,255,255,0.7)' },

  challengeItemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    borderWidth: 0.5,
    borderColor: Colors.border,
    ...Shadow.sm,
  },
  challengeItemLeft: { flex: 1, flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.md },
  challengeItemIcon: { width: 44, height: 44, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center' },
  challengeItemTitle: { fontSize: Typography.fontSizeSM, fontWeight: Typography.weightSemiBold, color: Colors.textPrimary },
  challengeItemDesc: { fontSize: Typography.fontSizeXS, color: Colors.textMuted, marginTop: 2, lineHeight: 16 },
  challengeItemProg: { fontSize: Typography.fontSizeXS, color: Colors.textMuted, width: 34 },
  challengeItemPts: { alignItems: 'center', padding: 8, borderRadius: Radius.md, marginLeft: Spacing.sm },
  challengeItemPtsText: { fontSize: Typography.fontSizeMD, fontWeight: Typography.weightBlack },
  challengeItemPtsLabel: { fontSize: 9, fontWeight: Typography.weightMedium },

  lbHeader: { marginBottom: Spacing.md },
  lbTitle: { fontSize: Typography.fontSizeXL, fontWeight: Typography.weightBold, color: Colors.textPrimary },
  lbSub: { fontSize: Typography.fontSizeSM, color: Colors.textMuted, marginTop: 2 },
  lbRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.white,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    borderWidth: 0.5,
    borderColor: Colors.border,
  },
  lbRowYou: { backgroundColor: Colors.primarySoft, borderColor: Colors.primaryMid },
  lbRank: { fontSize: Typography.fontSizeLG, width: 30, textAlign: 'center' },
  lbName: { fontSize: Typography.fontSizeSM, color: Colors.textPrimary, fontWeight: Typography.weightMedium },
  lbRt: { fontSize: 11, color: Colors.textMuted },
  lbPts: { fontSize: Typography.fontSizeSM, fontWeight: Typography.weightBold, color: Colors.primary },
  lbFooterNote: {
    backgroundColor: Colors.amberSoft,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    marginTop: Spacing.sm,
    borderWidth: 0.5,
    borderColor: Colors.amberLight,
  },
  lbFooterText: { fontSize: Typography.fontSizeSM, color: Colors.warning, fontWeight: Typography.weightMedium, lineHeight: 18 },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: { width: '100%', backgroundColor: '#fff', borderRadius: 20, padding: 20 },
  modalTitle: { fontSize: 17, fontWeight: '700', color: Colors.textPrimary, marginBottom: 10 },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 },
  tagChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
    backgroundColor: Colors.surfaceAlt,
  },
  tagChipActive: { backgroundColor: Colors.primarySoft },
  tagChipText: { fontSize: 12, color: Colors.textMuted },
  tagChipTextActive: { color: Colors.primary, fontWeight: '700' },
  modalInput: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: 12,
    height: 100,
    textAlignVertical: 'top',
    fontSize: 14,
    color: Colors.textPrimary,
    marginBottom: 14,
  },
  modalActions: { flexDirection: 'row', gap: 10 },
  modalCancel: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  modalCancelText: { fontSize: 13, color: Colors.textSecondary, fontWeight: '600' },
  modalSave: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: Colors.primary,
    alignItems: 'center',
  },
  modalSaveText: { fontSize: 13, color: '#fff', fontWeight: '700' },
  commentRow: {
    paddingVertical: 8,
    borderBottomWidth: 0.5,
    borderBottomColor: Colors.borderLight,
  },
  commentAuthor: { fontSize: 12, fontWeight: '700', color: Colors.textPrimary },
  commentTime: { fontWeight: '400', color: Colors.textMuted },
  commentText: { fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
  sendCommentBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 10,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
});
