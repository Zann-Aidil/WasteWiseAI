import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiFetch, getAuthToken, setAuthToken } from '../services/api';

const ONBOARDING_KEY = '@wastewise_onboarding';
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const onboardingFlag = await AsyncStorage.getItem(ONBOARDING_KEY);
        if (onboardingFlag === 'true') {
          setHasSeenOnboarding(true);
        }

        const token = await getAuthToken();
        if (token) {
          try {
            const me = await apiFetch('/api/auth/me', { timeoutMs: 4000 });
            setUser(me);
          } catch (err) {
            if (err.status === 401) {
              await setAuthToken(null);
            }
          }
        }
      } catch (e) {
        console.warn('[Auth] restore session error:', e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const login = async ({ email, password }) => {
    try {
      const res = await apiFetch('/api/auth/login', {
        method: 'POST',
        skipAuth: true,
        body: { email, password },
      });
      await setAuthToken(res.token);
      setUser(res.user);
      return { success: true, user: res.user };
    } catch (err) {
      return { success: false, error: err.message || 'Gagal masuk.' };
    }
  };

  const register = async ({ name, email, password, phone = '', kelurahan = 'Kel. Medan Baru', rt = 'RT.05' }) => {
    try {
      const res = await apiFetch('/api/auth/register', {
        method: 'POST',
        skipAuth: true,
        body: { name, email, password, phone, kelurahan, rt },
      });
      await setAuthToken(res.token);
      setUser(res.user);
      return { success: true, user: res.user };
    } catch (err) {
      return { success: false, error: err.message || 'Gagal mendaftar.' };
    }
  };

  const logout = async () => {
    await setAuthToken(null);
    setUser(null);
  };

  const updateUser = useCallback((freshUser) => {
    if (freshUser) setUser(freshUser);
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const token = await getAuthToken();
      if (!token) return;
      const fresh = await apiFetch('/api/auth/me');
      if (fresh) setUser(fresh);
    } catch {
      // Ignore transient refresh error
    }
  }, []);

  const completeOnboarding = async () => {
    try {
      await AsyncStorage.setItem(ONBOARDING_KEY, 'true');
      setHasSeenOnboarding(true);
    } catch (e) {
      console.warn('[Auth] save onboarding error:', e);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        hasSeenOnboarding,
        completeOnboarding,
        login,
        register,
        logout,
        updateUser,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
