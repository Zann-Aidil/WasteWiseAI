import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  ScrollView, Dimensions, StatusBar,
} from 'react-native';
import { Colors, Typography, Spacing, Radius, Shadow } from '../theme/colors';
import { AIInsightBanner, SectionHeader, LiveBadge } from '../components/UIComponents';
import { hotspots } from '../data/mockData';

const { width } = Dimensions.get('window');
const MAP_HEIGHT = 260;

const DOT_CONFIG = {
  bank:     { color: Colors.primary,   emoji: '🏦', label: 'Bank Sampah' },
  hotspot:  { color: Colors.amber,     emoji: '⚠️', label: 'Hotspot' },
  critical: { color: Colors.coral,     emoji: '🚨', label: 'Kritis' },
  truck:    { color: Colors.blue,      emoji: '🚛', label: 'Armada' },
};

const FILTERS = ['Semua', 'Bank', 'Hotspot', 'Armada'];

const MapDot = ({ item, onPress, selected }) => {
  const cfg = DOT_CONFIG[item.type];
  const mapW = width - Spacing.lg * 2;
  const left = item.x * mapW - 10;
  const top = item.y * MAP_HEIGHT - 10;
  return (
    <TouchableOpacity
      style={[
        styles.mapDot,
        { left, top, backgroundColor: cfg.color, borderColor: selected ? Colors.white : Colors.white },
        selected && { transform: [{ scale: 1.3 }] },
      ]}
      onPress={() => onPress(item)}
      activeOpacity={0.85}
    >
      <Text style={{ fontSize: 9 }}>{cfg.emoji}</Text>
    </TouchableOpacity>
  );
};

const InfoCard = ({ item, onClose }) => {
  if (!item) return null;
  const cfg = DOT_CONFIG[item.type];
  return (
    <View style={[styles.infoCard, { borderColor: cfg.color + '40' }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text style={{ fontSize: 24 }}>{cfg.emoji}</Text>
          <View>
            <Text style={styles.infoTitle}>{item.name}</Text>
            <Text style={[styles.infoType, { color: cfg.color }]}>{cfg.label}</Text>
          </View>
        </View>
        <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
          <Text style={styles.closeBtnText}>✕</Text>
        </TouchableOpacity>
      </View>
      {item.urgent && (
        <View style={styles.urgentBadge}>
          <Text style={styles.urgentText}>⚠ Perlu penanganan segera — dilaporkan ke Dinas</Text>
        </View>
      )}
      <View style={styles.infoActions}>
        <TouchableOpacity style={[styles.infoBtn, { backgroundColor: cfg.color }]}>
          <Text style={styles.infoBtnText}>Navigasi</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.infoBtnOutline}>
          <Text style={[styles.infoBtnOutlineText, { color: cfg.color }]}>Detail</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default function MapScreen() {
  const [filter, setFilter] = useState('Semua');
  const [selected, setSelected] = useState(null);

  const filtered = hotspots.filter(h => {
    if (filter === 'Semua') return true;
    if (filter === 'Bank') return h.type === 'bank';
    if (filter === 'Hotspot') return h.type === 'hotspot' || h.type === 'critical';
    if (filter === 'Armada') return h.type === 'truck';
    return true;
  });

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>Peta Persebaran</Text>
            <Text style={styles.headerSub}>Kec. Medan Baru · Real-time</Text>
          </View>
          <LiveBadge label="Live" />
        </View>

        {/* Map container */}
        <View style={styles.mapCard}>
          {/* Map filters */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filtersWrap}>
            <View style={styles.filters}>
              {FILTERS.map(f => (
                <TouchableOpacity
                  key={f}
                  style={[styles.filterBtn, filter === f && styles.filterActive]}
                  onPress={() => setFilter(f)}
                >
                  <Text style={[styles.filterText, filter === f && styles.filterTextActive]}>{f}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>

          {/* Map area */}
          <View style={styles.mapArea}>
            {/* Grid background */}
            {[0.25, 0.5, 0.75].map(v => (
              <View key={v} style={[styles.gridLineH, { top: v * MAP_HEIGHT }]} />
            ))}
            {[0.25, 0.5, 0.75].map(v => (
              <View key={v} style={[styles.gridLineV, { left: v * (width - Spacing.lg * 2) }]} />
            ))}

            {/* Roads */}
            <View style={styles.roadH} />
            <View style={styles.roadV} />

            {/* Dots */}
            {filtered.map(h => (
              <MapDot
                key={h.id}
                item={h}
                selected={selected?.id === h.id}
                onPress={setSelected}
              />
            ))}

            {/* User location */}
            <View style={[styles.userDot, {
              left: 0.5 * (width - Spacing.lg * 2) - 10,
              top: 0.52 * MAP_HEIGHT - 10,
            }]}>
              <View style={styles.userDotInner} />
            </View>
          </View>

          {/* Legend */}
          <View style={styles.legend}>
            {Object.entries(DOT_CONFIG).map(([k, v]) => (
              <View key={k} style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: v.color }]} />
                <Text style={styles.legendLabel}>{v.label}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Info card for selected */}
        {selected && (
          <InfoCard item={selected} onClose={() => setSelected(null)} />
        )}

        {/* AI Alert */}
        <AIInsightBanner
          title="AI mendeteksi 2 hotspot baru"
          message="Gang Buntu (RT.02) dan Pasar Lama menunjukkan peningkatan 40% timbulan sampah liar. Laporan otomatis telah dikirim ke Dinas Kebersihan."
          icon="⚠"
          color={Colors.amber}
        />

        {/* Stats */}
        <SectionHeader title="Ringkasan Area" />
        <View style={styles.areaStats}>
          {[
            { label: 'Bank Sampah Aktif', val: '8', color: Colors.primary, emoji: '🏦' },
            { label: 'Hotspot Terdeteksi', val: '3', color: Colors.amber, emoji: '⚠️' },
            { label: 'Armada Beroperasi', val: '5', color: Colors.blue, emoji: '🚛' },
            { label: 'Warga Terkoneksi', val: '1.247', color: Colors.purple, emoji: '👥' },
          ].map((s, i) => (
            <View key={i} style={styles.areaStatCard}>
              <Text style={{ fontSize: 22 }}>{s.emoji}</Text>
              <Text style={[styles.areaStatVal, { color: s.color }]}>{s.val}</Text>
              <Text style={styles.areaStatLabel}>{s.label}</Text>
            </View>
          ))}
        </View>

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: Spacing.lg, paddingTop: 52, paddingBottom: 100 },

  header: {
    flexDirection: 'row', alignItems: 'flex-start',
    justifyContent: 'space-between', marginBottom: Spacing.lg,
  },
  headerTitle: {
    fontSize: Typography.fontSizeXL, fontWeight: Typography.weightBold,
    color: Colors.textPrimary,
  },
  headerSub: { fontSize: Typography.fontSizeSM, color: Colors.textMuted, marginTop: 2 },

  mapCard: {
    backgroundColor: Colors.white, borderRadius: Radius.xl,
    borderWidth: 0.5, borderColor: Colors.border,
    overflow: 'hidden', marginBottom: Spacing.lg, ...Shadow.md,
  },
  filtersWrap: { borderBottomWidth: 0.5, borderBottomColor: Colors.border },
  filters: { flexDirection: 'row', gap: 6, padding: Spacing.sm, paddingHorizontal: Spacing.md },
  filterBtn: {
    paddingHorizontal: 14, paddingVertical: 6,
    borderRadius: Radius.full, backgroundColor: Colors.surfaceAlt,
    borderWidth: 0.5, borderColor: Colors.border,
  },
  filterActive: { backgroundColor: Colors.primarySoft, borderColor: Colors.primaryMid },
  filterText: { fontSize: Typography.fontSizeSM, color: Colors.textMuted },
  filterTextActive: { color: Colors.primary, fontWeight: Typography.weightSemiBold },

  mapArea: {
    height: MAP_HEIGHT, width: '100%',
    backgroundColor: Colors.surfaceAlt, position: 'relative',
  },
  gridLineH: {
    position: 'absolute', left: 0, right: 0,
    height: 0.5, backgroundColor: Colors.border,
  },
  gridLineV: {
    position: 'absolute', top: 0, bottom: 0,
    width: 0.5, backgroundColor: Colors.border,
  },
  roadH: {
    position: 'absolute', left: 0, right: 0,
    top: MAP_HEIGHT * 0.52 - 4, height: 8,
    backgroundColor: Colors.border, opacity: 0.6,
  },
  roadV: {
    position: 'absolute', top: 0, bottom: 0,
    left: (width - Spacing.lg * 2) * 0.35 - 4, width: 8,
    backgroundColor: Colors.border, opacity: 0.6,
  },

  mapDot: {
    position: 'absolute', width: 24, height: 24,
    borderRadius: 12, alignItems: 'center', justifyContent: 'center',
    borderWidth: 2,
  },
  userDot: {
    position: 'absolute', width: 20, height: 20,
    borderRadius: 10, backgroundColor: Colors.blue,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: Colors.white,
  },
  userDotInner: {
    width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.white,
  },

  legend: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 8,
    padding: Spacing.md, borderTopWidth: 0.5, borderTopColor: Colors.border,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendLabel: { fontSize: Typography.fontSizeXS, color: Colors.textMuted },

  infoCard: {
    backgroundColor: Colors.white, borderRadius: Radius.xl,
    padding: Spacing.lg, borderWidth: 1, marginBottom: Spacing.lg,
    ...Shadow.md,
  },
  infoTitle: {
    fontSize: Typography.fontSizeMD, fontWeight: Typography.weightSemiBold,
    color: Colors.textPrimary,
  },
  infoType: { fontSize: Typography.fontSizeXS, fontWeight: Typography.weightMedium, marginTop: 2 },
  closeBtn: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: Colors.surfaceAlt, alignItems: 'center', justifyContent: 'center',
  },
  closeBtnText: { fontSize: 12, color: Colors.textMuted },
  urgentBadge: {
    backgroundColor: Colors.dangerSoft, borderRadius: Radius.sm,
    padding: Spacing.sm, marginVertical: Spacing.sm,
  },
  urgentText: { fontSize: Typography.fontSizeXS, color: Colors.danger, fontWeight: Typography.weightMedium },
  infoActions: { flexDirection: 'row', gap: 8, marginTop: Spacing.md },
  infoBtn: {
    flex: 1, paddingVertical: 10, borderRadius: Radius.md,
    alignItems: 'center',
  },
  infoBtnText: {
    color: Colors.white, fontSize: Typography.fontSizeSM, fontWeight: Typography.weightSemiBold,
  },
  infoBtnOutline: {
    flex: 1, paddingVertical: 10, borderRadius: Radius.md,
    alignItems: 'center', borderWidth: 1, borderColor: Colors.border,
  },
  infoBtnOutlineText: { fontSize: Typography.fontSizeSM, fontWeight: Typography.weightSemiBold },

  areaStats: {
    flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, marginTop: Spacing.sm,
  },
  areaStatCard: {
    width: (width - Spacing.lg * 2 - Spacing.sm) / 2,
    backgroundColor: Colors.white, borderRadius: Radius.lg,
    padding: Spacing.lg, borderWidth: 0.5, borderColor: Colors.border,
    gap: 4, ...Shadow.sm,
  },
  areaStatVal: {
    fontSize: Typography.fontSize2XL, fontWeight: Typography.weightBlack,
  },
  areaStatLabel: { fontSize: Typography.fontSizeXS, color: Colors.textMuted },
});
