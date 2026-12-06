import { useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  Linking,
  Modal,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { AIInsightBanner, LiveBadge, SectionHeader } from '../components/UIComponents';
import { useAuth } from '../context/AuthContext';
import { useWasteWise } from '../context/WasteWiseContext';
import { Colors, Radius, Shadow, Spacing, Typography } from '../theme/colors';
import { showNotice } from '../utils/feedback';

const { width } = Dimensions.get('window');
const MAP_HEIGHT = 260;

const DOT_CONFIG = {
  bank: { color: Colors.primary, emoji: '🏦', label: 'Bank Sampah' },
  hotspot: { color: Colors.amber, emoji: '⚠️', label: 'Hotspot' },
  critical: { color: Colors.coral, emoji: '🚨', label: 'Kritis' },
  truck: { color: Colors.blue, emoji: '🚛', label: 'Armada' },
};

const FILTERS = ['Semua', 'Bank', 'Hotspot', 'Armada'];

const MapDot = ({ item, onPress, selected }) => {
  const cfg = DOT_CONFIG[item.type] || DOT_CONFIG.hotspot;
  const mapW = width - Spacing.lg * 2;
  const left = item.x * mapW - 12;
  const top = item.y * MAP_HEIGHT - 12;
  return (
    <TouchableOpacity
      style={[
        styles.mapDot,
        { left, top, backgroundColor: item.status === 'resolved' ? Colors.success : cfg.color, borderColor: Colors.white },
        selected && { transform: [{ scale: 1.3 }] },
      ]}
      onPress={() => onPress(item)}
      activeOpacity={0.85}
    >
      <Text style={{ fontSize: 10 }}>{item.status === 'resolved' ? '✓' : cfg.emoji}</Text>
    </TouchableOpacity>
  );
};

const InfoCard = ({ item, onClose, onResolve, resolving }) => {
  if (!item) return null;
  const cfg = DOT_CONFIG[item.type] || DOT_CONFIG.hotspot;
  const canResolve = (item.type === 'hotspot' || item.type === 'critical') && item.status !== 'resolved';

  const openNavigation = () => {
    const query =
      item.latitude && item.longitude
        ? `${item.latitude},${item.longitude}`
        : encodeURIComponent(`${item.name} ${item.address || 'Medan'}`);
    Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${query}`).catch(() =>
      showNotice('Tidak Dapat Membuka Peta', 'Aplikasi Maps tidak tersedia di perangkat ini.')
    );
  };

  return (
    <View style={[styles.infoCard, { borderColor: cfg.color + '40' }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
          <Text style={{ fontSize: 24 }}>{cfg.emoji}</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.infoTitle}>{item.name}</Text>
            <Text style={[styles.infoType, { color: cfg.color }]}>
              {cfg.label} · {item.status === 'resolved' ? 'Sudah Ditangani' : item.time_label}
            </Text>
          </View>
        </View>
        <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
          <Text style={styles.closeBtnText}>✕</Text>
        </TouchableOpacity>
      </View>

      {item.address ? <Text style={styles.infoAddress}>📍 {item.address}</Text> : null}
      {item.description ? <Text style={styles.infoDesc}>{item.description}</Text> : null}

      {item.urgent && item.status !== 'resolved' ? (
        <View style={styles.urgentBadge}>
          <Text style={styles.urgentText}>⚠ Perlu penanganan segera — tercatat di server</Text>
        </View>
      ) : null}

      <View style={styles.infoActions}>
        <TouchableOpacity style={[styles.infoBtn, { backgroundColor: cfg.color }]} onPress={openNavigation}>
          <Text style={styles.infoBtnText}>Navigasi Maps</Text>
        </TouchableOpacity>
        {canResolve ? (
          <TouchableOpacity style={styles.infoBtnOutline} onPress={() => onResolve(item.id)} disabled={resolving}>
            {resolving ? (
              <ActivityIndicator size="small" color={Colors.success} />
            ) : (
              <Text style={[styles.infoBtnOutlineText, { color: Colors.success }]}>Tandai Selesai</Text>
            )}
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
};

export default function MapScreen() {
  const { user } = useAuth();
  const { mapData, realtimeConnected, createMapMarker, resolveMapMarker } = useWasteWise();

  const [filter, setFilter] = useState('Semua');
  const [selected, setSelected] = useState(null);
  const [reportModal, setReportModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newAddress, setNewAddress] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newUrgent, setNewUrgent] = useState(false);
  const [saving, setSaving] = useState(false);
  const [resolving, setResolving] = useState(false);

  const markers = mapData?.markers || [];
  const filtered = markers.filter((h) => {
    if (filter === 'Semua') return true;
    if (filter === 'Bank') return h.type === 'bank';
    if (filter === 'Hotspot') return h.type === 'hotspot' || h.type === 'critical';
    if (filter === 'Armada') return h.type === 'truck';
    return true;
  });

  const summary = mapData?.summary || {
    bank_count: 0,
    hotspot_count: 0,
    truck_count: 0,
    member_count: 0,
  };

  const handleSubmitHotspot = async () => {
    if (!newName.trim()) {
      showNotice('Nama Lokasi Wajib', 'Masukkan nama titik atau lokasi tumpukan sampah.');
      return;
    }
    setSaving(true);
    try {
      const created = await createMapMarker({
        name: newName.trim(),
        marker_type: newUrgent ? 'critical' : 'hotspot',
        address: newAddress.trim(),
        description: newDesc.trim(),
        urgent: newUrgent,
      });
      setReportModal(false);
      setNewName('');
      setNewAddress('');
      setNewDesc('');
      setNewUrgent(false);
      setSelected(created);
      showNotice('Berhasil Dilaporkan', 'Titik hotspot langsung tersimpan di MySQL dan muncul di peta!');
    } catch (err) {
      showNotice('Gagal Melapor', err.message || 'Coba lagi.');
    } finally {
      setSaving(false);
    }
  };

  const handleResolve = async (markerId) => {
    setResolving(true);
    try {
      const updated = await resolveMapMarker(markerId);
      setSelected(updated);
    } catch (err) {
      showNotice('Gagal Memperbarui', err.message);
    } finally {
      setResolving(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>Peta Persebaran</Text>
            <Text style={styles.headerSub}>{user?.kelurahan || 'Kec. Medan Baru'} · Real-time DB</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <TouchableOpacity style={styles.addBtn} onPress={() => setReportModal(true)}>
              <Text style={styles.addBtnText}>+ Lapor Titik</Text>
            </TouchableOpacity>
            <LiveBadge label={realtimeConnected ? 'Live' : 'Sync'} online={realtimeConnected} />
          </View>
        </View>

        <View style={styles.mapCard}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filtersWrap}>
            <View style={styles.filters}>
              {FILTERS.map((f) => (
                <TouchableOpacity
                  key={f}
                  style={[styles.filterBtn, filter === f && styles.filterActive]}
                  onPress={() => setFilter(f)}
                >
                  <Text style={[styles.filterText, filter === f && styles.filterTextActive]}>{f}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>

          <View style={styles.mapArea}>
            {[0.25, 0.5, 0.75].map((v) => (
              <View key={`h-${v}`} style={[styles.gridLineH, { top: v * MAP_HEIGHT }]} />
            ))}
            {[0.25, 0.5, 0.75].map((v) => (
              <View key={`v-${v}`} style={[styles.gridLineV, { left: v * (width - Spacing.lg * 2) }]} />
            ))}

            <View style={styles.roadH} />
            <View style={styles.roadV} />

            {filtered.map((h) => (
              <MapDot
                key={h.id}
                item={h}
                selected={selected?.id === h.id}
                onPress={setSelected}
              />
            ))}

            <View
              style={[
                styles.userDot,
                {
                  left: 0.5 * (width - Spacing.lg * 2) - 10,
                  top: 0.52 * MAP_HEIGHT - 10,
                },
              ]}
            >
              <View style={styles.userDotInner} />
            </View>
          </View>

          <View style={styles.legend}>
            {Object.entries(DOT_CONFIG).map(([k, v]) => (
              <View key={k} style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: v.color }]} />
                <Text style={styles.legendLabel}>{v.label}</Text>
              </View>
            ))}
          </View>
        </View>

        {selected ? (
          <InfoCard
            item={selected}
            onClose={() => setSelected(null)}
            onResolve={handleResolve}
            resolving={resolving}
          />
        ) : null}

        <AIInsightBanner
          title={mapData?.alert?.title || 'Pantauan Hotspot Real-time'}
          message={
            mapData?.alert?.message ||
            'Setiap laporan hotspot dari tab Scan atau tombol + Lapor Titik langsung tampil di peta ini.'
          }
          icon="⚠"
          color={Colors.amber}
        />

        <SectionHeader title="Ringkasan Area (Real-time DB)" />
        <View style={styles.areaStats}>
          {[
            { label: 'Bank Sampah Aktif', val: String(summary.bank_count), color: Colors.primary, emoji: '🏦' },
            { label: 'Hotspot Aktif', val: String(summary.hotspot_count), color: Colors.amber, emoji: '⚠️' },
            { label: 'Armada Beroperasi', val: String(summary.truck_count), color: Colors.blue, emoji: '🚛' },
            { label: 'Warga Terdaftar', val: String(summary.member_count), color: Colors.purple, emoji: '👥' },
          ].map((s, i) => (
            <View key={i} style={styles.areaStatCard}>
              <Text style={{ fontSize: 22 }}>{s.emoji}</Text>
              <Text style={[styles.areaStatVal, { color: s.color }]}>{s.val}</Text>
              <Text style={styles.areaStatLabel}>{s.label}</Text>
            </View>
          ))}
        </View>
      </ScrollView>

      <Modal visible={reportModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Laporkan Titik Hotspot</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Nama lokasi (mis. Sudut Jalan Mawar)"
              value={newName}
              onChangeText={setNewName}
            />
            <TextInput
              style={styles.modalInput}
              placeholder="Alamat / RT (opsional)"
              value={newAddress}
              onChangeText={setNewAddress}
            />
            <TextInput
              style={[styles.modalInput, { height: 70, textAlignVertical: 'top' }]}
              placeholder="Keterangan kondisi sampah..."
              multiline
              value={newDesc}
              onChangeText={setNewDesc}
            />
            <View style={styles.modalSwitchRow}>
              <Text style={styles.modalSwitchLabel}>Status Kritis / Darurat</Text>
              <Switch value={newUrgent} onValueChange={setNewUrgent} />
            </View>
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.modalCancel} onPress={() => setReportModal(false)}>
                <Text style={styles.modalCancelText}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalSave} onPress={handleSubmitHotspot} disabled={saving}>
                <Text style={styles.modalSaveText}>{saving ? 'Menyimpan...' : 'Kirim Laporan'}</Text>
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
  content: { padding: Spacing.lg, paddingTop: 52, paddingBottom: 100 },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: Spacing.lg,
  },
  headerTitle: {
    fontSize: Typography.fontSizeXL,
    fontWeight: Typography.weightBold,
    color: Colors.textPrimary,
  },
  headerSub: { fontSize: Typography.fontSizeSM, color: Colors.textMuted, marginTop: 2 },
  addBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
  },
  addBtnText: { color: '#fff', fontSize: 11, fontWeight: '700' },

  mapCard: {
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    borderWidth: 0.5,
    borderColor: Colors.border,
    overflow: 'hidden',
    marginBottom: Spacing.lg,
    ...Shadow.md,
  },
  filtersWrap: { borderBottomWidth: 0.5, borderBottomColor: Colors.border },
  filters: { flexDirection: 'row', gap: 6, padding: Spacing.sm, paddingHorizontal: Spacing.md },
  filterBtn: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: Radius.full,
    backgroundColor: Colors.surfaceAlt,
    borderWidth: 0.5,
    borderColor: Colors.border,
  },
  filterActive: { backgroundColor: Colors.primarySoft, borderColor: Colors.primaryMid },
  filterText: { fontSize: Typography.fontSizeSM, color: Colors.textMuted },
  filterTextActive: { color: Colors.primary, fontWeight: Typography.weightSemiBold },

  mapArea: {
    height: MAP_HEIGHT,
    width: '100%',
    backgroundColor: Colors.surfaceAlt,
    position: 'relative',
  },
  gridLineH: { position: 'absolute', left: 0, right: 0, height: 0.5, backgroundColor: Colors.border },
  gridLineV: { position: 'absolute', top: 0, bottom: 0, width: 0.5, backgroundColor: Colors.border },
  roadH: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: MAP_HEIGHT * 0.52 - 4,
    height: 8,
    backgroundColor: Colors.border,
    opacity: 0.6,
  },
  roadV: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: (width - Spacing.lg * 2) * 0.35 - 4,
    width: 8,
    backgroundColor: Colors.border,
    opacity: 0.6,
  },
  mapDot: {
    position: 'absolute',
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  userDot: {
    position: 'absolute',
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: Colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.white,
  },
  userDotInner: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.white },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    padding: Spacing.md,
    borderTopWidth: 0.5,
    borderTopColor: Colors.border,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendLabel: { fontSize: Typography.fontSizeXS, color: Colors.textMuted },

  infoCard: {
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    borderWidth: 1,
    marginBottom: Spacing.lg,
    ...Shadow.md,
  },
  infoTitle: { fontSize: Typography.fontSizeMD, fontWeight: Typography.weightSemiBold, color: Colors.textPrimary },
  infoType: { fontSize: Typography.fontSizeXS, fontWeight: Typography.weightMedium, marginTop: 2 },
  infoAddress: { fontSize: 12, color: Colors.textSecondary, marginTop: 8 },
  infoDesc: { fontSize: 12, color: Colors.textMuted, marginTop: 4, lineHeight: 17 },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: { fontSize: 12, color: Colors.textMuted },
  urgentBadge: {
    backgroundColor: Colors.dangerSoft,
    borderRadius: Radius.sm,
    padding: Spacing.sm,
    marginTop: Spacing.sm,
  },
  urgentText: { fontSize: Typography.fontSizeXS, color: Colors.danger, fontWeight: Typography.weightMedium },
  infoActions: { flexDirection: 'row', gap: 8, marginTop: Spacing.md },
  infoBtn: { flex: 1, paddingVertical: 10, borderRadius: Radius.md, alignItems: 'center' },
  infoBtnText: { color: Colors.white, fontSize: Typography.fontSizeSM, fontWeight: Typography.weightSemiBold },
  infoBtnOutline: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: Radius.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  infoBtnOutlineText: { fontSize: Typography.fontSizeSM, fontWeight: Typography.weightSemiBold },

  areaStats: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, marginTop: Spacing.sm },
  areaStatCard: {
    width: (width - Spacing.lg * 2 - Spacing.sm) / 2,
    backgroundColor: Colors.white,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 0.5,
    borderColor: Colors.border,
    gap: 4,
    ...Shadow.sm,
  },
  areaStatVal: { fontSize: Typography.fontSize2XL, fontWeight: Typography.weightBlack },
  areaStatLabel: { fontSize: Typography.fontSizeXS, color: Colors.textMuted },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: { width: '100%', backgroundColor: '#fff', borderRadius: 20, padding: 20 },
  modalTitle: { fontSize: 17, fontWeight: '700', color: Colors.textPrimary, marginBottom: 12 },
  modalInput: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: Colors.textPrimary,
    marginBottom: 10,
  },
  modalSwitchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalSwitchLabel: { fontSize: 13, fontWeight: '600', color: Colors.textPrimary },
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
});
