import * as Location from 'expo-location';
import { Platform } from 'react-native';

export const DEFAULT_REGION = {
  latitude: 3.567,
  longitude: 98.667,
  latitudeDelta: 0.025,
  longitudeDelta: 0.025,
};

function isFiniteCoord(lat, lon) {
  return (
    typeof lat === 'number' &&
    typeof lon === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lon)
  );
}

/**
 * Reverse geocode a coordinate pair without blocking initial GPS display.
 */
export async function reverseGeocodeCoords(coords) {
  if (!coords || !isFiniteCoord(coords.latitude, coords.longitude) || Platform.OS === 'web') {
    return '';
  }
  try {
    const places = await Location.reverseGeocodeAsync(coords);
    if (places?.length) {
      const p = places[0];
      const parts = [p.street, p.district || p.subregion, p.city].filter(Boolean);
      return parts.join(', ');
    }
  } catch {
    return '';
  }
  return '';
}

function getTimedCurrentPosition(timeoutMs = 4500) {
  return Promise.race([
    Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
    new Promise((_, reject) => setTimeout(() => reject(new Error('GPS_TIMEOUT')), timeoutMs)),
  ]);
}

/**
 * Request foreground location permission and fetch current device GPS coordinates.
 * Uses cached last-known position first when fastFirst=true for snappy map startup.
 */
export async function requestCurrentCoords({ includeAddress = false, fastFirst = false } = {}) {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      return {
        granted: false,
        coords: null,
        addressText: '',
        error: 'Izin lokasi ditolak. Aktifkan izin lokasi di pengaturan perangkat.',
      };
    }

    let pos = null;
    if (fastFirst) {
      try {
        pos = await Location.getLastKnownPositionAsync({ maxAge: 180000 });
      } catch {
        pos = null;
      }
    }

    if (!pos?.coords) {
      try {
        pos = await getTimedCurrentPosition(4500);
      } catch {
        pos = await Location.getLastKnownPositionAsync({});
      }
    }

    if (!pos?.coords || !isFiniteCoord(pos.coords.latitude, pos.coords.longitude)) {
      return {
        granted: true,
        coords: null,
        addressText: '',
        error: 'Sinyal GPS belum terbaca. Pastikan GPS perangkat aktif lalu coba ulang.',
      };
    }

    const coords = {
      latitude: Number(pos.coords.latitude.toFixed(6)),
      longitude: Number(pos.coords.longitude.toFixed(6)),
    };

    const addressText = includeAddress ? await reverseGeocodeCoords(coords) : '';

    return {
      granted: true,
      coords,
      addressText,
      error: '',
    };
  } catch (err) {
    return {
      granted: false,
      coords: null,
      addressText: '',
      error: err?.message || 'Layanan lokasi perangkat tidak tersedia.',
    };
  }
}

/**
 * Compute straight-line Haversine distance in kilometers between two GPS points.
 */
export function calculateDistanceKm(lat1, lon1, lat2, lon2) {
  if (!isFiniteCoord(lat1, lon1) || !isFiniteCoord(lat2, lon2)) {
    return null;
  }
  const toRad = (deg) => (deg * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return earthRadiusKm * c;
}

export function formatDistance(distanceKm) {
  if (typeof distanceKm !== 'number' || !Number.isFinite(distanceKm)) {
    return '';
  }
  if (distanceKm < 1) {
    return `${Math.max(10, Math.round(distanceKm * 1000))} m`;
  }
  return `${distanceKm.toFixed(1).replace('.', ',')} km`;
}

/**
 * Build Google Maps URL with origin->destination directions when device GPS is available.
 */
export function buildGoogleMapsDirectionUrl(target, originCoords) {
  if (isFiniteCoord(target?.latitude, target?.longitude)) {
    if (isFiniteCoord(originCoords?.latitude, originCoords?.longitude)) {
      return (
        'https://www.google.com/maps/dir/?api=1' +
        `&origin=${originCoords.latitude},${originCoords.longitude}` +
        `&destination=${target.latitude},${target.longitude}` +
        '&travelmode=driving'
      );
    }
    return `https://www.google.com/maps/search/?api=1&query=${target.latitude},${target.longitude}`;
  }
  const query = encodeURIComponent(`${target?.name || 'Bank Sampah'} ${target?.address || ''}`.trim());
  return `https://www.google.com/maps/search/?api=1&query=${query}`;
}

/**
 * Build Google Maps search URL around user's current GPS position.
 */
export function buildGoogleMapsNearbyUrl(originCoords, keyword = 'bank sampah') {
  const q = encodeURIComponent(keyword);
  if (isFiniteCoord(originCoords?.latitude, originCoords?.longitude)) {
    return `https://www.google.com/maps/search/${q}/@${originCoords.latitude},${originCoords.longitude},15z`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${q}`;
}
