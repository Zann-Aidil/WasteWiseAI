import { Slot, useRouter, useSegments } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Image,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '../src/context/AuthContext';
import { WasteWiseProvider } from '../src/context/WasteWiseContext';

const { width } = Dimensions.get('window');

// ─── Splash Screen ─────────────────────────────────────────────────────────────
const SplashScreen = ({ onDone }: { onDone: () => void }) => {
  const [fadeAnim] = useState(() => new Animated.Value(0));
  const [slideAnim] = useState(() => new Animated.Value(24));
  const [progressAnim] = useState(() => new Animated.Value(0));
  const [fadeSplash] = useState(() => new Animated.Value(1));

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, tension: 60, friction: 9, useNativeDriver: true }),
    ]).start();

    Animated.timing(progressAnim, { toValue: 1, duration: 1300, useNativeDriver: false }).start();

    const timer = setTimeout(() => {
      Animated.timing(fadeSplash, { toValue: 0, duration: 350, useNativeDriver: true }).start(onDone);
    }, 1500);
    return () => clearTimeout(timer);
  }, [fadeAnim, fadeSplash, onDone, progressAnim, slideAnim]);

  const barW = progressAnim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });

  return (
    <Animated.View style={[splash.container, { opacity: fadeSplash }]}>
      <LinearGradient
        colors={['#E8F5E9', '#F1F8F1', '#FAFCFA']}
        style={StyleSheet.absoluteFill}
      />

      <View style={[splash.bgCircle, { width: 340, height: 340, top: -100, right: -100, opacity: 0.25 }]} />
      <View style={[splash.bgCircle, { width: 220, height: 220, bottom: 60, left: -80, opacity: 0.18 }]} />

      <Animated.View style={[splash.content, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
        <View style={splash.logoRow}>
          <View style={splash.logoIconBox}>
            <Text style={{ fontSize: 30 }}>🌿</Text>
          </View>
          <View style={{ marginLeft: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
              <Text style={splash.appNameBold}>Waste</Text>
              <Text style={splash.appNameGreen}>Wise</Text>
            </View>
            <Text style={splash.tagline}>Smart Waste Management</Text>
          </View>
        </View>

        <View style={splash.illustrationWrap}>
          <View style={splash.illustrationCircle} />
          <Image
            source={require('../assets/images/onboard_landing.png')}
            style={splash.illustration}
            resizeMode="contain"
          />
        </View>

        <Text style={splash.headline}>Kenali Sampah,</Text>
        <Text style={splash.headlineGreen}>Mulai Perubahan dari Kita</Text>
        <Text style={splash.subDesc}>
          Catat, kelola, dan ubah sampah menjadi manfaat nyata secara real-time bersama WasteWise.
        </Text>

        <View style={splash.progressTrack}>
          <Animated.View style={[splash.progressFill, { width: barW }]} />
        </View>
        <View style={splash.footerRow}>
          <Text style={splash.loadingText}>Menghubungkan ke server WasteWise...</Text>
          <TouchableOpacity onPress={onDone}>
            <Text style={splash.skipText}>Lewati</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    </Animated.View>
  );
};

// ─── Auth Guard ────────────────────────────────────────────────────────────────
function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, loading, hasSeenOnboarding } = useAuth();
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    if (loading) return;

    const segmentList: string[] = segments;
    const inAuthGroup = segmentList[0] === '(auth)';
    const isOnboarding = segmentList[1] === 'onboarding';

    if (!user) {
      if (!hasSeenOnboarding && !isOnboarding) {
        router.replace('/(auth)/onboarding');
      } else if (hasSeenOnboarding && !inAuthGroup) {
        router.replace('/(auth)/login');
      }
    } else if (user && inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [user, loading, hasSeenOnboarding, segments, router]);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F0F7F0' }}>
        <Text style={{ fontSize: 42, marginBottom: 16 }}>🌿</Text>
        <ActivityIndicator size="large" color="#1E7B35" />
        <Text style={{ marginTop: 12, fontSize: 14, color: '#6B9B7A', fontWeight: '500' }}>
          Memuat WasteWise...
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
          <WasteWiseProvider>
            <View style={{ flex: 1, backgroundColor: '#F0F7F0' }}>
              {!splashDone && <SplashScreen onDone={() => setSplashDone(true)} />}
              {splashDone && (
                <AuthGuard>
                  <Slot />
                </AuthGuard>
              )}
            </View>
          </WasteWiseProvider>
        </AuthProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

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
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    marginBottom: 28,
  },
  logoIconBox: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#1E7B35',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
  },
  appNameBold: {
    fontSize: 22,
    fontWeight: '800',
    color: '#111827',
  },
  appNameGreen: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1E7B35',
  },
  tagline: {
    fontSize: 11,
    color: '#6B7280',
    fontWeight: '500',
    marginTop: 2,
  },
  illustrationWrap: {
    width: width * 0.78,
    height: width * 0.64,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    position: 'relative',
  },
  illustrationCircle: {
    position: 'absolute',
    width: width * 0.64,
    height: width * 0.64,
    borderRadius: width * 0.32,
    backgroundColor: '#C8E6C9',
    opacity: 0.6,
  },
  illustration: {
    width: width * 0.7,
    height: width * 0.6,
    zIndex: 2,
  },
  headline: {
    fontSize: 24,
    fontWeight: '800',
    color: '#111827',
    alignSelf: 'flex-start',
    lineHeight: 32,
  },
  headlineGreen: {
    fontSize: 24,
    fontWeight: '800',
    color: '#1E7B35',
    alignSelf: 'flex-start',
    lineHeight: 32,
    marginBottom: 10,
  },
  subDesc: {
    fontSize: 13,
    color: '#6B7280',
    lineHeight: 20,
    alignSelf: 'flex-start',
    marginBottom: 24,
    maxWidth: '95%',
  },
  progressTrack: {
    width: '100%',
    height: 5,
    backgroundColor: '#C8E6C9',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 10,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#1E7B35',
    borderRadius: 3,
  },
  footerRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 12,
    color: '#9DB8A4',
  },
  skipText: {
    fontSize: 12,
    color: '#1E7B35',
    fontWeight: '700',
  },
});
