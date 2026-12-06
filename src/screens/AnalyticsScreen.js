import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import {
  Animated,
  Dimensions,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { AIInsightBanner, LiveBadge, SectionHeader } from '../components/UIComponents';
import { useWasteWise } from '../context/WasteWiseContext';
import { Colors, Radius, Shadow, Spacing, Typography } from '../theme/colors';

const { width } = Dimensions.get('window');
const CHART_H = 100;
const PERIOD_TABS = ['7 Hari', '30 Hari', '3 Bulan', '1 Tahun'];

const AnimatedBar = ({ item, maxKg, delay }) => {
  const [anim] = useState(() => new Animated.Value(0));
  const [showTooltip, setShowTooltip] = useState(false);

  useEffect(() => {
    anim.setValue(0);
    Animated.timing(anim, {
      toValue: 1,
      duration: 550,
      delay,
      useNativeDriver: false,
    }).start();
  }, [item.kg, maxKg, delay, anim]);

  const targetH = maxKg > 0 ? Math.max(item.kg > 0 ? 6 : 0, (item.kg / maxKg) * CHART_H) : 0;
  const barH = anim.interpolate({ inputRange: [0, 1], outputRange: [0, targetH] });

  return (
    <View style={barStyles.wrap}>
      {showTooltip ? (
        <View style={barStyles.tooltip}>
          <Text style={barStyles.tooltipText}>{item.kg} kg</Text>
        </View>
      ) : null}
      <TouchableOpacity onPress={() => setShowTooltip(!showTooltip)} activeOpacity={0.8} style={barStyles.barTouch}>
        <Animated.View style={[barStyles.bar, { height: barH, backgroundColor: item.color }]} />
      </TouchableOpacity>
      <Text style={barStyles.label}>{item.label}</Text>
    </View>
  );
};

const barStyles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: CHART_H + 24 },
  barTouch: { width: '75%', height: CHART_H, justifyContent: 'flex-end', alignItems: 'center' },
  bar: { width: '100%', borderRadius: 4 },
  label: { fontSize: 10, color: Colors.textMuted, marginTop: 4 },
  tooltip: {
    position: 'absolute',
    top: -24,
    backgroundColor: Colors.textPrimary,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.sm,
    zIndex: 10,
  },
  tooltipText: { fontSize: 9, color: Colors.white, fontWeight: Typography.weightBold },
});

const CompositionBar = ({ item }) => {
  const [anim] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(anim, { toValue: item.pct / 100, duration: 700, useNativeDriver: false }).start();
  }, [item.pct, anim]);

  const w = anim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });
  return (
    <View style={compStyles.row}>
      <View style={[compStyles.dot, { backgroundColor: item.color }]} />
      <Text style={compStyles.label}>{item.label}</Text>
      <View style={compStyles.track}>
        <Animated.View style={[compStyles.fill, { width: w, backgroundColor: item.color }]} />
      </View>
      <Text style={[compStyles.pct, { color: item.color }]}>{item.pct}%</Text>
    </View>
  );
};

const compStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  label: { fontSize: Typography.fontSizeXS, color: Colors.textSecondary, width: 52 },
  track: { flex: 1, height: 8, backgroundColor: Colors.border, borderRadius: 4, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 4 },
  pct: { fontSize: Typography.fontSizeXS, fontWeight: Typography.weightBold, width: 34, textAlign: 'right' },
});

const ImpactCard = ({ item }) => (
  <View style={styles.impactCard}>
    <Text style={[styles.impactVal, { color: item.color }]}>{item.value}</Text>
    <Text style={styles.impactLabel}>{item.label}</Text>
  </View>
);

export default function AnalyticsScreen() {
  const { analytics, analyticsPeriod, setAnalyticsPeriod, syncing, realtimeConnected, refreshAll } = useWasteWise();

  const chart = analytics?.chart || [];
  const maxKg = Math.max(0.5, ...chart.map((d) => d.kg));
  const totalKg = analytics?.total_kg ?? 0;
  const composition = analytics?.composition || [];
  const hasComposition = composition.some((c) => c.pct > 0);
  const impactStats = analytics?.impact_stats || [];
  const comparison = analytics?.comparison || [];
  const sdgs = analytics?.sdgs || [];

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />

      <LinearGradient colors={['#F8FAF8', '#EAF3DE']} style={styles.header}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View>
            <Text style={styles.headerTitle}>Analitik</Text>
            <Text style={styles.headerSub}>Statistik real-time dari database MySQL</Text>
          </View>
          <LiveBadge label={realtimeConnected ? 'Live' : 'Sync'} online={realtimeConnected} />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: Spacing.md }}>
          <View style={styles.periodRow}>
            {PERIOD_TABS.map((p) => (
              <TouchableOpacity
                key={p}
                style={[styles.periodTab, analyticsPeriod === p && styles.periodTabActive]}
                onPress={() => setAnalyticsPeriod(p)}
              >
                <Text style={[styles.periodText, analyticsPeriod === p && styles.periodTextActive]}>
                  {p}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      </LinearGradient>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={syncing} onRefresh={() => refreshAll()} colors={[Colors.primary]} />
        }
      >
        <View style={styles.card}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: Spacing.lg }}>
            <View>
              <Text style={styles.cardTitle}>Pemilahan Sampah</Text>
              <Text style={styles.cardSub}>{analyticsPeriod} terakhir</Text>
            </View>
            <View style={styles.totalBadge}>
              <Text style={styles.totalVal}>{totalKg} kg</Text>
              <Text style={styles.totalLabel}>Total</Text>
            </View>
          </View>

          <View style={styles.chartArea}>
            <View style={styles.yAxis}>
              {[1.0, 0.75, 0.5, 0.25].map((v) => (
                <Text key={v} style={styles.yLabel}>{(maxKg * v).toFixed(1)}</Text>
              ))}
            </View>
            <View style={styles.barsArea}>
              {chart.map((item, i) => (
                <AnimatedBar key={`${analyticsPeriod}-${i}`} item={item} maxKg={maxKg} delay={i * 60} />
              ))}
            </View>
          </View>
          <Text style={styles.chartHint}>💡 Ketuk bar untuk melihat jumlah kg per periode</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Komposisi Sampah</Text>
          <Text style={styles.cardSub}>Proporsi berdasarkan scan periode {analyticsPeriod}</Text>

          <View style={styles.stackedBar}>
            {hasComposition ? (
              composition
                .filter((c) => c.pct > 0)
                .map((item, i, arr) => (
                  <View
                    key={item.label}
                    style={{
                      flex: item.pct,
                      backgroundColor: item.color,
                      borderTopLeftRadius: i === 0 ? Radius.sm : 0,
                      borderBottomLeftRadius: i === 0 ? Radius.sm : 0,
                      borderTopRightRadius: i === arr.length - 1 ? Radius.sm : 0,
                      borderBottomRightRadius: i === arr.length - 1 ? Radius.sm : 0,
                    }}
                  />
                ))
            ) : (
              <View style={{ flex: 1, backgroundColor: Colors.border }} />
            )}
          </View>

          <View style={{ marginTop: Spacing.md }}>
            {composition.map((item) => (
              <CompositionBar key={item.label} item={item} />
            ))}
          </View>
        </View>

        <SectionHeader title="Dampak Lingkungan Kumulatif" />
        <View style={styles.impactGrid}>
          {impactStats.map((item, i) => (
            <ImpactCard key={i} item={item} />
          ))}
        </View>

        <AIInsightBanner
          title={analytics?.insight?.title || 'Proyeksi Capaian'}
          message={analytics?.insight?.message || 'Catat sampah lewat tab Scan untuk melihat proyeksi.'}
          icon="📈"
          color={Colors.teal}
        />

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Perbandingan Komunitas</Text>
          <Text style={styles.cardSub}>Capaian kamu vs rata-rata warga di database</Text>
          {comparison.map((row, i) => {
            const maxVal = Math.max(1, row.you, row.avg);
            const youPct = Math.round((row.you / maxVal) * 100);
            const avgPct = Math.round((row.avg / maxVal) * 100);
            return (
              <View key={i} style={styles.compRow}>
                <Text style={styles.compLabel}>{row.label}</Text>
                <View style={styles.compBars}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.compVal}>{row.you} {row.unit}</Text>
                    <View style={styles.compTrack}>
                      <View style={[styles.compFill, { width: `${youPct}%`, backgroundColor: Colors.primary }]} />
                    </View>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.compVal, { color: Colors.textMuted }]}>{row.avg} {row.unit}</Text>
                    <View style={styles.compTrack}>
                      <View style={[styles.compFill, { width: `${avgPct}%`, backgroundColor: Colors.border }]} />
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
              <View style={[styles.compLegendDot, { backgroundColor: Colors.border }]} />
              <Text style={styles.compLegendText}>Rata-rata warga</Text>
            </View>
          </View>
        </View>

        <View style={[styles.card, { marginBottom: 0 }]}>
          <Text style={styles.cardTitle}>Kontribusi SDGs</Text>
          <Text style={styles.cardSub}>Dihitung dinamis dari aktivitas pemilahanmu</Text>
          {sdgs.map((sdg, i) => (
            <View key={i} style={styles.sdgRow}>
              <View style={[styles.sdgNum, { backgroundColor: sdg.color }]}>
                <Text style={styles.sdgNumText}>{sdg.num}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                  <Text style={styles.sdgTitle}>{sdg.title}</Text>
                  <Text style={[styles.sdgPct, { color: sdg.color }]}>{sdg.pct}%</Text>
                </View>
                <View style={styles.sdgTrack}>
                  <View style={[styles.sdgFill, { width: `${sdg.pct}%`, backgroundColor: sdg.color }]} />
                </View>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { paddingTop: 52, paddingHorizontal: Spacing.lg, paddingBottom: Spacing.md },
  headerTitle: { fontSize: Typography.fontSizeXL, fontWeight: Typography.weightBold, color: Colors.textPrimary },
  headerSub: { fontSize: Typography.fontSizeSM, color: Colors.textMuted, marginTop: 2 },
  periodRow: { flexDirection: 'row', gap: Spacing.sm, paddingBottom: Spacing.xs },
  periodTab: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: Radius.full,
    backgroundColor: Colors.white,
    borderWidth: 0.5,
    borderColor: Colors.border,
  },
  periodTabActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  periodText: { fontSize: Typography.fontSizeSM, color: Colors.textMuted },
  periodTextActive: { color: Colors.white, fontWeight: Typography.weightSemiBold },

  content: { padding: Spacing.lg, paddingBottom: 100, gap: Spacing.md },
  card: {
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    borderWidth: 0.5,
    borderColor: Colors.border,
    ...Shadow.sm,
  },
  cardTitle: { fontSize: Typography.fontSizeMD, fontWeight: Typography.weightSemiBold, color: Colors.textPrimary },
  cardSub: { fontSize: Typography.fontSizeXS, color: Colors.textMuted, marginTop: 2 },
  totalBadge: {
    backgroundColor: Colors.primarySoft,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 6,
    alignItems: 'center',
  },
  totalVal: { fontSize: Typography.fontSizeLG, fontWeight: Typography.weightBlack, color: Colors.primary },
  totalLabel: { fontSize: 9, color: Colors.primary },

  chartArea: { flexDirection: 'row', alignItems: 'flex-end', height: CHART_H + 24, marginTop: Spacing.md },
  yAxis: { justifyContent: 'space-between', height: CHART_H, paddingRight: 6 },
  yLabel: { fontSize: 9, color: Colors.textMuted },
  barsArea: { flex: 1, flexDirection: 'row', alignItems: 'flex-end', height: CHART_H + 24 },
  chartHint: { fontSize: Typography.fontSizeXS, color: Colors.textMuted, textAlign: 'center', marginTop: Spacing.sm },

  stackedBar: {
    flexDirection: 'row',
    height: 12,
    borderRadius: Radius.sm,
    overflow: 'hidden',
    marginTop: Spacing.md,
    marginBottom: Spacing.xs,
  },

  impactGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  impactCard: {
    width: (width - Spacing.lg * 2 - Spacing.sm * 2) / 3,
    backgroundColor: Colors.white,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    alignItems: 'center',
    borderWidth: 0.5,
    borderColor: Colors.border,
    ...Shadow.sm,
  },
  impactVal: { fontSize: Typography.fontSizeMD, fontWeight: Typography.weightBlack },
  impactLabel: { fontSize: 10, color: Colors.textMuted, textAlign: 'center', marginTop: 3 },

  compRow: { marginBottom: Spacing.md },
  compLabel: { fontSize: Typography.fontSizeXS, color: Colors.textMuted, marginBottom: 4 },
  compBars: { flexDirection: 'row', gap: Spacing.md },
  compVal: { fontSize: Typography.fontSizeXS, fontWeight: Typography.weightSemiBold, color: Colors.primary, marginBottom: 3 },
  compTrack: { height: 6, backgroundColor: Colors.border, borderRadius: 3, overflow: 'hidden' },
  compFill: { height: '100%', borderRadius: 3 },
  compLegend: {
    flexDirection: 'row',
    gap: Spacing.lg,
    marginTop: Spacing.sm,
    paddingTop: Spacing.sm,
    borderTopWidth: 0.5,
    borderTopColor: Colors.border,
  },
  compLegendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  compLegendDot: { width: 8, height: 8, borderRadius: 4 },
  compLegendText: { fontSize: Typography.fontSizeXS, color: Colors.textMuted },

  sdgRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginBottom: Spacing.md },
  sdgNum: { width: 32, height: 32, borderRadius: Radius.sm, alignItems: 'center', justifyContent: 'center' },
  sdgNumText: { fontSize: Typography.fontSizeSM, fontWeight: Typography.weightBlack, color: Colors.white },
  sdgTitle: { fontSize: Typography.fontSizeXS, fontWeight: Typography.weightMedium, color: Colors.textPrimary },
  sdgPct: { fontSize: Typography.fontSizeXS, fontWeight: Typography.weightBold },
  sdgTrack: { height: 6, backgroundColor: Colors.border, borderRadius: 3, overflow: 'hidden' },
  sdgFill: { height: '100%', borderRadius: 3 },
});
