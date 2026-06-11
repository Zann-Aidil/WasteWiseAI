import React, { useRef, useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, Dimensions,
  FlatList, Animated, TouchableOpacity,
  StatusBar, Image, SafeAreaView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useAuth } from '../context/AuthContext';

const { width, height } = Dimensions.get('window');

const SLIDES = [
  {
    id: '0',
    isLanding: true,
  },
  {
    id: '1',
    title: 'Kenali Sampah,\nLindungi Bumi',
    description: 'Kenali jenis sampah dan cara mengelolanya dengan benar bersama WasteWiseAI.',
    image: require('../../assets/images/onboard1.png'),
    tag: 'Edukasi',
  },
  {
    id: '2',
    title: 'Kelola Sampah\njadi Lebih Mudah',
    description: 'Pantau, pilah, dan kelola sampah dengan teknologi AI yang canggih.',
    image: require('../../assets/images/onboard2.png'),
    tag: 'Pengelolaan',
  },
  {
    id: '3',
    title: 'Dapatkan Poin,\nRaih Reward',
    description: 'Setiap aksi baikmu menghasilkan poin dan berbagai reward menarik.',
    image: require('../../assets/images/onboard3.png'),
    tag: 'Reward',
  },
];

// ─── Landing Slide ─────────────────────────────────────────────────────────────
const LandingSlide = ({ onLogin, onRegister }) => {
  const fadeIn = useRef(new Animated.Value(0)).current;
  const slideUp = useRef(new Animated.Value(40)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeIn, { toValue: 1, duration: 800, useNativeDriver: true }),
      Animated.spring(slideUp, { toValue: 0, tension: 50, friction: 8, useNativeDriver: true }),
    ]).start();
  }, []);

  return (
    <View style={[styles.slide, { paddingTop: 0, justifyContent: 'flex-start' }]}>
      <LinearGradient
        colors={['#E8F5E9', '#F0F7F0', '#F9FBF9']}
        style={StyleSheet.absoluteFill}
      />

      {/* Decorative leaves background */}
      <View style={landing.leafTopLeft}><Text style={{ fontSize: 60, opacity: 0.15 }}>🌿</Text></View>
      <View style={landing.leafTopRight}><Text style={{ fontSize: 48, opacity: 0.12 }}>🍃</Text></View>
      <View style={landing.leafBottomLeft}><Text style={{ fontSize: 40, opacity: 0.1 }}>🌱</Text></View>

      <Animated.View style={[landing.contentWrap, { opacity: fadeIn, transform: [{ translateY: slideUp }] }]}>
        {/* Logo */}
        <View style={landing.logoRow}>
          <View style={landing.logoIconBox}>
            <Text style={{ fontSize: 28 }}>🌿</Text>
          </View>
          <View style={{ marginLeft: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
              <Text style={landing.logoNameBold}>WasteWise</Text>
              <Text style={landing.logoNameGreen}>AI</Text>
            </View>
            <Text style={landing.logoSubtitle}>Smart Waste Management</Text>
          </View>
        </View>

        {/* Hero illustration */}
        <View style={landing.heroWrapper}>
          <View style={landing.heroBgCircle} />
          <Image
            source={require('../../assets/images/onboard_landing.png')}
            style={landing.heroImage}
            resizeMode="contain"
          />
        </View>

        {/* Headline */}
        <View style={landing.headlineBlock}>
          <Text style={landing.headline}>Kenali Sampah,</Text>
          <Text style={landing.headlineGreen}>Mulai Perubahan</Text>
          <Text style={landing.headlineGreen}>dari Kita</Text>
          <Text style={landing.headlineDesc}>
            Edukasi, kelola, dan ubah sampah menjadi manfaat nyata bersama WasteWiseAI.
          </Text>
        </View>

        {/* Feature pills */}
        <View style={landing.featureGrid}>
          {[
            { icon: '📚', label: 'Edukasi\nSampah' },
            { icon: '🗑️', label: 'Kelola\nSampah' },
            { icon: '👥', label: 'Komunitas\nPeduli' },
            { icon: '🎁', label: 'Reward\nMenarik' },
          ].map((f, i) => (
            <View key={i} style={landing.featureCard}>
              <Text style={{ fontSize: 24 }}>{f.icon}</Text>
              <Text style={landing.featureLabel}>{f.label}</Text>
            </View>
          ))}
        </View>
      </Animated.View>
    </View>
  );
};

// ─── Feature Slide ─────────────────────────────────────────────────────────────
const FeatureSlide = ({ slide, index }) => {
  const fadeIn = useRef(new Animated.Value(0)).current;
  const slideUp = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeIn, { toValue: 1, duration: 600, delay: 100, useNativeDriver: true }),
      Animated.spring(slideUp, { toValue: 0, tension: 60, friction: 9, useNativeDriver: true }),
    ]).start();
  }, []);

  return (
    <View style={styles.slide}>
      <LinearGradient
        colors={['#F0F7F0', '#EBF5EB', '#F9FBF9']}
        style={StyleSheet.absoluteFill}
      />

      {/* Tag label */}
      <View style={feature.tagBadge}>
        <Text style={feature.tagText}>{slide.tag}</Text>
      </View>

      {/* Illustration */}
      <Animated.View style={[feature.illustrationWrap, { opacity: fadeIn }]}>
        <View style={feature.illustrationBg} />
        <View style={feature.illustrationBgInner} />
        <Image
          source={slide.image}
          style={feature.image}
          resizeMode="contain"
        />
      </Animated.View>

      {/* Text */}
      <Animated.View style={[feature.textBlock, { opacity: fadeIn, transform: [{ translateY: slideUp }] }]}>
        <Text style={feature.title}>{slide.title}</Text>
        <Text style={feature.description}>{slide.description}</Text>
      </Animated.View>
    </View>
  );
};

// ─── Main Component ────────────────────────────────────────────────────────────
export default function OnboardingScreen() {
  const router = useRouter();
  const { completeOnboarding } = useAuth();
  const scrollX = useRef(new Animated.Value(0)).current;
  const slidesRef = useRef(null);
  const [currentIndex, setCurrentIndex] = useState(0);

  const viewableItemsChanged = useRef(({ viewableItems }) => {
    if (viewableItems[0]) setCurrentIndex(viewableItems[0].index);
  }).current;
  const viewConfig = useRef({ viewAreaCoveragePercentThreshold: 50 }).current;

  const handleLogin = async () => {
    await completeOnboarding();
    router.replace('/(auth)/login');
  };

  const handleRegister = async () => {
    await completeOnboarding();
    router.replace('/(auth)/register');
  };

  const renderItem = ({ item, index }) => {
    if (item.isLanding) return <LandingSlide onLogin={handleLogin} onRegister={handleRegister} />;
    return <FeatureSlide slide={item} index={index} />;
  };

  const isLastSlide = currentIndex === SLIDES.length - 1;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F0F7F0" />

      {/* Top right buttons */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.topLoginBtn} onPress={handleLogin} activeOpacity={0.7}>
          <Text style={styles.topLoginText}>Masuk</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.topRegisterBtn} onPress={handleRegister} activeOpacity={0.85}>
          <LinearGradient colors={['#2E7D32', '#1E7B35']} style={styles.topRegisterGrad}>
            <Text style={styles.topRegisterText}>Daftar</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>

      {/* Slides */}
      <FlatList
        data={SLIDES}
        renderItem={renderItem}
        horizontal
        showsHorizontalScrollIndicator={false}
        pagingEnabled
        bounces={false}
        keyExtractor={(item) => item.id}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { x: scrollX } } }],
          { useNativeDriver: false }
        )}
        onViewableItemsChanged={viewableItemsChanged}
        viewabilityConfig={viewConfig}
        ref={slidesRef}
      />

      {/* Bottom controls */}
      <View style={styles.bottomBar}>
        {/* Dots */}
        <View style={styles.dotsRow}>
          {SLIDES.map((_, i) => {
            const inputRange = [(i - 1) * width, i * width, (i + 1) * width];
            const dotWidth = scrollX.interpolate({
              inputRange, outputRange: [8, 28, 8], extrapolate: 'clamp',
            });
            const opacity = scrollX.interpolate({
              inputRange, outputRange: [0.25, 1, 0.25], extrapolate: 'clamp',
            });
            return (
              <Animated.View
                key={i}
                style={[styles.dot, { width: dotWidth, opacity }]}
              />
            );
          })}
        </View>

        {/* Button */}
        {isLastSlide ? (
          <TouchableOpacity onPress={handleLogin} activeOpacity={0.88} style={{ width: '100%' }}>
            <LinearGradient colors={['#2E7D32', '#1B5E20']} style={styles.primaryBtn}>
              <Text style={styles.primaryBtnText}>Mulai Sekarang</Text>
              <Text style={{ fontSize: 18, marginLeft: 8 }}>🚀</Text>
            </LinearGradient>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={styles.nextBtn}
            onPress={() => slidesRef.current?.scrollToIndex({ index: currentIndex + 1 })}
            activeOpacity={0.8}
          >
            <Text style={styles.nextBtnText}>Selanjutnya</Text>
            <Text style={{ fontSize: 16, marginLeft: 6 }}>→</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

// ─── Styles ────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F0F7F0' },

  topBar: {
    position: 'absolute',
    top: 48,
    right: 20,
    zIndex: 30,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  topLoginBtn: { paddingVertical: 9, paddingHorizontal: 16 },
  topLoginText: { fontSize: 14, fontWeight: '600', color: '#3D6B47' },
  topRegisterBtn: { borderRadius: 22, overflow: 'hidden', elevation: 3, shadowColor: '#1E7B35', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.25, shadowRadius: 6 },
  topRegisterGrad: { paddingVertical: 9, paddingHorizontal: 20, borderRadius: 22 },
  topRegisterText: { fontSize: 14, fontWeight: '700', color: '#fff' },

  slide: {
    width,
    flex: 1,
    alignItems: 'center',
    paddingTop: 100,
    paddingHorizontal: 24,
    paddingBottom: 160,
  },

  bottomBar: {
    position: 'absolute',
    bottom: 36,
    left: 24,
    right: 24,
    alignItems: 'center',
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    gap: 6,
  },
  dot: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#1E7B35',
  },
  primaryBtn: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 17,
    borderRadius: 18,
    elevation: 6,
    shadowColor: '#1E7B35',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
  },
  primaryBtnText: { color: '#fff', fontSize: 17, fontWeight: '800', letterSpacing: 0.3 },
  nextBtn: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 16,
    borderRadius: 18,
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: '#C8E6C9',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  nextBtnText: { color: '#1E7B35', fontSize: 16, fontWeight: '700' },
});

// ─── Landing Styles ──────────────────────────────────────────────────────────
const landing = StyleSheet.create({
  leafTopLeft: { position: 'absolute', top: 60, left: -20, transform: [{ rotate: '-30deg' }] },
  leafTopRight: { position: 'absolute', top: 80, right: -10, transform: [{ rotate: '20deg' }] },
  leafBottomLeft: { position: 'absolute', bottom: 160, left: 10, transform: [{ rotate: '15deg' }] },

  contentWrap: { width: '100%', alignItems: 'flex-start', paddingTop: 100 },

  logoRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 28 },
  logoIconBox: {
    width: 52, height: 52, borderRadius: 14,
    backgroundColor: '#fff',
    justifyContent: 'center', alignItems: 'center',
    elevation: 3, shadowColor: '#1E7B35', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 6,
  },
  logoNameBold: { fontSize: 22, fontWeight: '800', color: '#111827' },
  logoNameGreen: { fontSize: 22, fontWeight: '800', color: '#1E7B35' },
  logoSubtitle: { fontSize: 11, color: '#6B7280', fontWeight: '500', marginTop: 1 },

  heroWrapper: { width: '100%', height: width * 0.62, alignItems: 'center', justifyContent: 'center', marginBottom: 28, position: 'relative' },
  heroBgCircle: { position: 'absolute', width: width * 0.72, height: width * 0.72, borderRadius: width * 0.36, backgroundColor: '#C8E6C9', opacity: 0.5 },
  heroImage: { width: width * 0.7, height: width * 0.6, zIndex: 2 },

  headlineBlock: { marginBottom: 24 },
  headline: { fontSize: 28, fontWeight: '800', color: '#111827', lineHeight: 36 },
  headlineGreen: { fontSize: 28, fontWeight: '800', color: '#1E7B35', lineHeight: 36 },
  headlineDesc: { fontSize: 13, color: '#6B7280', marginTop: 12, lineHeight: 20, maxWidth: '90%' },

  featureGrid: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  featureCard: {
    backgroundColor: '#fff',
    borderRadius: 14, paddingVertical: 10, paddingHorizontal: 14,
    alignItems: 'center', gap: 4, minWidth: 75,
    elevation: 2, shadowColor: '#1E7B35', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 4,
  },
  featureLabel: { fontSize: 10, fontWeight: '600', color: '#374151', textAlign: 'center', lineHeight: 14 },
});

// ─── Feature Slide Styles ────────────────────────────────────────────────────
const feature = StyleSheet.create({
  tagBadge: {
    backgroundColor: '#C8E6C9',
    paddingVertical: 5, paddingHorizontal: 14,
    borderRadius: 20, marginBottom: 20, alignSelf: 'flex-start',
  },
  tagText: { fontSize: 12, fontWeight: '700', color: '#1E7B35', letterSpacing: 0.5 },

  illustrationWrap: { width: width * 0.82, height: width * 0.78, alignItems: 'center', justifyContent: 'center', marginBottom: 36, position: 'relative' },
  illustrationBg: { position: 'absolute', width: width * 0.74, height: width * 0.74, borderRadius: width * 0.37, backgroundColor: '#C8E6C9', opacity: 0.55 },
  illustrationBgInner: { position: 'absolute', width: width * 0.6, height: width * 0.6, borderRadius: width * 0.3, backgroundColor: '#A5D6A7', opacity: 0.35 },
  image: { width: width * 0.78, height: width * 0.72, zIndex: 2 },

  textBlock: { alignItems: 'center', paddingHorizontal: 8 },
  title: {
    fontSize: 28, fontWeight: '800', color: '#111827',
    textAlign: 'center', lineHeight: 38, marginBottom: 14,
    letterSpacing: -0.3,
  },
  description: {
    fontSize: 15, color: '#6B7280',
    textAlign: 'center', lineHeight: 24, maxWidth: '90%',
  },
});
