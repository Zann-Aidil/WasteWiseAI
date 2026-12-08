import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Colors, Radius } from '../theme/colors';
import { buildLeafletMapHtml } from './leafletMapHtml';

/**
 * Interactive Leaflet street & satellite map on Web matching Android WebView map.
 */
export function WasteMapView({
  markers,
  userCoords,
  selectedMarker,
  onSelectMarker,
  dotConfig,
  focusTrigger,
}) {
  const iframeRef = useRef(null);
  const lastFocusTriggerRef = useRef(focusTrigger);
  const lastSelectedIdRef = useRef(selectedMarker?.id ?? null);
  const [ready, setReady] = useState(false);

  const geoMarkers = useMemo(
    () =>
      (markers || []).filter(
        (m) => typeof m.latitude === 'number' && typeof m.longitude === 'number'
      ),
    [markers]
  );

  const initialHtml = useMemo(
    () => buildLeafletMapHtml(userCoords || geoMarkers[0], dotConfig),
    // Keep stable HTML once mounted
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const syncToIframe = useCallback(
    (extra = {}) => {
      const win = iframeRef.current?.contentWindow;
      if (!ready || !win || typeof win.updateWasteMap !== 'function') return;
      win.updateWasteMap({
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
      });
    },
    [ready, geoMarkers, userCoords, selectedMarker]
  );

  useEffect(() => {
    const onWinMessage = (event) => {
      try {
        const msg =
          typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
        if (!msg || typeof msg !== 'object') return;
        if (msg.type === 'ready') {
          setReady(true);
        } else if (msg.type === 'select') {
          const hit = (markers || []).find((m) => String(m.id) === String(msg.id));
          if (hit && onSelectMarker) onSelectMarker(hit);
        }
      } catch {
        // Ignore unrelated window messages
      }
    };
    window.addEventListener('message', onWinMessage);
    return () => window.removeEventListener('message', onWinMessage);
  }, [markers, onSelectMarker]);

  useEffect(() => {
    if (!ready) return;
    const focusUser = focusTrigger !== lastFocusTriggerRef.current;
    lastFocusTriggerRef.current = focusTrigger;

    const currentSelId = selectedMarker?.id ?? null;
    const focusSelected =
      Boolean(currentSelId) && currentSelId !== lastSelectedIdRef.current;
    lastSelectedIdRef.current = currentSelId;

    syncToIframe({ focusUser, focusSelected });
  }, [ready, geoMarkers, userCoords, selectedMarker, focusTrigger, syncToIframe]);

  return (
    <View style={styles.wrap}>
      <iframe
        ref={iframeRef}
        title="Peta Interaktif WasteWise"
        srcDoc={initialHtml}
        style={{
          width: '100%',
          height: '100%',
          border: 'none',
          display: 'block',
        }}
      />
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
  },
});
