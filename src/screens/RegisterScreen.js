import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  KeyboardAvoidingView,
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

const RT_OPTIONS = ['RT.05', 'RT.06', 'RT.07', 'RT.08'];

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
  wrapper: { marginBottom: 14 },
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 16,
    height: 50,
  },
  containerFocused: { borderColor: '#1E7B35', backgroundColor: '#fff' },
  containerError: { borderColor: '#EF4444' },
  input: { flex: 1, fontSize: 15, color: '#111827' },
  eyeBtn: { padding: 4 },
  eyeIcon: { fontSize: 16 },
  errorText: { fontSize: 12, color: '#EF4444', marginTop: 4, marginLeft: 4 },
});

export default function RegisterScreen() {
  const { register } = useAuth();
  const router = useRouter();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [kelurahan, setKelurahan] = useState('Kel. Medan Baru');
  const [rt, setRt] = useState('RT.05');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(true);

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState('');

  const [fadeAnim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }).start();
  }, [fadeAnim]);

  const validate = () => {
    const errs = {};
    if (!name.trim()) errs.name = 'Nama lengkap wajib diisi';
    if (!email.trim()) errs.email = 'Email wajib diisi';
    else if (!/\S+@\S+\.\S+/.test(email)) errs.email = 'Format email tidak valid';
    if (!password) errs.password = 'Password wajib diisi';
    else if (password.length < 6) errs.password = 'Password minimal 6 karakter';
    if (password !== confirmPassword) errs.confirmPassword = 'Password tidak cocok';
    if (!agreeTerms) errs.terms = 'Kamu harus menyetujui syarat penggunaan';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleRegister = async () => {
    setApiError('');
    if (!validate()) return;
    setLoading(true);
    const result = await register({ name, email, phone, kelurahan, rt, password });
    setLoading(false);

    if (!result.success) {
      setApiError(result.error || 'Terjadi kesalahan sistem');
    }
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <Text style={{ fontSize: 24, color: '#111827' }}>←</Text>
          </TouchableOpacity>

          <Animated.View style={[styles.logoArea, { opacity: fadeAnim }]}>
            <Text style={{ fontSize: 44, marginBottom: 6 }}>🌿</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={styles.appNameBold}>Waste</Text>
              <Text style={styles.appNameGreen}>Wise</Text>
            </View>
            <Text style={styles.tagline}>Smart Waste Management</Text>
          </Animated.View>

          <Animated.View style={{ opacity: fadeAnim, width: '100%' }}>
            <Text style={styles.title}>Buat Akun Baru</Text>
            <Text style={styles.sub}>Data akun langsung tersimpan ke database WasteWise</Text>

            {apiError ? (
              <View style={styles.errorBanner}>
                <Text style={styles.errorBannerText}>{apiError}</Text>
              </View>
            ) : null}

            <InputField
              placeholder="Nama Lengkap"
              value={name}
              onChangeText={(v) => { setName(v); setErrors((e) => ({ ...e, name: '' })); setApiError(''); }}
              autoCapitalize="words"
              error={errors.name}
            />
            <InputField
              placeholder="Email"
              value={email}
              onChangeText={(v) => { setEmail(v); setErrors((e) => ({ ...e, email: '' })); setApiError(''); }}
              keyboardType="email-address"
              error={errors.email}
            />
            <InputField
              placeholder="No. WhatsApp / HP (opsional)"
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
            />
            <InputField
              placeholder="Kelurahan"
              value={kelurahan}
              onChangeText={setKelurahan}
              autoCapitalize="words"
            />

            <View style={styles.rtSection}>
              <Text style={styles.rtLabel}>Pilih Wilayah RT</Text>
              <View style={styles.rtRow}>
                {RT_OPTIONS.map((opt) => (
                  <TouchableOpacity
                    key={opt}
                    style={[styles.rtChip, rt === opt && styles.rtChipActive]}
                    onPress={() => setRt(opt)}
                  >
                    <Text style={[styles.rtChipText, rt === opt && styles.rtChipTextActive]}>{opt}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <InputField
              placeholder="Password (min. 6 karakter)"
              value={password}
              onChangeText={(v) => { setPassword(v); setErrors((e) => ({ ...e, password: '' })); setApiError(''); }}
              secureTextEntry
              error={errors.password}
            />
            <InputField
              placeholder="Konfirmasi Password"
              value={confirmPassword}
              onChangeText={(v) => { setConfirmPassword(v); setErrors((e) => ({ ...e, confirmPassword: '' })); setApiError(''); }}
              secureTextEntry
              error={errors.confirmPassword}
            />

            <View style={styles.termsWrapper}>
              <TouchableOpacity
                style={styles.checkboxRow}
                onPress={() => {
                  setAgreeTerms(!agreeTerms);
                  setErrors((e) => ({ ...e, terms: '' }));
                }}
              >
                <View style={[styles.checkbox, agreeTerms && styles.checkboxChecked]}>
                  {agreeTerms ? <Text style={{ color: '#fff', fontSize: 10, fontWeight: 'bold' }}>✓</Text> : null}
                </View>
                <Text style={styles.termsText}>
                  Saya setuju mengikuti program pilah sampah <Text style={styles.termsLink}>WasteWise</Text>
                </Text>
              </TouchableOpacity>
              {errors.terms ? <Text style={styles.errorTextTerms}>{errors.terms}</Text> : null}
            </View>

            <TouchableOpacity
              style={[styles.loginBtn, loading && { opacity: 0.7 }]}
              onPress={handleRegister}
              activeOpacity={0.8}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.loginText}>Daftar Sekarang</Text>
              )}
            </TouchableOpacity>

            <View style={styles.registerRow}>
              <TouchableOpacity onPress={() => router.replace('/(auth)/login')} activeOpacity={0.7}>
                <Text style={styles.registerText}>
                  Sudah punya akun? <Text style={styles.registerLink}>Masuk</Text>
                </Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#ffffff' },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 48,
    paddingBottom: 40,
    alignItems: 'center',
  },
  backBtn: { alignSelf: 'flex-start', marginBottom: 12 },
  logoArea: { alignItems: 'center', marginBottom: 28 },
  appNameBold: { fontSize: 24, fontWeight: '800', color: '#111827' },
  appNameGreen: { fontSize: 24, fontWeight: '800', color: '#1E7B35' },
  tagline: { fontSize: 13, color: '#6B7280', marginTop: 4 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#111827', marginBottom: 4 },
  sub: { fontSize: 14, color: '#6B7280', marginBottom: 24 },
  errorBanner: { backgroundColor: '#FEE2E2', borderRadius: 8, padding: 12, marginBottom: 16 },
  errorBannerText: { fontSize: 13, color: '#EF4444' },
  rtSection: { marginBottom: 14 },
  rtLabel: { fontSize: 12, color: '#6B7280', fontWeight: '600', marginBottom: 8 },
  rtRow: { flexDirection: 'row', gap: 8 },
  rtChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
    alignItems: 'center',
  },
  rtChipActive: { backgroundColor: '#E8F5E9', borderColor: '#1E7B35' },
  rtChipText: { fontSize: 13, fontWeight: '600', color: '#6B7280' },
  rtChipTextActive: { color: '#1E7B35' },
  termsWrapper: { marginBottom: 24, marginTop: 4 },
  checkboxRow: { flexDirection: 'row', alignItems: 'center' },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: '#D1D5DB',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    backgroundColor: '#fff',
  },
  checkboxChecked: { backgroundColor: '#1E7B35', borderColor: '#1E7B35' },
  termsText: { fontSize: 13, color: '#6B7280', flex: 1 },
  termsLink: { color: '#1E7B35', fontWeight: 'bold' },
  errorTextTerms: { fontSize: 12, color: '#EF4444', marginTop: 4, marginLeft: 30 },
  loginBtn: {
    backgroundColor: '#1E7B35',
    height: 54,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    elevation: 4,
    shadowColor: '#1E7B35',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  loginText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  registerRow: { alignItems: 'center' },
  registerText: { fontSize: 14, color: '#6B7280' },
  registerLink: { color: '#1E7B35', fontWeight: 'bold' },
});
