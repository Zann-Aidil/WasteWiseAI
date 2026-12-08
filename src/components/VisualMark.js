import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import { Colors, Radius } from '../theme/colors';

const BRAND_LOGOS = {
  pln: require('../../assets/brands/pln.png'),
  pertamina: require('../../assets/brands/pertamina.png'),
  tokopedia: require('../../assets/brands/tokopedia.png'),
  shopee: require('../../assets/brands/shopee.png'),
  indomaret: require('../../assets/brands/indomaret.png'),
  alfamart: require('../../assets/brands/alfamart.png'),
  gopay: require('../../assets/brands/gopay.png'),
  dana: require('../../assets/brands/dana.png'),
  ovo: require('../../assets/brands/ovo.png'),
  grab: require('../../assets/brands/grab.png'),
  telkomsel: require('../../assets/brands/telkomsel.png'),
  kitabisa: require('../../assets/brands/kitabisa.png'),
};

const CATEGORY_SVGS = {
  organik: require('../../assets/categories/organik.svg'),
  plastik: require('../../assets/categories/plastik.svg'),
  kertas: require('../../assets/categories/kertas.svg'),
  elektronik: require('../../assets/categories/elektronik.svg'),
  scan: require('../../assets/categories/scan.svg'),
  mission: require('../../assets/categories/mission.svg'),
  community: require('../../assets/categories/community.svg'),
  bank: require('../../assets/categories/bank_sampah.svg'),
  hotspot: require('../../assets/categories/hotspot.svg'),
  critical: require('../../assets/categories/critical.svg'),
  truck: require('../../assets/categories/truck.svg'),
};

const CODE_TO_BRAND = {
  PLN: 'pln',
  PTM: 'pertamina',
  TKP: 'tokopedia',
  SHP: 'shopee',
  IDM: 'indomaret',
  VCR: 'indomaret',
  ALF: 'alfamart',
  GPY: 'gopay',
  DNA: 'dana',
  OVO: 'ovo',
  GRB: 'grab',
  TRP: 'grab',
  TSEL: 'telkomsel',
  NET: 'telkomsel',
  KTB: 'kitabisa',
  DNS: 'kitabisa',
  PHN: 'kitabisa',
  ECO: 'kitabisa',
};

const CODE_TO_SVG = {
  ORG: 'organik',
  organik: 'organik',
  PLS: 'plastik',
  plastik: 'plastik',
  KRT: 'kertas',
  kertas: 'kertas',
  B3: 'elektronik',
  elektronik: 'elektronik',
  SCN: 'scan',
  scan: 'scan',
  MISI: 'mission',
  KG: 'mission',
  mission: 'mission',
  KOM: 'community',
  INF: 'community',
  community: 'community',
  BK: 'bank',
  OK: 'bank',
  bank: 'bank',
  HS: 'hotspot',
  hotspot: 'hotspot',
  KR: 'critical',
  critical: 'critical',
  AR: 'truck',
  truck: 'truck',
};

function inferBrandFromText(text = '') {
  const lower = String(text || '').toLowerCase();
  if (!lower) return null;
  if (lower.includes('pln') || lower.includes('listrik')) return 'pln';
  if (lower.includes('pertamina') || lower.includes('bbm')) return 'pertamina';
  if (lower.includes('tokopedia')) return 'tokopedia';
  if (lower.includes('shopee')) return 'shopee';
  if (lower.includes('alfamart') || lower.includes('alfagift')) return 'alfamart';
  if (lower.includes('indomaret')) return 'indomaret';
  if (lower.includes('gopay') || lower.includes('gojek')) return 'gopay';
  if (lower.includes('dana')) return 'dana';
  if (lower.includes('ovo')) return 'ovo';
  if (lower.includes('grab')) return 'grab';
  if (lower.includes('telkomsel') || lower.includes('kuota')) return 'telkomsel';
  if (lower.includes('kitabisa') || lower.includes('beasiswa') || lower.includes('pohon')) {
    return 'kitabisa';
  }
  return null;
}

function inferSvgFromText(text = '') {
  const lower = String(text || '').toLowerCase();
  if (!lower) return null;
  if (lower.includes('organik') || lower.includes('sayur') || lower.includes('daun') || lower.includes('makanan')) {
    return 'organik';
  }
  if (lower.includes('plastik') || lower.includes('pet') || lower.includes('botol') || lower.includes('galon')) {
    return 'plastik';
  }
  if (lower.includes('kertas') || lower.includes('kardus') || lower.includes('arsip')) {
    return 'kertas';
  }
  if (lower.includes('elektronik') || lower.includes('b3') || lower.includes('baterai') || lower.includes('lampu')) {
    return 'elektronik';
  }
  if (lower.includes('misi')) return 'mission';
  if (lower.includes('forum') || lower.includes('warga')) return 'community';
  return 'scan';
}

/**
 * Renders official Indonesian brand square logos (for vouchers/merchants)
 * or crisp vector SVG icons (for waste categories, scan logs, missions, and map points),
 * eliminating 2-3 letter text-initial placeholders.
 */
export function VisualMark({
  icon = '',
  code = '',
  title = '',
  merchant = '',
  size = 44,
  framed = true,
  accessibilityLabel,
}) {
  const rawIcon = String(icon || '').trim().toLowerCase();
  const rawCode = String(code || '').trim();
  const upperCode = rawCode.toUpperCase();

  let brandKey =
    (BRAND_LOGOS[rawIcon] ? rawIcon : null) ||
    CODE_TO_BRAND[upperCode] ||
    inferBrandFromText(merchant) ||
    inferBrandFromText(title);

  if (brandKey && BRAND_LOGOS[brandKey]) {
    const radius = Math.max(Radius.sm, Math.round(size * 0.22));
    return (
      <View
        accessible={Boolean(accessibilityLabel)}
        accessibilityLabel={accessibilityLabel}
        style={[
          styles.brandFrame,
          {
            width: size,
            height: size,
            borderRadius: radius,
          },
          !framed && styles.unframed,
        ]}
      >
        <Image
          source={BRAND_LOGOS[brandKey]}
          style={{ width: '100%', height: '100%', borderRadius: Math.max(4, radius - 1) }}
          contentFit="cover"
          transition={120}
        />
      </View>
    );
  }

  const svgKey =
    CODE_TO_SVG[rawIcon] ||
    CODE_TO_SVG[rawCode] ||
    CODE_TO_SVG[upperCode] ||
    inferSvgFromText(title) ||
    'organik';

  const svgSource = CATEGORY_SVGS[svgKey] || CATEGORY_SVGS.organik;

  return (
    <View
      accessible={Boolean(accessibilityLabel)}
      accessibilityLabel={accessibilityLabel}
      style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}
    >
      <Image
        source={svgSource}
        style={{ width: size, height: size }}
        contentFit="contain"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  brandFrame: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  unframed: {
    borderWidth: 0,
    backgroundColor: 'transparent',
  },
});
