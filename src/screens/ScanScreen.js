import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  Animated, Dimensions, StatusBar,
  ActivityIndicator, ScrollView, Platform
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, Typography, Spacing, Radius, Shadow } from '../theme/colors';

const { width, height } = Dimensions.get('window');

// Data Mockup Hasil AI
const SCAN_RESULTS = [
  { 
    id: 1, title: 'Plastik PET', subtitle: '(Polyethylene Terephthalate)',
    desc: 'Botol plastik bening yang biasa digunakan untuk minuman.',
    pct: 95, color: '#3498db', emoji: '🧴',
    steps: [{ icon: '💦', label: 'Bersihkan' }, { icon: '🗑️', label: 'Pilah' }, { icon: '♻️', label: 'Daur Ulang' }],
    stepDesc: 'Pastikan botol bersih dan kering sebelum didaur ulang.'
  },
  { 
    id: 2, title: 'Sampah Organik', subtitle: '(Sisa Makanan & Daun)',
    desc: 'Sampah yang berasal dari makhluk hidup dan dapat terurai secara alami.',
    pct: 98, color: '#2ecc71', emoji: '🥬',
    steps: [{ icon: '✂️', label: 'Potong' }, { icon: '🍂', label: 'Campur' }, { icon: '🌱', label: 'Kompos' }],
    stepDesc: 'Potong kecil-kecil lalu masukkan ke komposter untuk dijadikan pupuk.'
  },
];

const BORDER_COLOR = '#fff';

export default function ScanScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  
  // States
  const [phase, setPhase] = useState('scanning'); // 'scanning' | 'result'
  const [detectedItem, setDetectedItem] = useState(null);
  const [isFlashOn, setIsFlashOn] = useState(false);
  
  const scanLineAnim = useRef(new Animated.Value(0)).current;

  // Animasi Laser Scan (Naik Turun dalam kotak)
  useEffect(() => {
    if (phase === 'scanning') {
      Animated.loop(
        Animated.sequence([
          Animated.timing(scanLineAnim, { toValue: 1, duration: 2500, useNativeDriver: true }),
          Animated.timing(scanLineAnim, { toValue: 0, duration: 2500, useNativeDriver: true }),
        ])
      ).start();
    } else {
      scanLineAnim.stopAnimation();
    }
  }, [phase]);

  // Simulasi Auto-Detect AI (Scan Otomatis seperti QRIS)
  useEffect(() => {
    if (phase !== 'scanning' || !permission?.granted) return;
    
    // AI seolah-olah butuh waktu beberapa detik untuk mengenali
    const timer = setTimeout(() => {
      const randomItem = SCAN_RESULTS[Math.floor(Math.random() * SCAN_RESULTS.length)];
      setDetectedItem(randomItem);
      setIsFlashOn(false); // Matikan flash jika hasilnya keluar
      setPhase('result');
    }, Math.random() * 3000 + 3500); 
    
    return () => clearTimeout(timer);
  }, [phase, permission]);

  // ─── FUNGSI BUKA GALERI ───
  const openGallery = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'], // Menggunakan format array baru untuk menghilangkan warning
      allowsEditing: false,   // Mematikan fitur crop agar langsung jalan
      quality: 1,
    });

    if (!result.canceled) {
      // Jika berhasil pilih gambar dari galeri, simulasikan deteksi berhasil
      const randomItem = SCAN_RESULTS[Math.floor(Math.random() * SCAN_RESULTS.length)];
      setDetectedItem(randomItem);
      setIsFlashOn(false);
      setPhase('result');
    }
  };

  // ─── PENGATURAN IZIN KAMERA ───
  if (!permission) {
    return <View style={styles.center}><ActivityIndicator size="large" color={Colors.primary} /></View>;
  }

  if (!permission.granted) {
    return (
      <View style={styles.center}>
        <Text style={{ fontSize: 48, marginBottom: 16 }}>📷</Text>
        <Text style={{ color: '#000', marginBottom: 16, fontSize: 16, fontWeight: '500', textAlign: 'center' }}>
          Untuk menggunakan fitur ini, izinkan aplikasi mengakses Kamera
        </Text>
        <TouchableOpacity style={styles.allowBtn} onPress={requestPermission}>
          <Text style={styles.allowBtnText}>Izinkan Akses</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const holeSize = width * 0.7; 

  return (
    <View style={styles.container}>
      <StatusBar 
        barStyle={phase === 'scanning' ? "light-content" : "dark-content"} 
        backgroundColor={phase === 'scanning' ? 'transparent' : '#fff'} 
        translucent={phase === 'scanning'}
      />

      {/* ───────────────────────────────────────────────────────── */}
      {/* PHASE 1: SCANNING (QRIS LAYOUT)                            */}
      {/* ───────────────────────────────────────────────────────── */}
      {phase === 'scanning' && (
        <View style={StyleSheet.absoluteFill}>
          {/* Kamera Hardware Asli */}
          <CameraView 
            style={StyleSheet.absoluteFill} 
            facing="back" 
            enableTorch={isFlashOn}
            animateShutter={false} 
          />
          
          {/* OVERLAY GELAP QRIS */}
          <View style={StyleSheet.absoluteFill}>
            
            {/* Mask Atas */}
            <View style={styles.maskOverlay}>
              <View style={styles.header}>
                <Text style={styles.headerTitle}>Scan AI</Text>
              </View>
              <Text style={styles.instruction}>
                Arahkan kamera ke sampah untuk memindai otomatis
              </Text>
            </View>
            
            {/* Mask Tengah (Kiri - Lubang Transparan - Kanan) */}
            <View style={{ flexDirection: 'row', height: holeSize }}>
              <View style={styles.maskOverlay} />
              
              {/* LUBANG TARGET KAMERA */}
              <View style={{ width: holeSize, height: holeSize, backgroundColor: 'transparent' }}>
                
                {/* 4 Sudut (Bracket) */}
                <View style={[styles.corner, styles.topLeft]} />
                <View style={[styles.corner, styles.topRight]} />
                <View style={[styles.corner, styles.bottomLeft]} />
                <View style={[styles.corner, styles.bottomRight]} />
                
                {/* Garis Scan Bergerak */}
                <Animated.View style={[styles.scanLine, {
                  transform: [{
                    translateY: scanLineAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, holeSize - 4]
                    })
                  }]
                }]} />

              </View>
              
              <View style={styles.maskOverlay} />
            </View>
            
            {/* Mask Bawah (Berisi Tombol Galeri & Flash) */}
            <View style={[styles.maskOverlay, styles.bottomMask]}>
              <View style={styles.actionRow}>
                
                {/* Tombol Galeri */}
                <TouchableOpacity style={styles.actionBtn} onPress={openGallery} activeOpacity={0.7}>
                  <View style={styles.actionIconBg}>
                    <Text style={{ fontSize: 28 }}>🖼️</Text>
                  </View>
                  <Text style={styles.actionText}>Galeri</Text>
                </TouchableOpacity>

                {/* Tombol Flash (Senter) */}
                <TouchableOpacity 
                  style={styles.actionBtn} 
                  onPress={() => setIsFlashOn(!isFlashOn)} 
                  activeOpacity={0.7}
                >
                  <View style={[styles.actionIconBg, isFlashOn && { backgroundColor: '#fff' }]}>
                    <Text style={{ fontSize: 28 }}>{isFlashOn ? '⚡' : '💡'}</Text>
                  </View>
                  <Text style={styles.actionText}>Flash</Text>
                </TouchableOpacity>

              </View>
            </View>

          </View>
        </View>
      )}

      {/* ───────────────────────────────────────────────────────── */}
      {/* PHASE 2: HASIL SCAN (HALAMAN PUTIH)                        */}
      {/* ───────────────────────────────────────────────────────── */}
      {phase === 'result' && detectedItem && (
        <View style={styles.resultContainer}>
          
          {/* Header Hitam/Putih Standar */}
          <View style={styles.resultHeader}>
            <TouchableOpacity 
              style={styles.backBtn} 
              onPress={() => { setPhase('scanning'); setDetectedItem(null); }}
            >
              <Text style={styles.backBtnText}>←</Text>
            </TouchableOpacity>
            <Text style={styles.resultHeaderTitle}>Hasil Scan</Text>
            <View style={{ width: 40 }} />
          </View>

          <ScrollView contentContainerStyle={styles.resultScroll} showsVerticalScrollIndicator={false}>
            
            <View style={styles.mainCard}>
              <View style={styles.mainCardTop}>
                <View style={[styles.itemIconBox, { backgroundColor: detectedItem.color + '15' }]}>
                  <Text style={{ fontSize: 48 }}>{detectedItem.emoji}</Text>
                </View>
                
                <View style={styles.itemInfo}>
                  <Text style={styles.itemTitle}>{detectedItem.title}</Text>
                  <Text style={styles.itemSubtitle}>{detectedItem.subtitle}</Text>
                  
                  <View style={styles.accuracyBadge}>
                    <Text style={styles.accuracyLabel}>Akurasi</Text>
                    <Text style={styles.accuracyVal}>{detectedItem.pct}%</Text>
                  </View>
                </View>
              </View>

              <Text style={styles.itemDesc}>{detectedItem.desc}</Text>
            </View>

            <View style={styles.managementSection}>
              <Text style={styles.sectionTitle}>Cara Pengelolaan</Text>
              
              <View style={styles.stepsRow}>
                {detectedItem.steps.map((step, idx) => (
                  <View key={idx} style={styles.stepItem}>
                    <View style={styles.stepIconBox}>
                      <Text style={{ fontSize: 28 }}>{step.icon}</Text>
                    </View>
                    <Text style={styles.stepLabel}>{step.label}</Text>
                  </View>
                ))}
              </View>

              <View style={styles.stepDescBox}>
                <Text style={styles.stepDescText}>{detectedItem.stepDesc}</Text>
              </View>
            </View>

            <TouchableOpacity style={styles.primaryBtn} activeOpacity={0.8} onPress={() => { setPhase('scanning'); setDetectedItem(null); }}>
              <Text style={styles.primaryBtnText}>Pelajari Lebih Lanjut</Text>
            </TouchableOpacity>

          </ScrollView>
        </View>
      )}

    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// STYLES
// ─────────────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff', padding: 24 },
  
  // ── SCANNING UI (QRIS) ──
  maskOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    position: 'absolute', top: Platform.OS === 'ios' ? 60 : 40,
    width: '100%', alignItems: 'center',
  },
  headerTitle: { color: '#fff', fontSize: 20, fontWeight: 'bold' },
  instruction: {
    position: 'absolute', bottom: 30,
    color: '#fff', fontSize: 16, textAlign: 'center',
    paddingHorizontal: 30,
  },
  
  // Sudut-sudut lubang kamera
  corner: { position: 'absolute', width: 40, height: 40, borderColor: BORDER_COLOR },
  topLeft: { top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4 },
  topRight: { top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4 },
  bottomLeft: { bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4 },
  bottomRight: { bottom: 0, right: 0, borderBottomWidth: 4, borderRightWidth: 4 },
  
  scanLine: {
    position: 'absolute', width: '100%', height: 3,
    backgroundColor: Colors.primary,
    shadowColor: Colors.primary, shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1, shadowRadius: 10, elevation: 5,
  },

  bottomMask: {
    justifyContent: 'flex-start',
    paddingTop: 40,
  },
  actionRow: {
    flexDirection: 'row',
    width: '100%',
    justifyContent: 'space-evenly',
    paddingHorizontal: 40,
  },
  actionBtn: { alignItems: 'center' },
  actionIconBg: {
    width: 60, height: 60, borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.5)',
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 8,
  },
  actionText: { color: '#fff', fontSize: 14, fontWeight: '600' },

  // ── RESULT UI ──
  resultContainer: { flex: 1, backgroundColor: '#F9FAFB' },
  resultHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingTop: Platform.OS === 'ios' ? 60 : 40, paddingBottom: 16,
    paddingHorizontal: 20, backgroundColor: '#fff',
    borderBottomWidth: 1, borderBottomColor: Colors.borderLight,
  },
  backBtn: { width: 40, height: 40, justifyContent: 'center' },
  backBtnText: { fontSize: 24, color: Colors.textPrimary },
  resultHeaderTitle: { fontSize: 18, fontWeight: 'bold', color: Colors.textPrimary },
  
  resultScroll: { padding: 20, paddingBottom: 100 },
  
  mainCard: { backgroundColor: '#fff', borderRadius: 20, padding: 20, marginBottom: 24, ...Shadow.sm },
  mainCardTop: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 16 },
  itemIconBox: { width: 80, height: 100, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginRight: 16 },
  itemInfo: { flex: 1 },
  itemTitle: { fontSize: 18, fontWeight: 'bold', color: Colors.textPrimary, marginBottom: 2 },
  itemSubtitle: { fontSize: 13, color: Colors.textMuted, marginBottom: 12 },
  accuracyBadge: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start' },
  accuracyLabel: { fontSize: 12, color: Colors.textSecondary, marginRight: 8 },
  accuracyVal: { fontSize: 18, fontWeight: '900', color: '#e74c3c' },
  itemDesc: { fontSize: 14, color: Colors.textSecondary, lineHeight: 22, paddingTop: 16, borderTopWidth: 1, borderTopColor: Colors.borderLight },

  managementSection: { marginBottom: 32 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: Colors.textPrimary, marginBottom: 16 },
  stepsRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
  stepItem: { alignItems: 'center', flex: 1 },
  stepIconBox: { width: 64, height: 64, borderRadius: 16, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', marginBottom: 8, ...Shadow.sm },
  stepLabel: { fontSize: 13, fontWeight: '600', color: Colors.textSecondary },
  stepDescBox: { backgroundColor: '#fff', padding: 16, borderRadius: 12, borderWidth: 1, borderColor: Colors.borderLight },
  stepDescText: { fontSize: 13, color: Colors.textSecondary, lineHeight: 20 },

  primaryBtn: { backgroundColor: '#1E7B35', paddingVertical: 16, borderRadius: 12, alignItems: 'center', ...Shadow.sm },
  primaryBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  allowBtn: { backgroundColor: '#1E7B35', paddingVertical: 14, paddingHorizontal: 32, borderRadius: 12 },
  allowBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
});
