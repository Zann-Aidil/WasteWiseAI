import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  initDatabase,
  loginUser,
  registerUser,
  saveSession,
  loadSession,
  clearSession,
} from '../database/db';
import AsyncStorage from '@react-native-async-storage/async-storage';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null);
  const [loading, setLoading] = useState(true); // cek session saat boot
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState(false);

  // ── Init DB & restore session ──────────────────────────────────────────
  useEffect(() => {
    (async () => {
      try {
        await initDatabase();
        const savedUser = await loadSession();
        if (savedUser) setUser(savedUser);
        
        // Load onboarding state
        const onboardingFlag = await AsyncStorage.getItem('@wastewise_onboarding');
        if (onboardingFlag === 'true') setHasSeenOnboarding(true);
      } catch (e) {
        console.warn('[Auth] restore session error:', e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // ── Login ──────────────────────────────────────────────────────────────
  const login = async ({ email, password }) => {
    const result = await loginUser({ email, password });
    if (result.success) {
      await saveSession(result.user);
      setUser(result.user);
    }
    return result;
  };

  // ── Register ───────────────────────────────────────────────────────────
  const register = async (payload) => {
    const result = await registerUser(payload);
    if (result.success) {
      await saveSession(result.user);
      setUser(result.user);
    }
    return result;
  };

  // ── Logout ─────────────────────────────────────────────────────────────
  const logout = async () => {
    await clearSession();
    setUser(null);
  };

  // ── Refresh user (setelah update profil) ───────────────────────────────
  const refreshUser = async () => {
    if (!user) return;
    const { getUserById } = await import('../database/db');
    const fresh = await getUserById(user.id);
    if (fresh) setUser(fresh);
  };

  // ── Onboarding ─────────────────────────────────────────────────────────
  const completeOnboarding = async () => {
    try {
      await AsyncStorage.setItem('@wastewise_onboarding', 'true');
      setHasSeenOnboarding(true);
    } catch (e) {
      console.warn('[Auth] save onboarding error:', e);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, hasSeenOnboarding, completeOnboarding, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
