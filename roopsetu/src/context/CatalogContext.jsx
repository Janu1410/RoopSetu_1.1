import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import {
  CATEGORY_TABS,
  DEFAULT_PRODUCTS,
  INITIAL_STOREFRONT_PRODUCTS,
  STORAGE_KEYS,
  getSubFiltersFor,
} from '../data/catalog';
import { trackEvent } from '../utils/format';

const CatalogContext = createContext(null);

function safeReadArray(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function safeWrite(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function CatalogProvider({ children }) {
  const { pathname } = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const [products, setProducts] = useState(() =>
    INITIAL_STOREFRONT_PRODUCTS.length > 0 ? INITIAL_STOREFRONT_PRODUCTS : DEFAULT_PRODUCTS
  );
  const [savedIds, setSavedIds] = useState(() => safeReadArray(STORAGE_KEYS.saved, []));
  const initialCompareParam = searchParams.get('compare');
  const [compareIds, setCompareIds] = useState(() =>
    initialCompareParam
      ? initialCompareParam
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 3)
      : []
  );

  // URL-synced filter state (preserved on reload & shareable links on "/")
  const urlCat = searchParams.get('category');
  const initialCat = urlCat && CATEGORY_TABS.includes(urlCat) ? urlCat : 'All';
  const validSubs = getSubFiltersFor(initialCat);
  const urlSub = searchParams.get('sub');
  const initialSub = urlSub && validSubs.includes(urlSub) ? urlSub : validSubs[0];
  const initialQ = searchParams.get('q') || '';

  const [category, setCategory] = useState(initialCat);
  const [subFilter, setSubFilterState] = useState(initialSub);
  const [searchQuery, setSearchQueryState] = useState(initialQ);
  const [searchOpen, setSearchOpen] = useState(Boolean(initialQ));

  // Drawers & Modals
  const [savedDrawerOpen, setSavedDrawerOpen] = useState(false);
  const [compareModalOpen, setCompareModalOpen] = useState(() =>
    Boolean(initialCompareParam && initialCompareParam.trim())
  );
  const [shareModal, setShareModal] = useState(null);

  // Toast notifications
  const [toasts, setToasts] = useState([]);

  // Sync URL query params when on storefront "/"
  const syncUrlParams = useCallback(
    (nextCat, nextSub, nextQuery) => {
      if (pathname !== '/') return;
      const params = new URLSearchParams();
      if (nextCat && nextCat !== 'All') params.set('category', nextCat);
      const defaultSub = getSubFiltersFor(nextCat)[0];
      if (nextSub && nextSub !== defaultSub) params.set('sub', nextSub);
      if (nextQuery && nextQuery.trim()) params.set('q', nextQuery.trim());
      setSearchParams(params, { replace: true });
    },
    [pathname, setSearchParams]
  );

  // Fetch latest catalog from shared API on mount and when returning to this tab
  const refreshCatalog = useCallback(async () => {
    try {
      const res = await fetch('/api/catalog', { cache: 'no-store' });
      if (!res.ok) return;
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) return;
      const data = await res.json();
      if (data && Array.isArray(data.products)) {
        setProducts(data.products);
      }
    } catch {
      // Static mode or offline: keep bundled catalog
    }
  }, []);

  useEffect(() => {
    refreshCatalog();

    function handleVisibility() {
      if (document.visibilityState === 'visible') {
        refreshCatalog();
      }
    }

    window.addEventListener('focus', refreshCatalog);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('focus', refreshCatalog);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [refreshCatalog]);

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

  const toggleSaveProduct = useCallback(
    (id) => {
      const exists = savedIds.includes(id);
      const next = exists ? savedIds.filter((item) => item !== id) : [...savedIds, id];
      setSavedIds(next);
      safeWrite(STORAGE_KEYS.saved, next);
      if (!exists) {
        const matched = products.find((p) => p.id === id);
        trackEvent({
          eventType: 'save_toggle',
          productId: id,
          title: matched?.title || '',
        });
      }
      showToast(exists ? 'Removed from Saved' : 'Saved to shortlist');
    },
    [products, savedIds, showToast]
  );

  useEffect(() => {
    if (compareModalOpen && compareIds.length > 0) {
      trackEvent({
        eventType: 'compare_open',
        productId: compareIds[0],
        channel: `${compareIds.length}_items`,
      });
    }
  }, [compareModalOpen, compareIds]);

  const toggleCompareProduct = useCallback(
    (id) => {
      if (compareIds.includes(id)) {
        const next = compareIds.filter((item) => item !== id);
        setCompareIds(next);
        showToast('Removed from compare');
        return;
      }
      if (compareIds.length >= 3) {
        showToast('Max 3 products — open comparison or clear one', {
          label: 'Compare Now →',
          onClick: () => setCompareModalOpen(true),
        });
        return;
      }
      const next = [...compareIds, id];
      setCompareIds(next);
      if (next.length === 1) {
        showToast('1/3 selected — pick 1 more to compare', {
          label: 'Open Compare →',
          onClick: () => setCompareModalOpen(true),
        });
      } else {
        showToast(`${next.length}/3 selected — ready to compare`, {
          label: 'Compare Now →',
          onClick: () => setCompareModalOpen(true),
        });
      }
    },
    [compareIds, showToast]
  );

  const clearCompare = useCallback(() => {
    setCompareIds([]);
    setCompareModalOpen(false);
  }, []);

  const openShareLink = useCallback(
    async ({ type, productIds, title, subtitle, fallbackUrl }) => {
      const origin = window.location.origin;
      const primaryProductId = Array.isArray(productIds) ? productIds[0] || '' : '';
      setShareModal({
        title: title || 'Share RoopSetu Picks',
        subtitle: subtitle || '',
        productId: primaryProductId,
        url: '',
        loading: true,
        clicks: 0,
      });

      try {
        const res = await fetch('/api/share', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type, productIds, title }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.path) {
            setShareModal({
              title: title || 'Share RoopSetu Picks',
              subtitle: subtitle || '',
              productId: primaryProductId,
              url: `${origin}${data.path}`,
              loading: false,
              clicks: Number(data.share?.clicks) || 0,
            });
            return;
          }
        }
      } catch {
        // Fallback when backend share service is unavailable
      }

      const offlineFallback =
        type === 'compare' && Array.isArray(productIds) && productIds.length > 0
          ? `${origin}/?compare=${encodeURIComponent(productIds.join(','))}`
          : fallbackUrl || window.location.href;

      setShareModal({
        title: title || 'Share RoopSetu Picks',
        subtitle: subtitle || '',
        productId: primaryProductId,
        url: offlineFallback,
        loading: false,
        clicks: 0,
      });
    },
    []
  );

  const closeShareModal = useCallback(() => {
    setShareModal(null);
  }, []);

  const selectCategory = useCallback(
    (nextCat) => {
      const nextSub = getSubFiltersFor(nextCat)[0];
      setCategory(nextCat);
      setSubFilterState(nextSub);
      syncUrlParams(nextCat, nextSub, searchQuery);
    },
    [searchQuery, syncUrlParams]
  );

  const setSubFilter = useCallback(
    (nextSub) => {
      setSubFilterState(nextSub);
      syncUrlParams(category, nextSub, searchQuery);
    },
    [category, searchQuery, syncUrlParams]
  );

  const setSearchQuery = useCallback(
    (nextQuery) => {
      setSearchQueryState(nextQuery);
      syncUrlParams(category, subFilter, nextQuery);
    },
    [category, subFilter, syncUrlParams]
  );

  const resetFilters = useCallback(() => {
    setCategory('All');
    setSubFilterState('All Picks');
    setSearchQueryState('');
    syncUrlParams('All', 'All Picks', '');
  }, [syncUrlParams]);

  return (
    <CatalogContext.Provider
      value={{
        products,
        savedIds,
        compareIds,
        setCompareIds,
        category,
        setCategory,
        subFilter,
        setSubFilter,
        searchQuery,
        setSearchQuery,
        searchOpen,
        setSearchOpen,
        savedDrawerOpen,
        setSavedDrawerOpen,
        compareModalOpen,
        setCompareModalOpen,
        shareModal,
        openShareLink,
        closeShareModal,
        toasts,
        showToast,
        dismissToast,
        toggleSaveProduct,
        toggleCompareProduct,
        clearCompare,
        selectCategory,
        resetFilters,
      }}
    >
      {children}
    </CatalogContext.Provider>
  );
}

export function useCatalog() {
  const ctx = useContext(CatalogContext);
  if (!ctx) throw new Error('useCatalog must be used inside CatalogProvider');
  return ctx;
}
