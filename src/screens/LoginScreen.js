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
import { showNotice } from '../utils/feedback';
import { useReducedMotion } from '../utils/motion';

const webPointer = Platform.OS === 'web' ? { cursor: 'pointer' } : null;

export default function LoginScreen() {
  const { login } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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
    if (!email.trim()) errs.email = 'Email wajib diisi.';
    else if (!/\S+@\S+\.\S+/.test(email)) errs.email = 'Format email tidak valid.';
    if (!password) errs.password = 'Kata sandi wajib diisi.';
    else if (password.length < 6) errs.password = 'Kata sandi minimal 6 karakter.';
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

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scroll,
            { paddingTop: Math.max(20, insets.top + 12), paddingBottom: Math.max(40, insets.bottom + 24) },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.container}>
            <View style={styles.topActions}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Kembali ke layar pengenalan aplikasi"
                style={[styles.backBtn, webPointer]}
                onPress={() => router.replace('/(auth)/onboarding')}
              >
                <AppIcon name="arrow-left" size={16} color={Colors.primary} />
                <Text style={styles.backBtnText}>Pengenalan Aplikasi</Text>
              </TouchableOpacity>
            </View>

            <Animated.View style={[styles.logoArea, { opacity: fadeAnim }]}>
              <BrandLogo size={64} />
              <View style={styles.brandNameRow}>
                <Text style={styles.appNameBold}>Waste</Text>
                <Text style={styles.appNameGreen}>Wise</Text>
              </View>
              <Text style={styles.tagline}>Sistem Pengelolaan Sampah Digital</Text>
            </Animated.View>

            <Animated.View style={{ opacity: fadeAnim, width: '100%' }}>
              <Text accessibilityRole="header" style={styles.title}>Selamat Datang!</Text>
              <Text style={styles.sub}>Masuk untuk melanjutkan pengelolaan sampah dan poin warga.</Text>

              {apiError ? (
                <View accessibilityLiveRegion="polite" style={styles.errorBanner}>
                  <Text style={styles.errorBannerText}>Gagal masuk: {apiError}</Text>
                </View>
              ) : null}

              <AuthInputField
                leftIcon="mail"
                label="Email"
                placeholder="nama@email.com"
                value={email}
                onChangeText={(v) => {
                  setEmail(v);
                  setErrors((e) => ({ ...e, email: '' }));
                  setApiError('');
                }}
                keyboardType="email-address"
                error={errors.email}
              />
              <AuthInputField
                leftIcon="lock"
                label="Kata Sandi"
                placeholder="Minimal 6 karakter"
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
                accessibilityRole="button"
                style={[styles.forgotBtn, webPointer]}
                onPress={() =>
                  showNotice(
                    'Bantuan Kata Sandi',
                    'Jika lupa kata sandi akun, hubungi pengelola Bank Sampah RT/RW atau admin WasteWise untuk membantu pemulihan akun.'
                  )
                }
              >
                <Text style={styles.forgotText}>Lupa Kata Sandi?</Text>
              </TouchableOpacity>

              <TouchableOpacity
                accessibilityRole="button"
                style={[styles.loginBtn, loading && { opacity: 0.7 }, webPointer]}
                onPress={handleLogin}
                activeOpacity={0.85}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color={Colors.white} />
                ) : (
                  <Text style={styles.loginText}>Masuk</Text>
                )}
              </TouchableOpacity>

              <View style={styles.registerRow}>
                <TouchableOpacity
                  accessibilityRole="button"
                  style={[styles.registerBtn, webPointer]}
                  onPress={() => router.push('/(auth)/register')}
                  activeOpacity={0.75}
                >
                  <Text style={styles.registerText}>
                    Belum punya akun? <Text style={styles.registerLink}>Daftar di sini</Text>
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
  topActions: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'flex-start',
    marginBottom: 12,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    paddingRight: 12,
  },
  backBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: 14,
    color: Colors.primary,
    includeFontPadding: false,
  },

  logoArea: { alignItems: 'center', marginBottom: 32 },
  brandNameRow: { flexDirection: 'row', alignItems: 'center', marginTop: 10 },
  appNameBold: { fontFamily: FontFamily.extraBold, fontSize: 26, color: Colors.textPrimary, includeFontPadding: false },
  appNameGreen: { fontFamily: FontFamily.extraBold, fontSize: 26, color: Colors.primary, includeFontPadding: false },
  tagline: { fontFamily: FontFamily.medium, fontSize: 13, color: Colors.textMuted, marginTop: 4, includeFontPadding: false },

  title: { fontFamily: FontFamily.extraBold, fontSize: 24, color: Colors.textPrimary, marginBottom: 4, includeFontPadding: false },
  sub: { fontFamily: FontFamily.regular, fontSize: 14, color: Colors.textSecondary, marginBottom: 22, lineHeight: 21, includeFontPadding: false },

  errorBanner: {
    backgroundColor: Colors.dangerSoft,
    borderWidth: 1,
    borderColor: Colors.dangerBorder,
    borderRadius: Radius.md,
    padding: 12,
    marginBottom: 16,
  },
  errorBannerText: { fontFamily: FontFamily.semiBold, fontSize: 13, color: Colors.danger, includeFontPadding: false },

  forgotBtn: {
    alignSelf: 'flex-end',
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 4,
    marginTop: -6,
    marginBottom: 8,
  },
  forgotText: { fontFamily: FontFamily.bold, fontSize: 13, color: Colors.primary, includeFontPadding: false },

  loginBtn: {
    backgroundColor: Colors.primaryDark,
    minHeight: 50,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
    marginBottom: 20,
    ...Shadow.md,
  },
  loginText: { fontFamily: FontFamily.bold, color: Colors.white, fontSize: 16, includeFontPadding: false },

  registerRow: { alignItems: 'center' },
  registerBtn: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
  registerText: { fontFamily: FontFamily.regular, fontSize: 14, color: Colors.textSecondary, includeFontPadding: false },
  registerLink: { fontFamily: FontFamily.bold, color: Colors.primary },
});
