import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { apiRequest, getToken, setToken } from '@/lib/api';
import { TRANSLATIONS } from '@/lib/i18n';
import { formatMoney } from '@/lib/currency';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [language, setLanguageState] = useState(() => localStorage.getItem('rh_lang') || 'en');
  const [currency, setCurrencyState] = useState(() => localStorage.getItem('rh_currency') || 'USD');
  const [favoriteIds, setFavoriteIds] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('rh_guest_favs') || '[]');
      return new Set(saved);
    } catch {
      return new Set();
    }
  });
  const [toasts, setToasts] = useState([]);

  // Global Auth Popup State
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState('login');
  const [authRedirect, setAuthRedirect] = useState(null);

  const openAuthModal = useCallback((tab = 'login', redirect = null) => {
    setAuthModalTab(tab);
    setAuthRedirect(redirect);
    setAuthModalOpen(true);
  }, []);

  const toast = useCallback(({ title, description, type = 'success' }) => {
    const id = Date.now() + Math.random();
    setToasts(prev => [...prev, { id, title, description, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(item => item.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback(id => {
    setToasts(prev => prev.filter(item => item.id !== id));
  }, []);

  const setLanguage = useCallback(lang => {
    setLanguageState(lang);
    localStorage.setItem('rh_lang', lang);
  }, []);

  const setCurrency = useCallback(curr => {
    setCurrencyState(curr);
    localStorage.setItem('rh_currency', curr);
  }, []);

  const t = useCallback(
    key => TRANSLATIONS[language]?.[key] || TRANSLATIONS.en[key] || key,
    [language]
  );

  const formatPrice = useCallback(
    (amount, fromCurrency = 'USD') => formatMoney(amount, fromCurrency, currency),
    [currency]
  );

  const loadFavorites = useCallback(async currentUser => {
    if (!currentUser) return;
    try {
      const res = await apiRequest('/favorites');
      setFavoriteIds(new Set((res.data || []).map(item => item.id)));
    } catch {
      // keep existing state
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setUser(null);
      setAuthLoading(false);
      return;
    }
    try {
      const res = await apiRequest('/auth/me');
      setUser(res.user);
      await loadFavorites(res.user);
    } catch {
      setToken(null);
      setUser(null);
    } finally {
      setAuthLoading(false);
    }
  }, [loadFavorites]);

  useEffect(() => {
    const isAdminRoute =
      window.location.port === '4000' ||
      (window.location.hostname !== 'localhost' &&
        window.location.hostname !== '127.0.0.1' &&
        (window.location.pathname === '/admin' || window.location.pathname === '/admin.html'));

    if (!isAdminRoute) {
      refreshUser();
    } else {
      setAuthLoading(false);
    }
  }, [refreshUser]);

  const login = async (email, password) => {
    const res = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setToken(res.token);
    setUser(res.user);
    await loadFavorites(res.user);
    return res.user;
  };

  const register = async payload => {
    const res = await apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setToken(res.token);
    setUser(res.user);
    return res.user;
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    toast({ title: 'Signed out', description: 'You have been logged out safely.' });
  };

  const toggleFavorite = async houseId => {
    const numericId = Number(houseId);
    if (user) {
      try {
        const res = await apiRequest(`/favorites/${numericId}`, { method: 'POST' });
        setFavoriteIds(prev => {
          const next = new Set(prev);
          if (res.favorited) next.add(numericId);
          else next.delete(numericId);
          return next;
        });
        toast({
          title: res.favorited ? 'Saved to favorites' : 'Removed from favorites',
          type: 'success',
        });
      } catch (err) {
        toast({ title: 'Error', description: err.message, type: 'error' });
      }
    } else {
      setFavoriteIds(prev => {
        const next = new Set(prev);
        const added = !next.has(numericId);
        if (added) next.add(numericId);
        else next.delete(numericId);
        localStorage.setItem('rh_guest_favs', JSON.stringify(Array.from(next)));
        toast({
          title: added ? 'Saved to favorites' : 'Removed from favorites',
          description: 'Sign in to sync saved properties across devices.',
          type: 'success',
        });
        return next;
      });
    }
  };

  return (
    <AppContext.Provider
      value={{
        user,
        setUser,
        authLoading,
        login,
        register,
        logout,
        refreshUser,
        language,
        setLanguage,
        currency,
        setCurrency,
        t,
        formatPrice,
        favoriteIds,
        toggleFavorite,
        toasts,
        toast,
        dismissToast,
        authModalOpen,
        setAuthModalOpen,
        authModalTab,
        setAuthModalTab,
        authRedirect,
        openAuthModal,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
