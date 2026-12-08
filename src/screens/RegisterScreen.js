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
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppIcon } from '../components/AppIcon';
import { AuthInputField } from '../components/AuthInputField';
import { BrandLogo } from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { Colors, FontFamily, Radius, Shadow } from '../theme/colors';
import { useReducedMotion } from '../utils/motion';

const RT_OPTIONS = ['RT.05', 'RT.06', 'RT.07', 'RT.08'];
const webPointer = Platform.OS === 'web' ? { cursor: 'pointer' } : null;

export default function RegisterScreen() {
  const { register } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [kelurahan, setKelurahan] = useState('');
  const [rt, setRt] = useState('RT.05');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(true);

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState('');

  const [fadeAnim] = useState(() => new Animated.Value(reducedMotion ? 1 : 0));

  useEffect(() => {
    if (!reducedMotion) {
      Animated.timing(fadeAnim, { toValue: 1, duration: 350, useNativeDriver: true }).start();
    }
  }, [fadeAnim, reducedMotion]);

  const validate = () => {
    const errs = {};
    if (!name.trim()) errs.name = 'Nama lengkap wajib diisi.';
    if (!email.trim()) errs.email = 'Email wajib diisi.';
    else if (!/\S+@\S+\.\S+/.test(email)) errs.email = 'Format email tidak valid.';
    if (!password) errs.password = 'Kata sandi wajib diisi.';
    else if (password.length < 6) errs.password = 'Kata sandi minimal 6 karakter.';
    if (password !== confirmPassword) errs.confirmPassword = 'Kata sandi tidak cocok.';
    if (!agreeTerms) errs.terms = 'Setujui partisipasi program WasteWise terlebih dahulu.';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleRegister = async () => {
    setApiError('');
    if (!validate()) return;
    setLoading(true);
    const result = await register({
      name,
      email,
      phone,
      kelurahan: kelurahan.trim() || 'Kel. Medan Baru',
      rt,
      password,
    });
    setLoading(false);

    if (!result.success) {
      setApiError(result.error || 'Terjadi kesalahan saat mendaftar.');
    }
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          contentContainerStyle={[
            styles.scroll,
            { paddingTop: Math.max(20, insets.top + 12), paddingBottom: Math.max(48, insets.bottom + 28) },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.container}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Kembali"
              style={[styles.backBtn, webPointer]}
              onPress={() => router.back()}
            >
              <AppIcon name="arrow-left" size={16} color={Colors.primary} />
              <Text style={styles.backBtnText}>Kembali</Text>
            </TouchableOpacity>

            <Animated.View style={{ opacity: fadeAnim, width: '100%' }}>
              <View style={styles.brandBanner}>
                <BrandLogo size={54} />
                <View style={styles.brandNameRow}>
                  <Text style={styles.brandBold}>Waste</Text>
                  <Text style={styles.brandGreen}>Wise</Text>
                </View>
                <Text style={styles.brandSub}>Sistem Pengelolaan Sampah Digital</Text>
              </View>
              <Text accessibilityRole="header" style={styles.title}>Buat Akun Baru</Text>
              <Text style={styles.sub}>Daftar untuk mulai perjalanan peduli lingkungan.</Text>

              {apiError ? (
                <View accessibilityLiveRegion="polite" style={styles.errorBanner}>
                  <Text style={styles.errorBannerText}>Gagal mendaftar: {apiError}</Text>
                </View>
              ) : null}

              <AuthInputField
                leftIcon="community"
                label="Nama Lengkap"
                placeholder="Nama lengkap kamu"
                value={name}
                onChangeText={(v) => { setName(v); setErrors((e) => ({ ...e, name: '' })); setApiError(''); }}
                autoCapitalize="words"
                error={errors.name}
              />
              <AuthInputField
                leftIcon="mail"
                label="Email"
                placeholder="nama@email.com"
                value={email}
                onChangeText={(v) => { setEmail(v); setErrors((e) => ({ ...e, email: '' })); setApiError(''); }}
                keyboardType="email-address"
                error={errors.email}
              />
              <AuthInputField
                leftIcon="phone"
                label="Nomor HP / WhatsApp (opsional)"
                placeholder="0812xxxxxxxx"
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
              />
              <AuthInputField
                leftIcon="map"
                label="Kelurahan"
                placeholder="Contoh: Kel. Medan Baru"
                value={kelurahan}
                onChangeText={setKelurahan}
                autoCapitalize="words"
              />

              <View style={styles.rtSection}>
                <Text style={styles.rtLabel}>Wilayah RT</Text>
                <View style={styles.rtRow}>
                  {RT_OPTIONS.map((opt) => {
                    const selected = rt === opt;
                    return (
                      <TouchableOpacity
                        key={opt}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        style={[styles.rtChip, selected && styles.rtChipActive, webPointer]}
                        onPress={() => setRt(opt)}
                      >
                        <Text style={[styles.rtChipText, selected && styles.rtChipTextActive]}>{opt}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              <AuthInputField
                leftIcon="lock"
                label="Kata Sandi"
                placeholder="Minimal 6 karakter"
                value={password}
                onChangeText={(v) => { setPassword(v); setErrors((e) => ({ ...e, password: '' })); setApiError(''); }}
                secureTextEntry
                error={errors.password}
              />
              <AuthInputField
                leftIcon="lock"
                label="Konfirmasi Kata Sandi"
                placeholder="Ketik ulang kata sandi"
                value={confirmPassword}
                onChangeText={(v) => { setConfirmPassword(v); setErrors((e) => ({ ...e, confirmPassword: '' })); setApiError(''); }}
                secureTextEntry
                error={errors.confirmPassword}
              />

              <View style={styles.termsWrapper}>
                <TouchableOpacity
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: agreeTerms }}
                  style={[styles.checkboxRow, webPointer]}
                  onPress={() => {
                    setAgreeTerms(!agreeTerms);
                    setErrors((e) => ({ ...e, terms: '' }));
                  }}
                >
                  <View style={[styles.checkbox, agreeTerms && styles.checkboxChecked]}>
                    {agreeTerms ? <Text style={styles.checkMark}>✓</Text> : null}
                  </View>
                  <Text style={styles.termsText}>
                    Saya setuju dengan Syarat & Ketentuan pencatatan setoran WasteWise.
                  </Text>
                </TouchableOpacity>
                {errors.terms ? <Text style={styles.errorTextTerms}>{errors.terms}</Text> : null}
              </View>

              <TouchableOpacity
                accessibilityRole="button"
                style={[styles.loginBtn, loading && { opacity: 0.7 }, webPointer]}
                onPress={handleRegister}
                activeOpacity={0.85}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color={Colors.white} />
                ) : (
                  <Text style={styles.loginText}>Daftar</Text>
                )}
              </TouchableOpacity>

              <View style={styles.registerRow}>
                <TouchableOpacity
                  accessibilityRole="button"
                  style={[styles.loginLinkBtn, webPointer]}
                  onPress={() => router.replace('/(auth)/login')}
                  activeOpacity={0.75}
                >
                  <Text style={styles.registerText}>
                    Sudah punya akun? <Text style={styles.registerLink}>Masuk di sini</Text>
                  </Text>
                </TouchableOpacity>
              </View>
            </Animated.View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  container: {
    width: '100%',
    maxWidth: 460,
  },
  backBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    justifyContent: 'center',
    paddingRight: 12,
    marginBottom: 8,
  },
  backBtnText: { fontFamily: FontFamily.bold, fontSize: 15, color: Colors.primary, includeFontPadding: false },
  brandBanner: { alignItems: 'center', marginBottom: 20 },
  brandNameRow: { flexDirection: 'row', alignItems: 'baseline', marginTop: 8 },
  brandBold: { fontFamily: FontFamily.extraBold, fontSize: 22, color: Colors.textPrimary, includeFontPadding: false },
  brandGreen: { fontFamily: FontFamily.extraBold, fontSize: 22, color: Colors.primary, includeFontPadding: false },
  brandSub: { fontFamily: FontFamily.medium, fontSize: 12, color: Colors.textMuted, marginTop: 2, includeFontPadding: false },
  title: { fontFamily: FontFamily.extraBold, fontSize: 24, color: Colors.textPrimary, marginBottom: 4, includeFontPadding: false },
  sub: { fontFamily: FontFamily.regular, fontSize: 14, color: Colors.textSecondary, marginBottom: 20, lineHeight: 20, includeFontPadding: false },
  errorBanner: {
    backgroundColor: Colors.dangerSoft,
    borderWidth: 1,
    borderColor: Colors.dangerBorder,
    borderRadius: Radius.md,
    padding: 12,
    marginBottom: 16,
  },
  errorBannerText: { fontFamily: FontFamily.semiBold, fontSize: 13, color: Colors.danger, includeFontPadding: false },
  rtSection: { marginBottom: 16 },
  rtLabel: { fontFamily: FontFamily.bold, fontSize: 13, color: Colors.textPrimary, marginBottom: 8, includeFontPadding: false },
  rtRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  rtChip: {
    flex: 1,
    minWidth: 68,
    minHeight: 44,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.borderControl,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rtChipActive: { backgroundColor: Colors.primarySoft, borderColor: Colors.primary, borderWidth: 2 },
  rtChipText: { fontFamily: FontFamily.bold, fontSize: 13, color: Colors.textSecondary, includeFontPadding: false },
  rtChipTextActive: { color: Colors.primary },
  termsWrapper: { marginBottom: 20, marginTop: 4 },
  checkboxRow: { flexDirection: 'row', alignItems: 'center', minHeight: 44 },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: Radius.sm,
    borderWidth: 1.5,
    borderColor: Colors.borderControl,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    backgroundColor: Colors.surface,
  },
  checkboxChecked: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  checkMark: { fontFamily: FontFamily.extraBold, color: Colors.white, fontSize: 13, includeFontPadding: false },
  termsText: { fontFamily: FontFamily.regular, fontSize: 13, color: Colors.textSecondary, flex: 1, lineHeight: 19, includeFontPadding: false },
  errorTextTerms: { fontFamily: FontFamily.semiBold, fontSize: 12, color: Colors.danger, marginTop: 4, marginLeft: 32, includeFontPadding: false },
  loginBtn: {
    backgroundColor: Colors.primaryDark,
    minHeight: 50,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    ...Shadow.md,
  },
  loginText: { fontFamily: FontFamily.bold, color: Colors.white, fontSize: 16, includeFontPadding: false },
  registerRow: { alignItems: 'center' },
  loginLinkBtn: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
  registerText: { fontFamily: FontFamily.regular, fontSize: 14, color: Colors.textSecondary, includeFontPadding: false },
  registerLink: { fontFamily: FontFamily.bold, color: Colors.primary },
});
