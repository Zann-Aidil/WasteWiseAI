import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

const API_URL_STORAGE_KEY = '@wastewise_api_url';
const TOKEN_STORAGE_KEY = '@wastewise_token';

function inferDefaultBaseUrl() {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL.replace(/\/+$/, '');
  }

  if (Platform.OS === 'web') {
    const hostname =
      typeof window !== 'undefined' && window.location?.hostname
        ? window.location.hostname
        : '127.0.0.1';
    return `http://${hostname}:8000`;
  }

  // Try extracting Metro bundler host IP (works automatically when testing on phone via LAN)
  const hostUri =
    Constants.expoConfig?.hostUri ||
    Constants.manifest2?.extra?.expoGo?.debuggerHost ||
    '';

  if (hostUri) {
    const host = hostUri.split(':')[0];
    if (host && host !== 'localhost' && host !== '127.0.0.1') {
      return `http://${host}:8000`;
    }
  }

  // Android emulator maps host loopback to 10.0.2.2; physical USB + `adb reverse` uses 127.0.0.1
  return Platform.OS === 'android' ? 'http://10.0.2.2:8000' : 'http://127.0.0.1:8000';
}

let cachedBaseUrl = null;
let cachedToken = null;

export async function getApiBaseUrl() {
  if (cachedBaseUrl) return cachedBaseUrl;
  try {
    const saved = await AsyncStorage.getItem(API_URL_STORAGE_KEY);
    if (saved && saved.trim()) {
      cachedBaseUrl = saved.trim().replace(/\/+$/, '');
      return cachedBaseUrl;
    }
  } catch {
    // Fallback to inferred default
  }
  cachedBaseUrl = inferDefaultBaseUrl();
  return cachedBaseUrl;
}

export async function setApiBaseUrl(url) {
  const cleaned = (url || '').trim().replace(/\/+$/, '');
  if (!cleaned) {
    await AsyncStorage.removeItem(API_URL_STORAGE_KEY);
    cachedBaseUrl = inferDefaultBaseUrl();
    return cachedBaseUrl;
  }
  await AsyncStorage.setItem(API_URL_STORAGE_KEY, cleaned);
  cachedBaseUrl = cleaned;
  return cachedBaseUrl;
}

export function getDefaultApiBaseUrl() {
  return inferDefaultBaseUrl();
}

export async function getAuthToken() {
  if (cachedToken) return cachedToken;
  try {
    cachedToken = await AsyncStorage.getItem(TOKEN_STORAGE_KEY);
    return cachedToken;
  } catch {
    return null;
  }
}

export async function setAuthToken(token) {
  cachedToken = token || null;
  if (token) {
    await AsyncStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    await AsyncStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

export async function apiFetch(path, options = {}) {
  const baseUrl = await getApiBaseUrl();
  const token = options.skipAuth ? null : await getAuthToken();

  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      method: options.method || 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    const err = new Error(
      `Tidak dapat terhubung ke server FastAPI (${baseUrl}). Pastikan server backend & MySQL XAMPP sudah aktif.`
    );
    err.isNetworkError = true;
    throw err;
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message =
      (data && (data.detail || data.message || data.error)) ||
      `Permintaan gagal (HTTP ${response.status}).`;
    const err = new Error(typeof message === 'string' ? message : JSON.stringify(message));
    err.status = response.status;
    throw err;
  }

  return data;
}

export async function checkServerHealth() {
  const data = await apiFetch('/api/health', { skipAuth: true });
  return data;
}

export async function openRealtimeSocket(onEvent, onStatusChange) {
  const baseUrl = await getApiBaseUrl();
  const wsUrl = baseUrl.replace(/^http/i, 'ws') + '/ws';

  let closedByClient = false;
  let ws = null;
  let reconnectTimer = null;

  const connect = () => {
    if (closedByClient) return;
    try {
      ws = new WebSocket(wsUrl);
      ws.onopen = () => {
        onStatusChange?.(true);
      };
      ws.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data);
          onEvent?.(parsed);
        } catch {
          // Ignore malformed keepalive frames
        }
      };
      ws.onclose = () => {
        onStatusChange?.(false);
        if (!closedByClient) {
          reconnectTimer = setTimeout(connect, 4000);
        }
      };
      ws.onerror = () => {
        onStatusChange?.(false);
      };
    } catch {
      onStatusChange?.(false);
      if (!closedByClient) {
        reconnectTimer = setTimeout(connect, 5000);
      }
    }
  };

  connect();

  return () => {
    closedByClient = true;
    if (reconnectTimer) clearTimeout(reconnectTimer);
    if (ws) {
      try {
        ws.close();
      } catch {
        // Ignore close error
      }
    }
  };
}
