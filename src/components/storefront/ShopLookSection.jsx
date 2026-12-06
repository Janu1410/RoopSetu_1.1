import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { SVG_PLACEHOLDER } from '../../data/catalog';
import { formatINR, openAffiliateLink } from '../../utils/format';
import { useCatalog } from '../../context/CatalogContext';

export default function ShopLookSection({ lookSlides }) {
  const { products, showToast } = useCatalog();
  const [selectedSlideIdx, setSelectedSlideIdx] = useState(0);
  const [activePinId, setActivePinId] = useState(null);
  const [showPins, setShowPins] = useState(true);

  if (!Array.isArray(lookSlides) || lookSlides.length === 0) return null;

  const currentLook = lookSlides[selectedSlideIdx] || lookSlides[0];
  const spots = Array.isArray(currentLook.hotspots) ? currentLook.hotspots : [];

  function resolveSpot(spot) {
    const linked = spot.productId
      ? products.find((p) => p.id === spot.productId)
      : null;
    return {
      id: spot.id,
      x: spot.x,
      y: spot.y,
      productId: linked ? linked.id : spot.productId || '',
      label: linked ? linked.title : spot.label,
      brand: linked ? linked.brand : spot.brand,
      price: linked ? linked.price : spot.price,
      image: linked ? linked.image : spot.image,
      store: linked ? linked.primaryStore : spot.store || 'Store',
      buyUrl: linked ? linked.primaryUrl : spot.buyUrl,
    };
  }

  const resolvedSpots = spots.map(resolveSpot);

  return (
    <section id="shop-the-look" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="space-y-1">
          <p className="editorial-eyebrow">Styled Look &bull; Multi-Product Guide</p>
          <h2 className="editorial-h2">
            {currentLook.caption || 'Shop the Complete Look'}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          {lookSlides.length > 1 && (
            <div className="flex items-center gap-1.5">
              {lookSlides.map((s, idx) => (
                <button
                  key={s.id || idx}
                  type="button"
                  onClick={() => {
                    setSelectedSlideIdx(idx);
                    setActivePinId(null);
                  }}
                  className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                    idx === selectedSlideIdx
                      ? 'bg-wine text-white border-wine'
                      : 'bg-surface text-charcoal border-hairline hover:border-wine/40'
                  }`}
                >
                  {s.caption || `Look ${idx + 1}`}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => setShowPins((prev) => !prev)}
            className="px-3 py-1 rounded-full border border-hairline bg-surface hover:border-wine/40 text-xs font-medium text-charcoal transition-colors"
          >
            {showPins ? 'Hide Tags' : 'Show Tags'}
          </button>
        </div>
      </div>

      <div className="bg-surface rounded-3xl border border-hairline overflow-hidden shadow-xs">
        <div className="grid grid-cols-1 md:grid-cols-12">
          {/* Interactive Look Image with Numbered Hotspot Pins */}
          <div className="md:col-span-7 relative bg-blush/30 aspect-[4/5] md:aspect-auto md:min-h-[420px] overflow-hidden select-none">
            <img
              src={currentLook.url || SVG_PLACEHOLDER}
              alt={currentLook.caption || 'Shop the Look'}
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = SVG_PLACEHOLDER;
              }}
              onClick={() => setActivePinId(null)}
              className="w-full h-full object-cover"
            />

            {showPins &&
              resolvedSpots.map((spot, idx) => {
                const isActive = activePinId === spot.id;
                const alignRight = spot.x > 55;
                const placeAbove = spot.y > 60;

                return (
                  <div
                    key={spot.id}
                    style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 z-20"
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActivePinId(isActive ? null : spot.id);
                      }}
                      aria-label={`Inspect ${spot.label}`}
                      className={`w-7 h-7 rounded-full text-xs font-bold tabular-nums-lining flex items-center justify-center shadow-lg transition-transform ${
                        isActive
                          ? 'bg-wine text-white scale-110 ring-4 ring-white/80'
                          : 'bg-surface/95 text-wine hover:scale-110 ring-2 ring-wine/60'
                      }`}
                    >
                      {idx + 1}
                    </button>

                    {isActive && (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className={`absolute z-30 w-56 bg-surface rounded-2xl border border-hairline shadow-2xl p-3 space-y-2 animate-slide-up ${
                          alignRight ? 'right-0' : 'left-0'
                        } ${placeAbove ? 'bottom-full mb-2' : 'top-full mt-2'}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            {spot.brand && (
                              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted truncate">
                                {spot.brand}
                              </p>
                            )}
                            <p className="text-xs font-semibold text-charcoal leading-snug line-clamp-2">
                              {spot.label}
                            </p>
                          </div>
                          {spot.price > 0 && (
                            <span className="text-xs font-bold tabular-nums-lining text-wine shrink-0">
                              {formatINR(spot.price)}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5">
                          {spot.productId && (
                            <Link
                              to={`/review/${spot.productId}`}
                              className="flex-1 h-7 rounded-lg border border-hairline bg-canvas hover:border-wine/40 text-[11px] font-semibold text-charcoal inline-flex items-center justify-center"
                            >
                              Review
                            </Link>
                          )}
                          {spot.buyUrl && (
                            <button
                              type="button"
                              onClick={() =>
                                openAffiliateLink(
                                  spot.store || 'Store',
                                  spot.buyUrl,
                                  spot.label,
                                  showToast,
                                  spot.productId
                                )
                              }
                              className="flex-1 h-7 rounded-lg bg-wine hover:bg-wineHover text-white text-[11px] font-semibold inline-flex items-center justify-center"
                            >
                              Buy ↗
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
          </div>

          {/* Right List: Tagged Products in This Look */}
          <div className="md:col-span-5 p-4 sm:p-5 flex flex-col justify-between bg-canvas/40 border-t md:border-t-0 md:border-l border-hairline space-y-3">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-charcoal">
                  Products in This Look ({resolvedSpots.length})
                </p>
                <span className="text-[11px] text-muted">Tap a number or card</span>
              </div>

              <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-0.5">
                {resolvedSpots.map((spot, idx) => {
                  const isActive = activePinId === spot.id;
                  return (
                    <div
                      key={spot.id}
                      onMouseEnter={() => setActivePinId(spot.id)}
                      onClick={() => setActivePinId(spot.id)}
                      className={`rounded-2xl border p-3 bg-surface transition-all cursor-pointer space-y-2.5 ${
                        isActive
                          ? 'border-wine ring-2 ring-wine/15 shadow-xs'
                          : 'border-hairline hover:border-gold/60'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`w-6 h-6 rounded-full text-[11px] font-bold tabular-nums-lining flex items-center justify-center shrink-0 ${
                            isActive
                              ? 'bg-wine text-white'
                              : 'bg-blush text-wine'
                          }`}
                        >
                          {idx + 1}
                        </span>
                        {spot.image && (
                          <img
                            src={spot.image}
                            alt={spot.label}
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                            }}
                            className="w-10 h-11 rounded-lg object-cover bg-blush/40 shrink-0"
                          />
                        )}
                        <div className="flex-1 min-w-0">
                          {spot.brand && (
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted truncate">
                              {spot.brand}
                            </p>
                          )}
                          <h3 className="text-xs font-semibold text-charcoal leading-snug line-clamp-2">
                            {spot.label}
                          </h3>
                          {spot.price > 0 && (
                            <p className="text-xs font-bold tabular-nums-lining text-wine mt-0.5">
                              {formatINR(spot.price)}
                            </p>
                          )}
                        </div>
                      </div>

                      {(spot.productId || spot.buyUrl) && (
                        <div className="flex items-center gap-2 pt-1">
                          {spot.productId && (
                            <Link
                              to={`/review/${spot.productId}`}
                              onClick={(e) => e.stopPropagation()}
                              className="flex-1 h-8 rounded-xl border border-hairline bg-canvas hover:border-wine/40 text-charcoal text-[11px] font-semibold inline-flex items-center justify-center transition-colors"
                            >
                              Read Review
                            </Link>
                          )}
                          {spot.buyUrl && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openAffiliateLink(
                                  spot.store || 'Store',
                                  spot.buyUrl,
                                  spot.label,
                                  showToast,
                                  spot.productId
                                );
                              }}
                              className="flex-1 h-8 rounded-xl bg-wine hover:bg-wineHover text-white text-[11px] font-semibold inline-flex items-center justify-center transition-colors"
                            >
                              Buy on {spot.store || 'Store'} ↗
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
