import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  DataStateView,
  InsightBanner,
  LiveBadge,
  SectionHeader,
} from '../components/UIComponents';
import { VisualMark } from '../components/VisualMark';
import { WasteMapView } from '../components/WasteMapView';
import { useAuth } from '../context/AuthContext';
import { useWasteWise } from '../context/WasteWiseContext';
import { Colors, FontFamily, Radius, Shadow, Spacing, Typography } from '../theme/colors';
import { showNotice } from '../utils/feedback';
import {
  buildGoogleMapsDirectionUrl,
  buildGoogleMapsNearbyUrl,
  calculateDistanceKm,
  formatDistance,
  requestCurrentCoords,
  reverseGeocodeCoords,
} from '../utils/location';
import { useReducedMotion } from '../utils/motion';

const webPointer = Platform.OS === 'web' ? { cursor: 'pointer' } : null;

const DOT_CONFIG = {
  bank: { color: Colors.primary, code: 'BK', label: 'Bank Sampah' },
  hotspot: { color: Colors.accent, code: 'HS', label: 'Hotspot' },
  critical: { color: Colors.danger, code: 'KR', label: 'Kritis' },
  truck: { color: Colors.info, code: 'AR', label: 'Armada' },
};

const FILTERS = ['Semua', 'Bank', 'Hotspot', 'Armada'];

const InfoCard = ({ item, userCoords, onClose, onResolve, resolving }) => {
  if (!item) return null;
  const cfg = DOT_CONFIG[item.type] || DOT_CONFIG.hotspot;
  const canResolve = (item.type === 'hotspot' || item.type === 'critical') && item.status !== 'resolved';
  const distKm = calculateDistanceKm(
    userCoords?.latitude,
    userCoords?.longitude,
    item.latitude,
    item.longitude
  );
  const distLabel = formatDistance(distKm);

  const openNavigation = () => {
    const url = buildGoogleMapsDirectionUrl(item, userCoords);
    Linking.openURL(url).catch(() =>
      showNotice('Tidak Dapat Membuka Peta', 'Aplikasi Google Maps tidak tersedia di perangkat ini.')
    );
  };

  return (
    <View style={[styles.infoCard, item.urgent && item.status !== 'resolved' && styles.infoCardUrgent]}>
      <View style={styles.infoHeaderRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.infoTitle}>{item.name}</Text>
          <Text style={[styles.infoType, { color: cfg.color }]}>
            {cfg.label}, {item.status === 'resolved' ? 'Sudah ditangani' : item.time_label}
            {distLabel ? ` | ${distLabel} dari posisi GPS` : ''}
          </Text>
        </View>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Tutup detail lokasi"
          onPress={onClose}
          style={[styles.closeBtn, webPointer]}
        >
          <Text style={styles.closeBtnText}>Tutup</Text>
        </TouchableOpacity>
      </View>

      {item.address ? <Text style={styles.infoAddress}>Alamat: {item.address}</Text> : null}
      {typeof item.latitude === 'number' && typeof item.longitude === 'number' ? (
        <Text style={[styles.infoCoord, styles.tabular]}>
          Koordinat: {item.latitude.toFixed(5)}, {item.longitude.toFixed(5)}
        </Text>
      ) : (
        <Text style={styles.infoCoord}>Koordinat GPS belum dilampirkan pada titik ini.</Text>
      )}
      {item.description ? <Text style={styles.infoDesc}>{item.description}</Text> : null}

      {item.urgent && item.status !== 'resolved' ? (
        <View style={styles.urgentBadge}>
          <Text style={styles.urgentText}>Status Kritis: Perlu penanganan segera</Text>
        </View>
      ) : null}

      <View style={styles.infoActions}>
        <TouchableOpacity
          accessibilityRole="button"
          style={[styles.infoBtn, { backgroundColor: cfg.color }, webPointer]}
          onPress={openNavigation}
        >
          <Text style={styles.infoBtnText}>Buka Rute Google Maps</Text>
        </TouchableOpacity>
        {canResolve ? (
          <TouchableOpacity
            accessibilityRole="button"
            style={[styles.infoBtnOutline, webPointer]}
            onPress={() => onResolve(item.id)}
            disabled={resolving}
          >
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
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const { user } = useAuth();
  const { mapData, syncing, syncError, realtimeConnected, refreshAll, createMapMarker, resolveMapMarker } =
    useWasteWise();

  const [filter, setFilter] = useState('Semua');
  const [selected, setSelected] = useState(null);
  const [userCoords, setUserCoords] = useState(null);
  const [gpsAddress, setGpsAddress] = useState('');
  const [gpsError, setGpsError] = useState('');
  const [gpsLoading, setGpsLoading] = useState(false);
  const [focusTrigger, setFocusTrigger] = useState(0);

  const [reportModal, setReportModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newAddress, setNewAddress] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newUrgent, setNewUrgent] = useState(false);
  const [reportCoords, setReportCoords] = useState(null);
  const [saving, setSaving] = useState(false);
  const [resolving, setResolving] = useState(false);

  useEffect(() => {
    let active = true;
    requestCurrentCoords({ includeAddress: false, fastFirst: true }).then((res) => {
      if (!active) return;
      if (res.coords) {
        setUserCoords(res.coords);
        setGpsError('');
        reverseGeocodeCoords(res.coords).then((addr) => {
          if (active && addr) setGpsAddress(addr);
        });
      } else if (res.error) {
        setGpsError(res.error);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const refreshGpsLocation = async (centerOnMap = true) => {
    setGpsLoading(true);
    const res = await requestCurrentCoords({ includeAddress: false, fastFirst: false });
    setGpsLoading(false);
    if (res.coords) {
      setUserCoords(res.coords);
      setGpsError('');
      if (centerOnMap) {
        setFocusTrigger((n) => n + 1);
      }
      reverseGeocodeCoords(res.coords).then((addr) => {
        if (addr) {
          setGpsAddress(addr);
        }
      });
      return res;
    }
    setGpsError(res.error || 'GPS belum aktif.');
    return res;
  };

  const openNearbyInGoogleMaps = () => {
    const url = buildGoogleMapsNearbyUrl(userCoords, 'bank sampah');
    Linking.openURL(url).catch(() =>
      showNotice('Tidak Dapat Membuka Maps', 'Aplikasi Google Maps tidak tersedia di perangkat ini.')
    );
  };

  const openReportModal = async () => {
    setReportCoords(userCoords);
    if (gpsAddress && !newAddress) {
      setNewAddress(gpsAddress);
    }
    setReportModal(true);
    if (!userCoords) {
      const res = await refreshGpsLocation(false);
      if (res.coords) {
        setReportCoords(res.coords);
        if (res.addressText && !newAddress) {
          setNewAddress(res.addressText);
        }
      }
    }
  };

  const refreshModalGps = async () => {
    const res = await refreshGpsLocation(false);
    if (res.coords) {
      setReportCoords(res.coords);
      if (res.addressText) {
        setNewAddress(res.addressText);
      }
    }
  };

  const markers = mapData?.markers || [];
  const filtered = markers
    .filter((h) => {
      if (filter === 'Semua') return true;
      if (filter === 'Bank') return h.type === 'bank';
      if (filter === 'Hotspot') return h.type === 'hotspot' || h.type === 'critical';
      if (filter === 'Armada') return h.type === 'truck';
      return true;
    })
    .slice()
    .sort((a, b) => {
      if (!userCoords) return 0;
      const dA = calculateDistanceKm(userCoords.latitude, userCoords.longitude, a.latitude, a.longitude);
      const dB = calculateDistanceKm(userCoords.latitude, userCoords.longitude, b.latitude, b.longitude);
      if (dA === null && dB === null) return 0;
      if (dA === null) return 1;
      if (dB === null) return -1;
      return dA - dB;
    });

  const summary = mapData?.summary || {
    bank_count: 0,
    hotspot_count: 0,
    truck_count: 0,
    member_count: 0,
  };

  const containerMaxWidth = Math.min(720, width - Spacing.lg * 2);
  const statItemWidth = width < 360 ? '100%' : width >= 680 ? '23.5%' : '48.5%';

  const handleSubmitHotspot = async () => {
    if (!newName.trim()) {
      showNotice('Nama Lokasi Wajib', 'Masukkan nama titik atau lokasi timbulan sampah.');
      return;
    }
    setSaving(true);
    try {
      const coordsToSave = reportCoords || userCoords;
      const created = await createMapMarker({
        name: newName.trim(),
        marker_type: newUrgent ? 'critical' : 'hotspot',
        address: newAddress.trim(),
        description: newDesc.trim(),
        urgent: newUrgent,
        latitude: coordsToSave ? coordsToSave.latitude : undefined,
        longitude: coordsToSave ? coordsToSave.longitude : undefined,
      });
      setReportModal(false);
      setNewName('');
      setNewAddress('');
      setNewDesc('');
      setNewUrgent(false);
      setSelected(created);
      showNotice(
        'Laporan Tersimpan',
        coordsToSave
          ? 'Titik hotspot baru beserta koordinat GPS langsung tampil di peta.'
          : 'Titik hotspot baru langsung tampil di peta.'
      );
    } catch (err) {
      showNotice('Gagal Melapor', err.message || 'Coba ulangi.');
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

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingTop: Math.max(24, insets.top + 14), paddingBottom: Math.max(96, insets.bottom + 84) },
        ]}
        refreshControl={
          <RefreshControl refreshing={syncing} onRefresh={() => refreshAll()} colors={[Colors.primary]} />
        }
      >
        <View style={styles.innerWrap}>
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <Text accessibilityRole="header" style={styles.headerTitle}>Peta Persebaran</Text>
                <LiveBadge label={realtimeConnected ? 'Terhubung' : 'Sinkron'} online={realtimeConnected} />
              </View>
              <Text style={styles.headerSub}>
                {gpsAddress || user?.kelurahan || 'Kec. Medan Baru'}
              </Text>
            </View>
            <TouchableOpacity
              accessibilityRole="button"
              style={[styles.addBtn, webPointer]}
              onPress={openReportModal}
            >
              <Text style={styles.addBtnText}>Lapor Titik</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.gpsBar}>
            <View style={{ flex: 1 }}>
              <Text style={styles.gpsTitle}>
                {userCoords ? 'GPS Perangkat Aktif' : 'Lokasi GPS Belum Terhubung'}
              </Text>
              <Text style={[styles.gpsSub, userCoords && styles.tabular]}>
                {userCoords
                  ? `${userCoords.latitude.toFixed(5)}, ${userCoords.longitude.toFixed(5)}`
                  : gpsError || 'Tekan Aktifkan GPS untuk membaca koordinat HP Anda.'}
              </Text>
            </View>
            <View style={styles.gpsActions}>
              <TouchableOpacity
                accessibilityRole="button"
                style={[styles.gpsBtn, webPointer]}
                onPress={() => refreshGpsLocation(true)}
                disabled={gpsLoading}
              >
                <Text style={styles.gpsBtnText}>
                  {gpsLoading ? 'Mencari...' : userCoords ? 'Pusatkan GPS' : 'Aktifkan GPS'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                style={[styles.gmapsBtn, webPointer]}
                onPress={openNearbyInGoogleMaps}
              >
                <Text style={styles.gmapsBtnText}>Google Maps</Text>
              </TouchableOpacity>
            </View>
          </View>

          {syncError && !mapData ? (
            <DataStateView
              kind="error"
              title="Gagal memuat data peta"
              message={syncError}
              actionLabel="Coba Lagi"
              onAction={() => refreshAll()}
            />
          ) : null}

          {!mapData && syncing ? (
            <DataStateView
              kind="loading"
              title="Memuat titik peta wilayah"
              message="Mengambil posisi Bank Sampah, armada, dan laporan hotspot..."
            />
          ) : null}

          {mapData ? (
            <>
              <View style={styles.mapCard}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filtersWrap}>
                  <View style={styles.filters}>
                    {FILTERS.map((f) => {
                      const active = filter === f;
                      return (
                        <TouchableOpacity
                          key={f}
                          accessibilityRole="button"
                          accessibilityState={{ selected: active }}
                          style={[styles.filterBtn, active && styles.filterActive, webPointer]}
                          onPress={() => setFilter(f)}
                        >
                          <Text style={[styles.filterText, active && styles.filterTextActive]}>{f}</Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </ScrollView>

                <WasteMapView
                  markers={filtered}
                  userCoords={userCoords}
                  selectedMarker={selected}
                  onSelectMarker={setSelected}
                  dotConfig={DOT_CONFIG}
                  reducedMotion={reducedMotion}
                  focusTrigger={focusTrigger}
                  mapWidth={containerMaxWidth}
                />

                <View style={styles.legend}>
                  {Object.entries(DOT_CONFIG).map(([k, v]) => (
                    <View key={k} style={styles.legendItem}>
                      <VisualMark icon={k} size={24} />
                      <Text style={styles.legendLabel}>{v.label}</Text>
                    </View>
                  ))}
                  {userCoords ? (
                    <View style={styles.legendItem}>
                      <View style={[styles.legendBadge, { backgroundColor: Colors.info }]}>
                        <Text style={styles.legendCode}>GPS</Text>
                      </View>
                      <Text style={styles.legendLabel}>Posisi Anda</Text>
                    </View>
                  ) : null}
                </View>
              </View>

              {selected ? (
                <InfoCard
                  item={selected}
                  userCoords={userCoords}
                  onClose={() => setSelected(null)}
                  onResolve={handleResolve}
                  resolving={resolving}
                />
              ) : null}

              <InsightBanner
                title={mapData.alert?.title || 'Status Hotspot Wilayah'}
                message={mapData.alert?.message || 'Tidak ada laporan aktif saat ini.'}
                tone="warning"
              />

              <SectionHeader title="Ringkasan Area" />
              <View style={styles.areaStats}>
                {[
                  { label: 'Bank Sampah', val: String(summary.bank_count), color: Colors.primary },
                  { label: 'Hotspot Aktif', val: String(summary.hotspot_count), color: Colors.accent },
                  { label: 'Armada', val: String(summary.truck_count), color: Colors.info },
                  { label: 'Warga Terdaftar', val: String(summary.member_count), color: Colors.textPrimary },
                ].map((s) => (
                  <View key={s.label} style={[styles.areaStatCard, { width: statItemWidth }]}>
                    <Text style={[styles.areaStatVal, styles.tabular, { color: s.color }]}>{s.val}</Text>
                    <Text style={styles.areaStatLabel}>{s.label}</Text>
                  </View>
                ))}
              </View>

              <SectionHeader title={`Daftar Titik (${filtered.length})`} />
              {filtered.length === 0 ? (
                <DataStateView
                  kind="empty"
                  title="Tidak ada titik pada filter ini"
                  message="Ubah filter kategori di atas atau tambahkan laporan titik baru."
                  actionLabel="Tampilkan Semua"
                  onAction={() => setFilter('Semua')}
                />
              ) : (
                <View style={styles.markerList}>
                  {filtered.map((item, idx) => {
                    const cfg = DOT_CONFIG[item.type] || DOT_CONFIG.hotspot;
                    const isSelected = selected?.id === item.id;
                    const distKm = calculateDistanceKm(
                      userCoords?.latitude,
                      userCoords?.longitude,
                      item.latitude,
                      item.longitude
                    );
                    const distLabel = formatDistance(distKm);

                    return (
                      <TouchableOpacity
                        key={item.id}
                        accessibilityRole="button"
                        accessibilityState={{ selected: isSelected }}
                        style={[
                          styles.markerRow,
                          idx < filtered.length - 1 && styles.markerRowBorder,
                          item.urgent && item.status !== 'resolved' && styles.markerRowUrgent,
                          isSelected && styles.markerRowSelected,
                          webPointer,
                        ]}
                        onPress={() => setSelected(item)}
                      >
                        <VisualMark
                          icon={item.status === 'resolved' ? 'bank' : item.type}
                          size={40}
                        />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.markerName}>{item.name}</Text>
                          <Text style={styles.markerMeta}>
                            {cfg.label}
                            {distLabel ? ` | ${distLabel}` : ''}
                            {', '}
                            {item.status === 'resolved' ? 'Selesai ditangani' : item.address || item.time_label}
                          </Text>
                        </View>
                        <Text style={styles.markerAction}>Detail</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </>
          ) : null}
        </View>
      </ScrollView>

      <Modal
        visible={reportModal}
        transparent
        animationType={reducedMotion ? 'none' : 'fade'}
        onRequestClose={() => setReportModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text accessibilityRole="header" style={styles.modalTitle}>Laporkan Titik Hotspot</Text>

            <View style={styles.modalGpsRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalGpsLabel}>Koordinat GPS Laporan</Text>
                <Text style={[styles.modalGpsVal, reportCoords && styles.tabular]}>
                  {reportCoords
                    ? `${reportCoords.latitude.toFixed(5)}, ${reportCoords.longitude.toFixed(5)}`
                    : 'Koordinat belum terbaca'}
                </Text>
              </View>
              <TouchableOpacity
                accessibilityRole="button"
                style={[styles.modalGpsBtn, webPointer]}
                onPress={refreshModalGps}
                disabled={gpsLoading}
              >
                <Text style={styles.modalGpsBtnText}>
                  {gpsLoading ? 'Mencari...' : 'Perbarui GPS'}
                </Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.fieldLabel}>Nama Lokasi</Text>
            <TextInput
              accessibilityLabel="Nama Lokasi"
              style={styles.modalInput}
              placeholder="Contoh: Sudut Jalan Mawar"
              placeholderTextColor={Colors.textMuted}
              value={newName}
              onChangeText={setNewName}
            />

            <Text style={styles.fieldLabel}>Alamat atau RT (opsional)</Text>
            <TextInput
              accessibilityLabel="Alamat atau RT"
              style={styles.modalInput}
              placeholder="Contoh: RT.05 Kel. Medan Baru"
              placeholderTextColor={Colors.textMuted}
              value={newAddress}
              onChangeText={setNewAddress}
            />

            <Text style={styles.fieldLabel}>Keterangan Kondisi</Text>
            <TextInput
              accessibilityLabel="Keterangan Kondisi"
              style={[styles.modalInput, { minHeight: 78, textAlignVertical: 'top', paddingTop: 10 }]}
              placeholder="Jelaskan kondisi timbulan sampah..."
              placeholderTextColor={Colors.textMuted}
              multiline
              value={newDesc}
              onChangeText={setNewDesc}
            />

            <View style={styles.modalSwitchRow}>
              <Text style={styles.modalSwitchLabel}>Tandai sebagai Status Kritis</Text>
              <Switch
                accessibilityLabel="Tandai sebagai Status Kritis"
                value={newUrgent}
                onValueChange={setNewUrgent}
                trackColor={{ false: Colors.border, true: Colors.dangerBorder }}
                thumbColor={newUrgent ? Colors.danger : Colors.surface}
              />
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                accessibilityRole="button"
                style={[styles.modalCancel, webPointer]}
                onPress={() => setReportModal(false)}
              >
                <Text style={styles.modalCancelText}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                style={[styles.modalSave, webPointer]}
                onPress={handleSubmitHotspot}
                disabled={saving}
              >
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
  content: { paddingHorizontal: Spacing.lg, alignItems: 'center' },
  innerWrap: { width: '100%', maxWidth: 720 },
  tabular: { fontVariant: ['tabular-nums'] },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
    gap: 10,
  },
  headerTitle: {
    fontFamily: FontFamily.extraBold,
    fontSize: Typography.fontSize2XL,
    color: Colors.textPrimary,
    includeFontPadding: false,
  },
  headerSub: { fontFamily: FontFamily.regular, fontSize: Typography.fontSizeSM, color: Colors.textMuted, marginTop: 2, includeFontPadding: false },
  addBtn: {
    backgroundColor: Colors.primaryDark,
    paddingHorizontal: 14,
    minHeight: 44,
    flexShrink: 0,
    justifyContent: 'center',
    borderRadius: Radius.md,
  },
  addBtnText: { fontFamily: FontFamily.bold, color: Colors.white, fontSize: 13, includeFontPadding: false },

  gpsBar: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
  },
  gpsTitle: { fontFamily: FontFamily.bold, fontSize: Typography.fontSizeSM, color: Colors.textPrimary, includeFontPadding: false },
  gpsSub: { fontFamily: FontFamily.regular, fontSize: Typography.fontSizeXS, color: Colors.textMuted, marginTop: 2, includeFontPadding: false },
  gpsActions: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  gpsBtn: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: Radius.md,
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: Colors.primaryMid,
    justifyContent: 'center',
  },
  gpsBtnText: { fontFamily: FontFamily.bold, fontSize: 12, color: Colors.primary, includeFontPadding: false },
  gmapsBtn: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: Radius.md,
    backgroundColor: Colors.infoSoft,
    borderWidth: 1,
    borderColor: Colors.info,
    justifyContent: 'center',
  },
  gmapsBtnText: { fontFamily: FontFamily.bold, fontSize: 12, color: Colors.info, includeFontPadding: false },

  mapCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
    marginBottom: Spacing.md,
  },
  filtersWrap: { borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  filters: { flexDirection: 'row', gap: 8, padding: Spacing.sm, paddingHorizontal: Spacing.md },
  filterBtn: {
    paddingHorizontal: 14,
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: Radius.md,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.borderControl,
  },
  filterActive: { backgroundColor: Colors.primarySoft, borderColor: Colors.primary, borderWidth: 2 },
  filterText: { fontFamily: FontFamily.semiBold, fontSize: Typography.fontSizeSM, color: Colors.textSecondary, includeFontPadding: false },
  filterTextActive: { fontFamily: FontFamily.bold, color: Colors.primary },

  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    padding: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.sm,
  },
  legendCode: { fontFamily: FontFamily.extraBold, fontSize: 10, color: Colors.white, includeFontPadding: false },
  legendLabel: { fontFamily: FontFamily.semiBold, fontSize: Typography.fontSizeXS, color: Colors.textSecondary, includeFontPadding: false },

  infoCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.md,
    ...Shadow.md,
  },
  infoCardUrgent: {
    borderLeftWidth: 4,
    borderLeftColor: Colors.danger,
  },
  infoHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  infoTitle: { fontFamily: FontFamily.bold, fontSize: Typography.fontSizeLG, color: Colors.textPrimary, includeFontPadding: false },
  infoType: { fontFamily: FontFamily.bold, fontSize: Typography.fontSizeXS, marginTop: 2, includeFontPadding: false },
  infoAddress: { fontFamily: FontFamily.regular, fontSize: 13, color: Colors.textSecondary, marginTop: 8, includeFontPadding: false },
  infoCoord: { fontFamily: FontFamily.regular, fontSize: 12, color: Colors.textMuted, marginTop: 3, includeFontPadding: false },
  infoDesc: { fontFamily: FontFamily.regular, fontSize: 13, color: Colors.textMuted, marginTop: 4, lineHeight: 19, includeFontPadding: false },
  closeBtn: {
    minHeight: 44,
    minWidth: 58,
    paddingHorizontal: 10,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: { fontFamily: FontFamily.bold, fontSize: 12, color: Colors.textPrimary, includeFontPadding: false },
  urgentBadge: {
    backgroundColor: Colors.dangerSoft,
    borderRadius: Radius.sm,
    padding: Spacing.sm,
    marginTop: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.dangerBorder,
  },
  urgentText: { fontFamily: FontFamily.bold, fontSize: Typography.fontSizeXS, color: Colors.danger, includeFontPadding: false },
  infoActions: { flexDirection: 'row', gap: 8, marginTop: Spacing.md },
  infoBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoBtnText: { fontFamily: FontFamily.bold, color: Colors.white, fontSize: Typography.fontSizeSM, includeFontPadding: false },
  infoBtnOutline: {
    flex: 1,
    minHeight: 46,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.success,
  },
  infoBtnOutlineText: { fontFamily: FontFamily.bold, fontSize: Typography.fontSizeSM, includeFontPadding: false },

  areaStats: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: Spacing.md },
  areaStatCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  areaStatVal: { fontFamily: FontFamily.extraBold, fontSize: Typography.fontSize2XL, includeFontPadding: false },
  areaStatLabel: { fontFamily: FontFamily.medium, fontSize: Typography.fontSizeXS, color: Colors.textMuted, marginTop: 2, includeFontPadding: false },

  markerList: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  markerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: Spacing.md,
    minHeight: 60,
  },
  markerRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  markerRowUrgent: {
    borderLeftWidth: 3,
    borderLeftColor: Colors.danger,
  },
  markerRowSelected: {
    backgroundColor: Colors.primarySoft,
  },
  markerTag: {
    width: 34,
    height: 34,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markerTagText: { fontFamily: FontFamily.extraBold, fontSize: 11, color: Colors.white, includeFontPadding: false },
  markerName: { fontFamily: FontFamily.bold, fontSize: Typography.fontSizeMD, color: Colors.textPrimary, includeFontPadding: false },
  markerMeta: { fontFamily: FontFamily.regular, fontSize: Typography.fontSizeXS, color: Colors.textMuted, marginTop: 2, includeFontPadding: false },
  markerAction: { fontFamily: FontFamily.bold, fontSize: 12, color: Colors.primary, flexShrink: 0, includeFontPadding: false },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(20, 34, 23, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: 20,
    ...Shadow.lg,
  },
  modalTitle: { fontSize: 18, fontWeight: '800', color: Colors.textPrimary, marginBottom: 14 },
  modalGpsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: Radius.md,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 12,
  },
  modalGpsLabel: { fontSize: 11, fontWeight: '700', color: Colors.textMuted },
  modalGpsVal: { fontSize: 12, fontWeight: '700', color: Colors.textPrimary, marginTop: 2 },
  modalGpsBtn: {
    minHeight: 44,
    paddingHorizontal: 10,
    borderRadius: Radius.sm,
    backgroundColor: Colors.primarySoft,
    justifyContent: 'center',
  },
  modalGpsBtnText: { fontSize: 12, fontWeight: '700', color: Colors.primary },
  fieldLabel: { fontSize: 13, fontWeight: '700', color: Colors.textPrimary, marginBottom: 6 },
  modalInput: {
    borderWidth: 1,
    borderColor: Colors.borderControl,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    minHeight: 46,
    fontSize: 14,
    color: Colors.textPrimary,
    marginBottom: 12,
  },
  modalSwitchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    minHeight: 44,
  },
  modalSwitchLabel: { fontSize: 13, fontWeight: '700', color: Colors.textPrimary },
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
});
