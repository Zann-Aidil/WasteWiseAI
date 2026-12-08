import { Image, StyleSheet, Text, View } from 'react-native';
import { Colors, FontFamily } from '../theme/colors';

const LOGO_ASSET = require('../../assets/images/wastewise-logo.png');

/**
 * Official WasteWise 3-arrow triangle recycling brand emblem and optional wordmark.
 * Supports `card` (white rounded card) and `glass` (translucent green hero square).
 */
export function BrandLogo({
  size = 44,
  showWordmark = false,
  subtitle = '',
  inverse = false,
  variant = 'card',
}) {
  const isGlass = variant === 'glass';
  const padding = Math.max(4, Math.round(size * 0.12));
  const innerSize = size - padding * 2;

  return (
    <View style={styles.row}>
      <View
        style={[
          styles.iconBox,
          {
            width: size,
            height: size,
            borderRadius: Math.round(size * 0.24),
            padding,
          },
          isGlass ? styles.iconGlass : inverse ? styles.iconInverseCard : styles.iconCard,
        ]}
      >
        <Image
          source={LOGO_ASSET}
          style={{ width: innerSize, height: innerSize }}
          resizeMode="contain"
          accessibilityLabel="Logo WasteWise segitiga daur ulang"
        />
      </View>

      {showWordmark ? (
        <View style={styles.wordWrap}>
          <View style={styles.nameRow}>
            <Text style={[styles.nameFirst, inverse && styles.nameFirstInverse]}>
              Waste
            </Text>
            <Text style={[styles.nameSecond, inverse && styles.nameSecondInverse]}>
              Wise
            </Text>
          </View>
          {subtitle ? (
            <Text style={[styles.subtitle, inverse && styles.subtitleInverse]} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconBox: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  iconCard: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  iconInverseCard: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.65)',
  },
  iconGlass: {
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
  },
  wordWrap: {
    justifyContent: 'center',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  nameFirst: {
    fontFamily: FontFamily.extraBold,
    fontSize: 19,
    color: Colors.textPrimary,
    includeFontPadding: false,
  },
  nameFirstInverse: {
    color: Colors.white,
  },
  nameSecond: {
    fontFamily: FontFamily.extraBold,
    fontSize: 19,
    color: Colors.primary,
    includeFontPadding: false,
  },
  nameSecondInverse: {
    color: Colors.accentSoft,
  },
  subtitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
    includeFontPadding: false,
  },
  subtitleInverse: {
    color: Colors.textInverseMuted,
  },
});
