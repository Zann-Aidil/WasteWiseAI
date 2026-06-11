import React, { useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, Animated,
  StatusBar, Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import AppNavigator from './src/navigation/AppNavigator';

const { width, height } = Dimensions.get('window');

const SplashScreen = ({ onDone }) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const fadeSplash = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Enter
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, tension: 50, friction: 7, useNativeDriver: true }),
    ]).start();

    // Progress bar
    Animated.timing(progressAnim, { toValue: 1, duration: 2200, useNativeDriver: false }).start();

    // Exit
    const timer = setTimeout(() => {
      Animated.timing(fadeSplash, { toValue: 0, duration: 500, useNativeDriver: true }).start(onDone);
    }, 2800);
    return () => clearTimeout(timer);
  }, []);

  const barW = progressAnim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });

  return (
    <Animated.View style={[splash.container, { opacity: fadeSplash }]}>
      <LinearGradient colors={['#0a2e0a', '#1B5E20', '#2E7D32']} style={StyleSheet.absoluteFill} />

      {/* Decorative circles */}
      <View style={[splash.circle, { width: 300, height: 300, top: -80, right: -80, opacity: 0.08 }]} />
      <View style={[splash.circle, { width: 200, height: 200, bottom: 100, left: -60, opacity: 0.06 }]} />

      <Animated.View style={[splash.content, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
        {/* Logo */}
        <View style={splash.logoBox}>
          <Text style={{ fontSize: 52 }}>♻️</Text>
        </View>

        {/* App name */}
        <Text style={splash.appName}>WasteWise AI</Text>
        <Text style={splash.tagline}>Sistem Cerdas Pengelolaan Sampah</Text>
        <Text style={splash.sub}>Indonesia Emas 2045</Text>

        {/* Loading bar */}
        <View style={splash.progressTrack}>
          <Animated.View style={[splash.progressFill, { width: barW }]} />
        </View>

        <Text style={splash.loadingText}>Memuat ekosistem digital kamu...</Text>
      </Animated.View>

      {/* Bottom */}
      <View style={splash.bottom}>
        <Text style={splash.bottomText}>Powered by AI · Didukung Komunitas</Text>
        <Text style={splash.version}>v2.4.5</Text>
      </View>
    </Animated.View>
  );
};

const splash = StyleSheet.create({
  container: { ...StyleSheet.absoluteFillObject, zIndex: 100, justifyContent: 'center', alignItems: 'center' },
  circle: { position: 'absolute', borderRadius: 9999, backgroundColor: '#fff' },
  content: { alignItems: 'center', width: '80%' },
  logoBox: {
    width: 100, height: 100, borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 24,
    borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.2)',
  },
  appName: {
    fontSize: 32, fontWeight: '800', color: '#fff',
    letterSpacing: -0.5, marginBottom: 6,
  },
  tagline: { fontSize: 14, color: 'rgba(255,255,255,0.75)', marginBottom: 4 },
  sub: {
    fontSize: 12, color: 'rgba(255,255,255,0.5)',
    fontWeight: '600', letterSpacing: 1,
    textTransform: 'uppercase', marginBottom: 40,
  },
  progressTrack: {
    width: '100%', height: 4, backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 2, overflow: 'hidden', marginBottom: 12,
  },
  progressFill: { height: '100%', backgroundColor: '#A8E6CF', borderRadius: 2 },
  loadingText: { fontSize: 12, color: 'rgba(255,255,255,0.5)' },
  bottom: { position: 'absolute', bottom: 48, alignItems: 'center', gap: 4 },
  bottomText: { fontSize: 11, color: 'rgba(255,255,255,0.4)' },
  version: { fontSize: 10, color: 'rgba(255,255,255,0.25)' },
});

export default function App() {
  const [ready, setReady] = React.useState(false);

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor="#1B5E20" />
      {!ready && <SplashScreen onDone={() => setReady(true)} />}
      {ready && <AppNavigator />}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#1B5E20' },
});
