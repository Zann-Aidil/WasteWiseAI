import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, Animated,
  StatusBar, Dimensions, ActivityIndicator, Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Slot, useRouter, useSegments } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '../src/context/AuthContext';

const { width, height } = Dimensions.get('window');

// ─── Splash Screen ─────────────────────────────────────────────────────────────
const SplashScreen = ({ onDone }: { onDone: () => void }) => {
  const fadeAnim    = useRef(new Animated.Value(0)).current;
  const slideAnim   = useRef(new Animated.Value(30)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const fadeSplash  = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim,  { toValue: 1, duration: 700, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, tension: 55, friction: 9, useNativeDriver: true }),
    ]).start();

    Animated.timing(progressAnim, { toValue: 1, duration: 2400, useNativeDriver: false }).start();

    const timer = setTimeout(() => {
      Animated.timing(fadeSplash, { toValue: 0, duration: 500, useNativeDriver: true }).start(onDone);
    }, 3000);
    return () => clearTimeout(timer);
  }, []);

  const barW = progressAnim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });

  return (
    <Animated.View style={[splash.container, { opacity: fadeSplash }]}>
      {/* Light green gradient background */}
      <LinearGradient
        colors={['#E8F5E9', '#F1F8F1', '#FAFCFA']}
        style={StyleSheet.absoluteFill}
      />

      {/* Decorative soft circles */}
      <View style={[splash.bgCircle, { width: 340, height: 340, top: -100, right: -100, opacity: 0.25 }]} />
      <View style={[splash.bgCircle, { width: 220, height: 220, bottom: 60, left: -80, opacity: 0.18 }]} />

      <Animated.View style={[splash.content, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>

        {/* Logo row */}
        <View style={splash.logoRow}>
          <View style={splash.logoIconBox}>
            <Text style={{ fontSize: 30 }}>🌿</Text>
          </View>
          <View style={{ marginLeft: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
              <Text style={splash.appNameBold}>WasteWise</Text>
              <Text style={splash.appNameGreen}>AI</Text>
            </View>
            <Text style={splash.tagline}>Smart Waste Management</Text>
          </View>
        </View>

        {/* Illustration */}
        <View style={splash.illustrationWrap}>
          <View style={splash.illustrationCircle} />
          <Image
            source={require('../assets/images/onboard_landing.png')}
            style={splash.illustration}
            resizeMode="contain"
          />
        </View>

        {/* Headline */}
        <Text style={splash.headline}>Kenali Sampah,</Text>
        <Text style={splash.headlineGreen}>Mulai Perubahan dari Kita</Text>
        <Text style={splash.subDesc}>
          Edukasi, kelola, dan ubah sampah menjadi manfaat bersama WasteWiseAI.
        </Text>

        {/* Progress bar */}
        <View style={splash.progressTrack}>
          <Animated.View style={[splash.progressFill, { width: barW }]} />
        </View>
        <Text style={splash.loadingText}>Memuat aplikasi...</Text>
      </Animated.View>
    </Animated.View>
  );
};

// ─── Auth Guard — redirect berdasarkan status login & onboarding ────────────
function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router    = useRouter();
  const segments  = useSegments();

  useEffect(() => {
    if (loading) return; // tunggu sampai session selesai di-load

    const inAuthGroup = segments[0] === '(auth)';
    const isOnboarding = segments[1] === 'onboarding';

    if (!user) {
      // Belum login → selalu tampilkan onboarding dulu (kecuali sudah di sana)
      if (!inAuthGroup) {
        router.replace('/(auth)/onboarding');
      }
    } else if (user && inAuthGroup) {
      // Sudah login tapi masih di auth pages → arahkan ke home
      router.replace('/(tabs)');
    }
  }, [user, loading, segments]);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F0F7F0' }}>
        <Text style={{ fontSize: 42, marginBottom: 16 }}>🌿</Text>
        <ActivityIndicator size="large" color="#1E7B35" />
        <Text style={{ marginTop: 12, fontSize: 14, color: '#6B9B7A', fontWeight: '500' }}>
          Memuat WasteWise AI...
        </Text>
      </View>
    );
  }

  return <>{children}</>;
}

// ─── Root Layout ───────────────────────────────────────────────────────────────
export default function RootLayout() {
  const [splashDone, setSplashDone] = useState(false);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar barStyle="dark-content" backgroundColor="#E8F5E9" />
        <AuthProvider>
          <View style={{ flex: 1, backgroundColor: '#F0F7F0' }}>
            {!splashDone && <SplashScreen onDone={() => setSplashDone(true)} />}
            {splashDone && (
              <AuthGuard>
                <Slot />
              </AuthGuard>
            )}
          </View>
        </AuthProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

// ─── Styles ────────────────────────────────────────────────────────────────────
const splash = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFill,
    zIndex: 100,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F1F8F1',
  },
  bgCircle: {
    position: 'absolute',
    borderRadius: 9999,
    backgroundColor: '#A5D6A7',
  },
  content: {
    alignItems: 'center',
    width: '88%',
  },

  // Logo
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    marginBottom: 28,
  },
  logoIconBox: {
    width: 52, height: 52, borderRadius: 14,
    backgroundColor: '#fff',
    alignItems: 'center', justifyContent: 'center',
    elevation: 4,
    shadowColor: '#1E7B35',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
  },
  appNameBold: {
    fontSize: 22, fontWeight: '800', color: '#111827',
  },
  appNameGreen: {
    fontSize: 22, fontWeight: '800', color: '#1E7B35',
  },
  tagline: {
    fontSize: 11, color: '#6B7280', fontWeight: '500', marginTop: 2,
  },

  // Illustration
  illustrationWrap: {
    width: width * 0.78,
    height: width * 0.68,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    position: 'relative',
  },
  illustrationCircle: {
    position: 'absolute',
    width: width * 0.68,
    height: width * 0.68,
    borderRadius: width * 0.34,
    backgroundColor: '#C8E6C9',
    opacity: 0.6,
  },
  illustration: {
    width: width * 0.74,
    height: width * 0.64,
    zIndex: 2,
  },

  // Headline
  headline: {
    fontSize: 24, fontWeight: '800', color: '#111827',
    alignSelf: 'flex-start', lineHeight: 32,
  },
  headlineGreen: {
    fontSize: 24, fontWeight: '800', color: '#1E7B35',
    alignSelf: 'flex-start', lineHeight: 32, marginBottom: 10,
  },
  subDesc: {
    fontSize: 13, color: '#6B7280', lineHeight: 20,
    alignSelf: 'flex-start', marginBottom: 28, maxWidth: '95%',
  },

  // Progress
  progressTrack: {
    width: '100%', height: 5,
    backgroundColor: '#C8E6C9',
    borderRadius: 3, overflow: 'hidden', marginBottom: 10,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#1E7B35',
    borderRadius: 3,
  },
  loadingText: {
    fontSize: 12, color: '#9DB8A4', alignSelf: 'flex-start',
  },
});
