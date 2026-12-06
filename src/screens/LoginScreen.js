import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import {
  checkServerHealth,
  getApiBaseUrl,
  getDefaultApiBaseUrl,
  setApiBaseUrl,
} from '../services/api';

const InputField = ({ placeholder, value, onChangeText, secureTextEntry, keyboardType, autoCapitalize, error }) => {
  const [focused, setFocused] = useState(false);
  const [showPw, setShowPw] = useState(false);

  return (
    <View style={inputStyles.wrapper}>
      <View style={[inputStyles.container, focused && inputStyles.containerFocused, error && inputStyles.containerError]}>
        <TextInput
          style={inputStyles.input}
          placeholder={placeholder}
          placeholderTextColor="#9CA3AF"
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={secureTextEntry && !showPw}
          keyboardType={keyboardType || 'default'}
          autoCapitalize={autoCapitalize || 'none'}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          selectionColor="#1E7B35"
        />
        {secureTextEntry ? (
          <TouchableOpacity onPress={() => setShowPw((p) => !p)} style={inputStyles.eyeBtn}>
            <Text style={inputStyles.eyeIcon}>{showPw ? '🙈' : '👁️'}</Text>
          </TouchableOpacity>
        ) : null}
      </View>
      {error ? <Text style={inputStyles.errorText}>{error}</Text> : null}
    </View>
  );
};

const inputStyles = StyleSheet.create({
  wrapper: { marginBottom: 16 },
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 16,
    height: 52,
  },
  containerFocused: {
    borderColor: '#1E7B35',
    backgroundColor: '#fff',
  },
  containerError: {
    borderColor: '#EF4444',
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: '#111827',
  },
  eyeBtn: { padding: 4 },
  eyeIcon: { fontSize: 16 },
  errorText: {
    fontSize: 12,
    color: '#EF4444',
    marginTop: 4,
    marginLeft: 4,
  },
});

export default function LoginScreen() {
  const { login } = useAuth();
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState('');

  // Server connection modal state (useful during live demo)
  const [serverModal, setServerModal] = useState(false);
  const [serverUrl, setServerUrl] = useState('');
  const [serverStatus, setServerStatus] = useState('');

  const [fadeAnim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }).start();
    getApiBaseUrl().then(setServerUrl);
  }, [fadeAnim]);

  const validate = () => {
    const errs = {};
    if (!email.trim()) errs.email = 'Email wajib diisi';
    else if (!/\S+@\S+\.\S+/.test(email)) errs.email = 'Format email tidak valid';
    if (!password) errs.password = 'Password wajib diisi';
    else if (password.length < 6) errs.password = 'Password minimal 6 karakter';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleLogin = async () => {
    setApiError('');
    if (!validate()) return;
    setLoading(true);
    const result = await login({ email, password });
    setLoading(false);
    if (!result.success) {
      setApiError(result.error);
    }
  };

  const fillDemoAccount = () => {
    setEmail('budi@wastewise.id');
    setPassword('123456');
    setErrors({});
    setApiError('');
  };

  const testAndSaveServer = async () => {
    setServerStatus('Menghubungi FastAPI...');
    try {
      const saved = await setApiBaseUrl(serverUrl);
      setServerUrl(saved);
      const res = await checkServerHealth();
      setServerStatus(`Terhubung! (${res.database?.toUpperCase() || 'DB'} aktif)`);
    } catch (err) {
      setServerStatus(err.message || 'Gagal terhubung ke server.');
    }
  };

  const resetDefaultServer = async () => {
    const def = await setApiBaseUrl('');
    setServerUrl(def || getDefaultApiBaseUrl());
    setServerStatus('URL dikembalikan ke default.');
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.topActions}>
            <TouchableOpacity style={styles.serverChip} onPress={() => setServerModal(true)}>
              <Text style={styles.serverChipText}>⚙️ Server API</Text>
            </TouchableOpacity>
          </View>

          <Animated.View style={[styles.logoArea, { opacity: fadeAnim }]}>
            <Text style={{ fontSize: 48, marginBottom: 8 }}>🌿</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={styles.appNameBold}>Waste</Text>
              <Text style={styles.appNameGreen}>Wise</Text>
            </View>
            <Text style={styles.tagline}>Smart Waste Management</Text>
          </Animated.View>

          <Animated.View style={{ opacity: fadeAnim, width: '100%' }}>
            <Text style={styles.title}>Selamat Datang</Text>
            <Text style={styles.sub}>Masuk ke akun WasteWise kamu</Text>

            {apiError ? (
              <View style={styles.errorBanner}>
                <Text style={styles.errorBannerText}>{apiError}</Text>
              </View>
            ) : null}

            <InputField
              placeholder="Email"
              value={email}
              onChangeText={(v) => {
                setEmail(v);
                setErrors((e) => ({ ...e, email: '' }));
                setApiError('');
              }}
              keyboardType="email-address"
              error={errors.email}
            />
            <InputField
              placeholder="Password"
              value={password}
              onChangeText={(v) => {
                setPassword(v);
                setErrors((e) => ({ ...e, password: '' }));
                setApiError('');
              }}
              secureTextEntry
              error={errors.password}
            />

            <TouchableOpacity
              style={[styles.loginBtn, loading && { opacity: 0.7 }]}
              onPress={handleLogin}
              activeOpacity={0.8}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.loginText}>Masuk</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity style={styles.demoBox} onPress={fillDemoAccount} activeOpacity={0.8}>
              <Text style={styles.demoTitle}>⚡ Pakai Akun Demo Presentasi</Text>
              <Text style={styles.demoSub}>budi@wastewise.id · 123456 (Ketuk untuk isi otomatis)</Text>
            </TouchableOpacity>

            <View style={styles.registerRow}>
              <TouchableOpacity onPress={() => router.push('/(auth)/register')} activeOpacity={0.7}>
                <Text style={styles.registerText}>
                  Belum punya akun? <Text style={styles.registerLink}>Daftar di sini</Text>
                </Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal visible={serverModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Pengaturan Server FastAPI</Text>
            <Text style={styles.modalSub}>
              Jika demo via kabel USB (`adb reverse`), pakai `http://127.0.0.1:8000`. Jika via Wi-Fi/Hotspot, masukkan IP laptop kamu.
            </Text>
            <TextInput
              style={styles.modalInput}
              value={serverUrl}
              onChangeText={setServerUrl}
              placeholder="http://192.168.x.x:8000"
              autoCapitalize="none"
            />
            {serverStatus ? <Text style={styles.modalStatus}>{serverStatus}</Text> : null}
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.modalSecondary} onPress={resetDefaultServer}>
                <Text style={styles.modalSecondaryText}>Default</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalPrimary} onPress={testAndSaveServer}>
                <Text style={styles.modalPrimaryText}>Simpan & Tes</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity style={styles.modalClose} onPress={() => setServerModal(false)}>
              <Text style={styles.modalCloseText}>Tutup</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#ffffff' },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 52,
    paddingBottom: 40,
    alignItems: 'center',
  },
  topActions: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: 12,
  },
  serverChip: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  serverChipText: { fontSize: 12, color: '#374151', fontWeight: '600' },

  logoArea: { alignItems: 'center', marginBottom: 40 },
  appNameBold: { fontSize: 26, fontWeight: '800', color: '#111827' },
  appNameGreen: { fontSize: 26, fontWeight: '800', color: '#1E7B35' },
  tagline: { fontSize: 13, color: '#6B7280', marginTop: 4 },

  title: { fontSize: 24, fontWeight: 'bold', color: '#111827', marginBottom: 4 },
  sub: { fontSize: 15, color: '#6B7280', marginBottom: 28 },

  errorBanner: {
    backgroundColor: '#FEE2E2',
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
  },
  errorBannerText: { fontSize: 13, color: '#DC2626' },

  loginBtn: {
    backgroundColor: '#1E7B35',
    height: 54,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    marginBottom: 20,
    elevation: 4,
    shadowColor: '#1E7B35',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  loginText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },

  demoBox: {
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    borderRadius: 12,
    padding: 12,
    marginBottom: 28,
    alignItems: 'center',
  },
  demoTitle: { fontSize: 13, fontWeight: '700', color: '#166534' },
  demoSub: { fontSize: 12, color: '#15803D', marginTop: 2 },

  registerRow: { alignItems: 'center' },
  registerText: { fontSize: 14, color: '#6B7280' },
  registerLink: { color: '#1E7B35', fontWeight: 'bold' },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 20,
  },
  modalTitle: { fontSize: 17, fontWeight: '700', color: '#111827', marginBottom: 6 },
  modalSub: { fontSize: 12, color: '#6B7280', lineHeight: 18, marginBottom: 14 },
  modalInput: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#111827',
    marginBottom: 10,
  },
  modalStatus: { fontSize: 12, color: '#1E7B35', marginBottom: 12, fontWeight: '600' },
  modalActions: { flexDirection: 'row', gap: 10, marginBottom: 10 },
  modalSecondary: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    alignItems: 'center',
  },
  modalSecondaryText: { fontSize: 13, color: '#374151', fontWeight: '600' },
  modalPrimary: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 10,
    backgroundColor: '#1E7B35',
    alignItems: 'center',
  },
  modalPrimaryText: { fontSize: 13, color: '#fff', fontWeight: '700' },
  modalClose: { alignItems: 'center', paddingVertical: 6 },
  modalCloseText: { fontSize: 13, color: '#6B7280' },
});
