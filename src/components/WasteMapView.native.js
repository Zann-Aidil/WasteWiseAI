import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { Colors, FontFamily, Radius } from '../theme/colors';
import { buildLeafletMapHtml } from './leafletMapHtml';

/**
 * Interactive OpenStreetMap / CartoDB street & Esri satellite map powered by
 * Leaflet inside react-native-webview (works reliably in Expo Go with zero Google Maps key).
 */
export function WasteMapView({
  markers,
  userCoords,
  selectedMarker,
  onSelectMarker,
  dotConfig,
  focusTrigger,
}) {
  const webViewRef = useRef(null);
  const lastFocusTriggerRef = useRef(focusTrigger);
  const lastSelectedIdRef = useRef(selectedMarker?.id ?? null);

  const [ready, setReady] = useState(false);
  const [mapError, setMapError] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);

  const geoMarkers = useMemo(
    () =>
      (markers || []).filter(
        (m) => typeof m.latitude === 'number' && typeof m.longitude === 'number'
      ),
    [markers]
  );

  const initialHtml = useMemo(
    () => buildLeafletMapHtml(userCoords || geoMarkers[0], dotConfig),
    // Rebuild initial HTML only on mount or manual reload
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [reloadNonce]
  );

  const syncStateToWebView = useCallback(
    (extra = {}) => {
      if (!ready || !webViewRef.current) return;
      const payload = {
        markers: geoMarkers,
        userCoords,
        selectedId: selectedMarker?.id ?? null,
        selectedCoords:
          selectedMarker &&
          typeof selectedMarker.latitude === 'number' &&
          typeof selectedMarker.longitude === 'number'
            ? { latitude: selectedMarker.latitude, longitude: selectedMarker.longitude }
            : null,
        ...extra,
      };
      const js = `window.updateWasteMap && window.updateWasteMap(${JSON.stringify(payload)}); true;`;
      webViewRef.current.injectJavaScript(js);
    },
    [ready, geoMarkers, userCoords, selectedMarker]
  );

  useEffect(() => {
    if (!ready) return;
    const focusUser = focusTrigger !== lastFocusTriggerRef.current;
    lastFocusTriggerRef.current = focusTrigger;

    const currentSelId = selectedMarker?.id ?? null;
    const focusSelected =
      Boolean(currentSelId) && currentSelId !== lastSelectedIdRef.current;
    lastSelectedIdRef.current = currentSelId;

    syncStateToWebView({ focusUser, focusSelected });
  }, [ready, geoMarkers, userCoords, selectedMarker, focusTrigger, syncStateToWebView]);

  const handleMessage = (event) => {
    try {
      const msg = JSON.parse(event?.nativeEvent?.data || '{}');
      if (msg.type === 'ready') {
        setReady(true);
        setMapError(false);
      } else if (msg.type === 'select') {
        const hit = (markers || []).find((m) => String(m.id) === String(msg.id));
        if (hit && onSelectMarker) onSelectMarker(hit);
      }
    } catch {
      // Ignore malformed bridge messages
    }
  };

  return (
    <View style={styles.wrap}>
      <WebView
        key={reloadNonce}
        ref={webViewRef}
        source={{ html: initialHtml, baseUrl: 'https://wastewise.local/' }}
        originWhitelist={['*']}
        javaScriptEnabled
        domStorageEnabled
        nestedScrollEnabled
        setSupportMultipleWindows={false}
        onShouldStartLoadWithRequest={(request) => {
          const url = request?.url || '';
          return (
            url === 'about:blank' ||
            url.startsWith('https://wastewise.local') ||
            url.startsWith('data:')
          );
        }}
        onMessage={handleMessage}
        onError={() => setMapError(true)}
        style={styles.webview}
      />

      {!ready && !mapError ? (
        <View style={styles.overlay} pointerEvents="none">
          <ActivityIndicator size="small" color={Colors.primary} />
          <Text style={styles.overlayText}>Memuat peta interaktif...</Text>
        </View>
      ) : null}

      {mapError ? (
        <View style={styles.overlay}>
          <Text style={styles.overlayText}>Gagal memuat ubin peta. Periksa koneksi internet.</Text>
          <TouchableOpacity
            accessibilityRole="button"
            style={styles.retryBtn}
            onPress={() => {
              setMapError(false);
              setReady(false);
              setReloadNonce((n) => n + 1);
            }}
          >
            <Text style={styles.retryText}>Muat Ulang Peta</Text>
          </TouchableOpacity>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    height: 290,
    width: '100%',
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.md,
    overflow: 'hidden',
    position: 'relative',
  },
  webview: {
    flex: 1,
    backgroundColor: Colors.surfaceAlt,
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(246, 248, 245, 0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    gap: 8,
  },
  overlayText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 12,
    color: Colors.textSecondary,
    textAlign: 'center',
    includeFontPadding: false,
  },
  retryBtn: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: Radius.md,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  retryText: {
    fontFamily: FontFamily.bold,
    fontSize: 12,
    color: Colors.white,
    includeFontPadding: false,
  },
});
