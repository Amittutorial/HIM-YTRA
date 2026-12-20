import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, getAuthToken, getGuestId, setAuthToken } from '../services/api.js';
import { useTheme } from './ThemeContext.jsx';
import { useToast } from './ToastContext.jsx';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [allowGuestMode, setAllowGuestMode] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState('login');
  const { setTheme } = useTheme();
  const { showToast } = useToast();

  const applyUserPreferences = useCallback(
    (userData) => {
      if (userData?.preferences?.theme) {
        setTheme(userData.preferences.theme);
      }
    },
    [setTheme]
  );

  const bootstrapAuth = useCallback(async () => {
    setLoading(true);
    getGuestId();

    try {
      const health = await api.getHealth();
      setAllowGuestMode(Boolean(health?.allowGuestMode ?? true));
    } catch {
      // ignore if backend temporarily booting
    }

    const token = getAuthToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      const data = await api.getMe();
      setUser(data.user);
      applyUserPreferences(data.user);
    } catch {
      setAuthToken('');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [applyUserPreferences]);

  useEffect(() => {
    bootstrapAuth();
  }, [bootstrapAuth]);

  const openAuthModal = useCallback((mode = 'login') => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
  }, []);

  const login = useCallback(
    async ({ email, password }) => {
      const data = await api.login({ email, password });
      setAuthToken(data.token);
      setUser(data.user);
      applyUserPreferences(data.user);
      setAuthModalOpen(false);
      if (data.syncedChatsCount > 0) {
        showToast(
          `Welcome back, ${data.user.name}! Synced ${data.syncedChatsCount} guest conversation(s).`,
          'success'
        );
      } else {
        showToast(`Welcome back, ${data.user.name}!`, 'success');
      }
      return data;
    },
    [applyUserPreferences, showToast]
  );

  const signup = useCallback(
    async ({ name, email, password }) => {
      const data = await api.signup({ name, email, password });
      setAuthToken(data.token);
      setUser(data.user);
      applyUserPreferences(data.user);
      setAuthModalOpen(false);
      if (data.syncedChatsCount > 0) {
        showToast(
          `Account created! Synced ${data.syncedChatsCount} guest conversation(s).`,
          'success'
        );
      } else {
        showToast(`Welcome to SNOWFIES AI, ${data.user.name}!`, 'success');
      }
      return data;
    },
    [applyUserPreferences, showToast]
  );

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } catch {
      // ignore stateless logout errors
    }
    setAuthToken('');
    setUser(null);
    showToast('Signed out cleanly', 'info');
  }, [showToast]);

  const updatePreferences = useCallback(
    async (updates) => {
      if (!user) {
        if (updates.theme) setTheme(updates.theme);
        return null;
      }
      const data = await api.updatePreferences(updates);
      setUser(data.user);
      applyUserPreferences(data.user);
      return data.user;
    },
    [user, setTheme, applyUserPreferences]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isGuest: !user,
        loading,
        allowGuestMode,
        authModalOpen,
        authModalMode,
        setAuthModalMode,
        openAuthModal,
        closeAuthModal,
        login,
        signup,
        logout,
        updatePreferences
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
