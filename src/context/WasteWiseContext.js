import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { apiFetch, openRealtimeSocket } from '../services/api';
import { useAuth } from './AuthContext';

const WasteWiseContext = createContext(null);

export function WasteWiseProvider({ children }) {
  const { user, updateUser, refreshUser } = useAuth();
  const userId = user?.id ?? null;

  const [categories, setCategories] = useState([]);
  const [dashboard, setDashboard] = useState(null);
  const [mapData, setMapData] = useState(null);
  const [community, setCommunity] = useState(null);
  const [rewardsData, setRewardsData] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [analyticsPeriod, setAnalyticsPeriodState] = useState('7 Hari');
  const [syncing, setSyncing] = useState(false);
  const [realtimeConnected, setRealtimeConnected] = useState(false);
  const [syncError, setSyncError] = useState('');

  const periodRef = useRef(analyticsPeriod);
  const inFlightRefreshRef = useRef(null);
  const lastLocalSyncRef = useRef(0);

  useEffect(() => {
    periodRef.current = analyticsPeriod;
  }, [analyticsPeriod]);

  const refreshAnalytics = useCallback(async (periodOverride) => {
    const targetPeriod = periodOverride || periodRef.current;
    try {
      const data = await apiFetch(`/api/analytics?period=${encodeURIComponent(targetPeriod)}`);
      setAnalytics(data);
    } catch {
      // Handled cleanly
    }
  }, []);

  const refreshAll = useCallback(async (periodOverride) => {
    if (!userId) return null;
    if (inFlightRefreshRef.current) {
      return inFlightRefreshRef.current;
    }

    setSyncing(true);
    setSyncError('');

    const task = (async () => {
      try {
        const targetPeriod = periodOverride || periodRef.current;
        const [cats, dash, mapRes, commRes, rewRes, anaRes] = await Promise.all([
          apiFetch('/api/categories', { skipAuth: true }),
          apiFetch('/api/dashboard'),
          apiFetch('/api/map/markers'),
          apiFetch('/api/community'),
          apiFetch('/api/rewards'),
          apiFetch(`/api/analytics?period=${encodeURIComponent(targetPeriod)}`),
        ]);
        setCategories(cats || []);
        setDashboard(dash);
        if (dash?.user) updateUser(dash.user);
        setMapData(mapRes);
        setCommunity(commRes);
        setRewardsData(rewRes);
        setAnalytics(anaRes);
        lastLocalSyncRef.current = Date.now();
      } catch (err) {
        setSyncError(err.message || 'Gagal menyinkronkan data dengan server.');
      } finally {
        inFlightRefreshRef.current = null;
        setSyncing(false);
      }
    })();

    inFlightRefreshRef.current = task;
    return task;
  }, [userId, updateUser]);

  // Fetch public waste categories on mount (short timeout when server offline)
  useEffect(() => {
    let active = true;
    apiFetch('/api/categories', { skipAuth: true, timeoutMs: 3500 })
      .then((data) => {
        if (active) setCategories(data || []);
      })
      .catch(() => {
        // Ignored until user logs in or retries
      });
    return () => {
      active = false;
    };
  }, []);

  // Load authenticated data + subscribe to WebSocket realtime broadcasts
  useEffect(() => {
    if (!userId) return undefined;

    let cleanup = null;
    let active = true;

    Promise.resolve().then(() => {
      if (active) refreshAll();
    });

    openRealtimeSocket(
      (msg) => {
        if (active && msg?.event === 'data_updated') {
          if (Date.now() - lastLocalSyncRef.current < 2000) {
            return;
          }
          refreshAll();
          refreshUser();
        }
      },
      (connected) => {
        if (active) setRealtimeConnected(connected);
      }
    ).then((closeFn) => {
      if (active) cleanup = closeFn;
      else closeFn?.();
    });

    return () => {
      active = false;
      cleanup?.();
    };
  }, [userId, refreshAll, refreshUser]);

  const setAnalyticsPeriod = useCallback(async (newPeriod) => {
    setAnalyticsPeriodState(newPeriod);
    if (userId) {
      await refreshAnalytics(newPeriod);
    }
  }, [userId, refreshAnalytics]);

  const lookupScanCode = async (code) => {
    return apiFetch(`/api/scans/lookup?code=${encodeURIComponent(code || '')}`);
  };

  const submitScan = async (payload) => {
    const result = await apiFetch('/api/scans', {
      method: 'POST',
      body: payload,
    });
    if (result?.user) updateUser(result.user);
    await refreshAll();
    return result;
  };

  const redeemReward = async (payloadOrId) => {
    const body =
      typeof payloadOrId === 'object' && payloadOrId !== null
        ? {
            reward_id: Number(payloadOrId.reward_id),
            quantity: Number(payloadOrId.quantity || 1),
            target_account: payloadOrId.target_account || '',
            redemption_note: payloadOrId.redemption_note || '',
          }
        : { reward_id: Number(payloadOrId), quantity: 1 };

    const result = await apiFetch('/api/rewards/redeem', {
      method: 'POST',
      body,
    });
    if (result?.user) updateUser(result.user);
    await refreshAll();
    return result;
  };

  const markVoucherUsed = async (redemptionId, note = '') => {
    const result = await apiFetch(`/api/rewards/redemptions/${redemptionId}/use`, {
      method: 'POST',
      body: { note },
    });
    await refreshAll();
    return result;
  };

  const createPost = async ({ content, tag = 'Diskusi' }) => {
    const post = await apiFetch('/api/community/posts', {
      method: 'POST',
      body: { content, tag },
    });
    await refreshAll();
    return post;
  };

  const toggleLike = async (postId) => {
    const res = await apiFetch(`/api/community/posts/${postId}/like`, {
      method: 'POST',
    });
    await refreshAll();
    return res;
  };

  const addComment = async (postId, content) => {
    const res = await apiFetch(`/api/community/posts/${postId}/comments`, {
      method: 'POST',
      body: { content },
    });
    await refreshAll();
    return res;
  };

  const createMapMarker = async (payload) => {
    const res = await apiFetch('/api/map/markers', {
      method: 'POST',
      body: payload,
    });
    await refreshAll();
    return res;
  };

  const resolveMapMarker = async (markerId) => {
    const res = await apiFetch(`/api/map/markers/${markerId}/resolve`, {
      method: 'PATCH',
    });
    await refreshAll();
    return res;
  };

  return (
    <WasteWiseContext.Provider
      value={{
        categories,
        dashboard: user ? dashboard : null,
        mapData: user ? mapData : null,
        community: user ? community : null,
        rewardsData: user ? rewardsData : null,
        analytics: user ? analytics : null,
        analyticsPeriod,
        syncing: user ? syncing : false,
        realtimeConnected: user ? realtimeConnected : false,
        syncError: user ? syncError : '',
        refreshAll,
        setAnalyticsPeriod,
        lookupScanCode,
        submitScan,
        redeemReward,
        markVoucherUsed,
        createPost,
        toggleLike,
        addComment,
        createMapMarker,
        resolveMapMarker,
      }}
    >
      {children}
    </WasteWiseContext.Provider>
  );
}

export const useWasteWise = () => {
  const ctx = useContext(WasteWiseContext);
  if (!ctx) throw new Error('useWasteWise must be used within WasteWiseProvider');
  return ctx;
};
