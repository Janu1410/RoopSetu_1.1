import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SVG_PLACEHOLDER } from '../../data/catalog';
import { formatINR, openAffiliateLink } from '../../utils/format';
import { useCatalog } from '../../context/CatalogContext';

export default function CompareModal() {
  const navigate = useNavigate();
  const {
    products,
    compareIds,
    setCompareIds,
    compareModalOpen,
    setCompareModalOpen,
    toggleCompareProduct,
    clearCompare,
    openShareLink,
    showToast,
  } = useCatalog();

  const [pickerSearch, setPickerSearch] = useState('');
  const [showPickerPanel, setShowPickerPanel] = useState(false);

  const items = useMemo(
    () => compareIds.map((id) => products.find((p) => p.id === id)).filter(Boolean),
    [compareIds, products]
  );

  const primaryCategory = items[0]?.category || '';
  const candidates = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    return products
      .filter((p) => {
        if (p.articleType === 'lookbook') return false;
        if (compareIds.includes(p.id)) return false;
        if (!q) return true;
        return `${p.title} ${p.brand} ${p.category} ${p.bestFor}`
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) => {
        const aSame = primaryCategory && a.category === primaryCategory ? 0 : 1;
        const bSame = primaryCategory && b.category === primaryCategory ? 0 : 1;
        return aSame - bSame;
      });
  }, [products, compareIds, pickerSearch, primaryCategory]);

  useEffect(() => {
    if (!compareModalOpen) {
      setPickerSearch('');
      setShowPickerPanel(false);
      return;
    }
    if (items.length < 2) {
      setShowPickerPanel(true);
    }
    function onKeyDown(e) {
      if (e.key === 'Escape') setCompareModalOpen(false);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [compareModalOpen, items.length, setCompareModalOpen]);

  if (!compareModalOpen || items.length === 0) return null;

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
      : 'grid-cols-3 min-w-[540px] sm:min-w-0';

  function openEditorialFromModal(id) {
    setCompareModalOpen(false);
    navigate(`/review/${id}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function addCandidateToCompare(candidateId) {
    setCompareIds((prev) => {
      const list = Array.isArray(prev) ? prev : [];
      if (list.includes(candidateId) || list.length >= 3) return list;
      const next = [...list, candidateId];
      if (next.length >= 2) {
        setShowPickerPanel(false);
      }
      return next;
    });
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
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-hairline flex flex-wrap items-center justify-between bg-surface shrink-0 gap-2.5">
          <div>
            <h2 className="text-sm sm:text-lg font-bold text-charcoal">
              Compare Picks ({items.length}/3)
            </h2>
            <p className="text-[11px] text-muted hidden sm:block">
              Compare best-for match and honest verdicts side by side
            </p>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {items.length < 3 && candidates.length > 0 && (
              <button
                type="button"
                onClick={() => setShowPickerPanel((prev) => !prev)}
                className={`px-2.5 sm:px-3 py-1 rounded-full border text-[11px] font-semibold transition-colors ${
                  showPickerPanel
                    ? 'bg-wine text-white border-wine'
                    : 'bg-blush/60 border-wine/25 text-wine hover:bg-wine hover:text-white'
                }`}
              >
                {showPickerPanel ? 'Hide Picker' : '+ Add Product'}
              </button>
            )}
            {items.length >= 2 && (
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
                className="px-2.5 sm:px-3 py-1 rounded-full border border-hairline bg-canvas text-[11px] font-semibold text-charcoal hover:border-wine/40 hover:text-wine transition-colors"
              >
                Share
              </button>
            )}
            <button
              type="button"
              onClick={clearCompare}
              className="px-2.5 sm:px-3 py-1 rounded-full border border-hairline text-[11px] font-medium text-muted hover:text-wine hover:border-wine/40 transition-colors"
            >
              Clear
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

        <div className="overflow-x-auto overflow-y-auto p-3.5 sm:p-6 space-y-4">
          {/* In-Modal Product Picker (allows comparing any product directly without leaving the modal) */}
          {items.length < 3 && showPickerPanel && (
            <div className="rounded-2xl bg-canvas border border-hairline p-3.5 sm:p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-charcoal">
                    {items.length === 1
                      ? 'Pick a product to compare with'
                      : 'Add a 3rd product to compare'}
                  </p>
                  <p className="text-[11px] text-muted">
                    {primaryCategory
                      ? `${primaryCategory} picks shown first`
                      : 'Choose any product below'}
                  </p>
                </div>
                {products.length > 5 && (
                  <input
                    type="search"
                    value={pickerSearch}
                    onChange={(e) => setPickerSearch(e.target.value)}
                    placeholder="Search product or brand..."
                    className="h-8 px-3 text-xs bg-surface border border-hairline rounded-full focus:outline-none focus:border-wine/50 w-full sm:w-52"
                  />
                )}
              </div>

              {candidates.length === 0 ? (
                <p className="text-xs text-muted py-2">
                  No other single-product reviews available to compare.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-48 overflow-y-auto pr-0.5">
                  {candidates.map((cand) => {
                    const sameCat =
                      primaryCategory && cand.category === primaryCategory;
                    return (
                      <button
                        key={cand.id}
                        type="button"
                        onClick={() => addCandidateToCompare(cand.id)}
                        className="text-left rounded-xl bg-surface border border-hairline hover:border-wine/50 p-2 flex items-center gap-2.5 transition-colors group"
                      >
                        <img
                          src={cand.image || SVG_PLACEHOLDER}
                          alt={cand.title}
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = SVG_PLACEHOLDER;
                          }}
                          className="w-10 h-11 rounded-lg object-cover bg-blush/40 shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1">
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted truncate">
                              {cand.brand}
                            </p>
                            {sameCat && (
                              <span className="px-1.5 py-0.2 rounded-full bg-blush text-wine text-[9px] font-bold shrink-0">
                                Same
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-semibold text-charcoal truncate group-hover:text-wine">
                            {cand.title}
                          </p>
                        </div>
                        <span className="px-2 py-1 rounded-lg bg-canvas border border-hairline group-hover:bg-wine group-hover:text-white group-hover:border-wine text-[11px] font-semibold text-charcoal shrink-0 transition-colors">
                          + Add
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Side-by-side Cards (2 columns fits cleanly on mobile with zero sideways scroll) */}
          <div className={`grid ${colsClass} gap-2.5 sm:gap-5`}>
            {items.map((p) => {
              const buyPoint =
                Array.isArray(p.buyIf) && p.buyIf[0] ? p.buyIf[0] : p.bestFor;
              const skipPoint = Array.isArray(p.skipIf) ? p.skipIf[0] : p.skipIf;
              const isBestValue = minPrice !== null && Number(p.price) === minPrice;

              return (
                <div
                  key={p.id}
                  className="relative rounded-2xl border border-hairline bg-canvas/50 p-2.5 sm:p-4 flex flex-col justify-between gap-3 sm:gap-4"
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
                    className="absolute top-2 right-2 z-10 w-6 h-6 rounded-full bg-surface/90 border border-hairline text-muted hover:text-wine hover:border-wine/40 text-xs font-bold flex items-center justify-center shadow-xs transition-colors"
                  >
                    &times;
                  </button>

                  <div className="space-y-2.5 sm:space-y-3">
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
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-muted truncate">
                        {p.brand} &bull; {p.category}
                      </p>
                      <h3
                        onClick={() => openEditorialFromModal(p.id)}
                        className="text-xs sm:text-sm font-bold text-charcoal leading-snug mt-0.5 cursor-pointer hover:text-wine transition-colors line-clamp-2"
                      >
                        {p.title}
                      </h3>
                      {Number(p.price) > 0 && (
                        <p className="text-sm sm:text-base font-bold tabular-nums-lining text-wine mt-1">
                          {formatINR(p.price)}
                        </p>
                      )}
                    </div>
                    <div className="space-y-2 pt-2 border-t border-hairline text-[11px] sm:text-xs">
                      <div>
                        <p className="text-[9px] sm:text-[10px] font-semibold uppercase tracking-wider text-muted">
                          Best For
                        </p>
                        <p className="text-charcoal font-medium mt-0.5">{p.bestFor}</p>
                      </div>
                      <div>
                        <p className="text-[9px] sm:text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
                          Worth Buying If
                        </p>
                        <p className="text-charcoal/90 mt-0.5 leading-snug">{buyPoint}</p>
                      </div>
                      {skipPoint && (
                        <div>
                          <p className="text-[9px] sm:text-[10px] font-semibold uppercase tracking-wider text-amber-700">
                            Skip If
                          </p>
                          <p className="text-charcoal/85 mt-0.5 leading-snug">
                            {skipPoint}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1.5 sm:space-y-2">
                    <button
                      type="button"
                      onClick={() => openEditorialFromModal(p.id)}
                      className="w-full h-8 rounded-xl border border-hairline bg-surface hover:border-wine/40 text-charcoal text-[11px] font-semibold transition-colors"
                    >
                      Read Review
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
                        className="w-full h-9 rounded-xl bg-wine hover:bg-wineHover text-white text-[11px] sm:text-xs font-semibold transition-colors"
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
