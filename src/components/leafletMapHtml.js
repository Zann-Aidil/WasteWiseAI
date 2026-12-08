import { DEFAULT_REGION } from '../utils/location';

/**
 * Build a self-contained interactive Leaflet.js map HTML document using
 * OpenStreetMap / CartoDB Voyager street tiles plus Esri Satellite toggle
 * so maps render crisply on both Android Expo Go and Web without API keys.
 */
export function buildLeafletMapHtml(initialCenter, dotConfig) {
  const lat = initialCenter?.latitude ?? DEFAULT_REGION.latitude;
  const lon = initialCenter?.longitude ?? DEFAULT_REGION.longitude;
  const dotColorsJson = JSON.stringify({
    bank: dotConfig?.bank?.color || '#1E6B34',
    hotspot: dotConfig?.hotspot?.color || '#9A5B00',
    critical: dotConfig?.critical?.color || '#B91C1C',
    truck: dotConfig?.truck?.color || '#1D4ED8',
    resolved: '#166534',
  });
  const dotLabelsJson = JSON.stringify({
    bank: dotConfig?.bank?.label || 'Bank Sampah',
    hotspot: dotConfig?.hotspot?.label || 'Hotspot',
    critical: dotConfig?.critical?.label || 'Kritis',
    truck: dotConfig?.truck?.label || 'Armada',
    resolved: 'Sudah Ditangani',
  });
  const dotCodesJson = JSON.stringify({
    bank: dotConfig?.bank?.code || 'BK',
    hotspot: dotConfig?.hotspot?.code || 'HS',
    critical: dotConfig?.critical?.code || 'KR',
    truck: dotConfig?.truck?.code || 'AR',
    resolved: 'OK',
  });

  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css" />
<style>
  html, body, #map {
    width: 100%;
    height: 100%;
    margin: 0;
    padding: 0;
    background: #ECF1EC;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  }
  .ww-pin {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 30px;
    height: 30px;
    border-radius: 50%;
    border: 2.5px solid #ffffff;
    color: #ffffff;
    font-size: 10px;
    font-weight: 800;
    box-shadow: 0 2px 6px rgba(20, 34, 23, 0.35);
    transition: transform 0.15s ease;
  }
  .ww-pin-active {
    transform: scale(1.18);
    box-shadow: 0 0 0 4px rgba(30, 107, 52, 0.28), 0 3px 8px rgba(20, 34, 23, 0.45);
  }
  .ww-user {
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: #1D4ED8;
    border: 3px solid #ffffff;
    box-shadow: 0 0 0 6px rgba(29, 78, 216, 0.22);
  }
  .layer-btn {
    position: absolute;
    top: 10px;
    right: 10px;
    z-index: 900;
    background: #ffffff;
    color: #142217;
    border: 1px solid #C8D3C9;
    border-radius: 8px;
    padding: 7px 11px;
    font-size: 12px;
    font-weight: 700;
    cursor: pointer;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.12);
  }
  .leaflet-popup-content {
    margin: 9px 12px;
    font-size: 12px;
    line-height: 1.4;
  }
  .map-credit {
    position: absolute;
    bottom: 6px;
    right: 6px;
    z-index: 800;
    background: rgba(255, 255, 255, 0.86);
    color: #36493A;
    font-size: 10px;
    font-weight: 600;
    padding: 2px 6px;
    border-radius: 4px;
    pointer-events: none;
  }
</style>
</head>
<body>
<div id="map"></div>
<button id="layerToggle" class="layer-btn" type="button">Satelit</button>
<div class="map-credit">OpenStreetMap · CARTO</div>
<script src="https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
(function() {
  document.addEventListener('click', function(e) {
    if (e.target && e.target.closest && e.target.closest('a')) {
      e.preventDefault();
    }
  }, true);

  var DOT_COLORS = ${dotColorsJson};
  var DOT_LABELS = ${dotLabelsJson};
  var DOT_CODES = ${dotCodesJson};

  function postOut(payload) {
    var str = JSON.stringify(payload);
    if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
      window.ReactNativeWebView.postMessage(str);
    } else if (window.parent && window.parent !== window) {
      window.parent.postMessage(str, '*');
    }
  }

  var map = L.map('map', {
    center: [${lat}, ${lon}],
    zoom: 14,
    zoomControl: true,
    attributionControl: false
  });

  var streetLayer = L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
    maxZoom: 19,
    subdomains: 'abcd',
    attribution: '&copy; OpenStreetMap &copy; CARTO'
  });
  var osmFallback = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap'
  });
  var satelliteLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
    maxZoom: 19,
    attribution: '&copy; Esri'
  });

  var switchedToOsm = false;
  streetLayer.on('tileerror', function() {
    if (!switchedToOsm && !map.hasLayer(satelliteLayer)) {
      switchedToOsm = true;
      map.removeLayer(streetLayer);
      osmFallback.addTo(map);
    }
  });
  streetLayer.addTo(map);

  var isSatellite = false;
  var toggleBtn = document.getElementById('layerToggle');
  toggleBtn.addEventListener('click', function() {
    isSatellite = !isSatellite;
    if (isSatellite) {
      if (map.hasLayer(streetLayer)) map.removeLayer(streetLayer);
      if (map.hasLayer(osmFallback)) map.removeLayer(osmFallback);
      satelliteLayer.addTo(map);
      toggleBtn.textContent = 'Peta Jalan';
    } else {
      map.removeLayer(satelliteLayer);
      (switchedToOsm ? osmFallback : streetLayer).addTo(map);
      toggleBtn.textContent = 'Satelit';
    }
  });

  var markerLayer = L.layerGroup().addTo(map);
  var userLayer = L.layerGroup().addTo(map);
  var hasFitOnce = false;

  window.updateWasteMap = function(state) {
    if (!state) return;
    markerLayer.clearLayers();
    userLayer.clearLayers();

    var bounds = [];
    var markers = state.markers || [];
    var selectedId = state.selectedId;

    markers.forEach(function(item) {
      if (typeof item.latitude !== 'number' || typeof item.longitude !== 'number') return;
      var resolved = item.status === 'resolved';
      var key = resolved ? 'resolved' : (DOT_COLORS[item.type] ? item.type : 'hotspot');
      var bg = DOT_COLORS[key] || '#1E6B34';
      var code = DOT_CODES[key] || 'W';
      var label = DOT_LABELS[key] || item.type;
      var activeClass = (selectedId && String(selectedId) === String(item.id)) ? ' ww-pin-active' : '';

      var icon = L.divIcon({
        className: '',
        html: '<div class="ww-pin' + activeClass + '" style="background:' + bg + '">' + code + '</div>',
        iconSize: [30, 30],
        iconAnchor: [15, 15]
      });

      var m = L.marker([item.latitude, item.longitude], { icon: icon }).addTo(markerLayer);
      m.bindPopup('<strong>' + String(item.name || '').replace(/</g, '&lt;') + '</strong><br/>' + label);
      m.on('click', function() {
        postOut({ type: 'select', id: item.id });
      });
      bounds.push([item.latitude, item.longitude]);
    });

    if (state.userCoords && typeof state.userCoords.latitude === 'number' && typeof state.userCoords.longitude === 'number') {
      var uLat = state.userCoords.latitude;
      var uLon = state.userCoords.longitude;
      var uIcon = L.divIcon({
        className: '',
        html: '<div class="ww-user"></div>',
        iconSize: [16, 16],
        iconAnchor: [8, 8]
      });
      L.marker([uLat, uLon], { icon: uIcon }).addTo(userLayer).bindPopup('Lokasi GPS Anda');
      bounds.push([uLat, uLon]);
    }

    if (state.focusSelected && state.selectedCoords) {
      map.setView([state.selectedCoords.latitude, state.selectedCoords.longitude], Math.max(map.getZoom(), 15), { animate: true });
    } else if (state.focusUser && state.userCoords) {
      map.setView([state.userCoords.latitude, state.userCoords.longitude], 15, { animate: true });
    } else if (!hasFitOnce && bounds.length > 0) {
      hasFitOnce = true;
      if (bounds.length === 1) {
        map.setView(bounds[0], 15);
      } else {
        map.fitBounds(bounds, { padding: [36, 36], maxZoom: 15 });
      }
    }
  };

  postOut({ type: 'ready' });
})();
</script>
</body>
</html>`;
}
