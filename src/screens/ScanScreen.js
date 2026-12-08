import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Image,
  KeyboardAvoidingView,
  Platform,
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
import { AppIcon } from '../components/AppIcon';
import { DataStateView } from '../components/UIComponents';
import { VisualMark } from '../components/VisualMark';
import { useWasteWise } from '../context/WasteWiseContext';
import { Colors, FontFamily, Radius, Shadow } from '../theme/colors';
import { showNotice } from '../utils/feedback';
import { requestCurrentCoords } from '../utils/location';
import { useReducedMotion } from '../utils/motion';

const webPointer = Platform.OS === 'web' ? { cursor: 'pointer' } : null;

const ITEM_PRESETS = {
  organik: ['Sisa Makanan', 'Sayuran & Buah', 'Daun Kering'],
  plastik: ['Botol PET', 'Gelas Plastik', 'Kemasan Bersih'],
  kertas: ['Kardus Bekas', 'Kertas HVS / Arsip', 'Koran & Majalah'],
  elektronik: ['Baterai Bekas', 'Kabel / Charger', 'Lampu LED'],
};

const WEIGHT_PRESETS = [0.2, 0.5, 1.0, 2.0];

export default function ScanScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const [permission, requestPermission] = useCameraPermissions();
  const { categories, submitScan, refreshAll } = useWasteWise();

  const cameraRef = useRef(null);
  const [scanLineAnim] = useState(() => new Animated.Value(0));

  const [phase, setPhase] = useState('scanning'); // 'scanning' | 'confirm' | 'result'
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [isFlashOn, setIsFlashOn] = useState(false);
  const [capturing, setCapturing] = useState(false);

  const [previewUri, setPreviewUri] = useState(null);
  const [lookupNote, setLookupNote] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState(null);
  const [itemName, setItemName] = useState('Sisa Makanan');
  const [weightInput, setWeightInput] = useState('0.5');
  const [reportHotspot, setReportHotspot] = useState(false);
  const [hotspotName, setHotspotName] = useState('');
  const [hotspotCoords, setHotspotCoords] = useState(null);
  const [gpsStatusText, setGpsStatusText] = useState('');
  const [shareToCommunity, setShareToCommunity] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [savedSummary, setSavedSummary] = useState(null);

  useEffect(() => {
    if (phase === 'scanning' && !reducedMotion) {
      const loop = Animated.loop(
        Animated.sequence([
          Animated.timing(scanLineAnim, { toValue: 1, duration: 2200, useNativeDriver: true }),
          Animated.timing(scanLineAnim, { toValue: 0, duration: 2200, useNativeDriver: true }),
        ])
      );
      loop.start();
      return () => loop.stop();
    }
    return undefined;
  }, [phase, scanLineAnim, reducedMotion]);

  const activeCategory = categories.find((c) => c.id === selectedCategoryId) || categories[0] || null;
  const parsedWeight = Math.max(0, parseFloat(weightInput.replace(',', '.')) || 0);
  const estPoints =
    activeCategory && parsedWeight > 0
      ? Math.max(5, Math.round(parsedWeight * activeCategory.points_per_kg))
      : 0;
  const estXp =
    activeCategory && parsedWeight > 0
      ? Math.max(10, Math.round(parsedWeight * activeCategory.xp_per_kg))
      : 0;
  const estCo2 =
    activeCategory && parsedWeight > 0
      ? (parsedWeight * activeCategory.co2_per_kg).toFixed(2)
      : '0.00';

  const selectCategory = (cat) => {
    setSelectedCategoryId(cat.id);
    const presets = ITEM_PRESETS[cat.slug];
    if (presets?.length) setItemName(presets[0]);
  };

  const resetToScan = () => {
    setPhase('scanning');
    setPreviewUri(null);
    setLookupNote('');
    setFormError('');
    setReportHotspot(false);
    setHotspotName('');
    setShareToCommunity(false);
    setSavedSummary(null);
  };

  const handleCapturePhoto = async () => {
    if (capturing) return;
    if (!cameraRef.current || !isCameraReady) {
      showNotice('Kamera Belum Siap', 'Tunggu sebentar hingga pratinjau kamera aktif.');
      return;
    }
    setCapturing(true);
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.7 });
      if (photo?.uri) setPreviewUri(photo.uri);
      setIsFlashOn(false);
      setFormError('');
      setLookupNote('Foto sampah berhasil diambil. Pilih kategori dan berat untuk melanjutkan.');
      setPhase('confirm');
    } catch {
      showNotice('Gagal Mengambil Foto', 'Pastikan kamera aktif lalu coba tekan Ambil Foto lagi.');
    } finally {
      setCapturing(false);
    }
  };

  const handleToggleFlash = () => {
    if (Platform.OS === 'web') {
      showNotice('Flash Kamera', 'Lampu flash hanya tersedia di perangkat ponsel.');
      return;
    }
    setIsFlashOn((f) => !f);
  };

  const captureHotspotGps = async () => {
    setGpsStatusText('Membaca posisi GPS HP...');
    const res = await requestCurrentCoords({ includeAddress: true });
    if (res.coords) {
      setHotspotCoords(res.coords);
      const areaNote = res.addressText ? ` (${res.addressText})` : '';
      setGpsStatusText(`GPS aktif: ${res.coords.latitude}, ${res.coords.longitude}${areaNote}`);
    } else {
      setGpsStatusText(res.error || 'GPS belum terbaca. Laporan tetap tersimpan tanpa koordinat GPS.');
    }
  };

  const handleToggleHotspot = (enabled) => {
    setReportHotspot(enabled);
    if (enabled && !hotspotCoords) {
      captureHotspotGps();
    }
  };

  const handleSaveToDatabase = async () => {
    setFormError('');
    if (!activeCategory) {
      setFormError('Daftar kategori belum tersedia. Periksa koneksi server lalu coba muat ulang.');
      return;
    }
    if (!itemName.trim()) {
      setFormError('Nama barang sampah wajib diisi.');
      return;
    }
    if (parsedWeight <= 0) {
      setFormError('Masukkan berat sampah lebih dari 0 kg.');
      return;
    }

    setSubmitting(true);
    try {
      const summary = await submitScan({
        category_id: activeCategory.id,
        item_name: itemName.trim(),
        weight_kg: parsedWeight,
        scan_method: 'photo',
        scan_code: '',
        report_hotspot: reportHotspot,
        hotspot_name: hotspotName.trim() || undefined,
        latitude: reportHotspot && hotspotCoords ? hotspotCoords.latitude : undefined,
        longitude: reportHotspot && hotspotCoords ? hotspotCoords.longitude : undefined,
        share_to_community: shareToCommunity,
      });
      setSavedSummary(summary);
      setPhase('result');
    } catch (err) {
      setFormError(err.message || 'Gagal menyimpan catatan ke server.');
    } finally {
      setSubmitting(false);
    }
  };

  const holeSize = Math.min(280, width * 0.68);
  const catCols = width < 340 ? 1 : 2;
  const catCardWidth = catCols === 1 ? '100%' : '48.5%';

  // ── PHASE 1: SCANNING ───────────────────────────────────────────────────────
  if (phase === 'scanning') {
    if (!permission) {
      return (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.permSub}>Memeriksa izin kamera perangkat...</Text>
        </View>
      );
    }

    if (!permission.granted) {
      return (
        <View style={styles.center}>
          <View style={styles.permIconBox}>
            <AppIcon name="camera" size={28} color={Colors.primary} />
          </View>
          <Text accessibilityRole="header" style={styles.permTitle}>
            Akses Kamera Diperlukan untuk Foto Sampah
          </Text>
          <Text style={styles.permSub}>
            Izinkan akses kamera agar kamu bisa mengambil foto sampah sebelum mengisi detail setoran.
          </Text>
          <TouchableOpacity
            accessibilityRole="button"
            style={[styles.allowBtn, webPointer]}
            onPress={requestPermission}
          >
            <Text style={styles.allowBtnText}>Izinkan Akses Kamera</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
        <CameraView
          ref={cameraRef}
          style={StyleSheet.absoluteFill}
          facing="back"
          enableTorch={Platform.OS !== 'web' && isFlashOn}
          onCameraReady={() => setIsCameraReady(true)}
        />

        <View style={StyleSheet.absoluteFill}>
          <View style={[styles.maskOverlay, { paddingTop: Math.max(24, insets.top + 12) }]}>
            <Text accessibilityRole="header" style={styles.headerTitle}>Scan Sampah</Text>
            <Text style={styles.instruction}>
              Arahkan kamera ke sampah yang akan disetor, nyalakan flash bila perlu, lalu tekan Ambil Foto.
            </Text>
          </View>

          <View style={{ flexDirection: 'row', height: holeSize }}>
            <View style={styles.maskOverlay} />
            <View style={{ width: holeSize, height: holeSize }}>
              <View style={[styles.corner, styles.topLeft]} />
              <View style={[styles.corner, styles.topRight]} />
              <View style={[styles.corner, styles.bottomLeft]} />
              <View style={[styles.corner, styles.bottomRight]} />
              <Animated.View
                style={[
                  styles.scanLine,
                  {
                    transform: [
                      {
                        translateY: scanLineAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [0, holeSize - 4],
                        }),
                      },
                    ],
                  },
                ]}
              />
            </View>
            <View style={styles.maskOverlay} />
          </View>

          <View style={[styles.maskOverlay, styles.bottomMask, { paddingBottom: Math.max(84, insets.bottom + 72) }]}>
            <View style={styles.actionRow}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Ambil foto sampah"
                style={[styles.actionBtn, capturing && { opacity: 0.7 }, webPointer]}
                onPress={handleCapturePhoto}
                activeOpacity={0.85}
                disabled={capturing}
              >
                <View style={styles.captureBtn}>
                  <View style={styles.captureInner}>
                    {capturing ? <ActivityIndicator size="small" color={Colors.white} /> : null}
                  </View>
                </View>
                <Text style={styles.actionText}>Ambil Foto</Text>
              </TouchableOpacity>

              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={isFlashOn ? 'Matikan flash' : 'Nyalakan flash'}
                accessibilityState={{ selected: isFlashOn }}
                style={[styles.actionBtn, webPointer]}
                onPress={handleToggleFlash}
                activeOpacity={0.75}
              >
                <View style={[styles.actionIconBg, isFlashOn && { backgroundColor: Colors.white }]}>
                  <AppIcon name="flash" size={20} color={isFlashOn ? Colors.primaryDark : Colors.white} />
                </View>
                <Text style={styles.actionText}>{isFlashOn ? 'Matikan Flash' : 'Nyalakan Flash'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    );
  }

  // ── PHASE 2: CONFIRM & SUBMIT ───────────────────────────────────────────────
  if (phase === 'confirm') {
    const presets = activeCategory ? ITEM_PRESETS[activeCategory.slug] || [] : [];
    return (
      <View style={styles.resultContainer}>
        <StatusBar barStyle="dark-content" backgroundColor={Colors.surface} />
        <View style={[styles.resultHeader, { paddingTop: Math.max(16, insets.top + 8) }]}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Kembali ke kamera"
            style={[styles.backBtn, { flexDirection: 'row', alignItems: 'center', gap: 6 }, webPointer]}
            onPress={resetToScan}
          >
            <AppIcon name="arrow-left" size={15} color={Colors.primary} />
            <Text style={styles.backBtnText}>Kembali</Text>
          </TouchableOpacity>
          <Text accessibilityRole="header" style={styles.resultHeaderTitle}>Hasil Scan</Text>
          <View style={{ width: 72 }} />
        </View>

        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <ScrollView
            contentContainerStyle={[styles.resultScroll, { paddingBottom: Math.max(110, insets.bottom + 96) }]}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.contentMax}>
              {previewUri ? (
                <Image
                  source={{ uri: previewUri }}
                  style={styles.previewImg}
                  resizeMode="cover"
                  accessibilityLabel="Pratinjau foto sampah yang dipilih"
                />
              ) : null}

              {lookupNote ? (
                <View style={styles.noteBanner}>
                  <Text style={styles.noteText}>{lookupNote}</Text>
                </View>
              ) : null}

              {formError ? (
                <View accessibilityLiveRegion="polite" style={styles.errorBanner}>
                  <Text style={styles.errorText}>{formError}</Text>
                </View>
              ) : null}

              {categories.length === 0 ? (
                <DataStateView
                  kind="error"
                  title="Kategori sampah belum dimuat"
                  message="Pastikan server backend aktif untuk mengambil daftar kategori."
                  actionLabel="Muat Ulang"
                  onAction={() => refreshAll()}
                />
              ) : (
                <>
                  <Text style={styles.formLabel}>1. Kategori Sampah</Text>
                  <View style={styles.catGrid}>
                    {categories.map((cat) => {
                      const selected = activeCategory?.id === cat.id;
                      return (
                        <TouchableOpacity
                          key={cat.id}
                          accessibilityRole="button"
                          accessibilityState={{ selected }}
                          style={[
                            styles.catCard,
                            { width: catCardWidth },
                            selected && { borderColor: Colors.primary, borderWidth: 2, backgroundColor: Colors.primarySoft },
                            webPointer,
                          ]}
                          onPress={() => selectCategory(cat)}
                        >
                          <VisualMark
                            icon={cat.slug}
                            code={cat.emoji}
                            title={cat.title}
                            size={40}
                          />
                          <Text style={[styles.catTitle, selected && { color: Colors.primary }]}>
                            {cat.short_label}
                          </Text>
                          <Text style={[styles.catPts, styles.tabular]}>{cat.points_per_kg} pts/kg</Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </>
              )}

              <Text style={styles.formLabel}>2. Nama Barang Sampah</Text>
              <TextInput
                accessibilityLabel="Nama Barang Sampah"
                style={styles.textInput}
                value={itemName}
                onChangeText={setItemName}
                placeholder="Contoh: Botol PET, Sisa Sayuran, Kardus"
                placeholderTextColor={Colors.textMuted}
              />
              <View style={styles.presetRow}>
                {presets.map((p) => {
                  const active = itemName === p;
                  return (
                    <TouchableOpacity
                      key={p}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      style={[styles.presetChip, active && styles.presetChipActive, webPointer]}
                      onPress={() => setItemName(p)}
                    >
                      <Text style={[styles.presetText, active && styles.presetTextActive]}>{p}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.formLabel}>3. Berat Sampah (kg)</Text>
              <View style={styles.weightRow}>
                {WEIGHT_PRESETS.map((w) => {
                  const active = parsedWeight === w;
                  return (
                    <TouchableOpacity
                      key={w}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      style={[styles.weightChip, active && styles.weightChipActive, webPointer]}
                      onPress={() => setWeightInput(String(w))}
                    >
                      <Text style={[styles.weightText, styles.tabular, active && styles.weightTextActive]}>
                        {w} kg
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <TextInput
                accessibilityLabel="Berat dalam kilogram"
                style={styles.textInput}
                value={weightInput}
                onChangeText={setWeightInput}
                keyboardType="decimal-pad"
                placeholder="Masukkan berat dalam kg, misalnya 0.5"
                placeholderTextColor={Colors.textMuted}
              />

              <View style={styles.toggleBox}>
                <View style={styles.toggleRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.toggleTitle}>Laporkan sebagai Hotspot Peta</Text>
                    <Text style={styles.toggleSub}>Tambahkan titik timbulan baru di tab Peta</Text>
                  </View>
                  <Switch
                    accessibilityLabel="Laporkan sebagai Hotspot Peta"
                    value={reportHotspot}
                    onValueChange={handleToggleHotspot}
                    trackColor={{ false: Colors.border, true: Colors.primaryMid }}
                    thumbColor={reportHotspot ? Colors.primary : Colors.surface}
                  />
                </View>
                {reportHotspot ? (
                  <View style={{ marginTop: 12 }}>
                    <Text style={styles.subFieldLabel}>Nama Lokasi Hotspot (opsional)</Text>
                    <TextInput
                      accessibilityLabel="Nama Lokasi Hotspot"
                      style={[styles.textInput, { marginBottom: 8 }]}
                      value={hotspotName}
                      onChangeText={setHotspotName}
                      placeholder="Contoh: Sudut Gang RT.05"
                      placeholderTextColor={Colors.textMuted}
                    />
                    <View style={styles.gpsBox}>
                      <Text style={styles.gpsBoxText}>
                        {gpsStatusText || 'Koordinat GPS akan dilampirkan otomatis saat tersedia.'}
                      </Text>
                      <TouchableOpacity
                        accessibilityRole="button"
                        style={[styles.gpsRefreshBtn, webPointer]}
                        onPress={captureHotspotGps}
                      >
                        <Text style={styles.gpsRefreshText}>Ambil GPS</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ) : null}

                <View style={[styles.toggleRow, styles.toggleDivider]}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.toggleTitle}>Bagikan ke Forum Warga</Text>
                    <Text style={styles.toggleSub}>Buat catatan aktivitas otomatis di tab Warga</Text>
                  </View>
                  <Switch
                    accessibilityLabel="Bagikan ke Forum Warga"
                    value={shareToCommunity}
                    onValueChange={setShareToCommunity}
                    trackColor={{ false: Colors.border, true: Colors.primaryMid }}
                    thumbColor={shareToCommunity ? Colors.primary : Colors.surface}
                  />
                </View>
              </View>

              {activeCategory ? (
                <View style={styles.guideCard}>
                  <Text style={styles.guideTitle}>Cara Pengelolaan ({activeCategory.short_label})</Text>
                  <View style={styles.stepsRow}>
                    {activeCategory.steps.map((step, idx) => (
                      <View key={idx} style={styles.stepItem}>
                        <Text style={styles.stepIndex}>{idx + 1}</Text>
                        <Text style={styles.stepLabel}>{step.label}</Text>
                      </View>
                    ))}
                  </View>
                  <Text style={styles.guideDesc}>{activeCategory.step_desc}</Text>
                </View>
              ) : null}

              <View style={styles.rewardPreview}>
                <Text style={styles.rewardPreviewLabel}>Estimasi Perolehan</Text>
                <Text style={[styles.rewardPreviewVal, styles.tabular]}>
                  +{estPoints} Green Points | +{estXp} XP | {estCo2} kg CO₂
                </Text>
              </View>

              <TouchableOpacity
                accessibilityRole="button"
                style={[styles.primaryBtn, submitting && { opacity: 0.7 }, webPointer]}
                onPress={handleSaveToDatabase}
                disabled={submitting}
              >
                {submitting ? (
                  <ActivityIndicator color={Colors.white} />
                ) : (
                  <Text style={styles.primaryBtnText}>Simpan Catatan Sampah</Text>
                )}
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    );
  }

  // ── PHASE 3: SAVE RESULT ────────────────────────────────────────────────────
  return (
    <View style={styles.resultContainer}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.surface} />
      <View style={[styles.resultHeader, { paddingTop: Math.max(16, insets.top + 8) }]}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Kembali untuk scan ulang"
          style={[styles.backBtn, { flexDirection: 'row', alignItems: 'center', gap: 6 }, webPointer]}
          onPress={resetToScan}
        >
          <AppIcon name="arrow-left" size={15} color={Colors.primary} />
          <Text style={styles.backBtnText}>Scan</Text>
        </TouchableOpacity>
        <Text accessibilityRole="header" style={styles.resultHeaderTitle}>Setoran Tercatat</Text>
        <View style={{ width: 72 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.resultScroll, { paddingBottom: Math.max(110, insets.bottom + 96) }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.contentMax}>
          <View style={styles.successCard}>
            <View style={styles.successBadge}>
              <Text style={styles.successBadgeText}>Tersimpan</Text>
            </View>
            <Text style={styles.successTitle}>Catatan Sampah Berhasil Masuk</Text>
            <Text style={styles.successSub}>
              {savedSummary?.item_name} ({savedSummary?.weight_kg} kg, {savedSummary?.category_title})
            </Text>

            <View style={styles.successMetrics}>
              <View style={styles.metricBox}>
                <Text style={[styles.metricVal, styles.tabular]}>+{savedSummary?.points_earned}</Text>
                <Text style={styles.metricLbl}>Green Points</Text>
              </View>
              <View style={styles.metricBox}>
                <Text style={[styles.metricVal, styles.tabular]}>+{savedSummary?.xp_earned}</Text>
                <Text style={styles.metricLbl}>XP</Text>
              </View>
              <View style={styles.metricBox}>
                <Text style={[styles.metricVal, styles.tabular]}>{savedSummary?.co2_saved} kg</Text>
                <Text style={styles.metricLbl}>Estimasi CO₂</Text>
              </View>
            </View>

            {savedSummary?.leveled_up ? (
              <View style={styles.bonusBanner}>
                <Text style={styles.bonusText}>
                  Naik Level: sekarang Lv.{savedSummary.user.level} ({savedSummary.user.level_name})
                </Text>
              </View>
            ) : null}

            {savedSummary?.completed_missions?.length > 0 ? (
              <View style={styles.bonusBanner}>
                <Text style={styles.bonusText}>
                  Misi selesai: {savedSummary.completed_missions.join(', ')}
                </Text>
              </View>
            ) : null}

            {savedSummary?.hotspot_created ? (
              <View style={styles.bonusBanner}>
                <Text style={styles.bonusText}>Titik hotspot baru ditambahkan ke Peta.</Text>
              </View>
            ) : null}

            {savedSummary?.post_created ? (
              <View style={styles.bonusBanner}>
                <Text style={styles.bonusText}>Aktivitas dibagikan ke Forum Warga.</Text>
              </View>
            ) : null}
          </View>

          <View style={styles.syncChecklist}>
            <Text style={styles.checklistTitle}>Pembaruan Otomatis Tersimpan:</Text>
            <Text style={styles.checklistItem}>
              Saldo poin aktif menjadi {savedSummary?.user?.green_points?.toLocaleString()} pts.
            </Text>
            <Text style={styles.checklistItem}>
              Ringkasan Beranda, Peringkat RT, Misi, dan Analitik ikut diperbarui.
            </Text>
          </View>

          <TouchableOpacity
            accessibilityRole="button"
            style={[styles.primaryBtn, webPointer]}
            onPress={resetToScan}
          >
            <Text style={styles.primaryBtnText}>Catat Sampah Lagi</Text>
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button"
            style={[styles.secondaryBtn, { flexDirection: 'row', gap: 8 }, webPointer]}
            onPress={() => router.push('/(tabs)/reward')}
          >
            <AppIcon name="voucher" size={17} color={Colors.primary} />
            <Text style={styles.secondaryBtnText}>Redeem Poin ke Voucher</Text>
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button"
            style={[styles.secondaryBtn, webPointer]}
            onPress={() => router.push('/(tabs)')}
          >
            <Text style={styles.secondaryBtnText}>Kembali ke Beranda</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.background,
    padding: 24,
  },
  permIconBox: {
    width: 56,
    height: 56,
    borderRadius: Radius.lg,
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: Colors.primaryMid,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  permTitle: {
    fontFamily: FontFamily.extraBold,
    color: Colors.textPrimary,
    fontSize: 18,
    textAlign: 'center',
    marginBottom: 8,
    includeFontPadding: false,
  },
  permSub: {
    fontFamily: FontFamily.regular,
    color: Colors.textSecondary,
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 20,
    maxWidth: 360,
    includeFontPadding: false,
  },
  allowBtn: {
    backgroundColor: Colors.primaryDark,
    minHeight: 48,
    paddingHorizontal: 24,
    borderRadius: Radius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  allowBtnText: { fontFamily: FontFamily.bold, color: Colors.white, fontSize: 15, includeFontPadding: false },

  maskOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 25, 18, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  headerTitle: { fontFamily: FontFamily.extraBold, color: Colors.white, fontSize: 19, marginBottom: 8, includeFontPadding: false },
  instruction: {
    color: Colors.textInverseMuted,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
    maxWidth: 340,
  },
  corner: { position: 'absolute', width: 34, height: 34, borderColor: Colors.white },
  topLeft: { top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4 },
  topRight: { top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4 },
  bottomLeft: { bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4 },
  bottomRight: { bottom: 0, right: 0, borderBottomWidth: 4, borderRightWidth: 4 },
  scanLine: { position: 'absolute', width: '100%', height: 3, backgroundColor: Colors.accentSoft },
  bottomMask: { justifyContent: 'flex-start', paddingTop: 24 },
  actionRow: {
    flexDirection: 'row',
    width: '100%',
    maxWidth: 420,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 36,
  },
  actionBtn: { alignItems: 'center', minWidth: 86, minHeight: 74, justifyContent: 'center' },
  actionIconBg: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.22)',
    borderWidth: 1,
    borderColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  captureBtn: {
    width: 62,
    height: 62,
    borderRadius: 31,
    borderWidth: 3,
    borderColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  captureInner: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionText: { fontFamily: FontFamily.bold, color: Colors.white, fontSize: 12, includeFontPadding: false },

  resultContainer: { flex: 1, backgroundColor: Colors.background },
  resultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    paddingHorizontal: 16,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  backBtn: { minWidth: 72, minHeight: 44, justifyContent: 'center' },
  backBtnText: { fontFamily: FontFamily.bold, fontSize: 14, color: Colors.primary, includeFontPadding: false },
  resultHeaderTitle: { fontFamily: FontFamily.extraBold, fontSize: 16, color: Colors.textPrimary, includeFontPadding: false },
  resultScroll: { padding: 16, alignItems: 'center' },
  contentMax: { width: '100%', maxWidth: 520 },
  tabular: { fontVariant: ['tabular-nums'] },

  previewImg: { width: '100%', height: 180, borderRadius: Radius.lg, marginBottom: 12 },
  noteBanner: {
    backgroundColor: Colors.primarySoft,
    borderRadius: Radius.md,
    padding: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: Colors.primaryMid,
  },
  noteText: { fontFamily: FontFamily.semiBold, fontSize: 13, color: Colors.primary, includeFontPadding: false },
  errorBanner: {
    backgroundColor: Colors.dangerSoft,
    borderRadius: Radius.md,
    padding: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: Colors.dangerBorder,
  },
  errorText: { fontFamily: FontFamily.bold, fontSize: 13, color: Colors.danger, includeFontPadding: false },

  formLabel: { fontFamily: FontFamily.extraBold, fontSize: 13, color: Colors.textPrimary, marginBottom: 8, marginTop: 4, includeFontPadding: false },
  subFieldLabel: { fontFamily: FontFamily.bold, fontSize: 12, color: Colors.textPrimary, marginBottom: 6, includeFontPadding: false },
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  catCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    paddingVertical: 12,
    paddingHorizontal: 12,
    minHeight: 56,
    borderWidth: 1,
    borderColor: Colors.borderControl,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  catTitle: { fontFamily: FontFamily.bold, fontSize: 14, color: Colors.textPrimary, includeFontPadding: false },
  catPts: { fontFamily: FontFamily.semiBold, fontSize: 12, color: Colors.textMuted, includeFontPadding: false },

  textInput: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderControl,
    borderRadius: Radius.md,
    paddingHorizontal: 14,
    minHeight: 48,
    fontFamily: FontFamily.medium,
    fontSize: 14,
    color: Colors.textPrimary,
    marginBottom: 10,
    includeFontPadding: false,
  },
  presetRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  presetChip: {
    paddingHorizontal: 12,
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderControl,
  },
  presetChipActive: { backgroundColor: Colors.primarySoft, borderColor: Colors.primary, borderWidth: 2 },
  presetText: { fontFamily: FontFamily.semiBold, fontSize: 12, color: Colors.textSecondary, includeFontPadding: false },
  presetTextActive: { fontFamily: FontFamily.bold, color: Colors.primary },

  weightRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  weightChip: {
    flex: 1,
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderControl,
    alignItems: 'center',
  },
  weightChipActive: { backgroundColor: Colors.primarySoft, borderColor: Colors.primary, borderWidth: 2 },
  weightText: { fontFamily: FontFamily.semiBold, fontSize: 13, color: Colors.textSecondary, includeFontPadding: false },
  weightTextActive: { fontFamily: FontFamily.bold, color: Colors.primary },

  toggleBox: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    marginVertical: 10,
  },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
  toggleDivider: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  toggleTitle: { fontFamily: FontFamily.bold, fontSize: 13, color: Colors.textPrimary, includeFontPadding: false },
  toggleSub: { fontFamily: FontFamily.regular, fontSize: 12, color: Colors.textMuted, marginTop: 2, includeFontPadding: false },
  gpsBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    backgroundColor: Colors.background,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  gpsBoxText: { flex: 1, fontFamily: FontFamily.regular, fontSize: 12, color: Colors.textSecondary, lineHeight: 17, includeFontPadding: false },
  gpsRefreshBtn: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: Radius.sm,
    backgroundColor: Colors.primarySoft,
    justifyContent: 'center',
  },
  gpsRefreshText: { fontFamily: FontFamily.bold, fontSize: 12, color: Colors.primary, includeFontPadding: false },

  guideCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 14,
  },
  guideTitle: { fontFamily: FontFamily.extraBold, fontSize: 13, color: Colors.textPrimary, marginBottom: 10, includeFontPadding: false },
  stepsRow: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 10, gap: 8 },
  stepItem: { alignItems: 'center', flex: 1, gap: 4 },
  stepIndex: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.primarySoft,
    color: Colors.primary,
    fontFamily: FontFamily.extraBold,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 24,
    includeFontPadding: false,
  },
  stepLabel: { fontFamily: FontFamily.semiBold, fontSize: 12, color: Colors.textSecondary, textAlign: 'center', includeFontPadding: false },
  guideDesc: { fontFamily: FontFamily.regular, fontSize: 12, color: Colors.textMuted, lineHeight: 18, includeFontPadding: false },

  rewardPreview: {
    backgroundColor: Colors.accentSoft,
    borderRadius: Radius.md,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.accentBorder,
    marginBottom: 14,
    alignItems: 'center',
  },
  rewardPreviewLabel: { fontFamily: FontFamily.bold, fontSize: 12, color: Colors.accent, includeFontPadding: false },
  rewardPreviewVal: { fontFamily: FontFamily.extraBold, fontSize: 14, color: Colors.textPrimary, marginTop: 4, includeFontPadding: false },

  primaryBtn: {
    backgroundColor: Colors.primaryDark,
    minHeight: 50,
    borderRadius: Radius.md,
    justifyContent: 'center',
    alignItems: 'center',
    ...Shadow.md,
  },
  primaryBtnText: { fontFamily: FontFamily.bold, color: Colors.white, fontSize: 15, includeFontPadding: false },
  secondaryBtn: {
    marginTop: 10,
    backgroundColor: Colors.surface,
    minHeight: 48,
    borderRadius: Radius.md,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.borderControl,
  },
  secondaryBtnText: { fontFamily: FontFamily.bold, color: Colors.primary, fontSize: 14, includeFontPadding: false },

  successCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 14,
    ...Shadow.md,
  },
  successBadge: {
    backgroundColor: Colors.successSoft,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: Radius.sm,
    marginBottom: 10,
  },
  successBadgeText: { fontFamily: FontFamily.extraBold, fontSize: 12, color: Colors.success, includeFontPadding: false },
  successTitle: { fontFamily: FontFamily.extraBold, fontSize: 19, color: Colors.textPrimary, textAlign: 'center', includeFontPadding: false },
  successSub: { fontFamily: FontFamily.regular, fontSize: 13, color: Colors.textSecondary, marginTop: 4, textAlign: 'center', includeFontPadding: false },
  successMetrics: { flexDirection: 'row', gap: 8, width: '100%', marginTop: 16 },
  metricBox: {
    flex: 1,
    backgroundColor: Colors.primarySoft,
    borderRadius: Radius.md,
    padding: 12,
    alignItems: 'center',
  },
  metricVal: { fontFamily: FontFamily.extraBold, fontSize: 16, color: Colors.primary, includeFontPadding: false },
  metricLbl: { fontFamily: FontFamily.medium, fontSize: 11, color: Colors.textSecondary, marginTop: 2, includeFontPadding: false },
  bonusBanner: {
    width: '100%',
    backgroundColor: Colors.accentSoft,
    borderRadius: Radius.sm,
    padding: 10,
    marginTop: 10,
    borderWidth: 1,
    borderColor: Colors.accentBorder,
  },
  bonusText: { fontFamily: FontFamily.bold, fontSize: 12, color: Colors.accent, textAlign: 'center', includeFontPadding: false },
  syncChecklist: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 16,
  },
  checklistTitle: { fontFamily: FontFamily.extraBold, fontSize: 13, color: Colors.textPrimary, marginBottom: 6, includeFontPadding: false },
  checklistItem: { fontFamily: FontFamily.regular, fontSize: 13, color: Colors.textSecondary, lineHeight: 20, includeFontPadding: false },
});
