import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { SVG_PLACEHOLDER } from '../../data/catalog';
import { formatINR, openAffiliateLink } from '../../utils/format';
import { useCatalog } from '../../context/CatalogContext';

export default function CompareModal() {
  const navigate = useNavigate();
  const {
    products,
    compareIds,
    compareModalOpen,
    setCompareModalOpen,
    toggleCompareProduct,
    clearCompare,
    openShareLink,
    showToast,
  } = useCatalog();

  useEffect(() => {
    if (!compareModalOpen) return;
    function onKeyDown(e) {
      if (e.key === 'Escape') setCompareModalOpen(false);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [compareModalOpen, setCompareModalOpen]);

  if (!compareModalOpen) return null;

  const items = compareIds
    .map((id) => products.find((p) => p.id === id))
    .filter(Boolean);

  if (items.length === 0) return null;

  const pricedItems = items.filter((p) => Number(p.price) > 0);
  const minPrice =
    pricedItems.length >= 2
      ? Math.min(...pricedItems.map((p) => Number(p.price)))
      : null;

  const colsClass =
    items.length === 1
      ? 'grid-cols-1 max-w-sm mx-auto'
      : items.length === 2
      ? 'grid-cols-2'
      : 'grid-cols-3';

  function openEditorialFromModal(id) {
    setCompareModalOpen(false);
    navigate(`/review/${id}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Side-by-Side Comparison"
      onClick={(e) => {
        if (e.target === e.currentTarget) setCompareModalOpen(false);
      }}
      className="fixed inset-0 z-50 bg-charcoal/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4"
    >
      <div className="w-full sm:max-w-4xl bg-surface rounded-t-3xl sm:rounded-3xl border border-hairline shadow-2xl max-h-[90vh] flex flex-col overflow-hidden animate-slide-up">
        <div className="px-5 py-4 border-b border-hairline flex items-center justify-between bg-surface shrink-0 gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-charcoal">
              Side-by-Side Comparison ({items.length}/3)
            </h2>
            <p className="text-[11px] text-muted">
              Compare price, best-for match, and honest verdicts
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                openShareLink({
                  type: 'compare',
                  productIds: items.map((p) => p.id),
                  title: `Compare: ${items.map((p) => p.brand || p.title).join(' vs ')}`,
                  subtitle: 'Share this side-by-side comparison on WhatsApp or copy the link.',
                })
              }
              className="px-3 py-1 rounded-full border border-hairline bg-canvas text-[11px] font-semibold text-charcoal hover:border-wine/40 hover:text-wine transition-colors"
            >
              Share Comparison
            </button>
            <button
              type="button"
              onClick={clearCompare}
              className="px-3 py-1 rounded-full border border-hairline text-[11px] font-medium text-muted hover:text-wine hover:border-wine/40 transition-colors"
            >
              Clear All
            </button>
            <button
              type="button"
              onClick={() => setCompareModalOpen(false)}
              className="w-8 h-8 rounded-full hover:bg-canvas flex items-center justify-center text-muted hover:text-charcoal transition-colors"
              aria-label="Close Comparison"
            >
              <svg
                className="w-4 h-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto overflow-y-auto p-4 sm:p-6 space-y-4">
          {items.length === 1 && (
            <div className="rounded-xl bg-amberTint border border-amber-200/80 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-950">
              <span>
                Select 1 or 2 more products on the storefront to compare side by side.
              </span>
              <button
                type="button"
                onClick={() => setCompareModalOpen(false)}
                className="font-semibold text-wine hover:underline"
              >
                Add more picks &rarr;
              </button>
            </div>
          )}

          <div className={`grid ${colsClass} gap-3 sm:gap-5 min-w-[540px] sm:min-w-0`}>
            {items.map((p) => {
              const buyPoint =
                Array.isArray(p.buyIf) && p.buyIf[0] ? p.buyIf[0] : p.bestFor;
              const skipPoint = Array.isArray(p.skipIf) ? p.skipIf[0] : p.skipIf;
              const isBestValue = minPrice !== null && Number(p.price) === minPrice;

              return (
                <div
                  key={p.id}
                  className="relative rounded-2xl border border-hairline bg-canvas/50 p-3.5 sm:p-4 flex flex-col justify-between gap-4"
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (items.length === 1) {
                        clearCompare();
                      } else {
                        toggleCompareProduct(p.id);
                      }
                    }}
                    aria-label={`Remove ${p.title} from comparison`}
                    className="absolute top-2.5 right-2.5 z-10 w-6 h-6 rounded-full bg-surface/90 border border-hairline text-muted hover:text-wine hover:border-wine/40 text-xs font-bold flex items-center justify-center shadow-xs transition-colors"
                  >
                    &times;
                  </button>

                  <div className="space-y-3">
                    <div
                      className="relative aspect-[4/5] rounded-xl overflow-hidden bg-blush/40 cursor-pointer"
                      onClick={() => openEditorialFromModal(p.id)}
                    >
                      <img
                        src={p.image || SVG_PLACEHOLDER}
                        alt={p.title}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = SVG_PLACEHOLDER;
                        }}
                        className="w-full h-full object-cover"
                      />
                      {isBestValue && (
                        <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-full bg-sageTint border border-emerald-200 text-emerald-900 text-[10px] font-semibold shadow-xs">
                          Best Value
                        </span>
                      )}
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">
                        {p.brand} &bull; {p.category}
                      </p>
                      <h3
                        onClick={() => openEditorialFromModal(p.id)}
                        className="text-xs sm:text-sm font-bold text-charcoal leading-snug mt-0.5 cursor-pointer hover:text-wine transition-colors"
                      >
                        {p.title}
                      </h3>
                      {Number(p.price) > 0 && (
                        <p className="text-base font-bold tabular-nums-lining text-wine mt-1">
                          {formatINR(p.price)}
                        </p>
                      )}
                    </div>
                    <div className="space-y-2.5 pt-2 border-t border-hairline text-xs">
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">
                          Best For
                        </p>
                        <p className="text-charcoal font-medium mt-0.5">{p.bestFor}</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
                          Worth Buying If
                        </p>
                        <p className="text-charcoal/90 mt-0.5 leading-snug">{buyPoint}</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-700">
                          Skip If
                        </p>
                        <p className="text-charcoal/85 mt-0.5 leading-snug">
                          {skipPoint || ''}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => openEditorialFromModal(p.id)}
                      className="w-full h-8 rounded-xl border border-hairline bg-surface hover:border-wine/40 text-charcoal text-[11px] font-semibold transition-colors"
                    >
                      {p.articleType === 'lookbook' ? 'View Look & Products' : 'Read Full Review'}
                    </button>
                    {p.primaryUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          openAffiliateLink(
                            p.primaryStore || 'Store',
                            p.primaryUrl || '',
                            p.title,
                            showToast,
                            p.id
                          )
                        }
                        className="w-full h-9 rounded-xl bg-wine hover:bg-wineHover text-white text-xs font-semibold transition-colors"
                      >
                        Buy on {p.primaryStore || 'Store'} ↗
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
