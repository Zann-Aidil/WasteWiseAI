import React, { useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  Modal,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SectionHeader } from '../components/UIComponents';
import { useAuth } from '../context/AuthContext';
import { useWasteWise } from '../context/WasteWiseContext';
import { Colors, Radius, Shadow, Spacing, Typography } from '../theme/colors';
import { showNotice } from '../utils/feedback';

const { width } = Dimensions.get('window');

const EMOJI_MAP = {
  zap: '⚡',
  'shopping-bag': '🛍️',
  book: '📚',
  feather: '🌱',
  navigation: '🚌',
  wifi: '📡',
};

const RewardCard = ({ item, userPoints, onRedeem }) => {
  const canRedeem = userPoints >= item.points && item.stock_count > 0;
  return (
    <TouchableOpacity
      style={[styles.rewardCard, !canRedeem && styles.rewardCardDisabled]}
      onPress={() => canRedeem && onRedeem(item)}
      activeOpacity={canRedeem ? 0.85 : 1}
    >
      <View style={[styles.rewardIconBox, { backgroundColor: item.colorSoft }]}>
        <Text style={{ fontSize: 26 }}>{item.emoji || EMOJI_MAP[item.icon] || '🎁'}</Text>
      </View>
      <Text style={styles.rewardTitle}>{item.title}</Text>
      <Text style={styles.rewardValue}>{item.value}</Text>
      <View style={styles.rewardBottom}>
        <View style={[styles.rewardPtsBadge, { backgroundColor: canRedeem ? item.colorSoft : Colors.surfaceAlt }]}>
          <Text style={[styles.rewardPtsText, { color: canRedeem ? item.color : Colors.textMuted }]}>
            🪙 {item.points} pts
          </Text>
        </View>
        <View
          style={[
            styles.stockBadge,
            { backgroundColor: item.stock === 'Terbatas' ? Colors.dangerSoft : Colors.successSoft },
          ]}
        >
          <Text
            style={[
              styles.stockText,
              { color: item.stock === 'Terbatas' ? Colors.danger : Colors.success },
            ]}
          >
            {item.stock}
          </Text>
        </View>
      </View>
      {!canRedeem ? (
        <View style={styles.lockedOverlay}>
          <Text style={styles.lockedText}>
            {item.stock_count <= 0 ? 'Stok habis' : `🔒 Poin kurang ${item.points - userPoints}`}
          </Text>
        </View>
      ) : null}
    </TouchableOpacity>
  );
};

const ConfirmModal = ({ item, visible, loading, onConfirm, onCancel }) => (
  <Modal visible={visible && !!item} transparent animationType="fade">
    <View style={styles.modalOverlay}>
      <View style={styles.modalCard}>
        <Text style={{ fontSize: 48, textAlign: 'center', marginBottom: Spacing.md }}>
          {item?.emoji || EMOJI_MAP[item?.icon] || '🎁'}
        </Text>
        <Text style={styles.modalTitle}>Tukar Poin?</Text>
        <Text style={styles.modalSub}>
          Kamu akan menggunakan{' '}
          <Text style={{ color: Colors.primary, fontWeight: Typography.weightBold }}>
            {item?.points} Green Points
          </Text>{' '}
          untuk mendapatkan {item?.title}.
        </Text>
        <View style={[styles.modalInfoRow, { backgroundColor: Colors.primarySoft }]}>
          <Text style={styles.modalInfoLabel}>Nilai reward</Text>
          <Text style={styles.modalInfoVal}>{item?.value}</Text>
        </View>
        <View style={styles.modalActions}>
          <TouchableOpacity style={styles.modalCancel} onPress={onCancel} disabled={loading}>
            <Text style={styles.modalCancelText}>Batal</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={onConfirm} style={{ flex: 1 }} disabled={loading}>
            <LinearGradient colors={Colors.gradientCard} style={styles.modalConfirm}>
              {loading ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text style={styles.modalConfirmText}>Tukar Sekarang</Text>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  </Modal>
);

const HistoryItem = ({ emoji, title, pts, date, type }) => (
  <View style={styles.histItem}>
    <View
      style={[
        styles.histIcon,
        { backgroundColor: type === 'earn' ? Colors.successSoft : Colors.amberSoft },
      ]}
    >
      <Text style={{ fontSize: 16 }}>{emoji}</Text>
    </View>
    <View style={{ flex: 1 }}>
      <Text style={styles.histTitle}>{title}</Text>
      <Text style={styles.histDate}>{date}</Text>
    </View>
    <Text style={[styles.histPts, { color: type === 'earn' ? Colors.success : Colors.amber }]}>
      {type === 'earn' ? '+' : '-'}{pts} pts
    </Text>
  </View>
);

export default function RewardScreen() {
  const { user } = useAuth();
  const { rewardsData, syncing, refreshAll, redeemReward } = useWasteWise();

  const [selectedItem, setSelectedItem] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [redeeming, setRedeeming] = useState(false);
  const [tab, setTab] = useState('catalog');

  const stats = rewardsData?.stats || {
    available_points: user?.green_points || 0,
    total_earned: user?.total_points_earned || 0,
    total_spent: user?.total_points_spent || 0,
    claimed_count: 0,
  };

  const catalog = rewardsData?.catalog || [];
  const history = rewardsData?.history || [];
  const redemptions = rewardsData?.redemptions || [];
  const missions = rewardsData?.missions || [];
  const dailyMissions = missions.filter((m) => m.period_type === 'daily');
  const weeklyMissions = missions.filter((m) => m.period_type === 'weekly');

  const handleRedeem = (item) => {
    setSelectedItem(item);
    setModalVisible(true);
  };

  const confirmRedeem = async () => {
    if (!selectedItem) return;
    const item = selectedItem;
    setRedeeming(true);
    try {
      const res = await redeemReward(item.id);
      setModalVisible(false);
      setSelectedItem(null);
      showNotice(
        '🎉 Berhasil Ditukar!',
        `${res.reward_title} berhasil diklaim.\nKode Voucher: ${res.voucher_code}\n\nSaldo poin otomatis diperbarui di database.`
      );
    } catch (err) {
      showNotice('Penukaran Gagal', err.message || 'Coba lagi.');
    } finally {
      setRedeeming(false);
    }
  };

  const cancelRedeem = () => {
    setModalVisible(false);
    setTimeout(() => setSelectedItem(null), 250);
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#1B5E20" />

      <LinearGradient colors={['#1B5E20', '#00897B']} style={styles.hero}>
        <Text style={styles.heroLabel}>Green Points Kamu (Live MySQL)</Text>
        <Text style={styles.heroPoints}>{stats.available_points.toLocaleString()}</Text>
        <Text style={styles.heroSub}>pts</Text>
        <View style={styles.heroStats}>
          <View style={styles.heroStatItem}>
            <Text style={styles.heroStatVal}>{stats.total_earned.toLocaleString()}</Text>
            <Text style={styles.heroStatLabel}>Total diperoleh</Text>
          </View>
          <View style={styles.heroDivider} />
          <View style={styles.heroStatItem}>
            <Text style={styles.heroStatVal}>{stats.total_spent.toLocaleString()}</Text>
            <Text style={styles.heroStatLabel}>Sudah ditukar</Text>
          </View>
          <View style={styles.heroDivider} />
          <View style={styles.heroStatItem}>
            <Text style={styles.heroStatVal}>{stats.claimed_count}</Text>
            <Text style={styles.heroStatLabel}>Reward diklaim</Text>
          </View>
        </View>
      </LinearGradient>

      <View style={styles.tabs}>
        {[
          { key: 'catalog', label: '🎁 Katalog' },
          { key: 'history', label: '📋 Riwayat' },
          { key: 'missions', label: '🎯 Misi' },
        ].map((t) => (
          <TouchableOpacity
            key={t.key}
            style={[styles.tab, tab === t.key && styles.tabActive]}
            onPress={() => setTab(t.key)}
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
        {tab === 'catalog' ? (
          <>
            <View style={styles.rewardGrid}>
              {catalog.map((item) => (
                <RewardCard
                  key={item.id}
                  item={item}
                  userPoints={stats.available_points}
                  onRedeem={handleRedeem}
                />
              ))}
            </View>
            <View style={styles.tipBanner}>
              <Text style={styles.tipText}>
                💡 Semakin sering scan sampah, poinmu makin cepat naik: Organik = 50 pts/kg, Kertas = 75 pts/kg, Plastik = 100 pts/kg, Elektronik/B3 = 350 pts/kg.
              </Text>
            </View>
          </>
        ) : null}

        {tab === 'history' ? (
          <>
            {redemptions.length > 0 ? (
              <>
                <SectionHeader title="Voucher Diklaim" />
                {redemptions.map((r) => (
                  <View key={r.id} style={styles.voucherCard}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.histTitle}>{r.reward_title}</Text>
                      <Text style={styles.histDate}>{r.date} · -{r.points_spent} pts</Text>
                    </View>
                    <View style={styles.voucherBadge}>
                      <Text style={styles.voucherCode}>{r.voucher_code}</Text>
                    </View>
                  </View>
                ))}
              </>
            ) : null}

            <SectionHeader title="Mutasi Poin Real-time" />
            {history.length === 0 ? (
              <Text style={styles.emptyText}>Belum ada riwayat transaksi poin.</Text>
            ) : (
              history.map((h) => <HistoryItem key={h.id} {...h} />)
            )}
          </>
        ) : null}

        {tab === 'missions' ? (
          <>
            <SectionHeader title="Misi Harian" />
            {dailyMissions.map((m) => (
              <View key={m.id} style={styles.missionCard}>
                <Text style={{ fontSize: 28 }}>{m.emoji}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.missionTitle}>{m.title}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 }}>
                    <View style={styles.missionTrack}>
                      <View
                        style={[
                          styles.missionFill,
                          {
                            width: `${Math.min((m.done / m.total) * 100, 100)}%`,
                            backgroundColor: m.completed ? Colors.success : Colors.primary,
                          },
                        ]}
                      />
                    </View>
                    <Text style={styles.missionProg}>{m.done}/{m.total}</Text>
                  </View>
                </View>
                <View
                  style={[
                    styles.missionPts,
                    { backgroundColor: m.completed ? Colors.successSoft : Colors.primarySoft },
                  ]}
                >
                  {m.completed ? (
                    <Text style={{ fontSize: 16 }}>✅</Text>
                  ) : (
                    <Text style={[styles.missionPtsText, { color: Colors.primary }]}>+{m.pts}</Text>
                  )}
                </View>
              </View>
            ))}

            <SectionHeader title="Misi Mingguan" />
            {weeklyMissions.map((m) => (
              <View key={m.id} style={styles.missionCard}>
                <Text style={{ fontSize: 28 }}>{m.emoji}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.missionTitle}>{m.title}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 }}>
                    <View style={styles.missionTrack}>
                      <View
                        style={[
                          styles.missionFill,
                          {
                            width: `${Math.min((m.done / m.total) * 100, 100)}%`,
                            backgroundColor: m.completed ? Colors.success : Colors.amber,
                          },
                        ]}
                      />
                    </View>
                    <Text style={styles.missionProg}>{m.done}/{m.total}</Text>
                  </View>
                </View>
                <View
                  style={[
                    styles.missionPts,
                    { backgroundColor: m.completed ? Colors.successSoft : Colors.amberSoft },
                  ]}
                >
                  {m.completed ? (
                    <Text style={{ fontSize: 16 }}>✅</Text>
                  ) : (
                    <Text style={[styles.missionPtsText, { color: Colors.amber }]}>+{m.pts}</Text>
                  )}
                </View>
              </View>
            ))}
          </>
        ) : null}
      </ScrollView>

      <ConfirmModal
        item={selectedItem}
        visible={modalVisible}
        loading={redeeming}
        onConfirm={confirmRedeem}
        onCancel={cancelRedeem}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  hero: { paddingTop: 52, paddingBottom: Spacing.xl, alignItems: 'center', paddingHorizontal: Spacing.lg },
  heroLabel: { fontSize: Typography.fontSizeSM, color: 'rgba(255,255,255,0.75)', marginBottom: 4 },
  heroPoints: { fontSize: 50, fontWeight: Typography.weightBlack, color: Colors.white, lineHeight: 56 },
  heroSub: { fontSize: Typography.fontSizeLG, color: 'rgba(255,255,255,0.75)', marginBottom: Spacing.lg },
  heroStats: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xl },
  heroStatItem: { alignItems: 'center' },
  heroStatVal: { fontSize: Typography.fontSizeLG, fontWeight: Typography.weightBold, color: Colors.white },
  heroStatLabel: { fontSize: 10, color: 'rgba(255,255,255,0.7)', marginTop: 2 },
  heroDivider: { width: 1, height: 28, backgroundColor: 'rgba(255,255,255,0.2)' },

  tabs: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    gap: Spacing.sm,
    backgroundColor: Colors.background,
    borderBottomWidth: 0.5,
    borderBottomColor: Colors.border,
  },
  tab: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceAlt,
    borderWidth: 0.5,
    borderColor: Colors.border,
  },
  tabActive: { backgroundColor: Colors.primarySoft, borderColor: Colors.primaryMid },
  tabText: { fontSize: Typography.fontSizeXS, color: Colors.textMuted, fontWeight: Typography.weightMedium },
  tabTextActive: { color: Colors.primary, fontWeight: Typography.weightBold },

  content: { padding: Spacing.lg, paddingBottom: 100 },

  rewardGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  rewardCard: {
    width: (width - Spacing.lg * 2 - Spacing.sm) / 2,
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    padding: Spacing.md,
    borderWidth: 0.5,
    borderColor: Colors.border,
    ...Shadow.sm,
    position: 'relative',
    overflow: 'hidden',
  },
  rewardCardDisabled: { opacity: 0.78 },
  rewardIconBox: {
    width: 48,
    height: 48,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  rewardTitle: {
    fontSize: Typography.fontSizeSM,
    fontWeight: Typography.weightSemiBold,
    color: Colors.textPrimary,
    marginBottom: 2,
  },
  rewardValue: { fontSize: Typography.fontSizeXS, color: Colors.textMuted, marginBottom: Spacing.sm },
  rewardBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 4 },
  rewardPtsBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: Radius.full },
  rewardPtsText: { fontSize: 11, fontWeight: Typography.weightBold },
  stockBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: Radius.full },
  stockText: { fontSize: 9, fontWeight: Typography.weightSemiBold },
  lockedOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(255,255,255,0.92)',
    paddingVertical: 5,
    alignItems: 'center',
  },
  lockedText: { fontSize: 10, color: Colors.textMuted, fontWeight: Typography.weightMedium },

  tipBanner: {
    marginTop: Spacing.md,
    backgroundColor: Colors.primarySoft,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 0.5,
    borderColor: Colors.primaryMid,
  },
  tipText: { fontSize: Typography.fontSizeSM, color: Colors.primary, lineHeight: 18 },

  voucherCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    borderWidth: 0.5,
    borderColor: Colors.primaryMid,
  },
  voucherBadge: {
    backgroundColor: Colors.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.sm,
  },
  voucherCode: { fontSize: 12, fontWeight: '800', color: Colors.primary },

  emptyText: { fontSize: 13, color: Colors.textMuted, textAlign: 'center', paddingVertical: 20 },

  histItem: {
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
  histIcon: { width: 36, height: 36, borderRadius: Radius.sm, alignItems: 'center', justifyContent: 'center' },
  histTitle: { fontSize: Typography.fontSizeSM, fontWeight: Typography.weightMedium, color: Colors.textPrimary },
  histDate: { fontSize: Typography.fontSizeXS, color: Colors.textMuted, marginTop: 2 },
  histPts: { fontSize: Typography.fontSizeMD, fontWeight: Typography.weightBold },

  missionCard: {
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
  missionTitle: { fontSize: Typography.fontSizeSM, fontWeight: Typography.weightMedium, color: Colors.textPrimary },
  missionTrack: { flex: 1, height: 5, backgroundColor: Colors.border, borderRadius: 3, overflow: 'hidden' },
  missionFill: { height: '100%', borderRadius: 3 },
  missionProg: { fontSize: Typography.fontSizeXS, color: Colors.textMuted, width: 34 },
  missionPts: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: Radius.md, alignItems: 'center' },
  missionPtsText: { fontSize: Typography.fontSizeSM, fontWeight: Typography.weightBold },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  modalCard: { backgroundColor: Colors.white, borderRadius: Radius.xl, padding: Spacing.xl, width: '100%', ...Shadow.lg },
  modalTitle: { fontSize: Typography.fontSizeXL, fontWeight: Typography.weightBold, color: Colors.textPrimary, textAlign: 'center', marginBottom: Spacing.sm },
  modalSub: { fontSize: Typography.fontSizeSM, color: Colors.textSecondary, textAlign: 'center', lineHeight: 20, marginBottom: Spacing.lg },
  modalInfoRow: { flexDirection: 'row', justifyContent: 'space-between', padding: Spacing.md, borderRadius: Radius.md, marginBottom: Spacing.lg },
  modalInfoLabel: { fontSize: Typography.fontSizeSM, color: Colors.textSecondary },
  modalInfoVal: { fontSize: Typography.fontSizeSM, fontWeight: Typography.weightBold, color: Colors.primary },
  modalActions: { flexDirection: 'row', gap: Spacing.sm },
  modalCancel: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  modalCancelText: { fontSize: Typography.fontSizeSM, color: Colors.textSecondary, fontWeight: Typography.weightMedium },
  modalConfirm: { paddingVertical: 12, borderRadius: Radius.lg, alignItems: 'center' },
  modalConfirmText: { fontSize: Typography.fontSizeSM, fontWeight: Typography.weightBold, color: Colors.white },
});
