import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { SVG_PLACEHOLDER } from '../../data/catalog';
import { openAffiliateLink } from '../../utils/format';
import { useCatalog } from '../../context/CatalogContext';
import ShopLookSection from './ShopLookSection';

/**
 * Editorial "Recreate This Look" layout:
 * 1. Big featured look image first at the top (clean uncropped framing + optional angle thumbnails)
 * 2. Clean 2-column grid of Used Products directly below, each with a 1-2 line description,
 *    a "Why This Is Best" callout, and direct store / review actions (prices omitted).
 */
export default function RecreateLookArticle({
  product,
  heroSlides,
  lookSlides,
  renderStoreButtons,
}) {
  const { products, showToast } = useCatalog();
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);

  useEffect(() => {
    setActiveSlideIdx(0);
  }, [product.id]);

  const safeSlides =
    Array.isArray(heroSlides) && heroSlides.length > 0
      ? heroSlides
      : [{ id: 'cover', url: SVG_PLACEHOLDER, caption: 'Recreate Look' }];
  const activeSlide = safeSlides[activeSlideIdx] || safeSlides[0];
  const hasMultipleSlides = safeSlides.length > 1;

  const rawLookItems = Array.isArray(product.lookProducts) ? product.lookProducts : [];
  const usedItems = rawLookItems.map((item, idx) => {
    const linked = item.productId
      ? products.find((p) => p.id === item.productId)
      : null;
    return {
      id: item.id || `look-${idx + 1}`,
      productId: linked ? linked.id : item.productId || '',
      title: item.title || linked?.title || `Product ${idx + 1}`,
      brand: item.brand || linked?.brand || '',
      role: item.role || '',
      image: item.image || linked?.image || '',
      description: item.description || '',
      whyBest: item.whyBest || '',
      store: item.store || linked?.primaryStore || 'Store',
      buyUrl: item.buyUrl || linked?.primaryUrl || '',
    };
  });

  const recreateSteps = String(product.howToUse || '')
    .split('\n')
    .map((line) => line.replace(/^\d+[\.)]\s*/, '').trim())
    .filter(Boolean);

  function scrollToUsedProducts() {
    document
      .getElementById('used-products')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return (
    <div className="space-y-9 sm:space-y-12">
      {/* 1. Big Featured Actual Recreate Look Hero */}
      <section className="bg-surface rounded-3xl border border-hairline overflow-hidden shadow-xs">
        <div className="relative bg-blush/25 flex items-center justify-center overflow-hidden">
          <img
            src={activeSlide.url || SVG_PLACEHOLDER}
            alt={activeSlide.caption ? `${product.title} — ${activeSlide.caption}` : product.title}
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = SVG_PLACEHOLDER;
            }}
            className="w-full max-h-[540px] object-contain mx-auto"
          />

          <div className="absolute top-3.5 left-3.5 flex flex-wrap items-center gap-1.5">
            <span className="px-3 py-1 rounded-full bg-wine text-white text-[11px] font-semibold tracking-[0.04em] shadow-xs">
              {product.bestFor || 'Recreate Look'}
            </span>
            <span className="px-3 py-1 rounded-full bg-charcoal/80 backdrop-blur-md text-[11px] font-medium text-white">
              {product.category}
            </span>
          </div>

          {hasMultipleSlides && (
            <>
              <button
                type="button"
                onClick={() =>
                  setActiveSlideIdx(
                    (prev) => (prev - 1 + safeSlides.length) % safeSlides.length
                  )
                }
                aria-label="Previous look photo"
                className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-surface/90 backdrop-blur-md border border-hairline text-charcoal hover:text-wine flex items-center justify-center shadow-xs"
              >
                ‹
              </button>
              <button
                type="button"
                onClick={() =>
                  setActiveSlideIdx((prev) => (prev + 1) % safeSlides.length)
                }
                aria-label="Next look photo"
                className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-surface/90 backdrop-blur-md border border-hairline text-charcoal hover:text-wine flex items-center justify-center shadow-xs"
              >
                ›
              </button>
            </>
          )}
        </div>

        {hasMultipleSlides && (
          <div className="px-4 py-2.5 bg-canvas/70 border-t border-hairline flex items-center gap-2 overflow-x-auto no-scrollbar">
            {safeSlides.map((slide, idx) => (
              <button
                key={slide.id || idx}
                type="button"
                onClick={() => setActiveSlideIdx(idx)}
                className={`relative w-14 h-14 rounded-xl overflow-hidden shrink-0 border-2 transition-all ${
                  idx === activeSlideIdx
                    ? 'border-wine ring-2 ring-wine/20'
                    : 'border-transparent opacity-75 hover:opacity-100'
                }`}
              >
                <img
                  src={slide.url || SVG_PLACEHOLDER}
                  alt={slide.caption || `Look angle ${idx + 1}`}
                  className="w-full h-full object-cover"
                />
              </button>
            ))}
          </div>
        )}

        <div className="p-6 sm:p-8 lg:p-10 border-t border-hairline space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="editorial-eyebrow">
              {product.brand} &bull; Recreate This Look
            </span>
            {product.updatedAt && (
              <span className="text-[11px] text-muted">
                Verified: {product.updatedAt} &bull; {product.readTime || '2 min read'}
              </span>
            )}
          </div>

          <h1 className="editorial-h1">{product.articleHeadline}</h1>

          <p className="text-sm sm:text-base text-bodyInk/85 leading-[1.7] max-w-3xl">
            {product.introStory}
          </p>

          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            {usedItems.length > 0 && (
              <button
                type="button"
                onClick={scrollToUsedProducts}
                className="px-5 h-11 rounded-xl bg-charcoal hover:bg-wine text-white text-[13px] sm:text-sm font-semibold transition-colors inline-flex items-center gap-1.5 shadow-xs"
              >
                See {usedItems.length}{' '}
                {usedItems.length === 1 ? 'Product Used' : 'Products Used'} &darr;
              </button>
            )}
            {renderStoreButtons(
              'px-5 h-11 text-[13px] sm:text-sm tracking-[0.01em]'
            )}
          </div>
        </div>
      </section>

      {/* 2. Used Products Directly Below the Big Recreate Image */}
      {usedItems.length > 0 && (
        <section id="used-products" className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div className="space-y-1">
              <p className="editorial-eyebrow">
                Curated Look Breakdown &bull; {usedItems.length}{' '}
                {usedItems.length === 1 ? 'Product' : 'Products'}
              </p>
              <h2 className="editorial-h2">Products Used to Recreate This Look</h2>
            </div>
            <span className="text-xs text-muted">
              Simple picks, clear reasons, direct store links
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            {usedItems.map((item, idx) => (
              <article
                key={item.id}
                className="bg-surface rounded-2xl border border-hairline p-4 sm:p-5 flex flex-col justify-between gap-4 shadow-xs hover:border-gold/50 transition-colors"
              >
                <div className="space-y-3.5">
                  {/* Product Header Row */}
                  <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-blush text-wine font-brand text-sm font-semibold tabular-nums-lining flex items-center justify-center shrink-0 mt-0.5">
                      {String(idx + 1).padStart(2, '0')}
                    </span>

                    {item.image && (
                      <img
                        src={item.image}
                        alt={item.title}
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                        className="w-14 h-16 rounded-xl object-cover bg-blush/35 border border-hairline shrink-0"
                      />
                    )}

                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {item.brand && (
                          <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                            {item.brand}
                          </span>
                        )}
                        {item.role && (
                          <span className="px-2 py-0.5 rounded-full bg-canvas border border-hairline text-[10px] font-semibold text-charcoal">
                            {item.role}
                          </span>
                        )}
                      </div>
                      <h3 className="text-[15px] font-semibold tracking-[-0.01em] text-charcoal leading-snug">
                        {item.title}
                      </h3>
                    </div>
                  </div>

                  {/* Simple 1-2 Line Description */}
                  {item.description && (
                    <p className="text-sm text-bodyInk/85 leading-[1.6]">
                      {item.description}
                    </p>
                  )}

                  {/* "Why This Is Best" Highlight */}
                  {item.whyBest && (
                    <div className="rounded-xl bg-blush/65 border border-wine/15 px-3.5 py-2.5 space-y-0.5">
                      <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-wine">
                        ★ Why This Is Best
                      </p>
                      <p className="text-xs sm:text-[13px] font-medium text-charcoal leading-relaxed">
                        {item.whyBest}
                      </p>
                    </div>
                  )}
                </div>

                {/* Action Row (No Prices) */}
                {(item.buyUrl || item.productId) && (
                  <div className="flex items-center gap-2 pt-2 border-t border-hairline/70">
                    {item.productId && (
                      <Link
                        to={`/review/${item.productId}`}
                        className="flex-1 h-10 rounded-xl border border-hairline bg-canvas hover:border-wine/40 text-charcoal hover:text-wine text-xs font-semibold inline-flex items-center justify-center transition-colors"
                      >
                        Read Full Review
                      </Link>
                    )}
                    {item.buyUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          openAffiliateLink(
                            item.store || 'Store',
                            item.buyUrl,
                            item.title,
                            showToast,
                            item.productId || product.id
                          )
                        }
                        className="flex-1 h-10 rounded-xl bg-wine hover:bg-wineHover text-white text-xs sm:text-[13px] font-semibold inline-flex items-center justify-center gap-1 transition-colors shadow-xs"
                      >
                        Buy on {item.store || 'Store'} ↗
                      </button>
                    )}
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      {/* 3. Optional Quick Recreate Steps */}
      {recreateSteps.length > 0 && (
        <section className="max-w-3xl mx-auto rounded-2xl bg-surface border border-hairline border-l-[3px] border-l-gold p-6 sm:p-7 space-y-3.5">
          <p className="editorial-eyebrow">
            Quick Steps to Recreate &bull; Stylist Guide
          </p>
          {recreateSteps.length === 1 ? (
            <blockquote className="editorial-tip-quote">
              “{recreateSteps[0]}”
            </blockquote>
          ) : (
            <ol className="space-y-2.5">
              {recreateSteps.map((step, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-3 text-sm text-bodyInk leading-[1.65]"
                >
                  <span className="w-6 h-6 rounded-full bg-blush text-wine text-xs font-bold tabular-nums-lining flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      )}

      {/* 4. Optional Interactive Look Photo Pin Tags */}
      {lookSlides.length > 0 && (
        <div className="max-w-4xl mx-auto">
          <ShopLookSection key={product.id} lookSlides={lookSlides} />
        </div>
      )}
    </div>
  );
}
