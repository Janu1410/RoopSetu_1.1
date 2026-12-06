import React, { useEffect, useMemo } from 'react';
import { PRICE_LIMITS, getSubFiltersFor } from '../data/catalog';
import { trackVisitOnce } from '../utils/format';
import { useCatalog } from '../context/CatalogContext';
import StorefrontHeader from '../components/storefront/StorefrontHeader';
import ProductCard from '../components/storefront/ProductCard';
import Footer from '../components/Footer';

export default function StorefrontPage() {
  const {
    products,
    category,
    subFilter,
    setSubFilter,
    searchQuery,
    setSearchQuery,
    resetFilters,
  } = useCatalog();

  useEffect(() => {
    document.title = 'RoopSetu — Honest Beauty, Jewellery & Style Reviews';
    trackVisitOnce('storefront:/', { eventType: 'page_view', path: '/' });
  }, []);

  const subFilters = getSubFiltersFor(category);
  const activeSubFilter = subFilters.includes(subFilter) ? subFilter : subFilters[0];

  const filteredProducts = useMemo(() => {
    const defaultAllPill = subFilters[0];
    const q = searchQuery.trim().toLowerCase();

    return products.filter((p) => {
      if (category !== 'All' && p.category !== category) {
        return false;
      }

      if (activeSubFilter && activeSubFilter !== defaultAllPill) {
        if (Object.prototype.hasOwnProperty.call(PRICE_LIMITS, activeSubFilter)) {
          const pVal = Number(p.price);
          if (pVal <= 0 || pVal > PRICE_LIMITS[activeSubFilter]) return false;
        } else {
          const tags = Array.isArray(p.tags) ? p.tags : [];
          if (!tags.includes(activeSubFilter)) return false;
        }
      }

      if (q) {
        const hay = [
          p.title,
          p.brand,
          p.category,
          p.bestFor,
          p.articleHeadline,
          Array.isArray(p.tags) ? p.tags.join(' ') : '',
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [products, category, activeSubFilter, subFilters, searchQuery]);

  return (
    <>
      <StorefrontHeader />

      <main className="flex-1 w-full pb-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Dynamic Single-Select Sub-Filter Bar + Results Count */}
          <section className="pt-4 pb-4 sm:pt-5 sm:pb-5">
            <div className="flex items-center justify-between gap-3">
              <div
                className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5 flex-1 min-w-0"
                role="group"
                aria-label="Category Sub-Filters"
              >
                {subFilters.map((pill) => {
                  const active = activeSubFilter === pill;
                  return (
                    <button
                      key={pill}
                      type="button"
                      onClick={() => setSubFilter(pill)}
                      className={`shrink-0 px-3.5 py-1.5 rounded-full text-[13px] font-medium tracking-[0.01em] transition-all border ${
                        active
                          ? 'bg-wine text-white border-wine shadow-xs'
                          : 'bg-surface text-charcoal/85 border-hairline hover:border-gold/60'
                      }`}
                    >
                      {pill}
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center gap-2 shrink-0 pl-1">
                {searchQuery.trim() && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blush text-wine text-[11px] font-medium hover:bg-wine hover:text-white transition-colors"
                  >
                    <span>“{searchQuery.trim()}”</span>
                    <span aria-hidden="true">&times;</span>
                  </button>
                )}
                <span className="text-xs font-medium text-muted tabular-nums-lining">
                  {filteredProducts.length} {filteredProducts.length === 1 ? 'pick' : 'picks'}
                </span>
              </div>
            </div>
          </section>

          {/* Responsive Product Grid (2 cols mobile, 3 tablet, 4 desktop) */}
          <section aria-label="Curated Products">
            {filteredProducts.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
                {filteredProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            ) : (
              <div className="py-20 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-surface border border-hairline text-gold mx-auto flex items-center justify-center">
                  <svg
                    className="w-5 h-5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M12 3l1.912 5.813a2 2 0 0 0 1.275 1.275L21 12l-5.813 1.912a2 2 0 0 0-1.275 1.275L12 21l-1.912-5.813a2 2 0 0 0-1.275-1.275L3 12l5.813-1.912a2 2 0 0 0 1.275-1.275L12 3z" />
                  </svg>
                </div>
                <p className="text-sm sm:text-base font-semibold text-charcoal">
                  {products.length === 0
                    ? 'Curated picks coming soon'
                    : 'No matching products found'}
                </p>
                <p className="text-xs text-muted max-w-xs mx-auto">
                  {products.length === 0
                    ? 'Honest beauty, jewellery & style reviews will appear here as soon as they are published.'
                    : 'Try clearing your search or switching back to All Picks.'}
                </p>
                {products.length > 0 && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="mt-1 px-4 py-2 rounded-full bg-wine hover:bg-wineHover text-white text-xs font-medium transition-colors"
                  >
                    Reset Filters
                  </button>
                )}
              </div>
            )}
          </section>
        </div>
      </main>

      <Footer />
    </>
  );
}
