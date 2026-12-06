import React, { useRef } from 'react';
import { CATEGORY_TABS } from '../../data/catalog';
import { useCatalog } from '../../context/CatalogContext';

export default function StorefrontHeader() {
  const {
    category,
    selectCategory,
    searchQuery,
    setSearchQuery,
    searchOpen,
    setSearchOpen,
    savedIds,
    setSavedDrawerOpen,
    resetFilters,
  } = useCatalog();

  const searchInputRef = useRef(null);
  const savedCount = savedIds.length;

  function handleGoHome() {
    resetFilters();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleToggleSearch() {
    const nextOpen = !searchOpen;
    setSearchOpen(nextOpen);
    if (nextOpen) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 20);
    } else if (searchQuery) {
      setSearchQuery('');
    }
  }

  return (
    <header className="sticky top-0 z-40 bg-canvas/95 backdrop-blur-md border-b border-hairline">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top Row */}
        <div className="flex items-center justify-between h-14 sm:h-16 gap-3">
          {/* Brand Wordmark */}
          <button
            type="button"
            onClick={handleGoHome}
            className="brand-wordmark text-[25px] sm:text-[29px] hover:opacity-85 transition-opacity shrink-0 focus:outline-none inline-flex items-baseline"
            aria-label="RoopSetu Home"
          >
            RoopSetu<span className="text-gold">.</span>
          </button>

          {/* Right Controls: Expandable Search + Heart Badge */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Expandable Search */}
            <div className="relative flex items-center">
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setSearchQuery('');
                    setSearchOpen(false);
                  }
                }}
                placeholder="Search brand, skin type..."
                aria-label="Search products"
                className={`transition-all duration-200 bg-surface border border-hairline rounded-full text-xs sm:text-sm text-charcoal placeholder:text-muted/70 focus:outline-none focus:border-wine/50 h-9 ${
                  searchOpen
                    ? 'w-32 sm:w-56 px-3 mr-1 opacity-100 pointer-events-auto'
                    : 'w-0 opacity-0 pointer-events-none'
                }`}
              />
              <button
                type="button"
                onClick={handleToggleSearch}
                className="w-9 h-9 rounded-full flex items-center justify-center text-charcoal/80 hover:text-wine hover:bg-surface transition-colors"
                aria-label="Toggle Search"
              >
                <svg
                  className="w-[18px] h-[18px]"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              </button>
            </div>

            {/* Saved Heart Icon with Superscript Count Badge */}
            <button
              type="button"
              onClick={() => setSavedDrawerOpen(true)}
              className="relative w-9 h-9 rounded-full flex items-center justify-center text-charcoal/80 hover:text-wine hover:bg-surface transition-colors"
              aria-label="Saved Picks"
            >
              <svg
                className="w-[19px] h-[19px]"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
              {savedCount > 0 && (
                <span className="absolute top-0.5 right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-wine text-white text-[9px] font-bold tabular-nums-lining leading-none flex items-center justify-center ring-2 ring-canvas">
                  {savedCount > 9 ? '9+' : savedCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Scrollable 7 Category Tabs + All */}
        <nav
          className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar pb-2.5 -mx-1 px-1"
          aria-label="Product Categories"
        >
          {CATEGORY_TABS.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => selectCategory(cat)}
                className={`shrink-0 px-3.5 py-1.5 rounded-full text-[13px] sm:text-sm font-medium tracking-[0.01em] whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-charcoal text-white shadow-xs'
                    : 'text-muted hover:text-charcoal hover:bg-surface/80'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
