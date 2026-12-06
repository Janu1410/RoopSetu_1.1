import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { DEFAULT_PRODUCTS, STORAGE_KEYS } from '../../../shared/catalogConstants.js';

const AdminContext = createContext(null);
const TOKEN_KEY = 'roopsetu_admin_token';

function isLocalBrowserHost() {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1';
}

function sanitizeStorefrontUrl(raw) {
  const clean = String(raw || '').trim().replace(/\/$/, '');
  if (!clean) return '';
  if (!isLocalBrowserHost() && /localhost|127\.0\.0\.1/i.test(clean)) {
    return '';
  }
  return clean;
}

export function getStorefrontUrl() {
  const fromVite = sanitizeStorefrontUrl(import.meta.env.VITE_STOREFRONT_URL);
  if (fromVite) return fromVite;
  if (typeof window !== 'undefined' && window.location.port === '4001') {
    return `${window.location.protocol}//${window.location.hostname}:4000`;
  }
  return '';
}

export const STOREFRONT_URL = getStorefrontUrl();

function cloneDefaults() {
  return JSON.parse(JSON.stringify(DEFAULT_PRODUCTS));
}

function safeReadProducts() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.products);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return null;
    if (!parsed[0].articleHeadline || !Array.isArray(parsed[0].whyBetter)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function safeWrite(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

function getStoredToken() {
  try {
    return sessionStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

function setStoredToken(token) {
  try {
    if (token) {
      sessionStorage.setItem(TOKEN_KEY, token);
    } else {
      sessionStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function AdminProvider({ children }) {
  const [products, setProducts] = useState(() => safeReadProducts() || cloneDefaults());
  const [storefrontUrl, setStorefrontUrl] = useState(() => getStorefrontUrl());
  const [adminUser, setAdminUser] = useState(null);
  const [authRequired, setAuthRequired] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [authChecking, setAuthChecking] = useState(true);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [analyticsDays, setAnalyticsDays] = useState(30);
  const [analytics, setAnalytics] = useState({
    rangeDays: 30,
    totalClicks: 0,
    byProduct: {},
    byStore: {},
    overview: {
      uniqueVisitors: 0,
      pageViews: 0,
      reviewViews: 0,
      totalViews: 0,
      shareClicks: 0,
      saveActions: 0,
      compareOpens: 0,
      storeClicks: 0,
      ctrPercent: 0,
    },
    dailyTrend: [],
    productFunnel: [],
    shareChannels: [],
    trafficSources: [],
    storeBreakdown: [],
    shares: { totalLinks: 0, totalVisits: 0, topShares: [] },
  });
  const [toasts, setToasts] = useState([]);
  const [confirmState, setConfirmState] = useState({
    open: false,
    title: 'Confirm Action',
    message: '',
    onConfirm: null,
  });

  const authFetch = useCallback(async (url, options = {}) => {
    const token = getStoredToken();
    const headers = {
      ...(options.headers || {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
    return fetch(url, { ...options, headers, credentials: 'same-origin' });
  }, []);

  const loadCatalogAndAnalytics = useCallback(
    async (daysOverride) => {
      const targetDays =
        daysOverride !== undefined ? Number(daysOverride) : analyticsDays;

      try {
        const res = await authFetch('/api/catalog', { cache: 'no-store' });
        if (res.status === 401) {
          setAuthRequired(true);
          setAuthenticated(false);
          return;
        }
        if (res.ok) {
          const contentType = res.headers.get('content-type') || '';
          if (contentType.includes('application/json')) {
            const data = await res.json();
            const runtimeUrl = sanitizeStorefrontUrl(data?.storefrontUrl);
            if (runtimeUrl) setStorefrontUrl(runtimeUrl);
            if (data && Array.isArray(data.products)) {
              setProducts(data.products);
              safeWrite(STORAGE_KEYS.products, data.products);
            }
          }
        }
      } catch {
        // Offline/local fallback
      }

      try {
        const aRes = await authFetch(
          `/api/analytics/summary?days=${encodeURIComponent(targetDays)}`,
          { cache: 'no-store' }
        );
        if (aRes.ok) {
          const ct = aRes.headers.get('content-type') || '';
          if (ct.includes('application/json')) {
            const aData = await aRes.json();
            if (aData && typeof aData.totalClicks === 'number') {
              setAnalytics(aData);
            }
          }
        }
      } catch {
        // Analytics optional in standalone Vite dev mode
      }
    },
    [authFetch, analyticsDays]
  );

  const changeAnalyticsRange = useCallback(
    (nextDays) => {
      setAnalyticsDays(nextDays);
      loadCatalogAndAnalytics(nextDays);
    },
    [loadCatalogAndAnalytics]
  );

  useEffect(() => {
    let active = true;
    async function checkSession() {
      try {
        const res = await authFetch('/api/auth/me', { cache: 'no-store' });
        if (!active) return;
        if (res.status === 401) {
          setAuthRequired(true);
          setAuthenticated(false);
        } else if (res.ok) {
          const data = await res.json().catch(() => ({}));
          const runtimeUrl = sanitizeStorefrontUrl(data?.storefrontUrl);
          if (runtimeUrl) setStorefrontUrl(runtimeUrl);
          setAdminUser(data.user || null);
          setAuthRequired(true);
          setAuthenticated(true);
          await loadCatalogAndAnalytics();
        } else {
          setAuthRequired(false);
          setAuthenticated(true);
          await loadCatalogAndAnalytics();
        }
      } catch {
        if (!active) return;
        setAuthRequired(false);
        setAuthenticated(true);
        await loadCatalogAndAnalytics();
      } finally {
        if (active) setAuthChecking(false);
      }
    }
    checkSession();
    return () => {
      active = false;
    };
  }, [authFetch, loadCatalogAndAnalytics]);

  const login = useCallback(
    async ({ email, password }) => {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.token) {
        return { error: data.error || 'Login failed' };
      }
      setStoredToken(data.token);
      const runtimeUrl = sanitizeStorefrontUrl(data?.storefrontUrl);
      if (runtimeUrl) setStorefrontUrl(runtimeUrl);
      setAdminUser(data.user || null);
      setAuthRequired(true);
      setAuthenticated(true);
      await loadCatalogAndAnalytics();
      return { ok: true };
    },
    [loadCatalogAndAnalytics]
  );

  const logout = useCallback(async () => {
    try {
      await authFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // Clear local session regardless
    }
    setStoredToken('');
    setAdminUser(null);
    setAuthenticated(false);
  }, [authFetch]);

  const changePassword = useCallback(
    async ({ currentPassword, newPassword }) => {
      const res = await authFetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { error: data.error || 'Failed to update password' };
      }
      if (data.token) {
        setStoredToken(data.token);
      }
      return { ok: true };
    },
    [authFetch]
  );

  const showToast = useCallback((msg, action = null) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const duration = action ? 5000 : 2400;
    setToasts((prev) => [...prev, { id, msg, action, fading: false }]);

    setTimeout(() => {
      setToasts((prev) => prev.map((t) => (t.id === id ? { ...t, fading: true } : t)));
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 220);
    }, duration);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const openConfirmModal = useCallback(({ title, message, onConfirm }) => {
    setConfirmState({ open: true, title, message, onConfirm });
  }, []);

  const closeConfirmModal = useCallback(() => {
    setConfirmState({ open: false, title: 'Confirm Action', message: '', onConfirm: null });
  }, []);

  const pushCatalogToServer = useCallback(
    async (nextProducts) => {
      try {
        const res = await authFetch('/api/catalog', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ products: nextProducts }),
        });
        if (res.status === 401) {
          setAuthenticated(false);
          showToast('Session expired — please sign in again');
          return false;
        }
        return res.ok;
      } catch {
        return false;
      }
    },
    [authFetch, showToast]
  );

  const uploadImage = useCallback(
    async (base64DataUrl) => {
      try {
        const res = await authFetch('/api/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ image: base64DataUrl }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.url) return data.url;
        }
      } catch {
        // Fallback to compressed data URL when server is not running
      }
      return base64DataUrl;
    },
    [authFetch]
  );

  const saveProduct = useCallback(
    async (productData, editingId) => {
      let next;
      if (editingId) {
        const idx = products.findIndex((p) => p.id === editingId);
        if (idx > -1) {
          next = [...products];
          next[idx] = productData;
        } else {
          next = [productData, ...products];
        }
      } else {
        next = [productData, ...products];
      }

      try {
        const res = await authFetch('/api/products', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(productData),
        });

        if (res.status === 401) {
          setAuthenticated(false);
          return { ok: false, error: 'Session expired — please sign in again' };
        }

        if (res.status === 404) {
          // Vite-only dev mode (no Node API server): fall back to catalogSyncPlugin
          const synced = await pushCatalogToServer(next);
          if (!synced) {
            return { ok: false, error: 'Failed to save product to local catalog' };
          }
          setProducts(next);
          safeWrite(STORAGE_KEYS.products, next);
          return { ok: true };
        }

        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          return { ok: false, error: data.error || 'Failed to save product' };
        }

        const serverList = Array.isArray(data.products) ? data.products : next;
        setProducts(serverList);
        safeWrite(STORAGE_KEYS.products, serverList);
        return { ok: true };
      } catch {
        // Pure offline fallback
        setProducts(next);
        safeWrite(STORAGE_KEYS.products, next);
        return { ok: true };
      }
    },
    [authFetch, products, pushCatalogToServer]
  );

  const deleteProduct = useCallback(
    async (id) => {
      const next = products.filter((p) => p.id !== id);
      try {
        const res = await authFetch(`/api/products/${encodeURIComponent(id)}`, {
          method: 'DELETE',
        });
        if (res.status === 401) {
          setAuthenticated(false);
          showToast('Session expired — please sign in again');
          return false;
        }
        if (res.status === 404) {
          await pushCatalogToServer(next);
          setProducts(next);
          safeWrite(STORAGE_KEYS.products, next);
          return true;
        }
        if (!res.ok) {
          showToast('Failed to delete product');
          return false;
        }
        const data = await res.json().catch(() => ({}));
        const serverList = Array.isArray(data.products) ? data.products : next;
        setProducts(serverList);
        safeWrite(STORAGE_KEYS.products, serverList);
        return true;
      } catch {
        setProducts(next);
        safeWrite(STORAGE_KEYS.products, next);
        return true;
      }
    },
    [authFetch, products, pushCatalogToServer, showToast]
  );

  const clearAllProducts = useCallback(async () => {
    try {
      const res = await authFetch('/api/catalog', { method: 'DELETE' });
      if (res.status === 401) {
        setAuthenticated(false);
        showToast('Session expired — please sign in again');
        return false;
      }
      if (!res.ok) {
        await pushCatalogToServer([]);
      }
    } catch {
      await pushCatalogToServer([]);
    }
    setProducts([]);
    safeWrite(STORAGE_KEYS.products, []);
    return true;
  }, [authFetch, pushCatalogToServer, showToast]);

  return (
    <AdminContext.Provider
      value={{
        products,
        storefrontUrl,
        analytics,
        analyticsDays,
        changeAnalyticsRange,
        adminUser,
        authRequired,
        authenticated,
        authChecking,
        passwordModalOpen,
        setPasswordModalOpen,
        login,
        logout,
        changePassword,
        toasts,
        showToast,
        dismissToast,
        confirmState,
        openConfirmModal,
        closeConfirmModal,
        uploadImage,
        saveProduct,
        deleteProduct,
        clearAllProducts,
        refreshAnalytics: loadCatalogAndAnalytics,
      }}
    >
      {children}
    </AdminContext.Provider>
  );
}

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error('useAdmin must be used inside AdminProvider');
  return ctx;
}
