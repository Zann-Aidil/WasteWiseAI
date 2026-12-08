import { useState } from 'react';
import {
  Platform,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  DataStateView,
  InsightBanner,
  LiveBadge,
  SectionHeader,
} from '../components/UIComponents';
import { useWasteWise } from '../context/WasteWiseContext';
import { Colors, FontFamily, Radius, Spacing, Typography } from '../theme/colors';

const CHART_H = 110;
const PERIOD_TABS = ['7 Hari', '30 Hari', '3 Bulan', '1 Tahun'];
const webPointer = Platform.OS === 'web' ? { cursor: 'pointer' } : null;

const BarColumn = ({ item, maxKg }) => {
  const [showTooltip, setShowTooltip] = useState(false);
  const barHeight = maxKg > 0 ? Math.max(item.kg > 0 ? 6 : 0, (item.kg / maxKg) * CHART_H) : 0;

  return (
    <View style={barStyles.wrap}>
      {showTooltip ? (
        <View style={barStyles.tooltip}>
          <Text style={[barStyles.tooltipText, barStyles.tabular]}>{item.kg} kg</Text>
        </View>
      ) : null}
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={`${item.label}: ${item.kg} kilogram`}
        onPress={() => setShowTooltip((s) => !s)}
        activeOpacity={0.8}
        style={[barStyles.barTouch, webPointer]}
      >
        <View style={[barStyles.bar, { height: barHeight, backgroundColor: item.color }]} />
      </TouchableOpacity>
      <Text style={barStyles.label}>{item.label}</Text>
    </View>
  );
};

const barStyles = StyleSheet.create({
  tabular: { fontVariant: ['tabular-nums'] },
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: CHART_H + 28 },
  barTouch: { width: '74%', height: CHART_H, justifyContent: 'flex-end', alignItems: 'center', minWidth: 24 },
  bar: { width: '100%', borderRadius: 4 },
  label: { fontFamily: FontFamily.semiBold, fontSize: 11, color: Colors.textSecondary, marginTop: 6, includeFontPadding: false },
  tooltip: {
    position: 'absolute',
    top: -24,
    backgroundColor: Colors.textPrimary,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: Radius.sm,
    zIndex: 10,
  },
  tooltipText: { fontFamily: FontFamily.bold, fontSize: 10, color: Colors.white, includeFontPadding: false },
});

const CompositionBar = ({ item }) => (
  <View style={compStyles.row}>
    <View style={[compStyles.dot, { backgroundColor: item.color }]} />
    <Text style={compStyles.label}>{item.label}</Text>
    <View style={compStyles.track}>
      <View style={[compStyles.fill, { width: `${Math.max(0, Math.min(100, item.pct))}%`, backgroundColor: item.color }]} />
    </View>
    <Text style={[compStyles.pct, compStyles.tabular, { color: item.color }]}>{item.pct}%</Text>
  </View>
);

const compStyles = StyleSheet.create({
  tabular: { fontVariant: ['tabular-nums'] },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  dot: { width: 10, height: 10, borderRadius: 3 },
  label: { fontFamily: FontFamily.semiBold, fontSize: Typography.fontSizeXS, color: Colors.textPrimary, width: 64, includeFontPadding: false },
  track: { flex: 1, height: 8, backgroundColor: Colors.surfaceAlt, borderRadius: 4, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 4 },
  pct: { fontFamily: FontFamily.bold, fontSize: Typography.fontSizeXS, width: 42, textAlign: 'right', includeFontPadding: false },
});

export default function AnalyticsScreen() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const {
    analytics,
    analyticsPeriod,
    setAnalyticsPeriod,
    syncing,
    syncError,
    realtimeConnected,
    refreshAll,
  } = useWasteWise();

  const chart = analytics?.chart || [];
  const maxKg = Math.max(0.5, ...chart.map((d) => d.kg));
  const totalKg = analytics?.total_kg ?? 0;
  const cumulative = analytics?.cumulative || {
    total_kg: totalKg,
    scan_count: analytics?.scan_count ?? 0,
    co2_saved: 0,
  };
  const composition = analytics?.composition || [];
  const hasComposition = composition.some((c) => c.pct > 0);
  const impactStats = analytics?.impact_stats || [];
  const comparison = analytics?.comparison || [];

  const impactWidth = width < 330 ? '100%' : width < 520 ? '48.5%' : '31.8%';

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />

      <View style={[styles.headerWrap, { paddingTop: Math.max(20, insets.top + 12) }]}>
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text accessibilityRole="header" style={styles.headerTitle}>Analitik</Text>
            <Text style={styles.headerSub}>Rekap setoran dan dampak pemilahan sampah</Text>
          </View>
          <LiveBadge label={realtimeConnected ? 'Terhubung' : 'Sinkron'} online={realtimeConnected} />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.periodScroll}>
          <View style={styles.periodRow}>
            {PERIOD_TABS.map((p) => {
              const active = analyticsPeriod === p;
              return (
                <TouchableOpacity
                  key={p}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  style={[styles.periodTab, active && styles.periodTabActive, webPointer]}
                  onPress={() => setAnalyticsPeriod(p)}
                >
                  <Text style={[styles.periodText, active && styles.periodTextActive]}>{p}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(96, insets.bottom + 84) },
        ]}
        refreshControl={
          <RefreshControl refreshing={syncing} onRefresh={() => refreshAll()} colors={[Colors.primary]} />
        }
      >
        <View style={styles.innerWrap}>
          {syncError && !analytics ? (
            <DataStateView
              kind="error"
              title="Gagal memuat data analitik"
              message={syncError}
              actionLabel="Coba Lagi"
              onAction={() => refreshAll()}
            />
          ) : null}

          {!analytics && syncing ? (
            <DataStateView
              kind="loading"
              title="Menghitung statistik setoran"
              message={`Mengumpulkan data untuk periode ${analyticsPeriod}...`}
            />
          ) : null}

          {analytics ? (
            <>
              <View style={styles.card}>
                <View style={styles.cardHeadRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>
                      Pemilahan Sampah ({analyticsPeriod})
                    </Text>
                    <Text style={styles.cardSub}>Ketuk batang grafik untuk melihat berat tiap rentang</Text>
                  </View>
                  <View style={styles.totalBadge}>
                    <Text style={[styles.totalVal, styles.tabular]}>{totalKg} kg</Text>
                    <Text style={styles.totalLabel}>Total</Text>
                  </View>
                </View>

                <View style={styles.chartArea}>
                  <View style={styles.yAxis}>
                    {[1.0, 0.75, 0.5, 0.25].map((v) => (
                      <Text key={v} style={[styles.yLabel, styles.tabular]}>{(maxKg * v).toFixed(1)}</Text>
                    ))}
                  </View>
                  <View style={styles.barsArea}>
                    {chart.map((item, i) => (
                      <BarColumn
                        key={`${analyticsPeriod}-${i}`}
                        item={item}
                        maxKg={maxKg}
                      />
                    ))}
                  </View>
                </View>
              </View>

              <View style={styles.card}>
                <Text style={styles.cardTitle}>Komposisi Sampah</Text>
                <Text style={styles.cardSub}>Proporsi berat dari seluruh scan pada periode {analyticsPeriod}</Text>

                <View style={styles.stackedBar}>
                  {hasComposition ? (
                    composition
                      .filter((c) => c.pct > 0)
                      .map((item) => (
                        <View
                          key={item.label}
                          style={{ flex: item.pct, backgroundColor: item.color }}
                        />
                      ))
                  ) : (
                    <View style={{ flex: 1, backgroundColor: Colors.surfaceAlt }} />
                  )}
                </View>

                <View style={{ marginTop: Spacing.md }}>
                  {composition.map((item) => (
                    <CompositionBar key={item.label} item={item} />
                  ))}
                </View>

                <View style={styles.catSummaryTable}>
                  {composition.map((item, idx) => (
                    <View
                      key={item.label}
                      style={[
                        styles.catSummaryRow,
                        idx < composition.length - 1 && styles.catSummaryBorder,
                      ]}
                    >
                      <Text style={styles.catSummaryName}>{item.label}</Text>
                      <Text style={[styles.catSummaryMeta, styles.tabular]}>{item.count} scan</Text>
                      <Text style={[styles.catSummaryVal, styles.tabular]}>{item.kg} kg</Text>
                      <Text style={[styles.catSummaryPts, styles.tabular]}>{item.points} pts</Text>
                    </View>
                  ))}
                </View>
              </View>

              <SectionHeader title="Dampak Lingkungan Kumulatif" />
              <View style={styles.impactGrid}>
                {impactStats.map((item, i) => (
                  <View key={i} style={[styles.impactCard, { width: impactWidth }]}>
                    <Text style={[styles.impactVal, styles.tabular, { color: item.color }]}>{item.value}</Text>
                    <Text style={styles.impactLabel}>{item.label}</Text>
                  </View>
                ))}
              </View>

              <InsightBanner
                title={analytics.insight?.title || `Ringkasan Periode ${analyticsPeriod}`}
                message={analytics.insight?.message || 'Catat setoran di tab Scan untuk melihat ringkasan.'}
                tone="primary"
              />

              <View style={styles.card}>
                <Text style={styles.cardTitle}>Bagaimana capaian kamu dibanding rata-rata warga?</Text>
                <Text style={styles.cardSub}>Dihitung langsung dari rata-rata seluruh pengguna terdaftar</Text>
                {comparison.map((row, i) => {
                  const maxVal = Math.max(1, row.you, row.avg);
                  const youPct = Math.round((row.you / maxVal) * 100);
                  const avgPct = Math.round((row.avg / maxVal) * 100);
                  return (
                    <View key={i} style={styles.compRow}>
                      <Text style={styles.compLabel}>{row.label}</Text>
                      <View style={styles.compBars}>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.compVal, styles.tabular]}>{row.you} {row.unit}</Text>
                          <View style={styles.compTrack}>
                            <View style={[styles.compFill, { width: `${youPct}%`, backgroundColor: Colors.primary }]} />
                          </View>
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.compVal, styles.tabular, { color: Colors.textMuted }]}>
                            {row.avg} {row.unit}
                          </Text>
                          <View style={styles.compTrack}>
                            <View style={[styles.compFill, { width: `${avgPct}%`, backgroundColor: Colors.borderControl }]} />
                          </View>
                        </View>
                      </View>
                    </View>
                  );
                })}
                <View style={styles.compLegend}>
                  <View style={styles.compLegendItem}>
                    <View style={[styles.compLegendDot, { backgroundColor: Colors.primary }]} />
                    <Text style={styles.compLegendText}>Kamu</Text>
                  </View>
                  <View style={styles.compLegendItem}>
                    <View style={[styles.compLegendDot, { backgroundColor: Colors.borderControl }]} />
                    <Text style={styles.compLegendText}>Rata-rata warga</Text>
                  </View>
                </View>
              </View>

              <View style={styles.card}>
                <Text style={styles.cardTitle}>Kontribusi SDGs</Text>
                <Text style={styles.cardSub}>
                  Capaian nyata dari catatan scan Anda terhadap tujuan pembangunan berkelanjutan
                </Text>
                {[
                  {
                    code: '11',
                    title: 'Kota & Pemukiman Berkelanjutan',
                    metric: `${cumulative.scan_count} setoran tercatat di komunitas`,
                    color: Colors.info,
                    bg: Colors.infoSoft,
                  },
                  {
                    code: '12',
                    title: 'Konsumsi & Produksi Bertanggung Jawab',
                    metric: `${cumulative.total_kg} kg sampah berhasil dipilah`,
                    color: Colors.accent,
                    bg: Colors.accentSoft,
                  },
                  {
                    code: '13',
                    title: 'Penanganan Perubahan Iklim',
                    metric: `${cumulative.co2_saved} kg estimasi CO₂ dicegah`,
                    color: Colors.success,
                    bg: Colors.successSoft,
                  },
                ].map((sdg, idx) => (
                  <View
                    key={sdg.code}
                    style={[styles.sdgRow, idx < 2 && styles.sdgRowBorder]}
                  >
                    <View style={[styles.sdgBadge, { backgroundColor: sdg.bg }]}>
                      <Text style={[styles.sdgCode, styles.tabular, { color: sdg.color }]}>
                        SDG {sdg.code}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.sdgTitle}>{sdg.title}</Text>
                      <Text style={[styles.sdgMetric, styles.tabular, { color: sdg.color }]}>
                        {sdg.metric}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            </>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  tabular: { fontVariant: ['tabular-nums'] },
  headerWrap: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.sm,
    backgroundColor: Colors.background,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    alignItems: 'center',
  },
  header: {
    width: '100%',
    maxWidth: 720,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  headerTitle: { fontFamily: FontFamily.extraBold, fontSize: Typography.fontSize2XL, color: Colors.textPrimary, includeFontPadding: false },
  headerSub: { fontFamily: FontFamily.regular, fontSize: Typography.fontSizeSM, color: Colors.textMuted, marginTop: 2, includeFontPadding: false },
  periodScroll: { width: '100%', maxWidth: 720, marginTop: Spacing.md },
  periodRow: { flexDirection: 'row', gap: 8, paddingBottom: Spacing.xs },
  periodTab: {
    paddingHorizontal: 14,
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderControl,
  },
  periodTabActive: { backgroundColor: Colors.primaryDark, borderColor: Colors.primaryDark },
  periodText: { fontFamily: FontFamily.semiBold, fontSize: Typography.fontSizeSM, color: Colors.textPrimary, includeFontPadding: false },
  periodTextActive: { fontFamily: FontFamily.bold, color: Colors.white },

  content: { padding: Spacing.lg, alignItems: 'center' },
  innerWrap: { width: '100%', maxWidth: 720, gap: Spacing.md },

  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cardHeadRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: Spacing.md,
  },
  cardTitle: { fontFamily: FontFamily.bold, fontSize: Typography.fontSizeMD, color: Colors.textPrimary, includeFontPadding: false },
  cardSub: { fontFamily: FontFamily.regular, fontSize: Typography.fontSizeXS, color: Colors.textMuted, marginTop: 3, includeFontPadding: false },
  totalBadge: {
    backgroundColor: Colors.primarySoft,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 6,
    alignItems: 'center',
    flexShrink: 0,
    borderWidth: 1,
    borderColor: Colors.primaryMid,
  },
  totalVal: { fontFamily: FontFamily.extraBold, fontSize: Typography.fontSizeLG, color: Colors.primary, includeFontPadding: false },
  totalLabel: { fontFamily: FontFamily.bold, fontSize: 10, color: Colors.primary, includeFontPadding: false },

  chartArea: { flexDirection: 'row', alignItems: 'flex-end', height: CHART_H + 28, marginTop: Spacing.md },
  yAxis: { justifyContent: 'space-between', height: CHART_H, paddingRight: 8 },
  yLabel: { fontSize: 10, color: Colors.textMuted, fontWeight: '600' },
  barsArea: { flex: 1, flexDirection: 'row', alignItems: 'flex-end', height: CHART_H + 28 },

  stackedBar: {
    flexDirection: 'row',
    height: 12,
    borderRadius: Radius.sm,
    overflow: 'hidden',
    marginTop: Spacing.md,
    marginBottom: Spacing.xs,
  },

  catSummaryTable: {
    marginTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    paddingTop: Spacing.sm,
  },
  catSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    gap: 8,
  },
  catSummaryBorder: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  catSummaryName: { flex: 1, fontFamily: FontFamily.bold, fontSize: 13, color: Colors.textPrimary, includeFontPadding: false },
  catSummaryMeta: { fontFamily: FontFamily.regular, fontSize: 12, color: Colors.textMuted, width: 62, textAlign: 'right', includeFontPadding: false },
  catSummaryVal: { fontFamily: FontFamily.bold, fontSize: 12, color: Colors.textPrimary, width: 58, textAlign: 'right', includeFontPadding: false },
  catSummaryPts: { fontFamily: FontFamily.bold, fontSize: 12, color: Colors.accent, width: 68, textAlign: 'right', includeFontPadding: false },

  impactGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  impactCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    padding: Spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  impactVal: { fontFamily: FontFamily.extraBold, fontSize: Typography.fontSizeMD, includeFontPadding: false },
  impactLabel: { fontFamily: FontFamily.medium, fontSize: 11, color: Colors.textMuted, textAlign: 'center', marginTop: 3, includeFontPadding: false },

  compRow: { marginTop: Spacing.md },
  compLabel: { fontFamily: FontFamily.bold, fontSize: Typography.fontSizeXS, color: Colors.textPrimary, marginBottom: 4, includeFontPadding: false },
  compBars: { flexDirection: 'row', gap: Spacing.md },
  compVal: { fontFamily: FontFamily.bold, fontSize: Typography.fontSizeXS, color: Colors.primary, marginBottom: 4, includeFontPadding: false },
  compTrack: { height: 7, backgroundColor: Colors.surfaceAlt, borderRadius: 4, overflow: 'hidden' },
  compFill: { height: '100%', borderRadius: 4 },
  compLegend: {
    flexDirection: 'row',
    gap: Spacing.lg,
    marginTop: Spacing.md,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  compLegendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  compLegendDot: { width: 10, height: 10, borderRadius: 3 },
  compLegendText: { fontFamily: FontFamily.semiBold, fontSize: Typography.fontSizeXS, color: Colors.textSecondary, includeFontPadding: false },

  sdgRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  sdgRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  sdgBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.sm,
    minWidth: 68,
    alignItems: 'center',
  },
  sdgCode: { fontFamily: FontFamily.extraBold, fontSize: 12, includeFontPadding: false },
  sdgTitle: { fontFamily: FontFamily.bold, fontSize: 13, color: Colors.textPrimary, includeFontPadding: false },
  sdgMetric: { fontFamily: FontFamily.semiBold, fontSize: 12, marginTop: 2, includeFontPadding: false },
});
