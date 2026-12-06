import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Image,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useWasteWise } from '../context/WasteWiseContext';
import { Colors, Radius, Shadow } from '../theme/colors';
import { showNotice } from '../utils/feedback';

const { width } = Dimensions.get('window');

const ITEM_PRESETS = {
  organik: ['Sisa Makanan', 'Sayuran & Buah', 'Daun Kering'],
  plastik: ['Botol PET', 'Gelas Plastik', 'Kemasan Bersih'],
  kertas: ['Kardus Bekas', 'Kertas HVS / Arsip', 'Koran & Majalah'],
  elektronik: ['Baterai Bekas', 'Kabel / Charger', 'Lampu LED'],
};

const WEIGHT_PRESETS = [0.2, 0.5, 1.0, 2.0];

export default function ScanScreen() {
  const router = useRouter();
  const [permission, requestPermission] = useCameraPermissions();
  const { categories, lookupScanCode, submitScan } = useWasteWise();

  const cameraRef = useRef(null);
  const [scanLineAnim] = useState(() => new Animated.Value(0));

  const [phase, setPhase] = useState('scanning'); // 'scanning' | 'confirm' | 'result'
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [isFlashOn, setIsFlashOn] = useState(false);
  const [barcodeLocked, setBarcodeLocked] = useState(false);

  // Draft scan form state
  const [scanMethod, setScanMethod] = useState('photo'); // 'qr' | 'barcode' | 'photo' | 'manual'
  const [scanCode, setScanCode] = useState('');
  const [previewUri, setPreviewUri] = useState(null);
  const [lookupNote, setLookupNote] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState(null);
  const [itemName, setItemName] = useState('Sisa Makanan');
  const [weightInput, setWeightInput] = useState('0.5');
  const [reportHotspot, setReportHotspot] = useState(false);
  const [hotspotName, setHotspotName] = useState('');
  const [shareToCommunity, setShareToCommunity] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [savedSummary, setSavedSummary] = useState(null);

  // Laser animation while scanning
  useEffect(() => {
    if (phase === 'scanning') {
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
  }, [phase, scanLineAnim]);

  const activeCategory = categories.find((c) => c.id === selectedCategoryId) || categories[0] || null;
  const parsedWeight = Math.max(0, parseFloat(weightInput.replace(',', '.')) || 0);
  const estPoints = activeCategory && parsedWeight > 0 ? Math.max(5, Math.round(parsedWeight * activeCategory.points_per_kg)) : 0;
  const estXp = activeCategory && parsedWeight > 0 ? Math.max(10, Math.round(parsedWeight * activeCategory.xp_per_kg)) : 0;
  const estCo2 = activeCategory && parsedWeight > 0 ? (parsedWeight * activeCategory.co2_per_kg).toFixed(2) : '0.00';

  const selectCategory = (cat) => {
    setSelectedCategoryId(cat.id);
    const presets = ITEM_PRESETS[cat.slug];
    if (presets?.length) setItemName(presets[0]);
  };

  const resetToScan = () => {
    setPhase('scanning');
    setBarcodeLocked(false);
    setPreviewUri(null);
    setScanCode('');
    setLookupNote('');
    setReportHotspot(false);
    setHotspotName('');
    setShareToCommunity(false);
    setSavedSummary(null);
  };

  // Real Barcode / QR detection
  const handleBarcodeScanned = async ({ type, data }) => {
    if (barcodeLocked || phase !== 'scanning') return;
    setBarcodeLocked(true);
    setIsFlashOn(false);
    setScanMethod(type === 'qr' ? 'qr' : 'barcode');
    setScanCode(data || '');
    setPreviewUri(null);

    try {
      const suggestion = await lookupScanCode(data || '');
      if (suggestion?.category) {
        setSelectedCategoryId(suggestion.category.id);
      }
      if (suggestion?.item_name) setItemName(suggestion.item_name);
    } catch {
      setLookupNote(`Kode terbaca (${type}): ${data}`);
    }
    setPhase('confirm');
  };

  // Capture photo with CameraView
  const handleCapturePhoto = async () => {
    if (!cameraRef.current || !isCameraReady) {
      showNotice('Kamera Belum Siap', 'Tunggu sebentar atau gunakan tombol Input Manual / Galeri.');
      return;
    }
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.7 });
      if (photo?.uri) {
        setPreviewUri(photo.uri);
      }
      setIsFlashOn(false);
      setScanMethod('photo');
      setScanCode('');
      setLookupNote('Foto sampah berhasil diambil. Silakan konfirmasi kategori & berat.');
      setPhase('confirm');
    } catch {
      showNotice('Gagal Mengambil Foto', 'Coba lagi atau pilih gambar dari Galeri.');
    }
  };

  // Pick from gallery
  const openGallery = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 0.8,
      });
      if (!result.canceled && result.assets?.length) {
        setPreviewUri(result.assets[0].uri);
        setIsFlashOn(false);
        setScanMethod('photo');
        setScanCode('');
        setLookupNote('Gambar dari galeri siap dicatat ke database WasteWise.');
        setPhase('confirm');
      }
    } catch {
      showNotice('Galeri Tidak Tersedia', 'Silakan gunakan mode Input Manual.');
    }
  };

  const openManualInput = () => {
    setIsFlashOn(false);
    setPreviewUri(null);
    setScanMethod('manual');
    setScanCode('');
    setLookupNote('Mode pencatatan cepat langsung ke database MySQL.');
    setPhase('confirm');
  };

  const handleSaveToDatabase = async () => {
    if (!activeCategory) {
      showNotice('Kategori Belum Siap', 'Pastikan server FastAPI sudah terhubung agar daftar kategori termuat.');
      return;
    }
    if (!itemName.trim()) {
      showNotice('Nama Item Wajib Diisi', 'Masukkan nama atau jenis barang sampah.');
      return;
    }
    if (parsedWeight <= 0) {
      showNotice('Berat Tidak Valid', 'Masukkan berat sampah lebih dari 0 kg.');
      return;
    }

    setSubmitting(true);
    try {
      const summary = await submitScan({
        category_id: activeCategory.id,
        item_name: itemName.trim(),
        weight_kg: parsedWeight,
        scan_method: scanMethod,
        scan_code: scanCode,
        report_hotspot: reportHotspot,
        hotspot_name: hotspotName.trim() || undefined,
        share_to_community: shareToCommunity,
      });
      setSavedSummary(summary);
      setPhase('result');
    } catch (err) {
      showNotice('Gagal Menyimpan Scan', err.message || 'Periksa koneksi ke server FastAPI.');
    } finally {
      setSubmitting(false);
    }
  };

  const holeSize = width * 0.68;

  // ── PHASE 1: SCANNING ───────────────────────────────────────────────────────
  if (phase === 'scanning') {
    if (!permission) {
      return (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      );
    }

    if (!permission.granted) {
      return (
        <View style={styles.center}>
          <Text style={{ fontSize: 48, marginBottom: 16 }}>📷</Text>
          <Text style={styles.permTitle}>Izin Kamera Diperlukan untuk Scan QR & Foto</Text>
          <Text style={styles.permSub}>
            Kamu tetap bisa mencatat sampah lewat Galeri atau Input Manual tanpa izin kamera.
          </Text>
          <TouchableOpacity style={styles.allowBtn} onPress={requestPermission}>
            <Text style={styles.allowBtnText}>Izinkan Akses Kamera</Text>
          </TouchableOpacity>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
            <TouchableOpacity style={styles.altBtn} onPress={openGallery}>
              <Text style={styles.altBtnText}>🖼️ Galeri</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.altBtn} onPress={openManualInput}>
              <Text style={styles.altBtnText}>✏️ Input Manual</Text>
            </TouchableOpacity>
          </View>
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
          onBarcodeScanned={barcodeLocked ? undefined : handleBarcodeScanned}
          barcodeScannerSettings={{ barcodeTypes: ['qr', 'ean13', 'ean8', 'code128'] }}
        />

        <View style={StyleSheet.absoluteFill}>
          <View style={styles.maskOverlay}>
            <View style={styles.header}>
              <Text style={styles.headerTitle}>WasteWise Scan</Text>
            </View>
            <Text style={styles.instruction}>
              Arahkan ke QR/Barcode untuk deteksi otomatis, atau ketuk tombol Foto di bawah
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

          <View style={[styles.maskOverlay, styles.bottomMask]}>
            <View style={styles.actionRow}>
              <TouchableOpacity style={styles.actionBtn} onPress={openGallery} activeOpacity={0.7}>
                <View style={styles.actionIconBg}>
                  <Text style={{ fontSize: 22 }}>🖼️</Text>
                </View>
                <Text style={styles.actionText}>Galeri</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.actionBtn} onPress={handleCapturePhoto} activeOpacity={0.8}>
                <View style={styles.captureBtn}>
                  <View style={styles.captureInner} />
                </View>
                <Text style={styles.actionText}>Foto</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.actionBtn} onPress={openManualInput} activeOpacity={0.7}>
                <View style={styles.actionIconBg}>
                  <Text style={{ fontSize: 22 }}>✏️</Text>
                </View>
                <Text style={styles.actionText}>Manual</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionBtn}
                onPress={() => setIsFlashOn((f) => !f)}
                activeOpacity={0.7}
              >
                <View style={[styles.actionIconBg, isFlashOn && { backgroundColor: '#fff' }]}>
                  <Text style={{ fontSize: 22 }}>{isFlashOn ? '⚡' : '💡'}</Text>
                </View>
                <Text style={styles.actionText}>Flash</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    );
  }

  // ── PHASE 2: CONFIRM & SUBMIT TO MYSQL ──────────────────────────────────────
  if (phase === 'confirm') {
    const presets = activeCategory ? ITEM_PRESETS[activeCategory.slug] || [] : [];
    return (
      <View style={styles.resultContainer}>
        <StatusBar barStyle="dark-content" backgroundColor="#fff" />
        <View style={styles.resultHeader}>
          <TouchableOpacity style={styles.backBtn} onPress={resetToScan}>
            <Text style={styles.backBtnText}>←</Text>
          </TouchableOpacity>
          <Text style={styles.resultHeaderTitle}>Konfirmasi & Catat Sampah</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView contentContainerStyle={styles.resultScroll} showsVerticalScrollIndicator={false}>
          {previewUri ? (
            <Image source={{ uri: previewUri }} style={styles.previewImg} resizeMode="cover" />
          ) : null}

          {lookupNote ? (
            <View style={styles.noteBanner}>
              <Text style={styles.noteText}>✦ {lookupNote}</Text>
            </View>
          ) : null}

          <Text style={styles.formLabel}>1. Pilih Kategori Sampah</Text>
          <View style={styles.catGrid}>
            {categories.map((cat) => {
              const selected = activeCategory?.id === cat.id;
              return (
                <TouchableOpacity
                  key={cat.id}
                  style={[
                    styles.catCard,
                    selected && { borderColor: cat.color, backgroundColor: cat.color_soft },
                  ]}
                  onPress={() => selectCategory(cat)}
                >
                  <Text style={{ fontSize: 24 }}>{cat.emoji}</Text>
                  <Text style={[styles.catTitle, selected && { color: cat.color }]}>
                    {cat.short_label}
                  </Text>
                  <Text style={styles.catPts}>{cat.points_per_kg} pts/kg</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.formLabel}>2. Nama / Jenis Barang</Text>
          <TextInput
            style={styles.textInput}
            value={itemName}
            onChangeText={setItemName}
            placeholder="Contoh: Botol PET, Sisa Sayuran, Kardus"
          />
          <View style={styles.presetRow}>
            {presets.map((p) => (
              <TouchableOpacity
                key={p}
                style={[styles.presetChip, itemName === p && styles.presetChipActive]}
                onPress={() => setItemName(p)}
              >
                <Text style={[styles.presetText, itemName === p && styles.presetTextActive]}>{p}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.formLabel}>3. Estimasi Berat (kg)</Text>
          <View style={styles.weightRow}>
            {WEIGHT_PRESETS.map((w) => (
              <TouchableOpacity
                key={w}
                style={[styles.weightChip, Number(weightInput) === w && styles.weightChipActive]}
                onPress={() => setWeightInput(String(w))}
              >
                <Text style={[styles.weightText, Number(weightInput) === w && styles.weightTextActive]}>
                  {w} kg
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <TextInput
            style={styles.textInput}
            value={weightInput}
            onChangeText={setWeightInput}
            keyboardType="decimal-pad"
            placeholder="Masukkan berat dalam kg (mis. 0.5)"
          />

          <View style={styles.toggleBox}>
            <View style={styles.toggleRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.toggleTitle}>📍 Lapor sebagai Hotspot Peta</Text>
                <Text style={styles.toggleSub}>Otomatis tambahkan titik ke tab Peta Persebaran</Text>
              </View>
              <Switch
                value={reportHotspot}
                onValueChange={setReportHotspot}
                trackColor={{ true: Colors.primaryMid }}
                thumbColor={reportHotspot ? Colors.primary : '#f4f3f4'}
              />
            </View>
            {reportHotspot ? (
              <TextInput
                style={[styles.textInput, { marginTop: 10, marginBottom: 0 }]}
                value={hotspotName}
                onChangeText={setHotspotName}
                placeholder="Nama lokasi hotspot (mis. Sudut Gang RT.05)"
              />
            ) : null}

            <View style={[styles.toggleRow, { marginTop: 14, paddingTop: 14, borderTopWidth: 1, borderTopColor: Colors.borderLight }]}>
              <View style={{ flex: 1 }}>
                <Text style={styles.toggleTitle}>📣 Bagikan ke Forum Komunitas</Text>
                <Text style={styles.toggleSub}>Otomatis buat postingan aksi ke tab Komunitas</Text>
              </View>
              <Switch
                value={shareToCommunity}
                onValueChange={setShareToCommunity}
                trackColor={{ true: Colors.primaryMid }}
                thumbColor={shareToCommunity ? Colors.primary : '#f4f3f4'}
              />
            </View>
          </View>

          {activeCategory ? (
            <View style={styles.guideCard}>
              <Text style={styles.guideTitle}>Panduan Pengelolaan {activeCategory.short_label}</Text>
              <View style={styles.stepsRow}>
                {activeCategory.steps.map((step, idx) => (
                  <View key={idx} style={styles.stepItem}>
                    <Text style={{ fontSize: 22 }}>{step.icon}</Text>
                    <Text style={styles.stepLabel}>{step.label}</Text>
                  </View>
                ))}
              </View>
              <Text style={styles.guideDesc}>{activeCategory.step_desc}</Text>
            </View>
          ) : null}

          <View style={styles.rewardPreview}>
            <Text style={styles.rewardPreviewLabel}>Estimasi Perolehan Real-time</Text>
            <Text style={styles.rewardPreviewVal}>
              +{estPoints} Green Points · +{estXp} XP · {estCo2} kg CO₂
            </Text>
          </View>

          <TouchableOpacity
            style={[styles.primaryBtn, submitting && { opacity: 0.7 }]}
            onPress={handleSaveToDatabase}
            disabled={submitting}
          >
            {submitting ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.primaryBtnText}>Simpan ke Database</Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </View>
    );
  }

  // ── PHASE 3: REALTIME DATABASE SAVE RESULT ──────────────────────────────────
  return (
    <View style={styles.resultContainer}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      <View style={styles.resultHeader}>
        <TouchableOpacity style={styles.backBtn} onPress={resetToScan}>
          <Text style={styles.backBtnText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.resultHeaderTitle}>Tersimpan ke Database</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.resultScroll} showsVerticalScrollIndicator={false}>
        <View style={styles.successCard}>
          <Text style={{ fontSize: 48, marginBottom: 10 }}>✅</Text>
          <Text style={styles.successTitle}>Data Berhasil Disinkronkan!</Text>
          <Text style={styles.successSub}>
            {savedSummary?.item_name} ({savedSummary?.weight_kg} kg · {savedSummary?.category_title})
          </Text>

          <View style={styles.successMetrics}>
            <View style={styles.metricBox}>
              <Text style={styles.metricVal}>+{savedSummary?.points_earned}</Text>
              <Text style={styles.metricLbl}>Green Points</Text>
            </View>
            <View style={styles.metricBox}>
              <Text style={styles.metricVal}>+{savedSummary?.xp_earned}</Text>
              <Text style={styles.metricLbl}>XP</Text>
            </View>
            <View style={styles.metricBox}>
              <Text style={styles.metricVal}>{savedSummary?.co2_saved} kg</Text>
              <Text style={styles.metricLbl}>CO₂ Dihemat</Text>
            </View>
          </View>

          {savedSummary?.leveled_up ? (
            <View style={styles.bonusBanner}>
              <Text style={styles.bonusText}>
                🎉 Naik Level! Sekarang Lv.{savedSummary.user.level} ({savedSummary.user.level_name})
              </Text>
            </View>
          ) : null}

          {savedSummary?.completed_missions?.length > 0 ? (
            <View style={styles.bonusBanner}>
              <Text style={styles.bonusText}>
                🎯 Misi Selesai: {savedSummary.completed_missions.join(', ')}
              </Text>
            </View>
          ) : null}

          {savedSummary?.hotspot_created ? (
            <View style={styles.bonusBanner}>
              <Text style={styles.bonusText}>📍 Hotspot baru otomatis ditambahkan ke Peta!</Text>
            </View>
          ) : null}

          {savedSummary?.post_created ? (
            <View style={styles.bonusBanner}>
              <Text style={styles.bonusText}>📣 Aktivitas berhasil dibagikan ke Forum Komunitas!</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.syncChecklist}>
          <Text style={styles.checklistTitle}>Fitur yang Otomatis Terbarui di MySQL:</Text>
          <Text style={styles.checklistItem}>• Beranda: Total sampah mingguan, CO₂ & XP</Text>
          <Text style={styles.checklistItem}>• Reward: Saldo poin ({savedSummary?.user?.green_points?.toLocaleString()} pts), Riwayat & Misi</Text>
          <Text style={styles.checklistItem}>• Komunitas: Skor RT & Ranking Leaderboard</Text>
          <Text style={styles.checklistItem}>• Analitik: Grafik pemilahan & komposisi sampah</Text>
        </View>

        <TouchableOpacity style={styles.primaryBtn} onPress={resetToScan}>
          <Text style={styles.primaryBtnText}>Scan Sampah Lagi</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.secondaryBtn} onPress={() => router.push('/(tabs)')}>
          <Text style={styles.secondaryBtnText}>Lihat Perubahan di Beranda</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff', padding: 24 },
  permTitle: { color: Colors.textPrimary, fontSize: 17, fontWeight: '700', textAlign: 'center', marginBottom: 8 },
  permSub: { color: Colors.textMuted, fontSize: 13, textAlign: 'center', marginBottom: 20, lineHeight: 20 },
  allowBtn: { backgroundColor: '#1E7B35', paddingVertical: 14, paddingHorizontal: 28, borderRadius: 12 },
  allowBtnText: { color: '#fff', fontSize: 15, fontWeight: 'bold' },
  altBtn: {
    backgroundColor: Colors.surfaceAlt,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
  },
  altBtnText: { fontSize: 13, fontWeight: '600', color: Colors.textPrimary },

  maskOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.62)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 58 : 40,
    width: '100%',
    alignItems: 'center',
  },
  headerTitle: { color: '#fff', fontSize: 20, fontWeight: 'bold' },
  instruction: {
    position: 'absolute',
    bottom: 22,
    color: '#fff',
    fontSize: 14,
    textAlign: 'center',
    paddingHorizontal: 28,
    lineHeight: 20,
  },
  corner: { position: 'absolute', width: 38, height: 38, borderColor: '#fff' },
  topLeft: { top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4 },
  topRight: { top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4 },
  bottomLeft: { bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4 },
  bottomRight: { bottom: 0, right: 0, borderBottomWidth: 4, borderRightWidth: 4 },
  scanLine: {
    position: 'absolute',
    width: '100%',
    height: 3,
    backgroundColor: Colors.primaryLight,
    elevation: 5,
  },
  bottomMask: { justifyContent: 'flex-start', paddingTop: 28 },
  actionRow: {
    flexDirection: 'row',
    width: '100%',
    justifyContent: 'space-evenly',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  actionBtn: { alignItems: 'center' },
  actionIconBg: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  captureBtn: {
    width: 66,
    height: 66,
    borderRadius: 33,
    borderWidth: 3,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  captureInner: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.primaryLight,
  },
  actionText: { color: '#fff', fontSize: 12, fontWeight: '600' },

  resultContainer: { flex: 1, backgroundColor: Colors.background },
  resultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Platform.OS === 'ios' ? 56 : 40,
    paddingBottom: 14,
    paddingHorizontal: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  backBtn: { width: 40, height: 40, justifyContent: 'center' },
  backBtnText: { fontSize: 24, color: Colors.textPrimary },
  resultHeaderTitle: { fontSize: 17, fontWeight: 'bold', color: Colors.textPrimary },
  resultScroll: { padding: 20, paddingBottom: 110 },

  previewImg: { width: '100%', height: 180, borderRadius: 16, marginBottom: 14 },
  noteBanner: {
    backgroundColor: Colors.primarySoft,
    borderRadius: Radius.md,
    padding: 12,
    marginBottom: 16,
    borderWidth: 0.5,
    borderColor: Colors.primaryMid,
  },
  noteText: { fontSize: 13, color: Colors.primary, fontWeight: '600' },

  formLabel: { fontSize: 13, fontWeight: '700', color: Colors.textPrimary, marginBottom: 8, marginTop: 4 },
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  catCard: {
    width: (width - 40 - 8) / 2,
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: 'center',
    gap: 4,
  },
  catTitle: { fontSize: 14, fontWeight: '700', color: Colors.textPrimary },
  catPts: { fontSize: 11, color: Colors.textMuted },

  textInput: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: Colors.textPrimary,
    marginBottom: 10,
  },
  presetRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 16 },
  presetChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.full,
    backgroundColor: Colors.surfaceAlt,
    borderWidth: 0.5,
    borderColor: Colors.border,
  },
  presetChipActive: { backgroundColor: Colors.primarySoft, borderColor: Colors.primary },
  presetText: { fontSize: 12, color: Colors.textSecondary },
  presetTextActive: { color: Colors.primary, fontWeight: '700' },

  weightRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  weightChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  weightChipActive: { backgroundColor: Colors.primarySoft, borderColor: Colors.primary },
  weightText: { fontSize: 13, fontWeight: '600', color: Colors.textSecondary },
  weightTextActive: { color: Colors.primary, fontWeight: '700' },

  toggleBox: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 14,
    borderWidth: 0.5,
    borderColor: Colors.border,
    marginVertical: 12,
  },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  toggleTitle: { fontSize: 13, fontWeight: '700', color: Colors.textPrimary },
  toggleSub: { fontSize: 11, color: Colors.textMuted, marginTop: 2 },

  guideCard: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 14,
    borderWidth: 0.5,
    borderColor: Colors.border,
    marginBottom: 14,
  },
  guideTitle: { fontSize: 13, fontWeight: '700', color: Colors.textPrimary, marginBottom: 10 },
  stepsRow: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 10 },
  stepItem: { alignItems: 'center', gap: 4 },
  stepLabel: { fontSize: 11, fontWeight: '600', color: Colors.textSecondary },
  guideDesc: { fontSize: 12, color: Colors.textMuted, lineHeight: 18 },

  rewardPreview: {
    backgroundColor: Colors.amberSoft,
    borderRadius: 12,
    padding: 14,
    borderWidth: 0.5,
    borderColor: Colors.amberLight,
    marginBottom: 16,
    alignItems: 'center',
  },
  rewardPreviewLabel: { fontSize: 11, color: Colors.warning, fontWeight: '600' },
  rewardPreviewVal: { fontSize: 14, color: Colors.textPrimary, fontWeight: '800', marginTop: 3 },

  primaryBtn: {
    backgroundColor: '#1E7B35',
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    ...Shadow.sm,
  },
  primaryBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  secondaryBtn: {
    marginTop: 10,
    backgroundColor: '#fff',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  secondaryBtnText: { color: Colors.primary, fontSize: 14, fontWeight: '700' },

  successCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
    ...Shadow.sm,
  },
  successTitle: { fontSize: 20, fontWeight: '800', color: Colors.textPrimary },
  successSub: { fontSize: 13, color: Colors.textMuted, marginTop: 4, textAlign: 'center' },
  successMetrics: { flexDirection: 'row', gap: 10, width: '100%', marginTop: 18 },
  metricBox: {
    flex: 1,
    backgroundColor: Colors.primarySoft,
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
  },
  metricVal: { fontSize: 16, fontWeight: '800', color: Colors.primary },
  metricLbl: { fontSize: 11, color: Colors.textSecondary, marginTop: 2 },
  bonusBanner: {
    width: '100%',
    backgroundColor: Colors.amberSoft,
    borderRadius: 10,
    padding: 10,
    marginTop: 10,
  },
  bonusText: { fontSize: 12, color: Colors.warning, fontWeight: '700', textAlign: 'center' },
  syncChecklist: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 16,
    borderWidth: 0.5,
    borderColor: Colors.border,
    marginBottom: 20,
  },
  checklistTitle: { fontSize: 13, fontWeight: '700', color: Colors.textPrimary, marginBottom: 8 },
  checklistItem: { fontSize: 12, color: Colors.textSecondary, lineHeight: 20 },
});
