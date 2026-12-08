import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  Share,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppIcon } from '../components/AppIcon';
import { BrandLogo } from '../components/BrandLogo';
import { DataStateView, LiveBadge, SectionHeader } from '../components/UIComponents';
import { VisualMark } from '../components/VisualMark';
import { useAuth } from '../context/AuthContext';
import { useWasteWise } from '../context/WasteWiseContext';
import { Colors, FontFamily, Radius, Shadow, Spacing, Typography } from '../theme/colors';
import { confirmAction, showNotice } from '../utils/feedback';
import { useReducedMotion } from '../utils/motion';

const webPointer = Platform.OS === 'web' ? { cursor: 'pointer' } : null;
const webDisabledCursor = Platform.OS === 'web' ? { cursor: 'not-allowed' } : null;

const SORT_OPTIONS = [
  { key: 'cheapest', label: 'Poin Terendah' },
  { key: 'featured', label: 'Pilihan Utama' },
  { key: 'highest', label: 'Nilai Tertinggi' },
];

/**
 * Deterministic visual barcode pattern derived from voucher code & serial number
 * for cashier / waste-bank verification without external native dependencies.
 */
function buildBarcodeBars(code = '', serial = '') {
  const seed = `${code || 'WW-VOUCHER'}-${serial || 'SN0001'}`;
  const bars = [];
  for (let i = 0; i < 34; i += 1) {
    const ch = seed.charCodeAt(i % seed.length);
    const barW = (ch + i * 7) % 3 === 0 ? 3 : (ch + i) % 2 === 0 ? 2 : 1.5;
    const gapW = (ch + i * 5) % 3 === 0 ? 2.5 : 1.5;
    bars.push({ key: `b-${i}`, width: barW, dark: true });
    bars.push({ key: `g-${i}`, width: gapW, dark: false });
  }
  bars.push({ key: 'b-end', width: 2.5, dark: true });
  return bars;
}

const VoucherBarcodeStrip = ({ code, serialNumber }) => {
  const bars = useMemo(() => buildBarcodeBars(code, serialNumber), [code, serialNumber]);

  return (
    <View
      accessible
      accessibilityLabel={`Barcode verifikasi untuk kode ${code}, nomor seri ${serialNumber}`}
      style={styles.barcodeCard}
    >
      <View style={styles.barcodeRow}>
        {bars.map((bar) => (
          <View
            key={bar.key}
            style={{
              width: bar.width,
              height: 40,
              backgroundColor: bar.dark ? Colors.textPrimary : 'transparent',
            }}
          />
        ))}
      </View>
      <Text style={[styles.barcodeCodeText, styles.tabular]}>{code}</Text>
      <Text style={[styles.barcodeSerialText, styles.tabular]}>No. Seri: {serialNumber}</Text>
    </View>
  );
};

const VoucherTicketCard = ({
  item,
  userPoints,
  cardWidth,
  onOpenDetail,
  onStartRedeem,
}) => {
  const outOfStock = item.stock_count <= 0;
  const quotaExhausted = (item.remaining_quota ?? 1) <= 0;
  const enoughPoints = userPoints >= item.points;
  const canRedeem = enoughPoints && !outOfStock && !quotaExhausted;
  const pointProgressPct = Math.min(100, Math.round((userPoints / Math.max(1, item.points)) * 100));
  const missingPoints = Math.max(0, item.points - userPoints);

  let ctaLabel = 'Redeem Voucher Ini';
  if (outOfStock) ctaLabel = 'Stok Habis';
  else if (quotaExhausted) ctaLabel = 'Kuota Akun Penuh';
  else if (!enoughPoints) ctaLabel = `Kurang ${missingPoints.toLocaleString()} pts`;

  return (
    <View
      style={[
        styles.ticketCard,
        { width: cardWidth },
        (outOfStock || quotaExhausted) && styles.ticketCardMuted,
      ]}
    >
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={`Detail voucher ${item.title}, ${item.value}, harga ${item.points} poin`}
        style={[styles.ticketUpperTouch, webPointer]}
        onPress={() => onOpenDetail(item, 'desc')}
        activeOpacity={0.88}
      >
        <View
          style={[
            styles.ticketStub,
            { backgroundColor: item.colorSoft || Colors.primarySoft },
          ]}
        >
          <View style={styles.stubLogoWrap}>
            <VisualMark
              icon={item.icon}
              code={item.emoji}
              merchant={item.merchant_name}
              title={item.title}
              size={50}
            />
          </View>
          <Text style={[styles.stubPtsValue, styles.tabular, { color: item.color || Colors.primary }]}>
            {item.points.toLocaleString()}
          </Text>
          <Text style={styles.stubPtsUnit}>Green Pts</Text>
        </View>

        <View style={styles.ticketPerforation} accessible={false}>
          <View style={styles.notchTop} />
          <View style={styles.dashedDivider} />
          <View style={styles.notchBottom} />
        </View>

        <View style={styles.ticketMain}>
          <View style={styles.ticketMetaRow}>
            <Text style={styles.merchantLabel} numberOfLines={1}>
              {item.merchant_name}
            </Text>
            {item.featured && !outOfStock ? (
              <View style={styles.featuredBadge}>
                <Text style={styles.featuredBadgeText}>Pilihan</Text>
              </View>
            ) : (
              <View
                style={[
                  styles.stockPill,
                  {
                    backgroundColor: outOfStock
                      ? Colors.dangerSoft
                      : item.stock === 'Terbatas'
                        ? Colors.accentSoft
                        : Colors.successSoft,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.stockPillText,
                    {
                      color: outOfStock
                        ? Colors.danger
                        : item.stock === 'Terbatas'
                          ? Colors.accent
                          : Colors.success,
                    },
                  ]}
                >
                  {outOfStock ? 'Habis' : `Stok ${item.stock_count}`}
                </Text>
              </View>
            )}
          </View>

          <Text style={styles.ticketTitle} numberOfLines={2}>
            {item.title}
          </Text>
          <Text style={styles.ticketBenefit} numberOfLines={1}>
            {item.value}
          </Text>

          <Text style={styles.ticketSubMeta} numberOfLines={1}>
            {item.min_transaction} | Aktif {item.validity_days} hari
          </Text>
          <Text style={[styles.ticketQuotaMeta, styles.tabular]}>
            Sisa kuota akun: {item.remaining_quota}/{item.quota_per_user}x
            {item.requires_target ? ` | Wajib ${item.target_label || 'ID Tujuan'}` : ''}
          </Text>

          <View style={styles.progressSection}>
            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${pointProgressPct}%`,
                    backgroundColor: enoughPoints ? Colors.primary : Colors.accent,
                  },
                ]}
              />
            </View>
            <Text
              style={[
                styles.progressCaption,
                styles.tabular,
                { color: enoughPoints ? Colors.primary : Colors.accent },
              ]}
            >
              {enoughPoints ? 'Poin cukup' : `${pointProgressPct}% terkumpul`}
            </Text>
          </View>
        </View>
      </TouchableOpacity>

      <View style={styles.ticketFooter}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={`Baca syarat dan ketentuan ${item.title}`}
          style={[styles.ticketOutlineBtn, webPointer]}
          onPress={() => onOpenDetail(item, 'terms')}
          activeOpacity={0.8}
        >
          <Text style={styles.ticketOutlineText}>Detail & S&K</Text>
        </TouchableOpacity>

        <TouchableOpacity
          accessibilityRole="button"
          accessibilityState={{ disabled: !canRedeem }}
          accessibilityLabel={`${ctaLabel} untuk ${item.title}`}
          style={[
            styles.ticketRedeemBtn,
            !canRedeem && styles.ticketRedeemBtnDisabled,
            canRedeem ? webPointer : webDisabledCursor,
          ]}
          onPress={() => canRedeem && onStartRedeem(item)}
          disabled={!canRedeem}
          activeOpacity={0.85}
        >
          <AppIcon
            name="voucher"
            size={15}
            color={canRedeem ? Colors.white : Colors.textMuted}
          />
          <Text
            style={[
              styles.ticketRedeemText,
              !canRedeem && styles.ticketRedeemTextDisabled,
            ]}
            numberOfLines={1}
          >
            {ctaLabel}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const WalletVoucherCard = ({
  item,
  cardWidth,
  copiedCode,
  onCopyCode,
  onOpenTicket,
  onMarkUsed,
  markingId,
}) => {
  const isActive = item.status === 'active';
  const isUsed = item.status === 'used';
  const isCopied = copiedCode === item.voucher_code;
  const isMarking = markingId === item.id;

  const statusTone = isActive
    ? item.days_left <= 7
      ? { bg: Colors.accentSoft, text: Colors.accent, label: `Aktif (${item.days_left} hari lagi)` }
      : { bg: Colors.successSoft, text: Colors.success, label: `Aktif (${item.days_left} hari)` }
    : isUsed
      ? { bg: Colors.surfaceAlt, text: Colors.textSecondary, label: 'Sudah Dipakai' }
      : { bg: Colors.dangerSoft, text: Colors.danger, label: 'Kedaluwarsa' };

  return (
    <View
      style={[
        styles.ticketCard,
        { width: cardWidth },
        !isActive && styles.ticketCardMuted,
      ]}
    >
      <View style={styles.ticketUpperTouch}>
        <View
          style={[
            styles.ticketStub,
            { backgroundColor: isActive ? item.color_soft || Colors.primarySoft : Colors.surfaceAlt },
          ]}
        >
          <View style={styles.stubLogoWrap}>
            <VisualMark
              icon={item.icon}
              code={item.emoji}
              merchant={item.merchant_name}
              title={item.reward_title}
              size={50}
            />
          </View>
          <Text style={[styles.stubPtsUnit, { marginTop: 2 }]} numberOfLines={2}>
            {item.category}
          </Text>
        </View>

        <View style={styles.ticketPerforation} accessible={false}>
          <View style={styles.notchTop} />
          <View style={styles.dashedDivider} />
          <View style={styles.notchBottom} />
        </View>

        <View style={styles.ticketMain}>
          <View style={styles.ticketMetaRow}>
            <Text style={styles.merchantLabel} numberOfLines={1}>
              {item.merchant_name}
            </Text>
            <View style={[styles.stockPill, { backgroundColor: statusTone.bg }]}>
              <Text style={[styles.stockPillText, { color: statusTone.text }]}>
                {statusTone.label}
              </Text>
            </View>
          </View>

          <Text style={styles.ticketTitle} numberOfLines={2}>
            {item.reward_title}
          </Text>
          <Text style={styles.ticketBenefit} numberOfLines={1}>
            {item.value_label}
          </Text>

          {item.target_account ? (
            <Text style={styles.walletTargetText} numberOfLines={1}>
              Tujuan: {item.target_account}
            </Text>
          ) : null}

          <Text style={[styles.ticketSubMeta, styles.tabular]}>
            {isUsed && item.used_date
              ? `Digunakan pada ${item.used_date}`
              : `Berlaku s/d ${item.expires_date}`}{' '}
            | -{item.points_spent} pts
          </Text>

          <View style={styles.walletCodeStrip}>
            <View style={{ flex: 1 }}>
              <Text style={styles.walletCodeCaption}>KODE E-VOUCHER</Text>
              <Text style={[styles.walletCodeValue, styles.tabular]} numberOfLines={1}>
                {item.voucher_code}
              </Text>
            </View>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={`Salin kode voucher ${item.voucher_code}`}
              style={[styles.copyInlineBtn, webPointer]}
              onPress={() => onCopyCode(item.voucher_code)}
              activeOpacity={0.8}
            >
              <AppIcon
                name={isCopied ? 'check' : 'copy'}
                size={14}
                color={Colors.primary}
              />
              <Text style={styles.copyInlineText}>{isCopied ? 'Tersalin' : 'Salin'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <View style={styles.ticketFooter}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={`Buka e-tiket dan barcode ${item.reward_title}`}
          style={[styles.ticketOutlineBtn, { flex: 1 }, webPointer]}
          onPress={() => onOpenTicket(item)}
          activeOpacity={0.8}
        >
          <Text style={styles.ticketOutlineText}>E-Tiket & Cara Pakai</Text>
        </TouchableOpacity>

        {isActive ? (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={`Tandai voucher ${item.reward_title} sudah digunakan`}
            style={[styles.ticketRedeemBtn, { flex: 1 }, webPointer]}
            onPress={() => onMarkUsed(item)}
            disabled={isMarking}
            activeOpacity={0.85}
          >
            {isMarking ? (
              <ActivityIndicator size="small" color={Colors.white} />
            ) : (
              <>
                <AppIcon name="check" size={14} color={Colors.white} />
                <Text style={styles.ticketRedeemText}>Pakai Voucher</Text>
              </>
            )}
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
};

const HistoryItem = ({ emoji, title, pts, date, full_date, type, isLast }) => (
  <View style={[styles.histItem, !isLast && styles.histItemBorder]}>
    <VisualMark code={emoji} title={title} size={42} />
    <View style={{ flex: 1 }}>
      <Text style={styles.histTitle}>{title}</Text>
      <Text style={styles.histDate}>
        {date}{full_date ? ` (${full_date})` : ''}
      </Text>
    </View>
    <Text
      style={[
        styles.histPts,
        styles.tabular,
        { color: type === 'earn' ? Colors.success : Colors.accent },
      ]}
    >
      {type === 'earn' ? '+' : '-'}{pts.toLocaleString()} pts
    </Text>
  </View>
);

export default function RewardScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const { user } = useAuth();
  const {
    rewardsData,
    syncing,
    realtimeConnected,
    syncError,
    refreshAll,
    redeemReward,
    markVoucherUsed,
  } = useWasteWise();

  // Primary navigation & filter states
  const [tab, setTab] = useState('catalog');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [sortBy, setSortBy] = useState('cheapest');
  const [onlyRedeemable, setOnlyRedeemable] = useState(false);
  const [walletFilter, setWalletFilter] = useState('active');
  const [historyFilter, setHistoryFilter] = useState('all');

  // Unified multi-step modal flow: null | 'detail' | 'checkout' | 'receipt' | 'wallet_ticket'
  const [modalMode, setModalMode] = useState(null);
  const [detailTab, setDetailTab] = useState('desc');
  const [selectedItem, setSelectedItem] = useState(null);
  const [qty, setQty] = useState(1);
  const [targetAccount, setTargetAccount] = useState('');
  const [redemptionNote, setRedemptionNote] = useState('');
  const [agreedTerms, setAgreedTerms] = useState(true);
  const [checkoutError, setCheckoutError] = useState('');
  const [redeeming, setRedeeming] = useState(false);

  // Receipt & wallet e-ticket states
  const [receiptPayload, setReceiptPayload] = useState(null);
  const [receiptIndex, setReceiptIndex] = useState(0);
  const [walletTicket, setWalletTicket] = useState(null);
  const [copiedCode, setCopiedCode] = useState('');
  const [markingUsedId, setMarkingUsedId] = useState(null);

  const activeUser = rewardsData?.user || user;
  const stats = rewardsData?.stats || {
    available_points: activeUser?.green_points || 0,
    total_earned: activeUser?.total_points_earned || 0,
    total_spent: activeUser?.total_points_spent || 0,
    claimed_count: 0,
    active_vouchers_count: 0,
    expiring_soon_count: 0,
  };

  const categories = rewardsData?.categories || ['Semua'];
  const catalog = useMemo(() => rewardsData?.catalog || [], [rewardsData?.catalog]);
  const history = useMemo(() => rewardsData?.history || [], [rewardsData?.history]);
  const redemptions = useMemo(() => rewardsData?.redemptions || [], [rewardsData?.redemptions]);
  const missions = useMemo(() => rewardsData?.missions || [], [rewardsData?.missions]);

  const dailyMissions = useMemo(
    () => missions.filter((m) => m.period_type === 'daily'),
    [missions]
  );
  const weeklyMissions = useMemo(
    () => missions.filter((m) => m.period_type === 'weekly'),
    [missions]
  );

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = catalog.filter((item) => {
      if (selectedCategory !== 'Semua' && item.category !== selectedCategory) {
        return false;
      }
      if (onlyRedeemable) {
        const canClaim =
          stats.available_points >= item.points &&
          item.stock_count > 0 &&
          (item.remaining_quota ?? 1) > 0;
        if (!canClaim) return false;
      }
      if (q) {
        const hay = `${item.title} ${item.merchant_name} ${item.value} ${item.category} ${item.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...filtered];
    if (sortBy === 'featured') {
      sorted.sort((a, b) => Number(b.featured) - Number(a.featured) || a.points - b.points);
    } else if (sortBy === 'highest') {
      sorted.sort((a, b) => b.points - a.points);
    } else {
      sorted.sort((a, b) => a.points - b.points);
    }
    return sorted;
  }, [catalog, searchQuery, selectedCategory, onlyRedeemable, sortBy, stats.available_points]);

  const walletCounts = useMemo(
    () => ({
      active: redemptions.filter((r) => r.status === 'active').length,
      used: redemptions.filter((r) => r.status === 'used').length,
      expired: redemptions.filter((r) => r.status === 'expired').length,
    }),
    [redemptions]
  );

  const filteredWallet = useMemo(
    () => redemptions.filter((r) => r.status === walletFilter),
    [redemptions, walletFilter]
  );

  const filteredHistory = useMemo(() => {
    if (historyFilter === 'earn') return history.filter((h) => h.type === 'earn');
    if (historyFilter === 'spend') return history.filter((h) => h.type === 'spend');
    return history;
  }, [history, historyFilter]);

  const ticketWidth = width >= 700 ? '48.8%' : '100%';

  const maxRedeemQty = useMemo(() => {
    if (!selectedItem || selectedItem.points <= 0) return 1;
    const byPoints = Math.floor(stats.available_points / selectedItem.points);
    const byStock = selectedItem.stock_count || 0;
    const byQuota = selectedItem.remaining_quota ?? 1;
    return Math.max(1, Math.min(5, byPoints, byStock, byQuota));
  }, [selectedItem, stats.available_points]);

  const copyVoucherCode = async (code) => {
    if (!code) return;
    let copiedOnWeb = false;
    if (Platform.OS === 'web') {
      try {
        if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(code);
          copiedOnWeb = true;
        } else if (typeof document !== 'undefined') {
          const el = document.createElement('textarea');
          el.value = code;
          el.setAttribute('readonly', '');
          el.style.position = 'absolute';
          el.style.left = '-9999px';
          document.body.appendChild(el);
          el.select();
          copiedOnWeb = document.execCommand('copy');
          document.body.removeChild(el);
        }
      } catch {
        copiedOnWeb = false;
      }
    }

    setCopiedCode(code);
    if (!copiedOnWeb && Platform.OS !== 'web') {
      try {
        await Share.share({
          message: code,
          title: 'Kode E-Voucher WasteWise',
        });
      } catch {
        showNotice('Kode E-Voucher', `Gunakan kode berikut saat transaksi:\n${code}`);
      }
    }
  };

  const shareVoucherTicket = async (voucher) => {
    if (!voucher) return;
    const lines = [
      `E-Voucher WasteWise: ${voucher.reward_title}`,
      `Mitra: ${voucher.merchant_name}`,
      `Manfaat: ${voucher.value_label}`,
      `Kode Voucher: ${voucher.voucher_code}`,
      `Nomor Seri: ${voucher.serial_number}`,
      voucher.target_account ? `Tujuan: ${voucher.target_account}` : null,
      `Berlaku s/d: ${voucher.expires_date}`,
    ].filter(Boolean);

    try {
      await Share.share({
        title: `E-Voucher ${voucher.reward_title}`,
        message: lines.join('\n'),
      });
    } catch {
      await copyVoucherCode(voucher.voucher_code);
    }
  };

  const prepareCheckoutDefaults = (item) => {
    setQty(1);
    setRedemptionNote('');
    setAgreedTerms(true);
    setCheckoutError('');
    const wantsPhone =
      item?.category === 'Pulsa & Data' ||
      item?.category === 'E-Wallet' ||
      String(item?.target_label || '').toLowerCase().includes('hp');
    if (wantsPhone && activeUser?.phone) {
      setTargetAccount(activeUser.phone);
    } else {
      setTargetAccount('');
    }
  };

  const handleOpenDetail = (item, initialDetailTab = 'desc') => {
    setSelectedItem(item);
    setDetailTab(initialDetailTab);
    prepareCheckoutDefaults(item);
    setModalMode('detail');
  };

  const handleStartRedeem = (item) => {
    setSelectedItem(item);
    prepareCheckoutDefaults(item);
    setModalMode('checkout');
  };

  const handleOpenWalletTicket = (voucher) => {
    setWalletTicket(voucher);
    setModalMode('wallet_ticket');
  };

  const closeModal = () => {
    if (redeeming) return;
    setModalMode(null);
    setCheckoutError('');
  };

  const validateCheckout = () => {
    if (!selectedItem) return false;
    const cleanTarget = targetAccount.trim();

    if (selectedItem.requires_target && !cleanTarget) {
      setCheckoutError(
        `Mohon isi ${selectedItem.target_label || 'nomor tujuan'} sebelum melanjutkan redeem.`
      );
      return false;
    }

    if (cleanTarget) {
      const compact = cleanTarget.replace(/[\s-]/g, '');
      const isPhoneTarget =
        selectedItem.category === 'Pulsa & Data' ||
        selectedItem.category === 'E-Wallet' ||
        String(selectedItem.target_label || '').toLowerCase().includes('hp');
      if (isPhoneTarget && !/^\+?[0-9]{9,15}$/.test(compact)) {
        setCheckoutError('Nomor HP tujuan harus berupa 9 sampai 15 digit angka aktif.');
        return false;
      }
      if (!isPhoneTarget && selectedItem.category.includes('Tagihan') && compact.length < 6) {
        setCheckoutError('ID pelanggan atau nomor meter minimal 6 karakter.');
        return false;
      }
    }

    if (!agreedTerms) {
      setCheckoutError('Centang persetujuan Syarat & Ketentuan penukaran voucher terlebih dahulu.');
      return false;
    }

    const totalCost = selectedItem.points * qty;
    if (stats.available_points < totalCost) {
      setCheckoutError('Saldo Green Points kamu belum mencukupi untuk jumlah voucher ini.');
      return false;
    }

    setCheckoutError('');
    return true;
  };

  const submitCheckoutRedeem = async () => {
    if (!validateCheckout() || !selectedItem) return;

    setRedeeming(true);
    setCheckoutError('');
    try {
      const res = await redeemReward({
        reward_id: selectedItem.id,
        quantity: qty,
        target_account: targetAccount.trim(),
        redemption_note: redemptionNote.trim(),
      });
      setReceiptPayload(res);
      setReceiptIndex(0);
      setModalMode('receipt');
    } catch (err) {
      setCheckoutError(err.message || 'Gagal memproses penukaran voucher. Silakan coba lagi.');
    } finally {
      setRedeeming(false);
    }
  };

  const handleMarkVoucherUsed = (voucher) => {
    if (!voucher || voucher.status !== 'active') return;
    confirmAction(
      'Tandai Voucher Terpakai',
      `Konfirmasi bahwa ${voucher.reward_title} (${voucher.voucher_code}) sudah digunakan di kasir atau aplikasi mitra? Status voucher akan berpindah ke tab Terpakai.`,
      async () => {
        setMarkingUsedId(voucher.id);
        try {
          const res = await markVoucherUsed(voucher.id, 'Digunakan oleh pemilik akun');
          if (walletTicket && walletTicket.id === voucher.id && res?.voucher) {
            setWalletTicket(res.voucher);
          }
          showNotice(
            'Status Diperbarui',
            `Voucher ${voucher.voucher_code} telah ditandai sudah digunakan.`
          );
        } catch (err) {
          showNotice('Gagal Memperbarui Voucher', err.message || 'Silakan ulangi beberapa saat lagi.');
        } finally {
          setMarkingUsedId(null);
        }
      },
      'Tandai Terpakai'
    );
  };

  const activeTicketInModal =
    modalMode === 'receipt'
      ? receiptPayload?.vouchers?.[receiptIndex] || receiptPayload?.vouchers?.[0] || null
      : modalMode === 'wallet_ticket'
        ? walletTicket
        : null;

  const selectedCanRedeem =
    !!selectedItem &&
    selectedItem.stock_count > 0 &&
    (selectedItem.remaining_quota ?? 1) > 0 &&
    stats.available_points >= selectedItem.points;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.primaryDark} />

      <LinearGradient
        colors={Colors.gradientHero}
        style={[styles.hero, { paddingTop: Math.max(20, insets.top + 12) }]}
      >
        <View style={styles.heroInner}>
          <View style={styles.heroTopBar}>
            <View style={styles.heroBrandRow}>
              <BrandLogo size={34} inverse />
              <View>
                <Text accessibilityRole="header" style={styles.heroHeaderTitle}>
                  Reward & Tukar Voucher
                </Text>
                <Text style={styles.heroHeaderSub}>Marketplace Promo Green Points</Text>
              </View>
            </View>
            <LiveBadge
              label={realtimeConnected ? 'Terhubung' : 'Sinkron'}
              online={realtimeConnected}
            />
          </View>

          <View style={styles.walletOverviewCard}>
            <View style={{ flex: 1 }}>
              <View style={styles.walletLabelRow}>
                <Text style={styles.heroLabel}>Saldo Green Points</Text>
                <View style={styles.tierPill}>
                  <Text style={styles.tierPillText}>
                    Lv.{activeUser?.level || 1} {activeUser?.level_name || 'Eco Starter'}
                  </Text>
                </View>
              </View>
              <View style={styles.pointsRow}>
                <Text style={[styles.heroPoints, styles.tabular]}>
                  {stats.available_points.toLocaleString()}
                </Text>
                <Text style={styles.heroPtsUnit}>pts</Text>
              </View>
            </View>

            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={`Buka Voucher Saya, ${stats.active_vouchers_count || 0} voucher aktif`}
              style={[styles.myVoucherQuickBtn, webPointer]}
              onPress={() => {
                setTab('my_vouchers');
                setWalletFilter('active');
              }}
              activeOpacity={0.85}
            >
              <AppIcon name="voucher" size={16} color={Colors.primaryDark} />
              <View>
                <Text style={styles.myVoucherQuickTitle}>Voucher Saya</Text>
                <Text style={[styles.myVoucherQuickSub, styles.tabular]}>
                  {stats.active_vouchers_count || 0} aktif
                </Text>
              </View>
            </TouchableOpacity>
          </View>

          {stats.expiring_soon_count > 0 ? (
            <TouchableOpacity
              accessibilityRole="button"
              style={[styles.expiringBanner, webPointer]}
              onPress={() => {
                setTab('my_vouchers');
                setWalletFilter('active');
              }}
              activeOpacity={0.85}
            >
              <Text style={styles.expiringBannerText}>
                {stats.expiring_soon_count} voucher aktif berakhir dalam 7 hari. Ketuk untuk gunakan.
              </Text>
            </TouchableOpacity>
          ) : null}

          <View style={styles.heroStats}>
            <View style={styles.heroStatItem}>
              <Text style={[styles.heroStatVal, styles.tabular]}>
                {stats.total_earned.toLocaleString()}
              </Text>
              <Text style={styles.heroStatLabel}>Total diperoleh</Text>
            </View>
            <View style={styles.heroDivider} />
            <View style={styles.heroStatItem}>
              <Text style={[styles.heroStatVal, styles.tabular]}>
                {stats.total_spent.toLocaleString()}
              </Text>
              <Text style={styles.heroStatLabel}>Poin ditukar</Text>
            </View>
            <View style={styles.heroDivider} />
            <View style={styles.heroStatItem}>
              <Text style={[styles.heroStatVal, styles.tabular]}>{stats.claimed_count}</Text>
              <Text style={styles.heroStatLabel}>Total e-voucher</Text>
            </View>
          </View>
        </View>
      </LinearGradient>

      <View style={styles.tabsWrap}>
        <View style={styles.tabs}>
          {[
            { key: 'catalog', label: 'Katalog' },
            {
              key: 'my_vouchers',
              label: `Voucher Saya (${stats.active_vouchers_count || 0})`,
            },
            { key: 'history', label: 'Riwayat' },
            { key: 'missions', label: 'Misi' },
          ].map((t) => {
            const active = tab === t.key;
            return (
              <TouchableOpacity
                key={t.key}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                style={[styles.tab, active && styles.tabActive, webPointer]}
                onPress={() => setTab(t.key)}
              >
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  style={[styles.tabText, active && styles.tabTextActive]}
                >
                  {t.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(96, insets.bottom + 84) },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={syncing}
            onRefresh={() => refreshAll()}
            colors={[Colors.primary]}
          />
        }
      >
        <View style={styles.innerWrap}>
          {syncError && !rewardsData ? (
            <DataStateView
              kind="error"
              title="Gagal memuat katalog voucher"
              message={syncError}
              actionLabel="Coba Lagi"
              onAction={() => refreshAll()}
            />
          ) : null}

          {!rewardsData && syncing ? (
            <DataStateView
              kind="loading"
              title="Memuat katalog promo & voucher"
              message="Mengambil saldo Green Points, kuota penukaran, dan daftar e-voucher aktif..."
            />
          ) : null}

          {/* ── TAB 1: KATALOG VOUCHER (TOKOPEDIA REDEEM STYLE) ── */}
          {rewardsData && tab === 'catalog' ? (
            <>
              <View style={styles.searchBox}>
                <AppIcon name="search" size={18} color={Colors.textMuted} />
                <TextInput
                  accessibilityLabel="Cari voucher atau mitra penukaran"
                  style={styles.searchInput}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  placeholder="Cari PLN, Tokopedia, Shopee, Indomaret, GoPay, DANA..."
                  placeholderTextColor={Colors.textMuted}
                  returnKeyType="search"
                />
                {searchQuery ? (
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel="Hapus kata kunci pencarian"
                    style={[styles.clearSearchBtn, webPointer]}
                    onPress={() => setSearchQuery('')}
                  >
                    <Text style={styles.clearSearchText}>Reset</Text>
                  </TouchableOpacity>
                ) : null}
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.filterChipsRow}
              >
                {categories.map((cat) => {
                  const active = selectedCategory === cat;
                  return (
                    <TouchableOpacity
                      key={cat}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      style={[styles.filterChip, active && styles.filterChipActive, webPointer]}
                      onPress={() => setSelectedCategory(cat)}
                    >
                      <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                        {cat}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <View style={styles.sortToolbar}>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.sortPillsRow}
                >
                  <TouchableOpacity
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: onlyRedeemable }}
                    style={[
                      styles.sortChip,
                      onlyRedeemable && styles.sortChipActive,
                      webPointer,
                    ]}
                    onPress={() => setOnlyRedeemable((v) => !v)}
                  >
                    {onlyRedeemable ? (
                      <AppIcon name="check" size={13} color={Colors.primary} />
                    ) : null}
                    <Text
                      style={[
                        styles.sortChipText,
                        onlyRedeemable && styles.sortChipTextActive,
                      ]}
                    >
                      Bisa Di-redeem
                    </Text>
                  </TouchableOpacity>

                  {SORT_OPTIONS.map((opt) => {
                    const active = sortBy === opt.key;
                    return (
                      <TouchableOpacity
                        key={opt.key}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                        style={[styles.sortChip, active && styles.sortChipActive, webPointer]}
                        onPress={() => setSortBy(opt.key)}
                      >
                        <Text style={[styles.sortChipText, active && styles.sortChipTextActive]}>
                          {opt.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>

              <View style={styles.resultCountRow}>
                <Text style={[styles.resultCountText, styles.tabular]}>
                  Menampilkan {filteredCatalog.length} dari {catalog.length} voucher resmi
                </Text>
                {(selectedCategory !== 'Semua' || onlyRedeemable || searchQuery) ? (
                  <TouchableOpacity
                    accessibilityRole="button"
                    style={[styles.resetAllBtn, webPointer]}
                    onPress={() => {
                      setSelectedCategory('Semua');
                      setOnlyRedeemable(false);
                      setSearchQuery('');
                    }}
                  >
                    <Text style={styles.resetAllText}>Reset Filter</Text>
                  </TouchableOpacity>
                ) : null}
              </View>

              {filteredCatalog.length === 0 ? (
                <DataStateView
                  kind="empty"
                  title="Voucher tidak ditemukan"
                  message="Ubah filter kategori atau matikan filter Bisa Di-redeem untuk melihat seluruh katalog promo."
                  actionLabel="Tampilkan Semua Voucher"
                  onAction={() => {
                    setSelectedCategory('Semua');
                    setOnlyRedeemable(false);
                    setSearchQuery('');
                  }}
                />
              ) : (
                <View style={styles.ticketGrid}>
                  {filteredCatalog.map((item) => (
                    <VoucherTicketCard
                      key={item.id}
                      item={item}
                      userPoints={stats.available_points}
                      cardWidth={ticketWidth}
                      onOpenDetail={handleOpenDetail}
                      onStartRedeem={handleStartRedeem}
                    />
                  ))}
                </View>
              )}

              <View style={styles.tipBanner}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.tipTitle}>Butuh Tambahan Green Points?</Text>
                  <Text style={styles.tipText}>
                    Setor sampah terpilah untuk menambah poin: Organik 50 pts/kg, Kertas 75 pts/kg, Plastik 100 pts/kg, Elektronik/B3 350 pts/kg.
                  </Text>
                </View>
                <TouchableOpacity
                  accessibilityRole="button"
                  style={[styles.tipScanBtn, webPointer]}
                  onPress={() => router.push('/(tabs)/scan')}
                >
                  <AppIcon name="scan" size={15} color={Colors.white} />
                  <Text style={styles.tipScanBtnText}>Scan</Text>
                </TouchableOpacity>
              </View>
            </>
          ) : null}

          {/* ── TAB 2: VOUCHER SAYA (WALLET) ── */}
          {rewardsData && tab === 'my_vouchers' ? (
            <>
              <View style={styles.walletTabsRow}>
                {[
                  { key: 'active', label: `Aktif (${walletCounts.active})` },
                  { key: 'used', label: `Terpakai (${walletCounts.used})` },
                  { key: 'expired', label: `Kedaluwarsa (${walletCounts.expired})` },
                ].map((wf) => {
                  const active = walletFilter === wf.key;
                  return (
                    <TouchableOpacity
                      key={wf.key}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: active }}
                      style={[
                        styles.walletFilterPill,
                        active && styles.walletFilterPillActive,
                        webPointer,
                      ]}
                      onPress={() => setWalletFilter(wf.key)}
                    >
                      <Text
                        style={[
                          styles.walletFilterText,
                          active && styles.walletFilterTextActive,
                        ]}
                      >
                        {wf.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {filteredWallet.length === 0 ? (
                <DataStateView
                  kind="empty"
                  title={
                    walletFilter === 'active'
                      ? 'Belum ada voucher aktif'
                      : walletFilter === 'used'
                        ? 'Belum ada voucher terpakai'
                        : 'Tidak ada voucher kedaluwarsa'
                  }
                  message={
                    walletFilter === 'active'
                      ? 'Tukarkan Green Points di Katalog untuk mendapatkan e-voucher siap pakai.'
                      : 'Seluruh riwayat pemakaian e-voucher kamu akan tersimpan rapi di sini.'
                  }
                  actionLabel={walletFilter === 'active' ? 'Jelajahi Katalog Voucher' : undefined}
                  onAction={walletFilter === 'active' ? () => setTab('catalog') : undefined}
                />
              ) : (
                <View style={styles.ticketGrid}>
                  {filteredWallet.map((v) => (
                    <WalletVoucherCard
                      key={v.id}
                      item={v}
                      cardWidth={ticketWidth}
                      copiedCode={copiedCode}
                      onCopyCode={copyVoucherCode}
                      onOpenTicket={handleOpenWalletTicket}
                      onMarkUsed={handleMarkVoucherUsed}
                      markingId={markingUsedId}
                    />
                  ))}
                </View>
              )}
            </>
          ) : null}

          {/* ── TAB 3: RIWAYAT MUTASI POIN ── */}
          {rewardsData && tab === 'history' ? (
            <>
              <View style={styles.walletTabsRow}>
                {[
                  { key: 'all', label: 'Semua Mutasi' },
                  { key: 'earn', label: 'Poin Masuk' },
                  { key: 'spend', label: 'Redeem Keluar' },
                ].map((hf) => {
                  const active = historyFilter === hf.key;
                  return (
                    <TouchableOpacity
                      key={hf.key}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: active }}
                      style={[
                        styles.walletFilterPill,
                        active && styles.walletFilterPillActive,
                        webPointer,
                      ]}
                      onPress={() => setHistoryFilter(hf.key)}
                    >
                      <Text
                        style={[
                          styles.walletFilterText,
                          active && styles.walletFilterTextActive,
                        ]}
                      >
                        {hf.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <SectionHeader
                title="Mutasi Green Points"
                action={redemptions.length > 0 ? 'Lihat Voucher Saya' : undefined}
                onAction={redemptions.length > 0 ? () => setTab('my_vouchers') : undefined}
              />

              {filteredHistory.length === 0 ? (
                <DataStateView
                  kind="empty"
                  title="Belum ada catatan mutasi"
                  message="Mutasi perolehan poin dari scan sampah maupun penukaran voucher akan tampil di sini."
                />
              ) : (
                <View style={styles.ledgerBox}>
                  {filteredHistory.map((h, idx) => (
                    <HistoryItem
                      key={h.id}
                      {...h}
                      isLast={idx === filteredHistory.length - 1}
                    />
                  ))}
                </View>
              )}
            </>
          ) : null}

          {/* ── TAB 4: MISI BONUS POIN ── */}
          {rewardsData && tab === 'missions' ? (
            <>
              <View style={styles.tipBanner}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.tipTitle}>Kejar Target Voucher Impian</Text>
                  <Text style={styles.tipText}>
                    Selesaikan misi harian dan mingguan di bawah ini agar saldo Green Points cepat terkumpul untuk redeem voucher.
                  </Text>
                </View>
                <TouchableOpacity
                  accessibilityRole="button"
                  style={[styles.tipScanBtn, webPointer]}
                  onPress={() => router.push('/(tabs)/scan')}
                >
                  <AppIcon name="scan" size={15} color={Colors.white} />
                  <Text style={styles.tipScanBtnText}>Setor</Text>
                </TouchableOpacity>
              </View>

              <SectionHeader title="Misi Harian" />
              {dailyMissions.map((m) => (
                <View key={m.id} style={styles.missionCard}>
                  <VisualMark code={m.emoji} title={m.title} size={42} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.missionTitle}>{m.title}</Text>
                    <View style={styles.missionBarRow}>
                      <View style={styles.missionTrack}>
                        <View
                          style={[
                            styles.missionFill,
                            {
                              width: `${Math.min((m.done / Math.max(1, m.total)) * 100, 100)}%`,
                              backgroundColor: m.completed ? Colors.success : Colors.primary,
                            },
                          ]}
                        />
                      </View>
                      <Text style={[styles.missionProg, styles.tabular]}>
                        {m.done}/{m.total}
                      </Text>
                    </View>
                  </View>
                  <View
                    style={[
                      styles.missionPts,
                      {
                        backgroundColor: m.completed ? Colors.successSoft : Colors.primarySoft,
                        borderColor: m.completed ? Colors.primaryMid : Colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.missionPtsText,
                        styles.tabular,
                        { color: m.completed ? Colors.success : Colors.primary },
                      ]}
                    >
                      {m.completed ? 'Selesai' : `+${m.pts} pts`}
                    </Text>
                  </View>
                </View>
              ))}

              <SectionHeader title="Misi Mingguan" />
              {weeklyMissions.map((m) => (
                <View key={m.id} style={styles.missionCard}>
                  <VisualMark code={m.emoji} title={m.title} size={42} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.missionTitle}>{m.title}</Text>
                    <View style={styles.missionBarRow}>
                      <View style={styles.missionTrack}>
                        <View
                          style={[
                            styles.missionFill,
                            {
                              width: `${Math.min((m.done / Math.max(1, m.total)) * 100, 100)}%`,
                              backgroundColor: m.completed ? Colors.success : Colors.accent,
                            },
                          ]}
                        />
                      </View>
                      <Text style={[styles.missionProg, styles.tabular]}>
                        {m.done}/{m.total}
                      </Text>
                    </View>
                  </View>
                  <View
                    style={[
                      styles.missionPts,
                      {
                        backgroundColor: m.completed ? Colors.successSoft : Colors.accentSoft,
                        borderColor: m.completed ? Colors.primaryMid : Colors.accentBorder,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.missionPtsText,
                        styles.tabular,
                        { color: m.completed ? Colors.success : Colors.accent },
                      ]}
                    >
                      {m.completed ? 'Selesai' : `+${m.pts} pts`}
                    </Text>
                  </View>
                </View>
              ))}
            </>
          ) : null}
        </View>
      </ScrollView>

      {/* ── UNIFIED MULTI-STEP VOUCHER DETAIL / CHECKOUT / RECEIPT SHEET ── */}
      <Modal
        visible={modalMode !== null}
        transparent
        animationType={reducedMotion ? 'none' : 'fade'}
        onRequestClose={closeModal}
      >
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View
            style={[
              styles.modalSheet,
              { paddingBottom: Math.max(Spacing.lg, insets.bottom + 12) },
            ]}
          >
            {/* Modal Top Header */}
            <View style={styles.sheetHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.sheetStepLabel}>
                  {modalMode === 'detail'
                    ? 'Langkah 1 dari 3: Detail & Ketentuan Voucher'
                    : modalMode === 'checkout'
                      ? 'Langkah 2 dari 3: Konfirmasi & Checkout Redeem'
                      : modalMode === 'receipt'
                        ? 'Langkah 3 dari 3: Struk E-Voucher Terbit'
                        : 'Dompet Voucher Saya: Detail E-Tiket'}
                </Text>
                <Text accessibilityRole="header" style={styles.sheetTitle}>
                  {modalMode === 'detail'
                    ? 'Detail Voucher'
                    : modalMode === 'checkout'
                      ? 'Checkout Penukaran'
                      : modalMode === 'receipt'
                        ? 'Voucher Berhasil Di-redeem'
                        : 'E-Voucher Siap Pakai'}
                </Text>
              </View>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Tutup jendela voucher"
                style={[styles.sheetCloseBtn, webPointer]}
                onPress={closeModal}
                disabled={redeeming}
              >
                <Text style={styles.sheetCloseText}>Tutup</Text>
              </TouchableOpacity>
            </View>

            {/* ── MODE 1: DETAIL VOUCHER & S&K ── */}
            {modalMode === 'detail' && selectedItem ? (
              <>
                <ScrollView
                  style={styles.sheetScroll}
                  showsVerticalScrollIndicator={false}
                >
                  <View
                    style={[
                      styles.detailBanner,
                      { backgroundColor: selectedItem.colorSoft || Colors.primarySoft },
                    ]}
                  >
                    <VisualMark
                      icon={selectedItem.icon}
                      code={selectedItem.emoji}
                      merchant={selectedItem.merchant_name}
                      title={selectedItem.title}
                      size={58}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.detailMerchant}>{selectedItem.merchant_name}</Text>
                      <Text style={styles.detailTitle}>{selectedItem.title}</Text>
                      <Text
                        style={[
                          styles.detailValue,
                          { color: selectedItem.color || Colors.primary },
                        ]}
                      >
                        {selectedItem.value}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.specGrid}>
                    <View style={styles.specCell}>
                      <Text style={styles.specLabel}>Min. Transaksi</Text>
                      <Text style={styles.specValue}>{selectedItem.min_transaction}</Text>
                    </View>
                    <View style={styles.specCell}>
                      <Text style={styles.specLabel}>Masa Aktif</Text>
                      <Text style={[styles.specValue, styles.tabular]}>
                        {selectedItem.validity_days} hari sejak redeem
                      </Text>
                    </View>
                    <View style={styles.specCell}>
                      <Text style={styles.specLabel}>Stok Tersedia</Text>
                      <Text style={[styles.specValue, styles.tabular]}>
                        {selectedItem.stock_count} voucher ({selectedItem.stock})
                      </Text>
                    </View>
                    <View style={styles.specCell}>
                      <Text style={styles.specLabel}>Kuota Akun</Text>
                      <Text style={[styles.specValue, styles.tabular]}>
                        Sisa {selectedItem.remaining_quota} dari {selectedItem.quota_per_user}x
                      </Text>
                    </View>
                  </View>

                  <View style={styles.detailTabsRow}>
                    {[
                      { key: 'desc', label: 'Info Promo' },
                      { key: 'terms', label: `S&K (${selectedItem.terms?.length || 0})` },
                      { key: 'howto', label: 'Cara Pakai' },
                    ].map((dt) => {
                      const active = detailTab === dt.key;
                      return (
                        <TouchableOpacity
                          key={dt.key}
                          accessibilityRole="tab"
                          accessibilityState={{ selected: active }}
                          style={[
                            styles.detailTabBtn,
                            active && styles.detailTabBtnActive,
                            webPointer,
                          ]}
                          onPress={() => setDetailTab(dt.key)}
                        >
                          <Text
                            style={[
                              styles.detailTabText,
                              active && styles.detailTabTextActive,
                            ]}
                          >
                            {dt.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  {detailTab === 'desc' ? (
                    <View style={styles.detailContentBox}>
                      <Text style={styles.detailParagraph}>{selectedItem.description}</Text>
                      {selectedItem.requires_target ? (
                        <View style={styles.targetNoticeBox}>
                          <Text style={styles.targetNoticeTitle}>Data Tujuan Diperlukan</Text>
                          <Text style={styles.targetNoticeSub}>
                            Saat checkout, kamu wajib mengisi {selectedItem.target_label || 'nomor tujuan'} agar kode e-voucher terhubung ke akun yang tepat.
                          </Text>
                        </View>
                      ) : null}
                    </View>
                  ) : null}

                  {detailTab === 'terms' ? (
                    <View style={styles.detailContentBox}>
                      {(selectedItem.terms || []).map((term, idx) => (
                        <View key={`term-${idx}`} style={styles.numberedRow}>
                          <Text style={[styles.numberedIdx, styles.tabular]}>{idx + 1}.</Text>
                          <Text style={styles.numberedText}>{term}</Text>
                        </View>
                      ))}
                    </View>
                  ) : null}

                  {detailTab === 'howto' ? (
                    <View style={styles.detailContentBox}>
                      {(selectedItem.how_to_use || []).map((step, idx) => (
                        <View key={`how-${idx}`} style={styles.numberedRow}>
                          <View style={styles.stepCircle}>
                            <Text style={[styles.stepCircleText, styles.tabular]}>{idx + 1}</Text>
                          </View>
                          <Text style={styles.numberedText}>{step}</Text>
                        </View>
                      ))}
                    </View>
                  ) : null}
                </ScrollView>

                <View style={styles.sheetFooter}>
                  <View>
                    <Text style={styles.footerPtsCaption}>Harga Tukar</Text>
                    <Text style={[styles.footerPtsValue, styles.tabular]}>
                      {selectedItem.points.toLocaleString()} pts
                    </Text>
                    <Text style={[styles.footerBalanceSub, styles.tabular]}>
                      Saldo: {stats.available_points.toLocaleString()} pts
                    </Text>
                  </View>

                  {selectedCanRedeem ? (
                    <TouchableOpacity
                      accessibilityRole="button"
                      style={[styles.footerPrimaryBtn, webPointer]}
                      onPress={() => setModalMode('checkout')}
                      activeOpacity={0.85}
                    >
                      <AppIcon name="voucher" size={16} color={Colors.white} />
                      <Text style={styles.footerPrimaryText}>Redeem Voucher Ini</Text>
                    </TouchableOpacity>
                  ) : selectedItem.stock_count > 0 &&
                    (selectedItem.remaining_quota ?? 1) > 0 &&
                    stats.available_points < selectedItem.points ? (
                    <TouchableOpacity
                      accessibilityRole="button"
                      style={[styles.footerPrimaryBtn, webPointer]}
                      onPress={() => {
                        closeModal();
                        router.push('/(tabs)/scan');
                      }}
                      activeOpacity={0.85}
                    >
                      <AppIcon name="scan" size={16} color={Colors.white} />
                      <Text style={styles.footerPrimaryText}>Kumpulkan Poin via Scan</Text>
                    </TouchableOpacity>
                  ) : (
                    <View style={[styles.footerPrimaryBtn, styles.ticketRedeemBtnDisabled]}>
                      <Text style={styles.ticketRedeemTextDisabled}>
                        {selectedItem.stock_count <= 0 ? 'Stok Habis' : 'Kuota Akun Penuh'}
                      </Text>
                    </View>
                  )}
                </View>
              </>
            ) : null}

            {/* ── MODE 2: CHECKOUT & KONFIRMASI REDEEM ── */}
            {modalMode === 'checkout' && selectedItem ? (
              <>
                <ScrollView
                  style={styles.sheetScroll}
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                >
                  <View style={styles.checkoutSummaryCard}>
                    <VisualMark
                      icon={selectedItem.icon}
                      code={selectedItem.emoji}
                      merchant={selectedItem.merchant_name}
                      title={selectedItem.title}
                      size={48}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.detailMerchant}>{selectedItem.merchant_name}</Text>
                      <Text style={styles.checkoutVoucherName}>{selectedItem.title}</Text>
                      <Text style={styles.checkoutVoucherBenefit}>{selectedItem.value}</Text>
                    </View>
                    <TouchableOpacity
                      accessibilityRole="button"
                      style={[styles.linkPillBtn, webPointer]}
                      onPress={() => {
                        setDetailTab('terms');
                        setModalMode('detail');
                      }}
                    >
                      <Text style={styles.linkPillText}>Baca S&K</Text>
                    </TouchableOpacity>
                  </View>

                  {/* Quantity Stepper */}
                  <View style={styles.fieldGroup}>
                    <View style={styles.qtyRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.fieldLabel}>Jumlah E-Voucher</Text>
                        <Text style={[styles.fieldHint, styles.tabular]}>
                          Maksimal {maxRedeemQty} voucher sekaligus sesuai saldo & sisa kuota
                        </Text>
                      </View>
                      <View style={styles.stepperWrap}>
                        <TouchableOpacity
                          accessibilityRole="button"
                          accessibilityLabel="Kurangi jumlah voucher"
                          accessibilityState={{ disabled: qty <= 1 }}
                          style={[
                            styles.stepperBtn,
                            qty <= 1 && styles.stepperBtnDisabled,
                            qty > 1 ? webPointer : webDisabledCursor,
                          ]}
                          onPress={() => qty > 1 && setQty((n) => n - 1)}
                          disabled={qty <= 1}
                        >
                          <Text style={styles.stepperBtnText}>-</Text>
                        </TouchableOpacity>
                        <Text style={[styles.stepperValue, styles.tabular]}>{qty}</Text>
                        <TouchableOpacity
                          accessibilityRole="button"
                          accessibilityLabel="Tambah jumlah voucher"
                          accessibilityState={{ disabled: qty >= maxRedeemQty }}
                          style={[
                            styles.stepperBtn,
                            qty >= maxRedeemQty && styles.stepperBtnDisabled,
                            qty < maxRedeemQty ? webPointer : webDisabledCursor,
                          ]}
                          onPress={() => qty < maxRedeemQty && setQty((n) => n + 1)}
                          disabled={qty >= maxRedeemQty}
                        >
                          <Text style={styles.stepperBtnText}>+</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>

                  {/* Target Account Input */}
                  {(selectedItem.requires_target || Boolean(selectedItem.target_label)) ? (
                    <View style={styles.fieldGroup}>
                      <View style={styles.fieldLabelRow}>
                        <Text style={styles.fieldLabel}>
                          {selectedItem.target_label || 'Nomor / ID Tujuan'}
                          {selectedItem.requires_target ? ' (Wajib)' : ' (Opsional)'}
                        </Text>
                        {activeUser?.phone &&
                          (selectedItem.category === 'Pulsa & Data' ||
                            selectedItem.category === 'E-Wallet' ||
                            String(selectedItem.target_label || '').toLowerCase().includes('hp')) ? (
                          <TouchableOpacity
                            accessibilityRole="button"
                            style={[styles.autofillBtn, webPointer]}
                            onPress={() => {
                              setTargetAccount(activeUser.phone);
                              setCheckoutError('');
                            }}
                          >
                            <Text style={styles.autofillBtnText}>Pakai No. HP Akun</Text>
                          </TouchableOpacity>
                        ) : null}
                      </View>
                      <TextInput
                        accessibilityLabel={selectedItem.target_label || 'Nomor tujuan voucher'}
                        style={styles.checkoutInput}
                        value={targetAccount}
                        onChangeText={(v) => {
                          setTargetAccount(v);
                          if (checkoutError) setCheckoutError('');
                        }}
                        placeholder={
                          selectedItem.target_placeholder ||
                          'Masukkan nomor pelanggan atau akun tujuan'
                        }
                        placeholderTextColor={Colors.textMuted}
                        keyboardType={
                          selectedItem.category === 'Pulsa & Data' ||
                            selectedItem.category === 'Tagihan'
                            ? 'phone-pad'
                            : 'default'
                        }
                      />
                    </View>
                  ) : null}

                  {/* Optional Note */}
                  <View style={styles.fieldGroup}>
                    <Text style={styles.fieldLabel}>Catatan Penukaran (Opsional)</Text>
                    <TextInput
                      accessibilityLabel="Catatan tambahan penukaran"
                      style={styles.checkoutInput}
                      value={redemptionNote}
                      onChangeText={setRedemptionNote}
                      placeholder="Contoh: Token listrik rumah utama / hadiah keluarga"
                      placeholderTextColor={Colors.textMuted}
                      maxLength={120}
                    />
                  </View>

                  {/* Points Ledger Breakdown */}
                  <View style={styles.breakdownCard}>
                    <Text style={styles.breakdownHeader}>Rincian Penukaran Poin</Text>
                    <View style={styles.breakdownRow}>
                      <Text style={styles.breakdownLabel}>Saldo Green Points Saat Ini</Text>
                      <Text style={[styles.breakdownVal, styles.tabular]}>
                        {stats.available_points.toLocaleString()} pts
                      </Text>
                    </View>
                    <View style={styles.breakdownRow}>
                      <Text style={styles.breakdownLabel}>
                        Total Voucher ({qty} x {selectedItem.points.toLocaleString()} pts)
                      </Text>
                      <Text style={[styles.breakdownVal, styles.tabular, { color: Colors.accent }]}>
                        -{(qty * selectedItem.points).toLocaleString()} pts
                      </Text>
                    </View>
                    <View style={styles.breakdownRow}>
                      <Text style={styles.breakdownLabel}>Biaya Layanan Penukaran</Text>
                      <Text style={[styles.breakdownVal, { color: Colors.success }]}>
                        Gratis (0 pts)
                      </Text>
                    </View>
                    <View style={styles.breakdownDivider} />
                    <View style={styles.breakdownRow}>
                      <Text style={styles.breakdownTotalLabel}>Sisa Saldo Setelah Redeem</Text>
                      <Text style={[styles.breakdownTotalVal, styles.tabular]}>
                        {(stats.available_points - qty * selectedItem.points).toLocaleString()} pts
                      </Text>
                    </View>
                  </View>

                  {/* T&C Checkbox */}
                  <TouchableOpacity
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: agreedTerms }}
                    style={[styles.agreeRow, webPointer]}
                    onPress={() => {
                      setAgreedTerms((v) => !v);
                      if (checkoutError) setCheckoutError('');
                    }}
                    activeOpacity={0.8}
                  >
                    <View style={[styles.checkboxBox, agreedTerms && styles.checkboxBoxChecked]}>
                      {agreedTerms ? (
                        <AppIcon name="check" size={13} color={Colors.white} />
                      ) : null}
                    </View>
                    <Text style={styles.agreeText}>
                      Saya menyetujui Syarat & Ketentuan voucher. Poin yang sudah di-redeem menjadi e-voucher tidak dapat dibatalkan.
                    </Text>
                  </TouchableOpacity>

                  {checkoutError ? (
                    <View accessibilityLiveRegion="polite" style={styles.errorAlert}>
                      <Text style={styles.errorAlertText}>{checkoutError}</Text>
                    </View>
                  ) : null}
                </ScrollView>

                <View style={styles.sheetFooter}>
                  <TouchableOpacity
                    accessibilityRole="button"
                    style={[styles.footerBackBtn, webPointer]}
                    onPress={() => setModalMode('detail')}
                    disabled={redeeming}
                  >
                    <Text style={styles.footerBackText}>Detail</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    accessibilityRole="button"
                    style={[styles.footerPrimaryBtn, { flex: 1 }, webPointer]}
                    onPress={submitCheckoutRedeem}
                    disabled={redeeming}
                    activeOpacity={0.85}
                  >
                    {redeeming ? (
                      <ActivityIndicator size="small" color={Colors.white} />
                    ) : (
                      <>
                        <AppIcon name="voucher" size={16} color={Colors.white} />
                        <Text style={styles.footerPrimaryText}>
                          Konfirmasi & Redeem ({(qty * selectedItem.points).toLocaleString()} pts)
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              </>
            ) : null}

            {/* ── MODE 3 & 4: RECEIPT E-VOUCHER & WALLET E-TICKET ── */}
            {(modalMode === 'receipt' || modalMode === 'wallet_ticket') && activeTicketInModal ? (
              <>
                <ScrollView
                  style={styles.sheetScroll}
                  showsVerticalScrollIndicator={false}
                >
                  {modalMode === 'receipt' ? (
                    <View style={styles.receiptSuccessBanner}>
                      <View style={styles.receiptCheckCircle}>
                        <AppIcon name="check" size={18} color={Colors.white} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.receiptSuccessTitle}>
                          {receiptPayload?.message || 'Penukaran Voucher Berhasil!'}
                        </Text>
                        <Text style={[styles.receiptSuccessSub, styles.tabular]}>
                          Total terpotong: {receiptPayload?.points_spent?.toLocaleString()} Green Points
                        </Text>
                      </View>
                    </View>
                  ) : null}

                  {modalMode === 'receipt' && (receiptPayload?.vouchers?.length || 0) > 1 ? (
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.multiTicketRow}
                    >
                      {receiptPayload.vouchers.map((vItem, idx) => {
                        const selected = receiptIndex === idx;
                        return (
                          <TouchableOpacity
                            key={vItem.id || idx}
                            accessibilityRole="tab"
                            accessibilityState={{ selected }}
                            style={[
                              styles.multiTicketChip,
                              selected && styles.multiTicketChipActive,
                              webPointer,
                            ]}
                            onPress={() => setReceiptIndex(idx)}
                          >
                            <Text
                              style={[
                                styles.multiTicketChipText,
                                selected && styles.multiTicketChipTextActive,
                              ]}
                            >
                              E-Voucher #{idx + 1}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>
                  ) : null}

                  <View style={styles.eTicketContainer}>
                    <View style={styles.eTicketHeader}>
                      <VisualMark
                        icon={activeTicketInModal.icon}
                        code={activeTicketInModal.emoji}
                        merchant={activeTicketInModal.merchant_name}
                        title={activeTicketInModal.reward_title}
                        size={52}
                      />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.detailMerchant}>{activeTicketInModal.merchant_name}</Text>
                        <Text style={styles.eTicketTitle}>{activeTicketInModal.reward_title}</Text>
                        <Text style={styles.eTicketValue}>{activeTicketInModal.value_label}</Text>
                      </View>
                      <View
                        style={[
                          styles.stockPill,
                          {
                            backgroundColor:
                              activeTicketInModal.status === 'active'
                                ? Colors.successSoft
                                : activeTicketInModal.status === 'used'
                                  ? Colors.surfaceAlt
                                  : Colors.dangerSoft,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.stockPillText,
                            {
                              color:
                                activeTicketInModal.status === 'active'
                                  ? Colors.success
                                  : activeTicketInModal.status === 'used'
                                    ? Colors.textSecondary
                                    : Colors.danger,
                            },
                          ]}
                        >
                          {activeTicketInModal.status_label || 'Aktif'}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.eTicketCodePanel}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.walletCodeCaption}>KODE REDEEM E-VOUCHER</Text>
                        <Text style={[styles.eTicketBigCode, styles.tabular]}>
                          {activeTicketInModal.voucher_code}
                        </Text>
                      </View>
                      <TouchableOpacity
                        accessibilityRole="button"
                        accessibilityLabel={`Salin kode ${activeTicketInModal.voucher_code}`}
                        style={[styles.copyPrimaryBtn, webPointer]}
                        onPress={() => copyVoucherCode(activeTicketInModal.voucher_code)}
                      >
                        <AppIcon
                          name={
                            copiedCode === activeTicketInModal.voucher_code ? 'check' : 'copy'
                          }
                          size={15}
                          color={Colors.white}
                        />
                        <Text style={styles.copyPrimaryText}>
                          {copiedCode === activeTicketInModal.voucher_code
                            ? 'Tersalin'
                            : 'Salin Kode'}
                        </Text>
                      </TouchableOpacity>
                    </View>

                    <VoucherBarcodeStrip
                      code={activeTicketInModal.voucher_code}
                      serialNumber={activeTicketInModal.serial_number}
                    />

                    <View style={styles.eTicketMetaList}>
                      <View style={styles.breakdownRow}>
                        <Text style={styles.breakdownLabel}>Berlaku Sampai</Text>
                        <Text style={[styles.breakdownVal, styles.tabular]}>
                          {activeTicketInModal.expires_date}
                          {activeTicketInModal.status === 'active' &&
                            activeTicketInModal.days_left > 0
                            ? ` (${activeTicketInModal.days_left} hari)`
                            : ''}
                        </Text>
                      </View>
                      {activeTicketInModal.target_account ? (
                        <View style={styles.breakdownRow}>
                          <Text style={styles.breakdownLabel}>Tujuan / ID Pelanggan</Text>
                          <Text style={[styles.breakdownVal, styles.tabular]}>
                            {activeTicketInModal.target_account}
                          </Text>
                        </View>
                      ) : null}
                      {activeTicketInModal.redemption_note ? (
                        <View style={styles.breakdownRow}>
                          <Text style={styles.breakdownLabel}>Catatan</Text>
                          <Text style={styles.breakdownVal}>
                            {activeTicketInModal.redemption_note}
                          </Text>
                        </View>
                      ) : null}
                      <View style={styles.breakdownRow}>
                        <Text style={styles.breakdownLabel}>Minimum Transaksi</Text>
                        <Text style={styles.breakdownVal}>
                          {activeTicketInModal.min_transaction}
                        </Text>
                      </View>
                    </View>
                  </View>

                  {(activeTicketInModal.how_to_use || []).length > 0 ? (
                    <View style={styles.detailContentBox}>
                      <Text style={styles.breakdownHeader}>Cara Pakai E-Voucher</Text>
                      {activeTicketInModal.how_to_use.map((step, idx) => (
                        <View key={`rt-how-${idx}`} style={styles.numberedRow}>
                          <View style={styles.stepCircle}>
                            <Text style={[styles.stepCircleText, styles.tabular]}>{idx + 1}</Text>
                          </View>
                          <Text style={styles.numberedText}>{step}</Text>
                        </View>
                      ))}
                    </View>
                  ) : null}
                </ScrollView>

                <View style={styles.sheetFooter}>
                  <TouchableOpacity
                    accessibilityRole="button"
                    style={[styles.footerBackBtn, { flexDirection: 'row', gap: 6 }, webPointer]}
                    onPress={() => shareVoucherTicket(activeTicketInModal)}
                  >
                    <AppIcon name="share" size={15} color={Colors.primary} />
                    <Text style={styles.footerBackText}>Bagikan</Text>
                  </TouchableOpacity>

                  {modalMode === 'receipt' ? (
                    <TouchableOpacity
                      accessibilityRole="button"
                      style={[styles.footerPrimaryBtn, { flex: 1 }, webPointer]}
                      onPress={() => {
                        closeModal();
                        setTab('my_vouchers');
                        setWalletFilter('active');
                      }}
                    >
                      <AppIcon name="voucher" size={16} color={Colors.white} />
                      <Text style={styles.footerPrimaryText}>Lihat di Voucher Saya</Text>
                    </TouchableOpacity>
                  ) : activeTicketInModal.status === 'active' ? (
                    <TouchableOpacity
                      accessibilityRole="button"
                      style={[styles.footerPrimaryBtn, { flex: 1 }, webPointer]}
                      onPress={() => handleMarkVoucherUsed(activeTicketInModal)}
                      disabled={markingUsedId === activeTicketInModal.id}
                    >
                      {markingUsedId === activeTicketInModal.id ? (
                        <ActivityIndicator size="small" color={Colors.white} />
                      ) : (
                        <>
                          <AppIcon name="check" size={16} color={Colors.white} />
                          <Text style={styles.footerPrimaryText}>Tandai Sudah Dipakai</Text>
                        </>
                      )}
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity
                      accessibilityRole="button"
                      style={[styles.footerPrimaryBtn, { flex: 1 }, webPointer]}
                      onPress={closeModal}
                    >
                      <Text style={styles.footerPrimaryText}>Selesai</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </>
            ) : null}
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  tabular: { fontVariant: ['tabular-nums'] },

  // Hero Header
  hero: {
    paddingBottom: Spacing.lg,
    paddingHorizontal: Spacing.lg,
    alignItems: 'center',
    ...Shadow.md,
  },
  heroInner: {
    width: '100%',
    maxWidth: 760,
  },
  heroTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  heroBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  heroHeaderTitle: {
    fontFamily: FontFamily.extraBold,
    fontSize: Typography.fontSizeLG,
    color: Colors.white,
    includeFontPadding: false,
  },
  heroHeaderSub: {
    fontFamily: FontFamily.semiBold,
    fontSize: 11,
    color: Colors.textInverseMuted,
    includeFontPadding: false,
  },
  walletOverviewCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    marginBottom: Spacing.sm,
  },
  walletLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 2,
  },
  heroLabel: {
    fontFamily: FontFamily.semiBold,
    fontSize: Typography.fontSizeXS,
    color: Colors.textInverseMuted,
    includeFontPadding: false,
  },
  tierPill: {
    backgroundColor: Colors.accentSoft,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.sm,
  },
  tierPillText: {
    fontFamily: FontFamily.extraBold,
    fontSize: 10,
    color: Colors.primaryDark,
    includeFontPadding: false,
  },
  pointsRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  heroPoints: {
    fontFamily: FontFamily.extraBold,
    fontSize: 34,
    color: Colors.white,
    lineHeight: 40,
    includeFontPadding: false,
  },
  heroPtsUnit: {
    fontFamily: FontFamily.bold,
    fontSize: Typography.fontSizeMD,
    color: Colors.textInverseMuted,
    includeFontPadding: false,
  },
  myVoucherQuickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
    gap: 8,
    backgroundColor: Colors.accentSoft,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: 46,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.accentBorder,
  },
  myVoucherQuickTitle: {
    fontFamily: FontFamily.extraBold,
    fontSize: 12,
    color: Colors.primaryDark,
    includeFontPadding: false,
  },
  myVoucherQuickSub: {
    fontFamily: FontFamily.bold,
    fontSize: 11,
    color: Colors.accentDark,
    includeFontPadding: false,
  },
  expiringBanner: {
    backgroundColor: Colors.accentSoft,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 9,
    minHeight: 44,
    justifyContent: 'center',
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.accentBorder,
  },
  expiringBannerText: {
    fontFamily: FontFamily.bold,
    fontSize: 12,
    color: Colors.primaryDark,
    includeFontPadding: false,
  },
  heroStats: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingTop: 4,
  },
  heroStatItem: { alignItems: 'center', flex: 1 },
  heroStatVal: {
    fontFamily: FontFamily.bold,
    fontSize: Typography.fontSizeMD,
    color: Colors.white,
    includeFontPadding: false,
  },
  heroStatLabel: { fontFamily: FontFamily.regular, fontSize: 11, color: Colors.textInverseMuted, marginTop: 1, includeFontPadding: false },
  heroDivider: { width: 1, height: 24, backgroundColor: 'rgba(255,255,255,0.25)' },

  // Primary Sub-Tabs
  tabsWrap: {
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  tabs: {
    width: '100%',
    maxWidth: 760,
    flexDirection: 'row',
    gap: 6,
  },
  tab: {
    flex: 1,
    minHeight: 44,
    paddingHorizontal: 6,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: Radius.md,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.borderControl,
  },
  tabActive: {
    backgroundColor: Colors.primarySoft,
    borderColor: Colors.primary,
    borderWidth: 2,
  },
  tabText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 12,
    color: Colors.textSecondary,
    includeFontPadding: false,
  },
  tabTextActive: {
    fontFamily: FontFamily.bold,
    color: Colors.primary,
  },

  // Body & Search / Filter Toolbar
  content: { padding: Spacing.lg, alignItems: 'center' },
  innerWrap: { width: '100%', maxWidth: 760 },

  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderControl,
    borderRadius: Radius.md,
    paddingLeft: 12,
    paddingRight: 6,
    minHeight: 46,
    marginBottom: Spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: Typography.fontSizeMD,
    color: Colors.textPrimary,
    paddingVertical: 10,
    includeFontPadding: false,
  },
  clearSearchBtn: {
    minHeight: 36,
    minWidth: 52,
    paddingHorizontal: 10,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearSearchText: {
    fontFamily: FontFamily.bold,
    fontSize: 12,
    color: Colors.textSecondary,
    includeFontPadding: false,
  },
  filterChipsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 4,
    marginBottom: 4,
  },
  filterChip: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderControl,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  filterChipText: {
    fontFamily: FontFamily.semiBold,
    fontSize: Typography.fontSizeSM,
    color: Colors.textPrimary,
    includeFontPadding: false,
  },
  filterChipTextActive: {
    fontFamily: FontFamily.bold,
    color: Colors.white,
  },
  sortToolbar: {
    marginBottom: Spacing.sm,
  },
  sortPillsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 4,
  },
  sortChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  sortChipActive: {
    backgroundColor: Colors.primarySoft,
    borderColor: Colors.primary,
    borderWidth: 1.5,
  },
  sortChipText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 12,
    color: Colors.textSecondary,
    includeFontPadding: false,
  },
  sortChipTextActive: {
    fontFamily: FontFamily.bold,
    color: Colors.primary,
  },
  resultCountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
    minHeight: 32,
  },
  resultCountText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 12,
    color: Colors.textMuted,
    includeFontPadding: false,
  },
  resetAllBtn: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  resetAllText: {
    fontFamily: FontFamily.bold,
    fontSize: 12,
    color: Colors.primary,
    includeFontPadding: false,
  },

  // Tokopedia-Style Perforated Voucher Ticket Cards
  ticketGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  ticketCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  ticketCardMuted: {
    backgroundColor: Colors.surfaceAlt,
  },
  ticketUpperTouch: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  ticketStub: {
    width: 86,
    paddingVertical: Spacing.md,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stubLogoWrap: {
    marginBottom: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stubPtsValue: {
    fontFamily: FontFamily.extraBold,
    fontSize: Typography.fontSizeLG,
    includeFontPadding: false,
  },
  stubPtsUnit: {
    fontFamily: FontFamily.bold,
    fontSize: 10,
    color: Colors.textSecondary,
    textAlign: 'center',
    includeFontPadding: false,
  },
  ticketPerforation: {
    width: 16,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  dashedDivider: {
    flex: 1,
    width: 1,
    borderLeftWidth: 1.5,
    borderColor: Colors.border,
    borderStyle: 'dashed',
  },
  notchTop: {
    position: 'absolute',
    top: -8,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    zIndex: 2,
  },
  notchBottom: {
    position: 'absolute',
    bottom: -8,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    zIndex: 2,
  },
  ticketMain: {
    flex: 1,
    paddingVertical: Spacing.md,
    paddingRight: Spacing.md,
    paddingLeft: 4,
  },
  ticketMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    marginBottom: 4,
  },
  merchantLabel: {
    flex: 1,
    fontFamily: FontFamily.bold,
    fontSize: 11,
    color: Colors.textMuted,
    includeFontPadding: false,
  },
  featuredBadge: {
    backgroundColor: Colors.accentSoft,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.accentBorder,
  },
  featuredBadgeText: {
    fontFamily: FontFamily.extraBold,
    fontSize: 10,
    color: Colors.accentDark,
    includeFontPadding: false,
  },
  stockPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: Radius.sm,
  },
  stockPillText: {
    fontFamily: FontFamily.bold,
    fontSize: 10,
    includeFontPadding: false,
  },
  ticketTitle: {
    fontFamily: FontFamily.extraBold,
    fontSize: Typography.fontSizeMD,
    color: Colors.textPrimary,
    marginBottom: 2,
    includeFontPadding: false,
  },
  ticketBenefit: {
    fontFamily: FontFamily.bold,
    fontSize: Typography.fontSizeSM,
    color: Colors.primary,
    marginBottom: 4,
    includeFontPadding: false,
  },
  ticketSubMeta: {
    fontFamily: FontFamily.regular,
    fontSize: 11,
    color: Colors.textSecondary,
    includeFontPadding: false,
  },
  ticketQuotaMeta: {
    fontFamily: FontFamily.regular,
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
    includeFontPadding: false,
  },
  progressSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  progressTrack: {
    flex: 1,
    height: 5,
    borderRadius: 3,
    backgroundColor: Colors.surfaceAlt,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  progressCaption: {
    fontFamily: FontFamily.bold,
    fontSize: 11,
    includeFontPadding: false,
  },
  ticketFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    backgroundColor: Colors.surface,
  },
  ticketOutlineBtn: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.borderControl,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ticketOutlineText: {
    fontFamily: FontFamily.bold,
    fontSize: 12,
    color: Colors.textPrimary,
    includeFontPadding: false,
  },
  ticketRedeemBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: Radius.md,
    backgroundColor: Colors.primary,
  },
  ticketRedeemBtnDisabled: {
    backgroundColor: Colors.surfaceAlt,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  ticketRedeemText: {
    fontFamily: FontFamily.extraBold,
    fontSize: 12,
    color: Colors.white,
    includeFontPadding: false,
  },
  ticketRedeemTextDisabled: {
    fontFamily: FontFamily.bold,
    fontSize: 12,
    color: Colors.textMuted,
    includeFontPadding: false,
  },

  // Wallet Specific Elements
  walletTabsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: Spacing.md,
  },
  walletFilterPill: {
    flex: 1,
    minHeight: 44,
    paddingHorizontal: 8,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderControl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  walletFilterPillActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  walletFilterText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 12,
    color: Colors.textPrimary,
    textAlign: 'center',
    includeFontPadding: false,
  },
  walletFilterTextActive: {
    fontFamily: FontFamily.bold,
    color: Colors.white,
  },
  walletTargetText: {
    fontFamily: FontFamily.bold,
    fontSize: 11,
    color: Colors.accent,
    marginBottom: 2,
    includeFontPadding: false,
  },
  walletCodeStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.sm,
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: Colors.primaryMid,
    borderStyle: 'dashed',
  },
  walletCodeCaption: {
    fontFamily: FontFamily.bold,
    fontSize: 9,
    color: Colors.textMuted,
    includeFontPadding: false,
  },
  walletCodeValue: {
    fontFamily: FontFamily.extraBold,
    fontSize: 13,
    color: Colors.primaryDark,
    includeFontPadding: false,
  },
  copyInlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 44,
    paddingHorizontal: 10,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.primaryMid,
  },
  copyInlineText: {
    fontFamily: FontFamily.bold,
    fontSize: 11,
    color: Colors.primary,
    includeFontPadding: false,
  },

  // Tip & Earn Banner
  tipBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginTop: Spacing.md,
    marginBottom: Spacing.sm,
    backgroundColor: Colors.primarySoft,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.primaryMid,
  },
  tipTitle: {
    fontFamily: FontFamily.extraBold,
    fontSize: Typography.fontSizeSM,
    color: Colors.primaryDark,
    marginBottom: 2,
    includeFontPadding: false,
  },
  tipText: {
    fontFamily: FontFamily.regular,
    fontSize: 12,
    color: Colors.textPrimary,
    lineHeight: 18,
    includeFontPadding: false,
  },
  tipScanBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: Radius.md,
    backgroundColor: Colors.primary,
  },
  tipScanBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: 12,
    color: Colors.white,
    includeFontPadding: false,
  },

  // History & Missions
  ledgerBox: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
    marginBottom: Spacing.md,
  },
  histItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
    minHeight: 60,
  },
  histItemBorder: { borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  histBadge: {
    minWidth: 44,
    height: 34,
    paddingHorizontal: 6,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  histBadgeText: { fontSize: 11, fontWeight: Typography.weightBlack },
  histTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: Typography.fontSizeSM,
    color: Colors.textPrimary,
    includeFontPadding: false,
  },
  histDate: { fontFamily: FontFamily.regular, fontSize: Typography.fontSizeXS, color: Colors.textMuted, marginTop: 2, includeFontPadding: false },
  histPts: { fontFamily: FontFamily.bold, fontSize: Typography.fontSizeMD, flexShrink: 0, includeFontPadding: false },

  missionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  missionTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: Typography.fontSizeMD,
    color: Colors.textPrimary,
    includeFontPadding: false,
  },
  missionBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
  },
  missionTrack: {
    flex: 1,
    height: 6,
    backgroundColor: Colors.surfaceAlt,
    borderRadius: 3,
    overflow: 'hidden',
  },
  missionFill: { height: '100%', borderRadius: 3 },
  missionProg: {
    fontFamily: FontFamily.bold,
    fontSize: Typography.fontSizeXS,
    color: Colors.textSecondary,
    minWidth: 38,
    includeFontPadding: false,
  },
  missionPts: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    flexShrink: 0,
    minWidth: 74,
  },
  missionPtsText: { fontFamily: FontFamily.bold, fontSize: Typography.fontSizeXS, includeFontPadding: false },

  // Unified Bottom-Sheet / Dialog Modal
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(20, 34, 23, 0.6)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  modalSheet: {
    width: '100%',
    maxWidth: 560,
    maxHeight: '90%',
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
    paddingTop: Spacing.md,
    ...Shadow.lg,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  sheetStepLabel: {
    fontFamily: FontFamily.bold,
    fontSize: 11,
    color: Colors.primary,
    marginBottom: 2,
    includeFontPadding: false,
  },
  sheetTitle: {
    fontFamily: FontFamily.extraBold,
    fontSize: Typography.fontSizeXL,
    color: Colors.textPrimary,
    includeFontPadding: false,
  },
  sheetCloseBtn: {
    minHeight: 44,
    minWidth: 58,
    paddingHorizontal: 12,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceAlt,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetCloseText: {
    fontFamily: FontFamily.bold,
    fontSize: 12,
    color: Colors.textPrimary,
    includeFontPadding: false,
  },
  sheetScroll: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
  },

  // Detail Modal Body
  detailBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.md,
  },
  detailBannerBadge: {
    width: 56,
    height: 56,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailBannerCode: {
    fontSize: 15,
    fontWeight: Typography.weightBlack,
  },
  detailMerchant: {
    fontFamily: FontFamily.bold,
    fontSize: 11,
    color: Colors.textMuted,
    includeFontPadding: false,
  },
  detailTitle: {
    fontFamily: FontFamily.extraBold,
    fontSize: Typography.fontSizeLG,
    color: Colors.textPrimary,
    marginTop: 1,
    includeFontPadding: false,
  },
  detailValue: {
    fontFamily: FontFamily.bold,
    fontSize: Typography.fontSizeMD,
    marginTop: 2,
    includeFontPadding: false,
  },
  specGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: Spacing.md,
  },
  specCell: {
    width: '48.5%',
    backgroundColor: Colors.background,
    borderRadius: Radius.md,
    padding: 10,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  specLabel: {
    fontFamily: FontFamily.regular,
    fontSize: 11,
    color: Colors.textMuted,
    marginBottom: 2,
    includeFontPadding: false,
  },
  specValue: {
    fontFamily: FontFamily.bold,
    fontSize: 12,
    color: Colors.textPrimary,
    includeFontPadding: false,
  },
  detailTabsRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: Spacing.md,
  },
  detailTabBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.borderControl,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  detailTabBtnActive: {
    backgroundColor: Colors.primarySoft,
    borderColor: Colors.primary,
    borderWidth: 2,
  },
  detailTabText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 12,
    color: Colors.textSecondary,
    includeFontPadding: false,
  },
  detailTabTextActive: {
    fontFamily: FontFamily.bold,
    color: Colors.primary,
  },
  detailContentBox: {
    backgroundColor: Colors.background,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    marginBottom: Spacing.lg,
  },
  detailParagraph: {
    fontFamily: FontFamily.regular,
    fontSize: Typography.fontSizeSM,
    color: Colors.textPrimary,
    lineHeight: 20,
    includeFontPadding: false,
  },
  targetNoticeBox: {
    marginTop: Spacing.md,
    padding: 10,
    borderRadius: Radius.md,
    backgroundColor: Colors.accentSoft,
    borderWidth: 1,
    borderColor: Colors.accentBorder,
  },
  targetNoticeTitle: {
    fontFamily: FontFamily.extraBold,
    fontSize: 12,
    color: Colors.accentDark,
    marginBottom: 2,
    includeFontPadding: false,
  },
  targetNoticeSub: {
    fontFamily: FontFamily.regular,
    fontSize: 12,
    color: Colors.textPrimary,
    lineHeight: 18,
    includeFontPadding: false,
  },
  numberedRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 8,
  },
  numberedIdx: {
    fontFamily: FontFamily.bold,
    fontSize: Typography.fontSizeSM,
    color: Colors.primary,
    minWidth: 18,
    includeFontPadding: false,
  },
  numberedText: {
    flex: 1,
    fontFamily: FontFamily.regular,
    fontSize: Typography.fontSizeSM,
    color: Colors.textPrimary,
    lineHeight: 20,
    includeFontPadding: false,
  },
  stepCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  stepCircleText: {
    fontFamily: FontFamily.extraBold,
    fontSize: 11,
    color: Colors.white,
    includeFontPadding: false,
  },

  // Checkout Form
  checkoutSummaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.lg,
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: Colors.primaryMid,
    marginBottom: Spacing.md,
  },
  checkoutVoucherName: {
    fontFamily: FontFamily.extraBold,
    fontSize: Typography.fontSizeMD,
    color: Colors.textPrimary,
    includeFontPadding: false,
  },
  checkoutVoucherBenefit: {
    fontFamily: FontFamily.bold,
    fontSize: Typography.fontSizeSM,
    color: Colors.primary,
    includeFontPadding: false,
  },
  linkPillBtn: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.primaryMid,
    justifyContent: 'center',
    alignItems: 'center',
  },
  linkPillText: {
    fontFamily: FontFamily.bold,
    fontSize: 12,
    color: Colors.primary,
    includeFontPadding: false,
  },
  fieldGroup: {
    marginBottom: Spacing.md,
  },
  fieldLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 6,
  },
  fieldLabel: {
    fontFamily: FontFamily.bold,
    fontSize: Typography.fontSizeSM,
    color: Colors.textPrimary,
    marginBottom: 4,
    includeFontPadding: false,
  },
  fieldHint: {
    fontFamily: FontFamily.regular,
    fontSize: 11,
    color: Colors.textMuted,
    includeFontPadding: false,
  },
  autofillBtn: {
    minHeight: 36,
    paddingHorizontal: 10,
    borderRadius: Radius.sm,
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: Colors.primaryMid,
    justifyContent: 'center',
  },
  autofillBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: 11,
    color: Colors.primary,
    includeFontPadding: false,
  },
  checkoutInput: {
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.borderControl,
    borderRadius: Radius.md,
    paddingHorizontal: 14,
    minHeight: 48,
    fontFamily: FontFamily.medium,
    fontSize: Typography.fontSizeMD,
    color: Colors.textPrimary,
    includeFontPadding: false,
  },
  qtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radius.md,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  stepperWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stepperBtn: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderControl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperBtnDisabled: {
    backgroundColor: Colors.surfaceAlt,
    borderColor: Colors.border,
  },
  stepperBtnText: {
    fontFamily: FontFamily.extraBold,
    fontSize: 18,
    color: Colors.textPrimary,
    includeFontPadding: false,
  },
  stepperValue: {
    fontFamily: FontFamily.extraBold,
    fontSize: Typography.fontSizeLG,
    color: Colors.textPrimary,
    minWidth: 26,
    textAlign: 'center',
    includeFontPadding: false,
  },
  breakdownCard: {
    backgroundColor: Colors.background,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.md,
  },
  breakdownHeader: {
    fontFamily: FontFamily.extraBold,
    fontSize: Typography.fontSizeSM,
    color: Colors.textPrimary,
    marginBottom: 8,
    includeFontPadding: false,
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  breakdownLabel: {
    fontFamily: FontFamily.regular,
    fontSize: 12,
    color: Colors.textSecondary,
    flex: 1,
    includeFontPadding: false,
  },
  breakdownVal: {
    fontFamily: FontFamily.bold,
    fontSize: 12,
    color: Colors.textPrimary,
    includeFontPadding: false,
  },
  breakdownDivider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: 6,
  },
  breakdownTotalLabel: {
    fontFamily: FontFamily.bold,
    fontSize: Typography.fontSizeSM,
    color: Colors.textPrimary,
    includeFontPadding: false,
  },
  breakdownTotalVal: {
    fontFamily: FontFamily.extraBold,
    fontSize: Typography.fontSizeMD,
    color: Colors.primary,
    includeFontPadding: false,
  },
  agreeRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    minHeight: 44,
    paddingVertical: 4,
    marginBottom: Spacing.md,
  },
  checkboxBox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: Colors.borderControl,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  checkboxBoxChecked: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  agreeText: {
    flex: 1,
    fontFamily: FontFamily.regular,
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 18,
    includeFontPadding: false,
  },
  errorAlert: {
    backgroundColor: Colors.dangerSoft,
    borderWidth: 1,
    borderColor: Colors.dangerBorder,
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  errorAlertText: {
    fontFamily: FontFamily.bold,
    fontSize: 12,
    color: Colors.danger,
    includeFontPadding: false,
  },

  // Receipt & E-Ticket Styles
  receiptSuccessBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: Spacing.md,
    borderRadius: Radius.lg,
    backgroundColor: Colors.successSoft,
    borderWidth: 1,
    borderColor: Colors.primaryMid,
    marginBottom: Spacing.md,
  },
  receiptCheckCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.success,
    alignItems: 'center',
    justifyContent: 'center',
  },
  receiptSuccessTitle: {
    fontFamily: FontFamily.extraBold,
    fontSize: Typography.fontSizeMD,
    color: Colors.primaryDark,
    includeFontPadding: false,
  },
  receiptSuccessSub: {
    fontFamily: FontFamily.regular,
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
    includeFontPadding: false,
  },
  multiTicketRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: Spacing.md,
  },
  multiTicketChip: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.borderControl,
    backgroundColor: Colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  multiTicketChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  multiTicketChipText: {
    fontFamily: FontFamily.bold,
    fontSize: 12,
    color: Colors.textPrimary,
    includeFontPadding: false,
  },
  multiTicketChipTextActive: {
    color: Colors.white,
  },
  eTicketContainer: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: Colors.primaryMid,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  eTicketHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
    borderStyle: 'dashed',
  },
  eTicketTitle: {
    fontFamily: FontFamily.extraBold,
    fontSize: Typography.fontSizeLG,
    color: Colors.textPrimary,
    marginTop: 2,
    includeFontPadding: false,
  },
  eTicketValue: {
    fontFamily: FontFamily.bold,
    fontSize: Typography.fontSizeMD,
    color: Colors.primary,
    marginTop: 2,
    includeFontPadding: false,
  },
  eTicketCodePanel: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: Colors.primarySoft,
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginTop: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.primaryMid,
  },
  eTicketBigCode: {
    fontFamily: FontFamily.extraBold,
    fontSize: Typography.fontSizeXL,
    color: Colors.primaryDark,
    marginTop: 2,
    includeFontPadding: false,
  },
  copyPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: Radius.md,
    backgroundColor: Colors.primary,
  },
  copyPrimaryText: {
    fontFamily: FontFamily.bold,
    fontSize: 12,
    color: Colors.white,
    includeFontPadding: false,
  },
  barcodeCard: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.white,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    paddingVertical: 12,
    paddingHorizontal: 10,
    marginTop: Spacing.md,
  },
  barcodeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  barcodeCodeText: {
    fontFamily: FontFamily.extraBold,
    fontSize: 12,
    color: Colors.textPrimary,
    letterSpacing: 1.2,
    includeFontPadding: false,
  },
  barcodeSerialText: {
    fontFamily: FontFamily.regular,
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
    includeFontPadding: false,
  },
  eTicketMetaList: {
    marginTop: Spacing.md,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },

  // Modal Sticky Footer
  sheetFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  footerPtsCaption: {
    fontFamily: FontFamily.regular,
    fontSize: 11,
    color: Colors.textMuted,
    includeFontPadding: false,
  },
  footerPtsValue: {
    fontFamily: FontFamily.extraBold,
    fontSize: Typography.fontSizeXL,
    color: Colors.accent,
    includeFontPadding: false,
  },
  footerBalanceSub: {
    fontFamily: FontFamily.regular,
    fontSize: 11,
    color: Colors.textSecondary,
    includeFontPadding: false,
  },
  footerBackBtn: {
    minHeight: 48,
    paddingHorizontal: 16,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.borderControl,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerBackText: {
    fontFamily: FontFamily.bold,
    fontSize: Typography.fontSizeSM,
    color: Colors.primary,
    includeFontPadding: false,
  },
  footerPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 18,
    borderRadius: Radius.md,
    backgroundColor: Colors.primary,
  },
  footerPrimaryText: {
    fontFamily: FontFamily.extraBold,
    fontSize: Typography.fontSizeSM,
    color: Colors.white,
    includeFontPadding: false,
  },
});
