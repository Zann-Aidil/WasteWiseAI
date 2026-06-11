import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  ScrollView, Modal, Dimensions, StatusBar, Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, Typography, Spacing, Radius, Shadow } from '../theme/colors';
import { SectionHeader } from '../components/UIComponents';
import { rewardItems, userData } from '../data/mockData';

const { width } = Dimensions.get('window');

const EMOJI_MAP = {
  zap: '⚡', 'shopping-bag': '🛍️', book: '📚',
  feather: '🌱', navigation: '🚌', wifi: '📡',
};

const RewardCard = ({ item, userPoints, onRedeem }) => {
  const canRedeem = userPoints >= item.points;
  return (
    <TouchableOpacity
      style={[styles.rewardCard, !canRedeem && styles.rewardCardDisabled]}
      onPress={() => canRedeem && onRedeem(item)}
      activeOpacity={canRedeem ? 0.85 : 1}
    >
      <View style={[styles.rewardIconBox, { backgroundColor: item.colorSoft }]}>
        <Text style={{ fontSize: 26 }}>{EMOJI_MAP[item.icon] || '🎁'}</Text>
      </View>
      <Text style={styles.rewardTitle}>{item.title}</Text>
      <Text style={styles.rewardValue}>{item.value}</Text>
      <View style={styles.rewardBottom}>
        <View style={[styles.rewardPtsBadge, { backgroundColor: canRedeem ? item.colorSoft : Colors.surfaceAlt }]}>
          <Text style={[styles.rewardPtsText, { color: canRedeem ? item.color : Colors.textMuted }]}>
            🪙 {item.points} pts
          </Text>
        </View>
        <View style={[styles.stockBadge, {
          backgroundColor: item.stock === 'Terbatas' ? Colors.dangerSoft : Colors.successSoft,
        }]}>
          <Text style={[styles.stockText, {
            color: item.stock === 'Terbatas' ? Colors.danger : Colors.success,
          }]}>{item.stock}</Text>
        </View>
      </View>
      {!canRedeem && (
        <View style={styles.lockedOverlay}>
          <Text style={styles.lockedText}>🔒 Poin kurang {item.points - userPoints}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

// ✅ FIX 1: Hapus guard "if (!item) return null" yang menyebabkan
//    ConfirmModal me-render null saat selectedItem di-set,
//    lalu crash saat modal menutup & selectedItem sudah null tapi
//    render masih berjalan sebentar. Perbaikan: pakai kondisi
//    "visible && item" agar modal hanya mount ketika item tersedia,
//    dan tambahkan optional chaining (?.) sebagai lapisan keamanan.
const ConfirmModal = ({ item, visible, onConfirm, onCancel }) => (
  <Modal visible={visible && !!item} transparent animationType="fade">
    <View style={styles.modalOverlay}>
      <View style={styles.modalCard}>
        <Text style={{ fontSize: 48, textAlign: 'center', marginBottom: Spacing.md }}>
          {EMOJI_MAP[item?.icon] || '🎁'}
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
          <TouchableOpacity style={styles.modalCancel} onPress={onCancel}>
            <Text style={styles.modalCancelText}>Batal</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={onConfirm} style={{ flex: 1 }}>
            <LinearGradient colors={Colors.gradientCard} style={styles.modalConfirm}>
              <Text style={styles.modalConfirmText}>Tukar Sekarang</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  </Modal>
);

const HistoryItem = ({ emoji, title, pts, date, type }) => (
  <View style={styles.histItem}>
    <View style={[styles.histIcon, {
      backgroundColor: type === 'earn' ? Colors.successSoft : Colors.amberSoft,
    }]}>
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
  const [points, setPoints] = useState(userData.greenPoints);
  const [selectedItem, setSelectedItem] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [tab, setTab] = useState('catalog');

  const handleRedeem = (item) => {
    setSelectedItem(item);
    setModalVisible(true);
  };

  // ✅ FIX 2: Simpan referensi item sebelum reset state agar Alert.alert
  //    masih bisa membaca title dari item yang benar. Dulu, setSelectedItem(null)
  //    dipanggil sebelum Alert sehingga selectedItem sudah null saat closure
  //    mengaksesnya (inilah sumber error: "Cannot read property 'points' of null").
  const confirmRedeem = () => {
    if (!selectedItem) return; // guard defensif
    const item = selectedItem;             // simpan referensi lokal
    setModalVisible(false);
    setPoints(prev => prev - item.points);
    setSelectedItem(null);                 // reset setelah kalkulasi selesai
    Alert.alert('🎉 Berhasil!', `${item.title} berhasil ditukar! Cek email atau aplikasi mitra untuk klaim reward.`);
  };

  // ✅ FIX 3: cancelRedeem yang aman — tutup modal dulu, lalu delay reset
  //    item supaya animasi fade-out Modal tidak crash karena item tiba-tiba null.
  const cancelRedeem = () => {
    setModalVisible(false);
    setTimeout(() => setSelectedItem(null), 300);
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />

      {/* Hero */}
      <LinearGradient colors={['#1B5E20', '#00897B']} style={styles.hero}>
        <Text style={styles.heroLabel}>Green Points Kamu</Text>
        <Text style={styles.heroPoints}>{points.toLocaleString()}</Text>
        <Text style={styles.heroSub}>pts</Text>
        <View style={styles.heroStats}>
          <View style={styles.heroStatItem}>
            <Text style={styles.heroStatVal}>12.400</Text>
            <Text style={styles.heroStatLabel}>Total diperoleh</Text>
          </View>
          <View style={styles.heroDivider} />
          <View style={styles.heroStatItem}>
            <Text style={styles.heroStatVal}>10.550</Text>
            <Text style={styles.heroStatLabel}>Sudah ditukar</Text>
          </View>
          <View style={styles.heroDivider} />
          <View style={styles.heroStatItem}>
            <Text style={styles.heroStatVal}>8</Text>
            <Text style={styles.heroStatLabel}>Reward diklaim</Text>
          </View>
        </View>
      </LinearGradient>

      {/* Tabs */}
      <View style={styles.tabs}>
        {[
          { key: 'catalog', label: '🎁 Katalog' },
          { key: 'history', label: '📋 Riwayat' },
          { key: 'missions', label: '🎯 Misi' },
        ].map(t => (
          <TouchableOpacity
            key={t.key}
            style={[styles.tab, tab === t.key && styles.tabActive]}
            onPress={() => setTab(t.key)}
          >
            <Text style={[styles.tabText, tab === t.key && styles.tabTextActive]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>

        {/* CATALOG */}
        {tab === 'catalog' && (
          <>
            <View style={styles.rewardGrid}>
              {rewardItems.map(item => (
                <RewardCard key={item.id} item={item} userPoints={points} onRedeem={handleRedeem} />
              ))}
            </View>
            <View style={styles.tipBanner}>
              <Text style={styles.tipText}>💡 Semakin banyak sampah yang dipilah, semakin banyak poin yang kamu dapatkan. Organik = 25 pts/kg, Plastik = 100 pts/kg, Elektronik = 375 pts/kg.</Text>
            </View>
          </>
        )}

        {/* HISTORY */}
        {tab === 'history' && (
          <>
            <SectionHeader title="Riwayat Poin" />
            {[
              { emoji: '♻️', title: 'Setor Plastik 1,2 kg', pts: 120, date: 'Kemarin 09:30', type: 'earn' },
              { emoji: '🌿', title: 'Setor Organik 0,8 kg', pts: 20, date: '2 hari lalu', type: 'earn' },
              { emoji: '⚡', title: 'Diskon PLN ditukar', pts: 500, date: '3 hari lalu', type: 'spend' },
              { emoji: '💻', title: 'Setor Elektronik 0,4 kg', pts: 150, date: '5 hari lalu', type: 'earn' },
              { emoji: '🏆', title: 'Bonus tantangan RT', pts: 200, date: '1 minggu lalu', type: 'earn' },
              { emoji: '🛍️', title: 'Voucher belanja ditukar', pts: 800, date: '2 minggu lalu', type: 'spend' },
            ].map((h, i) => <HistoryItem key={i} {...h} />)}
          </>
        )}

        {/* MISSIONS */}
        {tab === 'missions' && (
          <>
            <SectionHeader title="Misi Harian" />
            {[
              { emoji: '📸', title: 'Scan 3 item sampah', pts: 30, done: 2, total: 3 },
              { emoji: '🤝', title: 'Like 2 postingan komunitas', pts: 10, done: 2, total: 2 },
              { emoji: '🌿', title: 'Setor sampah organik', pts: 25, done: 0, total: 1 },
            ].map((m, i) => (
              <View key={i} style={styles.missionCard}>
                <Text style={{ fontSize: 28 }}>{m.emoji}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.missionTitle}>{m.title}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 }}>
                    <View style={styles.missionTrack}>
                      <View style={[styles.missionFill, {
                        width: `${(m.done / m.total) * 100}%`,
                        backgroundColor: m.done >= m.total ? Colors.success : Colors.primary,
                      }]} />
                    </View>
                    <Text style={styles.missionProg}>{m.done}/{m.total}</Text>
                  </View>
                </View>
                <View style={[styles.missionPts, {
                  backgroundColor: m.done >= m.total ? Colors.successSoft : Colors.primarySoft,
                }]}>
                  {m.done >= m.total
                    ? <Text style={{ fontSize: 16 }}>✅</Text>
                    : <Text style={[styles.missionPtsText, { color: Colors.primary }]}>+{m.pts}</Text>
                  }
                </View>
              </View>
            ))}

            <SectionHeader title="Misi Mingguan" />
            {[
              { emoji: '🏆', title: 'Setor total 3 kg sampah pilah', pts: 100, done: 1.8, total: 3 },
              { emoji: '👥', title: 'Ajak 1 teman bergabung', pts: 200, done: 0, total: 1 },
            ].map((m, i) => (
              <View key={i} style={styles.missionCard}>
                <Text style={{ fontSize: 28 }}>{m.emoji}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.missionTitle}>{m.title}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 }}>
                    <View style={styles.missionTrack}>
                      <View style={[styles.missionFill, {
                        width: `${Math.min((m.done / m.total) * 100, 100)}%`,
                        backgroundColor: Colors.amber,
                      }]} />
                    </View>
                    <Text style={styles.missionProg}>{m.done}/{m.total}</Text>
                  </View>
                </View>
                <View style={[styles.missionPts, { backgroundColor: Colors.amberSoft }]}>
                  <Text style={[styles.missionPtsText, { color: Colors.amber }]}>+{m.pts}</Text>
                </View>
              </View>
            ))}
          </>
        )}

      </ScrollView>

      <ConfirmModal
        item={selectedItem}
        visible={modalVisible}
        onConfirm={confirmRedeem}
        onCancel={cancelRedeem}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  hero: { paddingTop: 52, paddingBottom: Spacing.xl, alignItems: 'center', paddingHorizontal: Spacing.lg },
  heroLabel: { fontSize: Typography.fontSizeSM, color: 'rgba(255,255,255,0.7)', marginBottom: 4 },
  heroPoints: { fontSize: 52, fontWeight: Typography.weightBlack, color: Colors.white, lineHeight: 56 },
  heroSub: { fontSize: Typography.fontSizeLG, color: 'rgba(255,255,255,0.7)', marginBottom: Spacing.lg },
  heroStats: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xl },
  heroStatItem: { alignItems: 'center' },
  heroStatVal: { fontSize: Typography.fontSizeLG, fontWeight: Typography.weightBold, color: Colors.white },
  heroStatLabel: { fontSize: 10, color: 'rgba(255,255,255,0.6)', marginTop: 2 },
  heroDivider: { width: 1, height: 28, backgroundColor: 'rgba(255,255,255,0.2)' },

  tabs: {
    flexDirection: 'row', paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm, gap: Spacing.sm,
    backgroundColor: Colors.background, borderBottomWidth: 0.5, borderBottomColor: Colors.border,
  },
  tab: {
    flex: 1, paddingVertical: 8, alignItems: 'center',
    borderRadius: Radius.md, backgroundColor: Colors.surfaceAlt,
    borderWidth: 0.5, borderColor: Colors.border,
  },
  tabActive: { backgroundColor: Colors.primarySoft, borderColor: Colors.primaryMid },
  tabText: { fontSize: Typography.fontSizeXS, color: Colors.textMuted, fontWeight: Typography.weightMedium },
  tabTextActive: { color: Colors.primary, fontWeight: Typography.weightBold },

  content: { padding: Spacing.lg, paddingBottom: 100 },

  rewardGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  rewardCard: {
    width: (width - Spacing.lg * 2 - Spacing.sm) / 2,
    backgroundColor: Colors.white, borderRadius: Radius.xl,
    padding: Spacing.md, borderWidth: 0.5, borderColor: Colors.border,
    ...Shadow.sm, position: 'relative', overflow: 'hidden',
  },
  rewardCardDisabled: { opacity: 0.75 },
  rewardIconBox: {
    width: 48, height: 48, borderRadius: Radius.md,
    alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.sm,
  },
  rewardTitle: {
    fontSize: Typography.fontSizeSM, fontWeight: Typography.weightSemiBold,
    color: Colors.textPrimary, marginBottom: 2,
  },
  rewardValue: { fontSize: Typography.fontSizeXS, color: Colors.textMuted, marginBottom: Spacing.sm },
  rewardBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 4 },
  rewardPtsBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: Radius.full },
  rewardPtsText: { fontSize: 11, fontWeight: Typography.weightBold },
  stockBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: Radius.full },
  stockText: { fontSize: 9, fontWeight: Typography.weightSemiBold },
  lockedOverlay: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: 'rgba(255,255,255,0.92)', paddingVertical: 5, alignItems: 'center',
  },
  lockedText: { fontSize: 10, color: Colors.textMuted, fontWeight: Typography.weightMedium },

  tipBanner: {
    marginTop: Spacing.md, backgroundColor: Colors.primarySoft,
    borderRadius: Radius.lg, padding: Spacing.md,
    borderWidth: 0.5, borderColor: Colors.primaryMid,
  },
  tipText: { fontSize: Typography.fontSizeSM, color: Colors.primary, lineHeight: 18 },

  histItem: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.md,
    backgroundColor: Colors.white, borderRadius: Radius.lg,
    padding: Spacing.md, marginBottom: Spacing.sm,
    borderWidth: 0.5, borderColor: Colors.border,
  },
  histIcon: { width: 36, height: 36, borderRadius: Radius.sm, alignItems: 'center', justifyContent: 'center' },
  histTitle: { fontSize: Typography.fontSizeSM, fontWeight: Typography.weightMedium, color: Colors.textPrimary },
  histDate: { fontSize: Typography.fontSizeXS, color: Colors.textMuted, marginTop: 2 },
  histPts: { fontSize: Typography.fontSizeMD, fontWeight: Typography.weightBold },

  missionCard: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.md,
    backgroundColor: Colors.white, borderRadius: Radius.lg,
    padding: Spacing.md, marginBottom: Spacing.sm,
    borderWidth: 0.5, borderColor: Colors.border, ...Shadow.sm,
  },
  missionTitle: { fontSize: Typography.fontSizeSM, fontWeight: Typography.weightMedium, color: Colors.textPrimary },
  missionTrack: { flex: 1, height: 5, backgroundColor: Colors.border, borderRadius: 3, overflow: 'hidden' },
  missionFill: { height: '100%', borderRadius: 3 },
  missionProg: { fontSize: Typography.fontSizeXS, color: Colors.textMuted, width: 28 },
  missionPts: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: Radius.md, alignItems: 'center' },
  missionPtsText: { fontSize: Typography.fontSizeSM, fontWeight: Typography.weightBold },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: Spacing.xl },
  modalCard: { backgroundColor: Colors.white, borderRadius: Radius.xl, padding: Spacing.xl, width: '100%', ...Shadow.lg },
  modalTitle: { fontSize: Typography.fontSizeXL, fontWeight: Typography.weightBold, color: Colors.textPrimary, textAlign: 'center', marginBottom: Spacing.sm },
  modalSub: { fontSize: Typography.fontSizeSM, color: Colors.textSecondary, textAlign: 'center', lineHeight: 20, marginBottom: Spacing.lg },
  modalInfoRow: { flexDirection: 'row', justifyContent: 'space-between', padding: Spacing.md, borderRadius: Radius.md, marginBottom: Spacing.lg },
  modalInfoLabel: { fontSize: Typography.fontSizeSM, color: Colors.textSecondary },
  modalInfoVal: { fontSize: Typography.fontSizeSM, fontWeight: Typography.weightBold, color: Colors.primary },
  modalActions: { flexDirection: 'row', gap: Spacing.sm },
  modalCancel: {
    flex: 1, paddingVertical: 12, borderRadius: Radius.lg,
    borderWidth: 1, borderColor: Colors.border, alignItems: 'center',
  },
  modalCancelText: { fontSize: Typography.fontSizeSM, color: Colors.textSecondary, fontWeight: Typography.weightMedium },
  modalConfirm: { paddingVertical: 12, borderRadius: Radius.lg, alignItems: 'center' },
  modalConfirmText: { fontSize: Typography.fontSizeSM, fontWeight: Typography.weightBold, color: Colors.white },
});
