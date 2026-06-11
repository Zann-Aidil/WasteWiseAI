import React, { useRef, useEffect, useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, Animated,
  Dimensions, TouchableOpacity, StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, Typography, Spacing, Radius, Shadow } from '../theme/colors';
import { AIInsightBanner, SectionHeader } from '../components/UIComponents';
import { weeklyChart, wasteComposition, impactStats } from '../data/mockData';

const { width } = Dimensions.get('window');
const CHART_H = 100;

const AnimatedBar = ({ item, maxKg, delay }) => {
  const anim = useRef(new Animated.Value(0)).current;
  const [showTooltip, setShowTooltip] = useState(false);
  useEffect(() => {
    Animated.timing(anim, {
      toValue: 1, duration: 700, delay, useNativeDriver: false,
    }).start();
  }, []);
  const barH = anim.interpolate({ inputRange: [0, 1], outputRange: [0, (item.kg / maxKg) * CHART_H] });
  return (
    <View style={barStyles.wrap}>
      {showTooltip && (
        <View style={barStyles.tooltip}>
          <Text style={barStyles.tooltipText}>{item.kg} kg</Text>
        </View>
      )}
      <TouchableOpacity onPress={() => setShowTooltip(!showTooltip)} activeOpacity={0.8} style={barStyles.barTouch}>
        <Animated.View style={[barStyles.bar, { height: barH, backgroundColor: item.color }]} />
      </TouchableOpacity>
      <Text style={barStyles.label}>{item.day}</Text>
    </View>
  );
};
const barStyles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: CHART_H + 24, paddingBottom: 0 },
  barTouch: { width: '80%', height: CHART_H, justifyContent: 'flex-end', alignItems: 'center' },
  bar: { width: '100%', borderRadius: 4 },
  label: { fontSize: 10, color: Colors.textMuted, marginTop: 4 },
  tooltip: {
    position: 'absolute', top: -24, backgroundColor: Colors.textPrimary,
    paddingHorizontal: 6, paddingVertical: 2, borderRadius: Radius.sm, zIndex: 10,
  },
  tooltipText: { fontSize: 9, color: Colors.white, fontWeight: Typography.weightBold },
});

const CompositionBar = ({ item, total }) => {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(anim, { toValue: item.pct / 100, duration: 900, useNativeDriver: false }).start();
  }, []);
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
  label: { fontSize: Typography.fontSizeXS, color: Colors.textSecondary, width: 50 },
  track: { flex: 1, height: 8, backgroundColor: Colors.border, borderRadius: 4, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 4 },
  pct: { fontSize: Typography.fontSizeXS, fontWeight: Typography.weightBold, width: 32, textAlign: 'right' },
});

const ImpactCard = ({ item }) => (
  <View style={styles.impactCard}>
    <Text style={[styles.impactVal, { color: item.color }]}>{item.value}</Text>
    <Text style={styles.impactLabel}>{item.label}</Text>
  </View>
);

const PERIOD_TABS = ['7 Hari', '30 Hari', '3 Bulan', '1 Tahun'];

export default function AnalyticsScreen() {
  const [period, setPeriod] = useState('7 Hari');
  const maxKg = Math.max(...weeklyChart.map(d => d.kg));

  // Stacked donut approximation using color bars
  const totalPct = wasteComposition.reduce((a, b) => a + b.pct, 0);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />

      {/* Header */}
      <LinearGradient colors={['#F8FAF8', '#EAF3DE']} style={styles.header}>
        <Text style={styles.headerTitle}>Analitik</Text>
        <Text style={styles.headerSub}>Data pengelolaan sampah kamu</Text>

        {/* Period tabs */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: Spacing.md }}>
          <View style={styles.periodRow}>
            {PERIOD_TABS.map(p => (
              <TouchableOpacity
                key={p}
                style={[styles.periodTab, period === p && styles.periodTabActive]}
                onPress={() => setPeriod(p)}
              >
                <Text style={[styles.periodText, period === p && styles.periodTextActive]}>{p}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      </LinearGradient>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>

        {/* Chart */}
        <View style={styles.card}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: Spacing.lg }}>
            <View>
              <Text style={styles.cardTitle}>Pemilahan Sampah</Text>
              <Text style={styles.cardSub}>{period} terakhir</Text>
            </View>
            <View style={styles.totalBadge}>
              <Text style={styles.totalVal}>4,2 kg</Text>
              <Text style={styles.totalLabel}>Total</Text>
            </View>
          </View>

          {/* Bar chart */}
          <View style={styles.chartArea}>
            {/* Y-axis labels */}
            <View style={styles.yAxis}>
              {[1.0, 0.75, 0.5, 0.25].map(v => (
                <Text key={v} style={styles.yLabel}>{(maxKg * v).toFixed(1)}</Text>
              ))}
            </View>
            {/* Bars */}
            <View style={styles.barsArea}>
              {weeklyChart.map((item, i) => (
                <AnimatedBar key={i} item={item} maxKg={maxKg} delay={i * 80} />
              ))}
            </View>
          </View>
          <Text style={styles.chartHint}>💡 Ketuk bar untuk lihat detail</Text>
        </View>

        {/* Composition */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Komposisi Sampah</Text>
          <Text style={styles.cardSub}>Berdasarkan jenis yang disetor</Text>

          {/* Stacked color bar */}
          <View style={styles.stackedBar}>
            {wasteComposition.map((item, i) => (
              <View
                key={i}
                style={{
                  flex: item.pct,
                  backgroundColor: item.color,
                  borderRadius: i === 0 ? Radius.sm : i === wasteComposition.length - 1 ? Radius.sm : 0,
                }}
              />
            ))}
          </View>

          <View style={{ marginTop: Spacing.md }}>
            {wasteComposition.map((item, i) => (
              <CompositionBar key={i} item={item} total={totalPct} />
            ))}
          </View>
        </View>

        {/* Impact */}
        <SectionHeader title="Dampak Lingkungan Kumulatif" />
        <View style={styles.impactGrid}>
          {impactStats.map((item, i) => <ImpactCard key={i} item={item} />)}
        </View>

        {/* AI Prediction */}
        <AIInsightBanner
          title="Prediksi AI — Bulan Juli 2045"
          message="Berdasarkan tren 3 bulan terakhir, kamu diprediksi mencapai 22 kg pemilahan di bulan Juli. Tingkatkan frekuensi setor organik untuk melampaui target komunitas 25 kg."
          icon="📈"
          color={Colors.teal}
        />

        {/* Monthly comparison */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Perbandingan Bulanan</Text>
          <Text style={styles.cardSub}>Kamu vs rata-rata komunitas</Text>
          {[
            { label: 'Sampah dipilah', you: 18.4, avg: 12.1, unit: 'kg' },
            { label: 'Poin diperoleh', you: 1850, avg: 1100, unit: 'pts' },
            { label: 'Scan AI dilakukan', you: 34, avg: 20, unit: 'kali' },
            { label: 'CO₂ dihemat', you: 3.1, avg: 2.0, unit: 'kg' },
          ].map((row, i) => (
            <View key={i} style={styles.compRow}>
              <Text style={styles.compLabel}>{row.label}</Text>
              <View style={styles.compBars}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.compVal}>{row.you} {row.unit}</Text>
                  <View style={styles.compTrack}>
                    <View style={[styles.compFill, {
                      width: '100%', backgroundColor: Colors.primary,
                    }]} />
                  </View>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.compVal, { color: Colors.textMuted }]}>{row.avg} {row.unit}</Text>
                  <View style={styles.compTrack}>
                    <View style={[styles.compFill, {
                      width: `${(row.avg / row.you) * 100}%`, backgroundColor: Colors.border,
                    }]} />
                  </View>
                </View>
              </View>
            </View>
          ))}
          <View style={styles.compLegend}>
            <View style={styles.compLegendItem}>
              <View style={[styles.compLegendDot, { backgroundColor: Colors.primary }]} />
              <Text style={styles.compLegendText}>Kamu</Text>
            </View>
            <View style={styles.compLegendItem}>
              <View style={[styles.compLegendDot, { backgroundColor: Colors.border }]} />
              <Text style={styles.compLegendText}>Rata-rata komunitas</Text>
            </View>
          </View>
        </View>

        {/* SDG contribution */}
        <View style={[styles.card, { marginBottom: 0 }]}>
          <Text style={styles.cardTitle}>Kontribusi SDGs</Text>
          <Text style={styles.cardSub}>Dampak terhadap tujuan pembangunan berkelanjutan</Text>
          {[
            { num: '11', title: 'Kota Berkelanjutan', pct: 78, color: Colors.amber },
            { num: '12', title: 'Produksi Bertanggung Jawab', pct: 85, color: Colors.primary },
            { num: '13', title: 'Penanganan Perubahan Iklim', pct: 62, color: Colors.teal },
          ].map((sdg, i) => (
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
    paddingHorizontal: 14, paddingVertical: 6, borderRadius: Radius.full,
    backgroundColor: Colors.white, borderWidth: 0.5, borderColor: Colors.border,
  },
  periodTabActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  periodText: { fontSize: Typography.fontSizeSM, color: Colors.textMuted },
  periodTextActive: { color: Colors.white, fontWeight: Typography.weightSemiBold },

  content: { padding: Spacing.lg, paddingBottom: 100, gap: Spacing.md },

  card: {
    backgroundColor: Colors.white, borderRadius: Radius.xl,
    padding: Spacing.lg, borderWidth: 0.5, borderColor: Colors.border, ...Shadow.sm,
  },
  cardTitle: { fontSize: Typography.fontSizeMD, fontWeight: Typography.weightSemiBold, color: Colors.textPrimary },
  cardSub: { fontSize: Typography.fontSizeXS, color: Colors.textMuted, marginTop: 2 },
  totalBadge: {
    backgroundColor: Colors.primarySoft, borderRadius: Radius.md,
    paddingHorizontal: 12, paddingVertical: 6, alignItems: 'center',
  },
  totalVal: { fontSize: Typography.fontSizeLG, fontWeight: Typography.weightBlack, color: Colors.primary },
  totalLabel: { fontSize: 9, color: Colors.primary },

  chartArea: { flexDirection: 'row', alignItems: 'flex-end', height: CHART_H + 24, marginTop: Spacing.md },
  yAxis: { justifyContent: 'space-between', height: CHART_H, paddingRight: 4 },
  yLabel: { fontSize: 9, color: Colors.textMuted },
  barsArea: { flex: 1, flexDirection: 'row', alignItems: 'flex-end', height: CHART_H + 24 },
  chartHint: { fontSize: Typography.fontSizeXS, color: Colors.textMuted, textAlign: 'center', marginTop: Spacing.sm },

  stackedBar: {
    flexDirection: 'row', height: 12, borderRadius: Radius.sm,
    overflow: 'hidden', marginTop: Spacing.md, marginBottom: Spacing.xs,
  },

  impactGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  impactCard: {
    width: (width - Spacing.lg * 2 - Spacing.sm * 2) / 3,
    backgroundColor: Colors.white, borderRadius: Radius.lg,
    padding: Spacing.md, alignItems: 'center',
    borderWidth: 0.5, borderColor: Colors.border, ...Shadow.sm,
  },
  impactVal: { fontSize: Typography.fontSizeMD, fontWeight: Typography.weightBlack },
  impactLabel: { fontSize: 10, color: Colors.textMuted, textAlign: 'center', marginTop: 3 },

  compRow: { marginBottom: Spacing.md },
  compLabel: { fontSize: Typography.fontSizeXS, color: Colors.textMuted, marginBottom: 4 },
  compBars: { flexDirection: 'row', gap: Spacing.md },
  compVal: { fontSize: Typography.fontSizeXS, fontWeight: Typography.weightSemiBold, color: Colors.primary, marginBottom: 3 },
  compTrack: { height: 6, backgroundColor: Colors.border, borderRadius: 3, overflow: 'hidden' },
  compFill: { height: '100%', borderRadius: 3 },
  compLegend: { flexDirection: 'row', gap: Spacing.lg, marginTop: Spacing.sm, paddingTop: Spacing.sm, borderTopWidth: 0.5, borderTopColor: Colors.border },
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
