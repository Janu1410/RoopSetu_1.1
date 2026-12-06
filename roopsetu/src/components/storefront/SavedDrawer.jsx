import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { SVG_PLACEHOLDER } from '../../data/catalog';
import { formatINR, openAffiliateLink } from '../../utils/format';
import { useCatalog } from '../../context/CatalogContext';

export default function SavedDrawer() {
  const navigate = useNavigate();
  const {
    products,
    savedIds,
    compareIds,
    setCompareIds,
    savedDrawerOpen,
    setSavedDrawerOpen,
    setCompareModalOpen,
    toggleSaveProduct,
    openShareLink,
    showToast,
  } = useCatalog();

  useEffect(() => {
    if (!savedDrawerOpen) return;
    function onKeyDown(e) {
      if (e.key === 'Escape') setSavedDrawerOpen(false);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [savedDrawerOpen, setSavedDrawerOpen]);

  if (!savedDrawerOpen) return null;

  const items = savedIds
    .map((id) => products.find((p) => p.id === id))
    .filter(Boolean);

  function openEditorialFromSaved(id) {
    setSavedDrawerOpen(false);
    navigate(`/review/${id}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Saved Picks"
      onClick={(e) => {
        if (e.target === e.currentTarget) setSavedDrawerOpen(false);
      }}
      className="fixed inset-0 z-50 bg-charcoal/45 backdrop-blur-[2px] flex justify-end"
    >
      <aside className="w-full max-w-sm bg-canvas h-full shadow-2xl border-l border-hairline flex flex-col animate-slide-right">
        <div className="px-5 py-4 border-b border-hairline bg-surface flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-charcoal">
              Saved Picks{items.length > 0 ? ` (${items.length})` : ''}
            </h2>
            <p className="text-[11px] text-muted">
              Your shortlisted beauty &amp; style favourites
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {items.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  openShareLink({
                    type: 'saved',
                    productIds: items.map((p) => p.id),
                    title: `${items.length} Saved RoopSetu Picks`,
                    subtitle: 'Share your shortlisted beauty & style picks with friends or family.',
                  })
                }
                className="px-2.5 py-1 rounded-full border border-hairline bg-canvas text-[11px] font-semibold text-charcoal hover:border-wine/40 hover:text-wine transition-colors"
              >
                Share
              </button>
            )}
            <button
              type="button"
              onClick={() => setSavedDrawerOpen(false)}
              className="w-8 h-8 rounded-full hover:bg-canvas flex items-center justify-center text-muted hover:text-charcoal transition-colors"
              aria-label="Close Saved Picks"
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

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {items.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <svg
                className="w-7 h-7 text-muted/40 mx-auto"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
              <p className="text-sm font-semibold text-charcoal">No saved picks yet</p>
              <p className="text-xs text-muted">
                Tap the heart icon on any product to save it here.
              </p>
            </div>
          ) : (
            items.map((p) => {
              const compared = compareIds.includes(p.id);
              return (
                <div
                  key={p.id}
                  className="bg-surface rounded-2xl border border-hairline p-3 flex items-center gap-3"
                >
                  <img
                    src={p.image || SVG_PLACEHOLDER}
                    alt={p.title}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = SVG_PLACEHOLDER;
                    }}
                    onClick={() => openEditorialFromSaved(p.id)}
                    className="w-14 h-16 rounded-xl object-cover bg-blush/40 shrink-0 cursor-pointer"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">
                      {p.brand}
                    </p>
                    <h4
                      onClick={() => openEditorialFromSaved(p.id)}
                      className="text-xs font-semibold text-charcoal truncate cursor-pointer hover:text-wine"
                    >
                      {p.title}
                    </h4>
                    {Number(p.price) > 0 && (
                      <p className="text-xs font-bold tabular-nums-lining text-charcoal mt-0.5">
                        {formatINR(p.price)}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-2 mt-2">
                      {p.primaryUrl ? (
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
                          className="px-2.5 py-1 rounded-lg bg-wine hover:bg-wineHover text-white text-[11px] font-semibold"
                        >
                          Buy on {p.primaryStore || 'Store'} ↗
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openEditorialFromSaved(p.id)}
                          className="px-2.5 py-1 rounded-lg bg-wine hover:bg-wineHover text-white text-[11px] font-semibold"
                        >
                          View Look &rarr;
                        </button>
                      )}
                      {p.articleType !== 'lookbook' && (
                        <button
                          type="button"
                          onClick={() => {
                            setCompareIds((prev) => {
                              const rest = (Array.isArray(prev) ? prev : []).filter(
                                (itemId) => itemId !== p.id
                              );
                              return [p.id, ...rest].slice(0, 3);
                            });
                            setSavedDrawerOpen(false);
                            setCompareModalOpen(true);
                          }}
                          className={`px-2 py-1 rounded-lg border text-[11px] font-medium transition-colors ${
                            compared
                              ? 'bg-blush text-wine border-wine/30'
                              : 'bg-canvas text-charcoal/80 border-hairline hover:border-gold/60'
                          }`}
                        >
                          {compared ? '✓ Compare' : 'Compare ⇄'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => toggleSaveProduct(p.id)}
                        className="text-[11px] text-muted hover:text-wine"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </aside>
    </div>
  );
}
