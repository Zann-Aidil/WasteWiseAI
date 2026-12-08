import { useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import {
  FlatList,
  Image,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BrandLogo } from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { Colors, FontFamily, Radius, Shadow, Spacing } from '../theme/colors';

const VIEW_CONFIG = { viewAreaCoveragePercentThreshold: 50 };
const webPointer = Platform.OS === 'web' ? { cursor: 'pointer' } : null;

const SLIDES = [
  {
    id: '1',
    title: 'Kenali Sampah,\nLindungi Bumi',
    description:
      'Kenali jenis sampah dan cara pengelolaannya dengan benar sebelum diserahkan ke Bank Sampah.',
    image: require('../../assets/images/onboard1.png'),
  },
  {
    id: '2',
    title: 'Kelola Sampah\njadi Lebih Mudah',
    description:
      'Pantau lokasi titik Bank Sampah, catat berat setoran, dan kelola daur ulang dalam satu aplikasi.',
    image: require('../../assets/images/onboard2.png'),
  },
  {
    id: '3',
    title: 'Dapatkan Poin,\nRaih Reward',
    description:
      'Setiap aksi pilah dan setoranmu menghasilkan Green Points yang dapat ditukar menjadi voucher resmi.',
    image: require('../../assets/images/onboard3.png'),
  },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { completeOnboarding } = useAuth();

  const slidesRef = useRef(null);
  const [currentIndex, setCurrentIndex] = useState(0);

  const viewableItemsChanged = useCallback(({ viewableItems }) => {
    if (viewableItems[0]) setCurrentIndex(viewableItems[0].index);
  }, []);

  const handleLogin = async () => {
    await completeOnboarding();
    router.replace('/(auth)/login');
  };

  const handleRegister = async () => {
    await completeOnboarding();
    router.replace('/(auth)/register');
  };

  const isLastSlide = currentIndex === SLIDES.length - 1;
  const artSize = Math.min(300, width - 48, Math.round(height * 0.39));

  const renderItem = ({ item }) => (
    <View style={[styles.slide, { width, paddingTop: Math.max(82, insets.top + 66) }]}>
      <View style={styles.slideInner}>
        <View style={[styles.illustrationWrap, { width: artSize, height: artSize }]}>
          <Image
            source={item.image}
            style={styles.illustrationImage}
            resizeMode="contain"
            accessibilityLabel={item.title.replace('\n', ' ')}
          />
        </View>

        <Text accessibilityRole="header" style={styles.title}>
          {item.title}
        </Text>
        <Text style={styles.description}>{item.description}</Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.introBg} />

      <View style={[styles.topBar, { top: Math.max(16, insets.top + 10) }]}>
        <BrandLogo size={32} showWordmark />
        <View style={styles.topActionRow}>
          <TouchableOpacity
            accessibilityRole="button"
            style={[styles.topLoginBtn, webPointer]}
            onPress={handleLogin}
            activeOpacity={0.75}
          >
            <Text style={styles.topLoginText}>Masuk</Text>
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button"
            style={[styles.topRegisterBtn, webPointer]}
            onPress={handleRegister}
            activeOpacity={0.85}
          >
            <Text style={styles.topRegisterText}>Daftar</Text>
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        data={SLIDES}
        renderItem={renderItem}
        horizontal
        showsHorizontalScrollIndicator={false}
        pagingEnabled
        bounces={false}
        initialNumToRender={2}
        windowSize={3}
        removeClippedSubviews={Platform.OS === 'android'}
        keyExtractor={(item) => item.id}
        getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
        onViewableItemsChanged={viewableItemsChanged}
        viewabilityConfig={VIEW_CONFIG}
        ref={slidesRef}
      />

      <View style={[styles.bottomBar, { bottom: Math.max(22, insets.bottom + 18) }]}>
        <View style={styles.bottomInner}>
          <View style={styles.dotsRow}>
            {SLIDES.map((_, i) => {
              const active = i === currentIndex;
              return (
                <View
                  key={i}
                  style={[styles.dot, { width: active ? 26 : 8, opacity: active ? 1 : 0.35 }]}
                />
              );
            })}
          </View>

          {isLastSlide ? (
            <TouchableOpacity
              accessibilityRole="button"
              onPress={handleLogin}
              activeOpacity={0.88}
              style={[styles.primaryBtn, webPointer]}
            >
              <Text style={styles.primaryBtnText}>Mulai Sekarang</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              accessibilityRole="button"
              style={[styles.nextBtn, webPointer]}
              onPress={() => slidesRef.current?.scrollToIndex({ index: currentIndex + 1 })}
              activeOpacity={0.8}
            >
              <Text style={styles.nextBtnText}>Selanjutnya</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.introBg },
  topBar: {
    position: 'absolute',
    left: 20,
    right: 20,
    zIndex: 30,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  topActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  topLoginBtn: {
    minHeight: 44,
    minWidth: 64,
    paddingHorizontal: 14,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: Radius.full,
  },
  topLoginText: {
    fontFamily: FontFamily.bold,
    fontSize: 14,
    color: Colors.primaryDark,
    includeFontPadding: false,
  },
  topRegisterBtn: {
    minHeight: 44,
    minWidth: 78,
    paddingHorizontal: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: Radius.full,
    backgroundColor: Colors.primary,
  },
  topRegisterText: {
    fontFamily: FontFamily.bold,
    fontSize: 14,
    color: Colors.white,
    includeFontPadding: false,
  },

  slide: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
    paddingBottom: 136,
  },
  slideInner: {
    width: '100%',
    maxWidth: 440,
    alignItems: 'center',
  },
  illustrationWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  illustrationImage: {
    width: '100%',
    height: '100%',
  },
  title: {
    fontFamily: FontFamily.extraBold,
    fontSize: 25,
    color: Colors.textPrimary,
    lineHeight: 33,
    marginBottom: 12,
    textAlign: 'center',
    includeFontPadding: false,
  },
  description: {
    fontFamily: FontFamily.regular,
    fontSize: 14,
    color: Colors.textMuted,
    lineHeight: 22,
    textAlign: 'center',
    maxWidth: 340,
    includeFontPadding: false,
  },

  bottomBar: {
    position: 'absolute',
    left: 20,
    right: 20,
    alignItems: 'center',
  },
  bottomInner: {
    width: '100%',
    maxWidth: 440,
    alignItems: 'center',
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 18,
    gap: 6,
  },
  dot: {
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.primary,
  },
  primaryBtn: {
    width: '100%',
    minHeight: 52,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: Radius.lg,
    backgroundColor: Colors.primaryDark,
    ...Shadow.md,
  },
  primaryBtnText: {
    fontFamily: FontFamily.bold,
    color: Colors.white,
    fontSize: 16,
    includeFontPadding: false,
  },
  nextBtn: {
    width: '100%',
    minHeight: 52,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: Radius.lg,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: '#D6E2D8',
  },
  nextBtnText: {
    fontFamily: FontFamily.bold,
    color: Colors.primary,
    fontSize: 15,
    includeFontPadding: false,
  },
});
