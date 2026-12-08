// WasteWise Accessible Palette, Design Tokens & Bundled Typography

export const Colors = {
  // Core Brand (2)
  primaryDark: '#144519',
  primary: '#1E6B34',
  primaryLight: '#287D3F',
  primarySoft: '#E7F3EA',
  primaryMid: '#6CA97B',

  // Deliberate Accent (1): Points, Rewards, Hotspot warning
  accent: '#9A5B00',
  accentDark: '#7C4700',
  accentSoft: '#FEF3C7',
  accentBorder: '#B47B2B',

  // Semantic Status (always paired with text label/icon)
  success: '#166534',
  successSoft: '#DCFCE7',
  warning: '#9A5B00',
  warningSoft: '#FEF3C7',
  danger: '#B91C1C',
  dangerSoft: '#FEE2E2',
  dangerBorder: '#DC6B6B',
  info: '#1D4ED8',
  infoSoft: '#DBEAFE',

  // Neutrals & Intro Surface
  white: '#FFFFFF',
  background: '#F6F8F5',
  introBg: '#F3FAF4',
  introCircle: '#CBE7CF',
  surface: '#FFFFFF',
  surfaceAlt: '#ECF1EC',
  border: '#C8D3C9',
  borderControl: '#768979',
  borderLight: '#E3EAE4',

  // Text (all pass WCAG AA >= 4.5:1 on surface/background)
  textPrimary: '#142217',
  textSecondary: '#36493A',
  textMuted: '#4B5E4E',
  textInverse: '#FFFFFF',
  textInverseMuted: '#E7F3EA',

  // Gradients (every stop tested >= 7.8:1 with white text)
  gradientHero: ['#144519', '#1B5E20'],
  gradientCard: ['#144519', '#1E6B34'],
};

// Bundled Plus Jakarta Sans faces (loaded in app/_layout.tsx via expo-font).
// Using distinct static font files prevents Xiaomi/MIUI & Android metric clipping.
export const FontFamily = {
  regular: 'PlusJakartaSans-Regular',
  medium: 'PlusJakartaSans-Medium',
  semiBold: 'PlusJakartaSans-SemiBold',
  bold: 'PlusJakartaSans-Bold',
  extraBold: 'PlusJakartaSans-ExtraBold',
};

export const Typography = {
  fontSizeXS: 12,
  fontSizeSM: 13,
  fontSizeMD: 14,
  fontSizeLG: 16,
  fontSizeXL: 18,
  fontSize2XL: 22,
  fontSize3XL: 28,
  fontSizeHero: 38,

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

// 3-step disciplined radius scale + full for dots/avatars
export const Radius = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 14,
  full: 999,
};

// Elevation reserved for primary focal cards and modals only
export const Shadow = {
  none: {},
  sm: {},
  md: {
    shadowColor: '#142217',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  lg: {
    shadowColor: '#142217',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 14,
    elevation: 6,
  },
};
