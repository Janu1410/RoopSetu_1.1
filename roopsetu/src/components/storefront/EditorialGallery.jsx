import React, { useEffect, useState } from 'react';
import { SVG_PLACEHOLDER } from '../../data/catalog';

export default function EditorialGallery({
  product,
  slides,
  onJumpToLook,
}) {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    setActiveIndex(0);
  }, [product.id]);

  const safeSlides =
    slides.length > 0
      ? slides
      : [{ id: 'cover', url: SVG_PLACEHOLDER, caption: '', hotspots: [] }];

  const current = safeSlides[activeIndex] || safeSlides[0];
  const hasMultiple = safeSlides.length > 1;
  const hasHotspots = Array.isArray(current.hotspots) && current.hotspots.length > 0;

  function goPrev(e) {
    e.stopPropagation();
    setActiveIndex((prev) => (prev - 1 + safeSlides.length) % safeSlides.length);
  }

  function goNext(e) {
    e.stopPropagation();
    setActiveIndex((prev) => (prev + 1) % safeSlides.length);
  }

  return (
    <div className="md:col-span-5 bg-blush/30 flex flex-col">
      {/* Main Active Image */}
      <div className="relative bg-blush/40 aspect-[4/3] md:aspect-auto md:flex-1 md:min-h-[380px] overflow-hidden group">
        <img
          src={current.url || SVG_PLACEHOLDER}
          alt={current.caption ? `${product.title} — ${current.caption}` : product.title}
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = SVG_PLACEHOLDER;
          }}
          className="w-full h-full object-cover transition-opacity duration-200"
        />

        {/* Top Badges */}
        <div className="absolute top-3.5 left-3.5 flex flex-wrap items-center gap-1.5">
          <span className="px-3 py-1 rounded-full bg-surface/95 backdrop-blur-md text-[11px] font-semibold tracking-[0.04em] text-wine shadow-xs">
            {product.bestFor}
          </span>
          <span className="px-3 py-1 rounded-full bg-charcoal/80 backdrop-blur-md text-[11px] font-medium tracking-[0.02em] text-white">
            {product.category}
          </span>
        </div>

        {/* Prev / Next Controls */}
        {hasMultiple && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous photo"
              className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-surface/90 backdrop-blur-md border border-hairline text-charcoal hover:text-wine flex items-center justify-center shadow-xs transition-all sm:opacity-0 sm:group-hover:opacity-100"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next photo"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-surface/90 backdrop-blur-md border border-hairline text-charcoal hover:text-wine flex items-center justify-center shadow-xs transition-all sm:opacity-0 sm:group-hover:opacity-100"
            >
              ›
            </button>
          </>
        )}

        {/* Bottom Caption / Shop Look Pill & Slide Counter */}
        <div className="absolute bottom-3 inset-x-3 flex items-center justify-between gap-2 pointer-events-none">
          <div className="flex items-center gap-1.5 min-w-0">
            {current.caption && (
              <span className="px-2.5 py-1 rounded-full bg-charcoal/80 backdrop-blur-md text-[11px] font-medium text-white truncate">
                {current.caption}
              </span>
            )}
            {hasHotspots && onJumpToLook && (
              <button
                type="button"
                onClick={() => onJumpToLook(current.id)}
                className="pointer-events-auto px-2.5 py-1 rounded-full bg-wine hover:bg-wineHover text-white text-[11px] font-semibold shadow-xs transition-colors shrink-0"
              >
                Shop This Look ({current.hotspots.length}) &darr;
              </button>
            )}
          </div>

          {hasMultiple && (
            <span className="px-2.5 py-0.5 rounded-full bg-surface/90 backdrop-blur-md text-[11px] font-semibold tabular-nums-lining text-charcoal shadow-xs shrink-0">
              {activeIndex + 1} / {safeSlides.length}
            </span>
          )}
        </div>
      </div>

      {/* Thumbnail Strip (only shown when 2+ images exist) */}
      {hasMultiple && (
        <div className="p-3 bg-surface border-t border-hairline flex items-center gap-2 overflow-x-auto no-scrollbar">
          {safeSlides.map((slide, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={slide.id || idx}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`View photo ${idx + 1}${slide.caption ? `: ${slide.caption}` : ''}`}
                className={`relative w-14 h-16 rounded-xl overflow-hidden shrink-0 border-2 transition-all ${
                  active
                    ? 'border-wine ring-2 ring-wine/20'
                    : 'border-transparent opacity-75 hover:opacity-100'
                }`}
              >
                <img
                  src={slide.url || SVG_PLACEHOLDER}
                  alt={slide.caption || `Gallery photo ${idx + 1}`}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = SVG_PLACEHOLDER;
                  }}
                  className="w-full h-full object-cover"
                />
                {Array.isArray(slide.hotspots) && slide.hotspots.length > 0 && (
                  <span
                    title="Shop the Look tags"
                    className="absolute bottom-1 right-1 w-4 h-4 rounded-full bg-wine text-white text-[9px] font-bold flex items-center justify-center shadow-xs"
                  >
                    {slide.hotspots.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
