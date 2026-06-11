import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  KeyboardAvoidingView, Platform, ScrollView,
  StatusBar,
  StyleSheet,
  Text, TextInput, TouchableOpacity,
  View,
} from 'react-native';
import { useAuth } from '../context/AuthContext';

// ─── Input Field Minimalist ──────────────────────────────────────────────────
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
        {secureTextEntry && (
          <TouchableOpacity onPress={() => setShowPw(p => !p)} style={inputStyles.eyeBtn}>
            <Text style={inputStyles.eyeIcon}>{showPw ? '🙈' : '👁️'}</Text>
          </TouchableOpacity>
        )}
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
  containerFocused: { borderColor: '#1E7B35', backgroundColor: '#fff' },
  containerError: { borderColor: '#EF4444' },
  input: { flex: 1, fontSize: 15, color: '#111827' },
  eyeBtn: { padding: 4 },
  eyeIcon: { fontSize: 16 },
  errorText: { fontSize: 12, color: '#EF4444', marginTop: 4, marginLeft: 4 },
});

// ─── Social Login Button ─────────────────────────────────────────────────────
const SocialBtn = ({ icon }) => (
  <TouchableOpacity style={socialStyles.btn} activeOpacity={0.7}>
    <Text style={socialStyles.icon}>{icon}</Text>
  </TouchableOpacity>
);

const socialStyles = StyleSheet.create({
  btn: {
    width: 60, height: 60, borderRadius: 30,
    borderWidth: 1, borderColor: '#E5E7EB',
    alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff',
  },
  icon: { fontSize: 24 },
});

// ─── Main Register Screen ─────────────────────────────────────────────────────
export default function RegisterScreen() {
  const { register } = useAuth();
  const router = useRouter();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(false);

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState('');

  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }).start();
  }, []);

  const validate = () => {
    const errs = {};
    if (!name.trim()) errs.name = 'Nama lengkap wajib diisi';
    if (!email.trim()) errs.email = 'Email wajib diisi';
    else if (!/\S+@\S+\.\S+/.test(email)) errs.email = 'Format email tidak valid';
    if (!password) errs.password = 'Password wajib diisi';
    else if (password.length < 6) errs.password = 'Password minimal 6 karakter';
    if (password !== confirmPassword) errs.confirmPassword = 'Password tidak cocok';
    if (!agreeTerms) errs.terms = 'Anda harus menyetujui S&K';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleRegister = async () => {
    setApiError('');
    if (!validate()) return;
    setLoading(true);

    // Asumsi register function menerima name, email, password
    const result = await register({ name, email, password });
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

          {/* Back Button Placeholder */}
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <Text style={{ fontSize: 24, color: '#111827' }}>←</Text>
          </TouchableOpacity>

          {/* Logo Area */}
          <Animated.View style={[styles.logoArea, { opacity: fadeAnim }]}>
            <Text style={{ fontSize: 48, marginBottom: 8 }}>🌿</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={styles.appNameBold}>Waste</Text>
              <Text style={styles.appNameLight}>WiseAI</Text>
            </View>
            <Text style={styles.tagline}>Smart Waste Management</Text>
          </Animated.View>

          {/* Form Area */}
          <Animated.View style={{ opacity: fadeAnim, width: '100%' }}>
            <Text style={styles.title}>Buat Akun Baru</Text>
            <Text style={styles.sub}>Daftar untuk mulai perjalanan peduli lingkungan</Text>

            {apiError ? (
              <View style={styles.errorBanner}>
                <Text style={styles.errorBannerText}>{apiError}</Text>
              </View>
            ) : null}

            <InputField
              placeholder="Nama Lengkap"
              value={name}
              onChangeText={v => { setName(v); setErrors(e => ({ ...e, name: '' })); setApiError(''); }}
              error={errors.name}
            />
            <InputField
              placeholder="Email"
              value={email}
              onChangeText={v => { setEmail(v); setErrors(e => ({ ...e, email: '' })); setApiError(''); }}
              keyboardType="email-address"
              error={errors.email}
            />
            <InputField
              placeholder="Password"
              value={password}
              onChangeText={v => { setPassword(v); setErrors(e => ({ ...e, password: '' })); setApiError(''); }}
              secureTextEntry
              error={errors.password}
            />
            <InputField
              placeholder="Konfirmasi Password"
              value={confirmPassword}
              onChangeText={v => { setConfirmPassword(v); setErrors(e => ({ ...e, confirmPassword: '' })); setApiError(''); }}
              secureTextEntry
              error={errors.confirmPassword}
            />

            {/* Checkbox S&K */}
            <View style={styles.termsWrapper}>
              <TouchableOpacity style={styles.checkboxRow} onPress={() => { setAgreeTerms(!agreeTerms); setErrors(e => ({ ...e, terms: '' })); }}>
                <View style={[styles.checkbox, agreeTerms && styles.checkboxChecked]}>
                  {agreeTerms && <Text style={{ color: '#fff', fontSize: 10, fontWeight: 'bold' }}>✓</Text>}
                </View>
                <Text style={styles.termsText}>Saya setuju dengan <Text style={styles.termsLink}>Syarat & Ketentuan</Text></Text>
              </TouchableOpacity>
              {errors.terms ? <Text style={styles.errorTextTerms}>{errors.terms}</Text> : null}
            </View>

            {/* Register Button */}
            <TouchableOpacity
              style={[styles.loginBtn, loading && { opacity: 0.7 }]}
              onPress={handleRegister}
              activeOpacity={0.8}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.loginText}>Sign Up</Text>
              )}
            </TouchableOpacity>

            {/* Divider */}
            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>atau daftar dengan</Text>
              <View style={styles.dividerLine} />
            </View>

            {/* Social Buttons */}
            <View style={styles.socialRow}>
              <SocialBtn icon="🍎" />
              <SocialBtn icon="G" />
              <SocialBtn icon="f" />
            </View>

            {/* Login Link */}
            <View style={styles.registerRow}>
              <TouchableOpacity onPress={() => router.push('/(auth)/login')} activeOpacity={0.7}>
                <Text style={styles.registerText}>Sudah punya akun? <Text style={styles.registerLink}>Log In</Text></Text>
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
    paddingTop: 50,
    paddingBottom: 40,
    alignItems: 'center',
  },

  backBtn: { alignSelf: 'flex-start', marginBottom: 20 },

  // Logo
  logoArea: { alignItems: 'center', marginBottom: 40 },
  appNameBold: { fontSize: 24, fontWeight: '800', color: '#111827' },
  appNameLight: { fontSize: 24, fontWeight: '400', color: '#1E7B35' },
  tagline: { fontSize: 13, color: '#6B7280', marginTop: 4 },

  // Form
  title: { fontSize: 24, fontWeight: 'bold', color: '#111827', marginBottom: 4 },
  sub: { fontSize: 15, color: '#6B7280', marginBottom: 32 },

  // Error banner
  errorBanner: { backgroundColor: '#FEE2E2', borderRadius: 8, padding: 12, marginBottom: 16 },
  errorBannerText: { fontSize: 13, color: '#EF4444' },

  // Checkbox
  termsWrapper: { marginBottom: 32 },
  checkboxRow: { flexDirection: 'row', alignItems: 'center' },
  checkbox: {
    width: 20, height: 20, borderRadius: 6,
    borderWidth: 1.5, borderColor: '#D1D5DB',
    alignItems: 'center', justifyContent: 'center',
    marginRight: 10, backgroundColor: '#fff',
  },
  checkboxChecked: { backgroundColor: '#1E7B35', borderColor: '#1E7B35' },
  termsText: { fontSize: 13, color: '#6B7280', flex: 1 },
  termsLink: { color: '#1E7B35', fontWeight: 'bold' },
  errorTextTerms: { fontSize: 12, color: '#EF4444', marginTop: 4, marginLeft: 30 },

  // Button
  loginBtn: {
    backgroundColor: '#1E7B35', height: 56, borderRadius: 16,
    alignItems: 'center', justifyContent: 'center', marginBottom: 32,
    elevation: 4, shadowColor: '#1E7B35', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8,
  },
  loginText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },

  // Divider
  divider: { flexDirection: 'row', alignItems: 'center', marginBottom: 32 },
  dividerLine: { flex: 1, height: 1, backgroundColor: '#E5E7EB' },
  dividerText: { fontSize: 13, color: '#9CA3AF', marginHorizontal: 12 },

  // Social
  socialRow: { flexDirection: 'row', justifyContent: 'center', gap: 16, marginBottom: 40 },

  // Login link
  registerRow: { alignItems: 'center' },
  registerText: { fontSize: 14, color: '#6B7280' },
  registerLink: { color: '#1E7B35', fontWeight: 'bold' },
});
