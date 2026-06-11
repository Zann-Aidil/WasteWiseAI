export const Colors = {
  // Primary green palette
  primary: '#2D7A3A',
  primaryLight: '#4CAF50',
  primarySoft: '#E8F5E9',
  primaryMid: '#81C784',

  // Teal accent
  teal: '#00897B',
  tealLight: '#4DB6AC',
  tealSoft: '#E0F2F1',

  // Amber/reward
  amber: '#F59E0B',
  amberLight: '#FCD34D',
  amberSoft: '#FFFBEB',

  // Blue/info
  blue: '#2563EB',
  blueLight: '#60A5FA',
  blueSoft: '#EFF6FF',

  // Coral/alert
  coral: '#EF4444',
  coralLight: '#FCA5A5',
  coralSoft: '#FEF2F2',

  // Purple/special
  purple: '#7C3AED',
  purpleLight: '#A78BFA',
  purpleSoft: '#F5F3FF',

  // Neutral
  white: '#FFFFFF',
  background: '#F8FAF8',
  surface: '#FFFFFF',
  surfaceAlt: '#F1F5F1',
  border: '#E2E8E2',
  borderLight: '#F0F4F0',

  // Text
  textPrimary: '#1A2E1A',
  textSecondary: '#4B6B4B',
  textMuted: '#8FA88F',
  textInverse: '#FFFFFF',

  // Status
  success: '#16A34A',
  successSoft: '#DCFCE7',
  warning: '#D97706',
  warningSoft: '#FEF3C7',
  danger: '#DC2626',
  dangerSoft: '#FEE2E2',

  // Gradients (used as arrays for LinearGradient)
  gradientHero: ['#1B5E20', '#2E7D32', '#388E3C'],
  gradientCard: ['#2D7A3A', '#00897B'],
  gradientAmber: ['#F59E0B', '#EF4444'],
  gradientPurple: ['#7C3AED', '#2563EB'],
  gradientTeal: ['#00897B', '#0288D1'],
};

export const Typography = {
  fontSizeXS: 11,
  fontSizeSM: 12,
  fontSizeMD: 14,
  fontSizeLG: 16,
  fontSizeXL: 18,
  fontSize2XL: 22,
  fontSize3XL: 28,
  fontSizeHero: 36,

  weightRegular: '400',
  weightMedium: '500',
  weightSemiBold: '600',
  weightBold: '700',
  weightBlack: '800',
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  full: 999,
};

export const Shadow = {
  sm: {
    shadowColor: '#1A2E1A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  md: {
    shadowColor: '#1A2E1A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.10,
    shadowRadius: 8,
    elevation: 4,
  },
  lg: {
    shadowColor: '#1A2E1A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 8,
  },
};
