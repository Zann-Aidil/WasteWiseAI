import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import {
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar, DataStateView, LiveBadge, SectionHeader } from '../components/UIComponents';
import { useAuth } from '../context/AuthContext';
import { useWasteWise } from '../context/WasteWiseContext';
import { Colors, FontFamily, Radius, Shadow, Spacing, Typography } from '../theme/colors';
import { showNotice } from '../utils/feedback';
import { useReducedMotion } from '../utils/motion';

const POST_TAGS = ['Diskusi', 'Tips Pilah', 'Pengumuman', 'Aksi Hijau'];
const webPointer = Platform.OS === 'web' ? { cursor: 'pointer' } : null;

const ProgressBar = ({ value, max, color, trackColor = Colors.border }) => {
  const pct = max > 0 ? Math.min((value / max) * 100, 100) : 0;
  return (
    <View style={[pb.track, { backgroundColor: trackColor }]}>
      <View style={[pb.fill, { width: `${pct}%`, backgroundColor: color }]} />
    </View>
  );
};

const pb = StyleSheet.create({
  track: { height: 8, borderRadius: 4, overflow: 'hidden', flex: 1 },
  fill: { height: '100%', borderRadius: 4 },
});

const PostCard = ({ post, onLike, onOpenComments }) => (
  <View style={styles.postCard}>
    <View style={styles.postHeader}>
      <Avatar
        userId={post.user_id}
        name={post.author}
        initials={post.initials}
        color={post.avatarColor}
        size={40}
      />
      <View style={{ flex: 1 }}>
        <View style={styles.postAuthorRow}>
          <Text style={styles.postAuthor}>{post.author}</Text>
          {post.tag ? (
            <View style={styles.tagBadge}>
              <Text style={styles.tagBadgeText}>{post.tag}</Text>
            </View>
          ) : null}
          {post.trending ? (
            <View style={styles.trendBadge}>
              <Text style={styles.trendText}>Populer</Text>
            </View>
          ) : null}
        </View>
        <Text style={styles.postMeta}>{post.role}, {post.time}</Text>
      </View>
    </View>

    <Text style={styles.postContent}>{post.content}</Text>

    <View style={styles.postFooter}>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityState={{ selected: Boolean(post.liked) }}
        accessibilityLabel={post.liked ? `Batal suka, ${post.likes} suka` : `Sukai postingan, ${post.likes} suka`}
        style={[styles.reactBtn, post.liked && styles.reactBtnLiked, webPointer]}
        onPress={() => onLike(post.id)}
        activeOpacity={0.8}
      >
        <Text style={[styles.reactLabel, post.liked && styles.reactLabelLiked]}>
          {post.liked ? 'Disukai' : 'Suka'} ({post.likes})
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={`Lihat ${post.comments_count} komentar`}
        style={[styles.reactBtn, webPointer]}
        onPress={() => onOpenComments(post)}
        activeOpacity={0.8}
      >
        <Text style={styles.reactLabel}>Komentar ({post.comments_count})</Text>
      </TouchableOpacity>
    </View>
  </View>
);

const ChallengeCard = ({ challenge }) => {
  const teams = challenge?.teams || [];
  const matchupTitle =
    teams.length >= 2
      ? `${teams[0].name.replace(' (Anda)', '')} vs ${teams[1].name.replace(' (Anda)', '')}`
      : challenge?.title || 'Kompetisi Pemilahan Antar-RT';
  return (
    <LinearGradient colors={Colors.gradientHero} style={styles.challengeCard}>
      <Text style={styles.challengeLabel}>Kompetisi Antar-RT</Text>
      <Text style={styles.challengeTitle}>{matchupTitle}</Text>
      <Text style={styles.challengeSub}>
        {challenge?.subtitle || 'Total berat terpilah dihitung langsung dari catatan scan warga'}
      </Text>

      <View style={styles.challengeScores}>
        {teams.map((team, i) => (
          <View key={i} style={{ marginBottom: 10 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
              <Text style={[styles.teamName, team.isYou && { color: Colors.accentSoft, fontWeight: '700' }]}>
                {team.name}
              </Text>
              <Text style={[styles.teamKg, styles.tabular]}>{team.kg} kg</Text>
            </View>
            <ProgressBar
              value={team.kg}
              max={team.max || 30}
              color={team.isYou ? Colors.accentSoft : 'rgba(255,255,255,0.45)'}
              trackColor="rgba(255,255,255,0.22)"
            />
          </View>
        ))}
      </View>

      <View style={styles.challengeFooter}>
        <Text style={[styles.challengeFooterText, styles.tabular]}>
          Target RT: {challenge?.target_kg || 30} kg, diperbarui setiap kali warga mencatat scan
        </Text>
      </View>
    </LinearGradient>
  );
};

const LeaderboardRow = ({ rank, user_id, name, initials, rt, color, pts, isYou, isLast }) => (
  <View style={[styles.lbRow, isYou && styles.lbRowYou, !isLast && styles.lbRowBorder]}>
    <View style={[styles.lbRankBadge, rank <= 3 && styles.lbRankTop]}>
      <Text style={[styles.lbRank, styles.tabular, rank <= 3 && styles.lbRankTopText]}>#{rank}</Text>
    </View>
    <Avatar userId={user_id} name={name} initials={initials} color={color} size={38} />
    <View style={{ flex: 1 }}>
      <Text style={[styles.lbName, isYou && { color: Colors.primary, fontWeight: Typography.weightBold }]}>
        {name}{isYou ? ' (Kamu)' : ''}
      </Text>
      <Text style={styles.lbRt}>{rt}</Text>
    </View>
    <Text style={[styles.lbPts, styles.tabular]}>{pts.toLocaleString()} pts</Text>
  </View>
);

export default function CommunityScreen() {
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const { user } = useAuth();
  const {
    community,
    syncing,
    syncError,
    realtimeConnected,
    refreshAll,
    createPost,
    toggleLike,
    addComment,
  } = useWasteWise();

  const [tab, setTab] = useState('feed');
  const [composeOpen, setComposeOpen] = useState(false);
  const [postText, setPostText] = useState('');
  const [postTag, setPostTag] = useState('Diskusi');
  const [posting, setPosting] = useState(false);

  const [commentPost, setCommentPost] = useState(null);
  const [commentText, setCommentText] = useState('');
  const [commenting, setCommenting] = useState(false);

  const TABS = [
    { key: 'feed', label: 'Forum' },
    { key: 'challenge', label: 'Kompetisi' },
    { key: 'leaderboard', label: 'Ranking' },
  ];

  const feed = community?.feed || [];
  const challenge = community?.challenge;
  const leaderboard = community?.leaderboard || { rows: [], my_rank: 1, total_members: 1 };

  const handleCreatePost = async () => {
    if (!postText.trim()) {
      showNotice('Isi Pesan Kosong', 'Tulis informasi atau tips terlebih dahulu.');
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

      <View style={[styles.headerWrap, { paddingTop: Math.max(20, insets.top + 12) }]}>
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text accessibilityRole="header" style={styles.headerTitle}>Komunitas Warga</Text>
            <Text style={styles.headerSub}>
              {community?.user_rt || user?.rt || 'RT.05'}, {community?.member_count || 1} warga terdaftar
            </Text>
          </View>
          <LiveBadge label={realtimeConnected ? 'Terhubung' : 'Sinkron'} online={realtimeConnected} />
        </View>

        <View style={styles.tabs}>
          {TABS.map((t) => {
            const active = tab === t.key;
            return (
              <TouchableOpacity
                key={t.key}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                style={[styles.tab, active && styles.tabActive, webPointer]}
                onPress={() => setTab(t.key)}
                activeOpacity={0.8}
              >
                <Text style={[styles.tabText, active && styles.tabTextActive]}>{t.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(96, insets.bottom + 84) },
        ]}
        refreshControl={
          <RefreshControl refreshing={syncing} onRefresh={() => refreshAll()} colors={[Colors.primary]} />
        }
      >
        <View style={styles.innerWrap}>
          {syncError && !community ? (
            <DataStateView
              kind="error"
              title="Gagal memuat data komunitas"
              message={syncError}
              actionLabel="Coba Lagi"
              onAction={() => refreshAll()}
            />
          ) : null}

          {!community && syncing ? (
            <DataStateView
              kind="loading"
              title="Memuat forum dan peringkat warga"
              message="Mengambil diskusi terbaru, kompetisi RT, dan posisi poin..."
            />
          ) : null}

          {community && tab === 'feed' ? (
            <>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Buat postingan baru di forum warga"
                style={[styles.composeBox, webPointer]}
                activeOpacity={0.85}
                onPress={() => setComposeOpen(true)}
              >
                <Avatar
                  userId={user?.id}
                  name={user?.name}
                  initials={user?.avatar || 'WW'}
                  color={Colors.primary}
                  size={38}
                />
                <View style={styles.composePlaceholder}>
                  <Text style={styles.composePlaceholderText}>Bagikan info jadwal atau tips pilah...</Text>
                </View>
                <View style={styles.composeBtn}>
                  <Text style={styles.composeBtnText}>Tulis</Text>
                </View>
              </TouchableOpacity>

              {feed.length === 0 ? (
                <DataStateView
                  kind="empty"
                  title="Belum ada diskusi warga"
                  message="Jadilah warga pertama yang membagikan tips atau info penjemputan."
                  actionLabel="Buat Postingan"
                  onAction={() => setComposeOpen(true)}
                />
              ) : (
                <View style={styles.feedBox}>
                  {feed.map((post) => (
                    <PostCard
                      key={post.id}
                      post={post}
                      onLike={toggleLike}
                      onOpenComments={(p) => setCommentPost(p)}
                    />
                  ))}
                </View>
              )}
            </>
          ) : null}

          {community && tab === 'challenge' ? (
            <>
              <ChallengeCard challenge={challenge} />
              <SectionHeader title="Tantangan Aktif" />
              {(challenge?.personal_challenges || []).map((c, i) => (
                <View key={i} style={styles.challengeItemCard}>
                  <View style={styles.challengeItemLeft}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.challengeItemTitle}>{c.title}</Text>
                      <Text style={styles.challengeItemDesc}>{c.desc}</Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 }}>
                        <ProgressBar value={c.progress} max={c.total} color={c.color} />
                        <Text style={[styles.challengeItemProg, styles.tabular]}>
                          {c.progress}/{c.total}
                        </Text>
                      </View>
                    </View>
                  </View>
                  <View style={styles.challengeItemPts}>
                    <Text style={[styles.challengeItemPtsText, styles.tabular]}>+{c.pts}</Text>
                    <Text style={styles.challengeItemPtsLabel}>pts</Text>
                  </View>
                </View>
              ))}
            </>
          ) : null}

          {community && tab === 'leaderboard' ? (
            <>
              <View style={styles.lbHeader}>
                <Text style={styles.lbTitle}>Top Eco Heroes</Text>
                <Text style={styles.lbSub}>{user?.kelurahan || 'Kel. Medan Baru'}</Text>
              </View>
              <View style={styles.lbListBox}>
                {leaderboard.rows.map((row, idx) => (
                  <LeaderboardRow
                    key={row.user_id}
                    {...row}
                    isLast={idx === leaderboard.rows.length - 1}
                  />
                ))}
              </View>
              <View style={styles.lbFooterNote}>
                <Text style={styles.lbFooterText}>
                  Posisi kamu saat ini #{leaderboard.my_rank} dari {leaderboard.total_members} warga terdaftar. Catat setoran di tab Scan untuk menaikkan peringkat.
                </Text>
              </View>
            </>
          ) : null}
        </View>
      </ScrollView>

      {/* Compose Post Modal */}
      <Modal
        visible={composeOpen}
        transparent
        animationType={reducedMotion ? 'none' : 'fade'}
        onRequestClose={() => setComposeOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text accessibilityRole="header" style={styles.modalTitle}>Buat Postingan Warga</Text>
            <Text style={styles.fieldLabel}>Kategori Topik</Text>
            <View style={styles.tagRow}>
              {POST_TAGS.map((tg) => {
                const active = postTag === tg;
                return (
                  <TouchableOpacity
                    key={tg}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    style={[styles.tagChip, active && styles.tagChipActive, webPointer]}
                    onPress={() => setPostTag(tg)}
                  >
                    <Text style={[styles.tagChipText, active && styles.tagChipTextActive]}>{tg}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <Text style={styles.fieldLabel}>Isi Pesan</Text>
            <TextInput
              accessibilityLabel="Isi Pesan"
              style={styles.modalInput}
              placeholder="Tulis info jadwal angkut, tips pilah sampah, atau laporan warga..."
              placeholderTextColor={Colors.textMuted}
              multiline
              value={postText}
              onChangeText={setPostText}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                accessibilityRole="button"
                style={[styles.modalCancel, webPointer]}
                onPress={() => setComposeOpen(false)}
              >
                <Text style={styles.modalCancelText}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                style={[styles.modalSave, webPointer]}
                onPress={handleCreatePost}
                disabled={posting}
              >
                <Text style={styles.modalSaveText}>{posting ? 'Mengirim...' : 'Publikasikan'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Comments Modal */}
      <Modal
        visible={!!commentPost}
        transparent
        animationType={reducedMotion ? 'none' : 'fade'}
        onRequestClose={() => setCommentPost(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.commentModalHead}>
              <Text accessibilityRole="header" style={styles.modalTitle}>
                Komentar ({commentPost?.comments?.length || 0})
              </Text>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Tutup jendela komentar"
                style={[styles.closeModalBtn, webPointer]}
                onPress={() => setCommentPost(null)}
              >
                <Text style={styles.closeModalText}>Tutup</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 220, marginBottom: 12 }}>
              {(commentPost?.comments || []).length === 0 ? (
                <Text style={styles.noCommentsText}>
                  Belum ada komentar. Tulis komentar pertamamu di bawah.
                </Text>
              ) : (
                (commentPost?.comments || []).map((c) => (
                  <View key={c.id} style={styles.commentRow}>
                    <Avatar
                      userId={c.user_id}
                      name={c.author}
                      initials={c.initials}
                      color={Colors.primary}
                      size={28}
                    />
                    <View style={styles.commentBody}>
                      <Text style={styles.commentAuthor}>
                        {c.author} <Text style={styles.commentTime}>({c.time})</Text>
                      </Text>
                      <Text style={styles.commentText}>{c.content}</Text>
                    </View>
                  </View>
                ))
              )}
            </ScrollView>

            <Text style={styles.fieldLabel}>Tulis Komentar</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TextInput
                accessibilityLabel="Tulis Komentar"
                style={[styles.modalInput, { flex: 1, height: 48, marginBottom: 0 }]}
                placeholder="Ketik balasan..."
                placeholderTextColor={Colors.textMuted}
                value={commentText}
                onChangeText={setCommentText}
              />
              <TouchableOpacity
                accessibilityRole="button"
                style={[styles.sendCommentBtn, webPointer]}
                onPress={handleSendComment}
                disabled={commenting}
              >
                <Text style={styles.sendCommentText}>{commenting ? '...' : 'Kirim'}</Text>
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
  tabular: { fontVariant: ['tabular-nums'] },
  headerWrap: {
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    backgroundColor: Colors.background,
  },
  header: {
    width: '100%',
    maxWidth: 720,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
    gap: 8,
  },
  headerTitle: { fontFamily: FontFamily.extraBold, fontSize: Typography.fontSize2XL, color: Colors.textPrimary, includeFontPadding: false },
  headerSub: { fontFamily: FontFamily.regular, fontSize: Typography.fontSizeSM, color: Colors.textMuted, marginTop: 2, includeFontPadding: false },

  tabs: {
    width: '100%',
    maxWidth: 720,
    flexDirection: 'row',
    gap: 8,
    marginBottom: Spacing.sm,
  },
  tab: {
    flex: 1,
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.borderControl,
  },
  tabActive: { backgroundColor: Colors.primarySoft, borderColor: Colors.primary, borderWidth: 2 },
  tabText: { fontFamily: FontFamily.semiBold, fontSize: Typography.fontSizeSM, color: Colors.textSecondary, includeFontPadding: false },
  tabTextActive: { fontFamily: FontFamily.bold, color: Colors.primary },

  content: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.sm, alignItems: 'center' },
  innerWrap: { width: '100%', maxWidth: 720 },

  composeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    minHeight: 60,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.borderControl,
  },
  composePlaceholder: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: Spacing.sm,
    backgroundColor: Colors.background,
    borderRadius: Radius.sm,
  },
  composePlaceholderText: { fontFamily: FontFamily.regular, fontSize: Typography.fontSizeSM, color: Colors.textMuted, includeFontPadding: false },
  composeBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 14,
    minHeight: 44,
    flexShrink: 0,
    justifyContent: 'center',
    borderRadius: Radius.md,
  },
  composeBtnText: { fontFamily: FontFamily.bold, fontSize: Typography.fontSizeSM, color: Colors.white, includeFontPadding: false },

  feedBox: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  postCard: {
    padding: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  postHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginBottom: Spacing.sm },
  postAuthorRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  postAuthor: { fontFamily: FontFamily.bold, fontSize: Typography.fontSizeMD, color: Colors.textPrimary, includeFontPadding: false },
  postMeta: { fontFamily: FontFamily.regular, fontSize: Typography.fontSizeXS, color: Colors.textMuted, marginTop: 2, includeFontPadding: false },
  tagBadge: {
    backgroundColor: Colors.surfaceAlt,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.sm,
  },
  tagBadgeText: { fontFamily: FontFamily.semiBold, fontSize: 11, color: Colors.textSecondary, includeFontPadding: false },
  trendBadge: {
    backgroundColor: Colors.accentSoft,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.accentBorder,
  },
  trendText: { fontFamily: FontFamily.bold, fontSize: 11, color: Colors.accent, includeFontPadding: false },
  postContent: {
    fontFamily: FontFamily.regular,
    fontSize: Typography.fontSizeMD,
    color: Colors.textPrimary,
    lineHeight: 21,
    marginBottom: Spacing.md,
    includeFontPadding: false,
  },
  postFooter: { flexDirection: 'row', gap: 10 },
  reactBtn: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.borderControl,
    backgroundColor: Colors.background,
  },
  reactBtnLiked: {
    backgroundColor: Colors.primarySoft,
    borderColor: Colors.primary,
  },
  reactLabel: { fontFamily: FontFamily.bold, fontSize: Typography.fontSizeXS, color: Colors.textPrimary, includeFontPadding: false },
  reactLabelLiked: { color: Colors.primary },

  challengeCard: { borderRadius: Radius.lg, padding: Spacing.lg, marginBottom: Spacing.lg, ...Shadow.md },
  challengeLabel: { fontFamily: FontFamily.bold, fontSize: Typography.fontSizeXS, color: Colors.textInverseMuted, includeFontPadding: false },
  challengeTitle: { fontFamily: FontFamily.extraBold, fontSize: Typography.fontSizeXL, color: Colors.white, marginTop: 4, includeFontPadding: false },
  challengeSub: { fontFamily: FontFamily.regular, fontSize: Typography.fontSizeSM, color: Colors.textInverseMuted, marginTop: 4, lineHeight: 19, includeFontPadding: false },
  challengeScores: { marginTop: Spacing.lg, marginBottom: Spacing.sm },
  teamName: { fontFamily: FontFamily.semiBold, fontSize: Typography.fontSizeSM, color: Colors.white, includeFontPadding: false },
  teamKg: { fontFamily: FontFamily.bold, fontSize: Typography.fontSizeSM, color: Colors.white, includeFontPadding: false },
  challengeFooter: { paddingTop: Spacing.sm, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.22)' },
  challengeFooterText: { fontFamily: FontFamily.regular, fontSize: Typography.fontSizeXS, color: Colors.textInverseMuted, includeFontPadding: false },

  challengeItemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  challengeItemLeft: { flex: 1, flexDirection: 'row', alignItems: 'flex-start' },
  challengeItemTitle: { fontFamily: FontFamily.bold, fontSize: Typography.fontSizeMD, color: Colors.textPrimary, includeFontPadding: false },
  challengeItemDesc: { fontFamily: FontFamily.regular, fontSize: Typography.fontSizeXS, color: Colors.textMuted, marginTop: 2, lineHeight: 18, includeFontPadding: false },
  challengeItemProg: { fontFamily: FontFamily.bold, fontSize: Typography.fontSizeXS, color: Colors.textSecondary, minWidth: 38, includeFontPadding: false },
  challengeItemPts: {
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: Radius.md,
    marginLeft: Spacing.sm,
    backgroundColor: Colors.accentSoft,
    borderWidth: 1,
    borderColor: Colors.accentBorder,
  },
  challengeItemPtsText: { fontFamily: FontFamily.extraBold, fontSize: Typography.fontSizeMD, color: Colors.accent, includeFontPadding: false },
  challengeItemPtsLabel: { fontFamily: FontFamily.bold, fontSize: 10, color: Colors.accent, includeFontPadding: false },

  lbHeader: { marginBottom: Spacing.md },
  lbTitle: { fontFamily: FontFamily.bold, fontSize: Typography.fontSizeXL, color: Colors.textPrimary, includeFontPadding: false },
  lbSub: { fontFamily: FontFamily.regular, fontSize: Typography.fontSizeSM, color: Colors.textMuted, marginTop: 2, includeFontPadding: false },
  lbListBox: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  lbRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
    minHeight: 60,
  },
  lbRowBorder: { borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  lbRowYou: { backgroundColor: Colors.primarySoft },
  lbRankBadge: {
    width: 34,
    height: 28,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lbRankTop: { backgroundColor: Colors.accentSoft, borderWidth: 1, borderColor: Colors.accentBorder },
  lbRank: { fontFamily: FontFamily.extraBold, fontSize: 12, color: Colors.textSecondary, includeFontPadding: false },
  lbRankTopText: { color: Colors.accent },
  lbName: { fontFamily: FontFamily.semiBold, fontSize: Typography.fontSizeSM, color: Colors.textPrimary, includeFontPadding: false },
  lbRt: { fontFamily: FontFamily.regular, fontSize: Typography.fontSizeXS, color: Colors.textMuted, includeFontPadding: false },
  lbPts: { fontFamily: FontFamily.bold, fontSize: Typography.fontSizeSM, color: Colors.primary, flexShrink: 0, includeFontPadding: false },
  lbFooterNote: {
    backgroundColor: Colors.accentSoft,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    marginTop: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.accentBorder,
  },
  lbFooterText: { fontFamily: FontFamily.medium, fontSize: Typography.fontSizeSM, color: Colors.textPrimary, lineHeight: 19, includeFontPadding: false },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(20, 34, 23, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 460,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: 20,
    ...Shadow.lg,
  },
  modalTitle: { fontSize: 17, fontWeight: '800', color: Colors.textPrimary, marginBottom: 10 },
  fieldLabel: { fontSize: 13, fontWeight: '700', color: Colors.textPrimary, marginBottom: 6 },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  tagChip: {
    paddingHorizontal: 12,
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: Radius.md,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.borderControl,
  },
  tagChipActive: { backgroundColor: Colors.primarySoft, borderColor: Colors.primary, borderWidth: 2 },
  tagChipText: { fontSize: 12, color: Colors.textSecondary, fontWeight: '600' },
  tagChipTextActive: { color: Colors.primary, fontWeight: '700' },
  modalInput: {
    borderWidth: 1,
    borderColor: Colors.borderControl,
    borderRadius: Radius.md,
    padding: 12,
    minHeight: 100,
    textAlignVertical: 'top',
    fontSize: 14,
    color: Colors.textPrimary,
    marginBottom: 14,
  },
  modalActions: { flexDirection: 'row', gap: 10 },
  modalCancel: {
    flex: 1,
    minHeight: 48,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.borderControl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCancelText: { fontSize: 14, color: Colors.textPrimary, fontWeight: '700' },
  modalSave: {
    flex: 1,
    minHeight: 48,
    borderRadius: Radius.md,
    backgroundColor: Colors.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSaveText: { fontSize: 14, color: Colors.white, fontWeight: '700' },

  commentModalHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  closeModalBtn: {
    minHeight: 44,
    minWidth: 56,
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  closeModalText: { fontSize: 13, fontWeight: '700', color: Colors.primary },
  noCommentsText: { fontSize: 13, color: Colors.textMuted, paddingVertical: 12 },
  commentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  commentBody: { flex: 1 },
  commentAuthor: { fontSize: 13, fontWeight: '700', color: Colors.textPrimary },
  commentTime: { fontWeight: '400', color: Colors.textMuted },
  commentText: { fontSize: 13, color: Colors.textSecondary, marginTop: 3, lineHeight: 19 },
  sendCommentBtn: {
    backgroundColor: Colors.primaryDark,
    borderRadius: Radius.md,
    paddingHorizontal: 18,
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendCommentText: { color: Colors.white, fontWeight: '700', fontSize: 13 },
});
