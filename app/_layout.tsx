import { useFonts } from 'expo-font';
import { LinearGradient } from 'expo-linear-gradient';
import { Slot, useRouter, useSegments } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Image,
  LogBox,
  StatusBar,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { BrandLogo } from '../src/components/BrandLogo';
import { AuthProvider, useAuth } from '../src/context/AuthContext';
import { WasteWiseProvider } from '../src/context/WasteWiseContext';
import { Colors, FontFamily, Radius } from '../src/theme/colors';

// Suppress dev-only Reanimated warning on Xiaomi/MIUI & Android devices with Reduced Motion ON
LogBox.ignoreLogs(['[Reanimated] Reduced motion setting is enabled on this device']);

const ONBOARD_LANDING_IMG = require('../assets/images/onboard_landing.png');

// ─── 2-Phase Opening Sequence (Hero Brand Splash -> Welcome Intro) ────────────
const OpeningSequence = ({
  fontsReady,
  onDone,
}: {
  fontsReady: boolean;
  onDone: () => void;
}) => {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [stage, setStage] = useState<'splash1' | 'splash2'>('splash1');

  const [bar1] = useState(() => new Animated.Value(0));
  const [bar2] = useState(() => new Animated.Value(0));
  const [fade1] = useState(() => new Animated.Value(1));
  const [fade2] = useState(() => new Animated.Value(0));

  const trackW1 = Math.min(280, Math.max(200, width - 80));
  const trackW2 = Math.min(420, Math.max(220, width - 48));
  const heroImgH = Math.min(290, Math.max(210, Math.round(height * 0.34)));

  useEffect(() => {
    Animated.timing(bar1, {
      toValue: 1,
      duration: 1500,
      useNativeDriver: true,
    }).start();

    const t1 = setTimeout(() => {
      Animated.timing(fade1, {
        toValue: 0,
        duration: 220,
        useNativeDriver: true,
      }).start(() => {
        setStage('splash2');
      });
    }, 1650);

    return () => clearTimeout(t1);
  }, [bar1, fade1]);

  useEffect(() => {
    if (stage !== 'splash2') return undefined;

    Animated.parallel([
      Animated.timing(fade2, { toValue: 1, duration: 240, useNativeDriver: true }),
      Animated.timing(bar2, { toValue: 1, duration: 1550, useNativeDriver: true }),
    ]).start();

    let waitTimer: ReturnType<typeof setTimeout> | null = null;
    waitTimer = setTimeout(() => {
      if (fontsReady) {
        Animated.timing(fade2, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }).start(onDone);
      }
    }, 1700);

    return () => {
      if (waitTimer) clearTimeout(waitTimer);
    };
  }, [stage, fontsReady, fade2, bar2, onDone]);

  const shift1 = bar1.interpolate({ inputRange: [0, 1], outputRange: [-trackW1, 0] });
  const shift2 = bar2.interpolate({ inputRange: [0, 1], outputRange: [-trackW2, 0] });

  if (stage === 'splash1') {
    return (
      <Animated.View style={[styles.container, { opacity: fade1 }]}>
        <LinearGradient colors={['#124219', '#1E6B34'] as const} style={styles.gradientBg}>
          <StatusBar barStyle="light-content" backgroundColor="#124219" />

          <View style={styles.decorCircleTopRight} pointerEvents="none" />
          <View style={styles.decorCircleBottomLeft} pointerEvents="none" />

          <View style={styles.splash1Center}>
            <BrandLogo size={92} variant="glass" />
            <Text style={styles.appName}>WasteWise</Text>
            <Text style={styles.tagline}>Sistem Pengelolaan Sampah Digital</Text>
            <Text style={styles.yearLine}>INDONESIA EMAS 2045</Text>

            <View style={[styles.track1, { width: trackW1 }]}>
              <Animated.View
                style={[styles.fill1, { width: trackW1, transform: [{ translateX: shift1 }] }]}
              />
            </View>
            <Text style={styles.loadingText1}>Memuat ekosistem digital kamu...</Text>
          </View>

          <View style={[styles.bottomFooter, { bottom: Math.max(24, insets.bottom + 16) }]}>
            <Text style={styles.bottomText}>Bank Sampah Digital · Didukung Komunitas</Text>
            <Text style={styles.versionText}>v2.4.5</Text>
          </View>
        </LinearGradient>
      </Animated.View>
    );
  }

  return (
    <Animated.View
      style={[
        styles.splash2Root,
        {
          opacity: fade2,
          paddingTop: Math.max(24, insets.top + 16),
          paddingBottom: Math.max(28, insets.bottom + 20),
        },
      ]}
    >
      <StatusBar barStyle="dark-content" backgroundColor={Colors.introBg} />

      <View style={styles.splash2Inner}>
        <View style={styles.splash2Header}>
          <BrandLogo
            size={46}
            variant="card"
            showWordmark
            subtitle="Pengelolaan Sampah Digital"
          />
        </View>

        <View style={styles.heroCardWrap}>
          <Image
            source={ONBOARD_LANDING_IMG}
            style={{ width: '100%', height: heroImgH }}
            resizeMode="contain"
            accessibilityLabel="Ilustrasi pilah sampah WasteWise"
          />
        </View>

        <View style={styles.splash2Copy}>
          <Text style={styles.introTitleDark}>Kenali Sampah,</Text>
          <Text style={styles.introTitleGreen}>Mulai Perubahan dari Kita</Text>
          <Text style={styles.introDesc}>
            Edukasi, kelola, dan ubah sampah menjadi manfaat bersama WasteWise.
          </Text>

          <View style={[styles.track2, { width: '100%' }]}>
            <Animated.View
              style={[styles.fill2, { width: trackW2, transform: [{ translateX: shift2 }] }]}
            />
          </View>
          <Text style={styles.loadingText2}>Memuat aplikasi...</Text>
        </View>
      </View>
    </Animated.View>
  );
};

// ─── Auth Guard ────────────────────────────────────────────────────────────────
function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    if (loading) return;

    const segmentList: string[] = segments;
    const inAuthGroup = segmentList[0] === '(auth)';

    if (!user) {
      if (!inAuthGroup) {
        router.replace('/(auth)/onboarding');
      }
    } else if (user && inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [user, loading, segments, router]);

  if (loading) {
    return (
      <View style={styles.loadingScreen}>
        <BrandLogo size={56} showWordmark />
        <ActivityIndicator size="large" color={Colors.primary} style={{ marginTop: 18 }} />
        <Text style={styles.loadingLabel}>Memuat data akun WasteWise...</Text>
      </View>
    );
  }

  return <>{children}</>;
}

// ─── Root Layout ───────────────────────────────────────────────────────────────
export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    'PlusJakartaSans-Regular': require('../assets/fonts/PlusJakartaSans-Regular.ttf'),
    'PlusJakartaSans-Medium': require('../assets/fonts/PlusJakartaSans-Medium.ttf'),
    'PlusJakartaSans-SemiBold': require('../assets/fonts/PlusJakartaSans-SemiBold.ttf'),
    'PlusJakartaSans-Bold': require('../assets/fonts/PlusJakartaSans-Bold.ttf'),
    'PlusJakartaSans-ExtraBold': require('../assets/fonts/PlusJakartaSans-ExtraBold.ttf'),
  });

  const [splashDone, setSplashDone] = useState(false);
  const fontsReady = fontsLoaded || Boolean(fontError);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />
        <AuthProvider>
          <WasteWiseProvider>
            <View style={{ flex: 1, backgroundColor: Colors.background }}>
              {fontsReady ? (
                <AuthGuard>
                  <Slot />
                </AuthGuard>
              ) : null}
              {!splashDone && (
                <OpeningSequence
                  fontsReady={fontsReady}
                  onDone={() => setSplashDone(true)}
                />
              )}
            </View>
          </WasteWiseProvider>
        </AuthProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFill,
    zIndex: 100,
  },
  gradientBg: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
    overflow: 'hidden',
  },
  decorCircleTopRight: {
    position: 'absolute',
    top: -80,
    right: -70,
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  decorCircleBottomLeft: {
    position: 'absolute',
    bottom: -60,
    left: -90,
    width: 250,
    height: 250,
    borderRadius: 125,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  splash1Center: {
    alignItems: 'center',
    width: '100%',
    maxWidth: 420,
  },
  appName: {
    fontFamily: FontFamily.extraBold,
    fontSize: 30,
    color: Colors.white,
    marginTop: 18,
    includeFontPadding: false,
  },
  tagline: {
    fontFamily: FontFamily.semiBold,
    fontSize: 13,
    color: '#DDF2E2',
    marginTop: 6,
    textAlign: 'center',
    includeFontPadding: false,
  },
  yearLine: {
    fontFamily: FontFamily.bold,
    fontSize: 11,
    color: '#B8E4C3',
    letterSpacing: 1.5,
    marginTop: 4,
    marginBottom: 26,
    includeFontPadding: false,
  },
  track1: {
    height: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.24)',
    borderRadius: Radius.sm,
    overflow: 'hidden',
    marginBottom: 10,
  },
  fill1: {
    height: '100%',
    backgroundColor: '#A7F3D0',
    borderRadius: Radius.sm,
  },
  loadingText1: {
    fontFamily: FontFamily.medium,
    fontSize: 12,
    color: '#DDF2E2',
    includeFontPadding: false,
  },
  bottomFooter: {
    position: 'absolute',
    alignItems: 'center',
    gap: 2,
  },
  bottomText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 12,
    color: '#D0EBD7',
    includeFontPadding: false,
  },
  versionText: {
    fontFamily: FontFamily.regular,
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.65)',
    includeFontPadding: false,
  },

  // Stage 2: Pale-Mint Welcome Intro
  splash2Root: {
    ...StyleSheet.absoluteFill,
    zIndex: 100,
    backgroundColor: Colors.introBg,
    alignItems: 'center',
    paddingHorizontal: 24,
    overflow: 'hidden',
  },
  splash2Inner: {
    flex: 1,
    width: '100%',
    maxWidth: 460,
    justifyContent: 'space-between',
  },
  splash2Header: {
    paddingTop: 12,
  },
  heroCardWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 10,
  },
  splash2Copy: {
    width: '100%',
  },
  introTitleDark: {
    fontFamily: FontFamily.extraBold,
    fontSize: 25,
    color: Colors.textPrimary,
    lineHeight: 32,
    includeFontPadding: false,
  },
  introTitleGreen: {
    fontFamily: FontFamily.extraBold,
    fontSize: 25,
    color: Colors.primary,
    lineHeight: 32,
    marginBottom: 10,
    includeFontPadding: false,
  },
  introDesc: {
    fontFamily: FontFamily.regular,
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 21,
    marginBottom: 20,
    includeFontPadding: false,
  },
  track2: {
    height: 5,
    backgroundColor: '#DCE8DE',
    borderRadius: Radius.sm,
    overflow: 'hidden',
    marginBottom: 8,
  },
  fill2: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: Radius.sm,
  },
  loadingText2: {
    fontFamily: FontFamily.medium,
    fontSize: 12,
    color: Colors.textMuted,
    includeFontPadding: false,
  },

  loadingScreen: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
    padding: 24,
  },
  loadingLabel: {
    fontFamily: FontFamily.semiBold,
    marginTop: 12,
    fontSize: 14,
    color: Colors.textSecondary,
    includeFontPadding: false,
  },
});
