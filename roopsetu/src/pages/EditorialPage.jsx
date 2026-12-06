import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { SVG_PLACEHOLDER } from '../data/catalog';
import { openAffiliateLink, trackVisitOnce } from '../utils/format';
import { useCatalog } from '../context/CatalogContext';
import ProductCard from '../components/storefront/ProductCard';
import EditorialGallery from '../components/storefront/EditorialGallery';
import ShopLookSection from '../components/storefront/ShopLookSection';
import RecreateLookArticle from '../components/storefront/RecreateLookArticle';
import Footer from '../components/Footer';

export default function EditorialPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    products,
    category,
    selectCategory,
    savedIds,
    setCompareIds,
    setCompareModalOpen,
    toggleSaveProduct,
    openShareLink,
    showToast,
  } = useCatalog();

  const [popping, setPopping] = useState(false);
  const [readProgress, setReadProgress] = useState(0);

  const product = products.find((item) => item.id === id);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [id]);

  useEffect(() => {
    if (product) {
      document.title = `${product.title} — RoopSetu Review`;
      trackVisitOnce(`review:${product.id}`, {
        eventType: 'review_view',
        productId: product.id,
        title: product.title,
        path: `/review/${product.id}`,
      });
    }
  }, [product]);

  useEffect(() => {
    function handleScroll() {
      const scrollTop = window.scrollY;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        setReadProgress(0);
        return;
      }
      setReadProgress(Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)));
    }
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [id]);

  if (!product) {
    return (
      <>
        <main className="flex-1 flex items-center justify-center p-6 bg-canvas">
          <div className="max-w-md w-full bg-surface rounded-3xl border border-hairline p-8 text-center space-y-4 shadow-xs animate-slide-up">
            <p className="editorial-eyebrow">Review Not Found</p>
            <h1 className="editorial-h2">This product review is unavailable</h1>
            <p className="text-sm text-muted leading-relaxed">
              It may have been removed or moved to a different link. Browse our latest honest picks instead.
            </p>
            <Link
              to="/"
              className="inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-wine hover:bg-wineHover text-white text-xs font-semibold transition-colors"
            >
              Browse All Picks
            </Link>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  const saved = savedIds.includes(product.id);
  const imgSrc = product.image || SVG_PLACEHOLDER;
  const backLabel = category === 'All' ? 'All Picks' : category;
  const canCompare =
    product.articleType !== 'lookbook' &&
    products.some((item) => item.id !== product.id && item.articleType !== 'lookbook');

  const whyBetter = Array.isArray(product.whyBetter) ? product.whyBetter : [];
  const buyIf = Array.isArray(product.buyIf) ? product.buyIf : [];
  const skipIfList = Array.isArray(product.skipIf)
    ? product.skipIf
    : [product.skipIf].filter(Boolean);

  const related = products
    .filter((item) => item.category === product.category && item.id !== product.id)
    .slice(0, 3);

  const extraGallery = Array.isArray(product.gallery) ? product.gallery : [];
  const heroSlides = [
    ...(product.image
      ? [{ id: 'cover', url: product.image, caption: 'Main Product', hotspots: [] }]
      : []),
    ...extraGallery,
  ];
  const lookSlides = extraGallery.filter(
    (g) => Array.isArray(g.hotspots) && g.hotspots.length > 0
  );

  function scrollToLookSection() {
    document
      .getElementById('shop-the-look')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function renderStoreButtons(sizeClass) {
    return (
      <>
        {product.primaryUrl && (
          <button
            type="button"
            onClick={() =>
              openAffiliateLink(
                product.primaryStore || 'Store',
                product.primaryUrl,
                product.title,
                showToast,
                product.id
              )
            }
            className={`${sizeClass} bg-wine hover:bg-wineHover text-white font-semibold rounded-xl transition-colors inline-flex items-center justify-center gap-1.5 shadow-xs`}
          >
            Buy on {product.primaryStore || 'Store'} ↗
          </button>
        )}
        {product.secondaryUrl && (
          <button
            type="button"
            onClick={() =>
              openAffiliateLink(
                product.secondaryStore || 'Store',
                product.secondaryUrl,
                product.title,
                showToast,
                product.id
              )
            }
            className={`${sizeClass} bg-surface border border-hairline hover:border-wine/40 text-charcoal hover:text-wine font-semibold rounded-xl transition-colors inline-flex items-center justify-center gap-1.5`}
          >
            Buy on {product.secondaryStore || 'Store'} ↗
          </button>
        )}
      </>
    );
  }

  function handleOpenCompare() {
    setCompareIds((prev) => {
      const rest = (Array.isArray(prev) ? prev : []).filter((itemId) => itemId !== product.id);
      return [product.id, ...rest].slice(0, 3);
    });
    setCompareModalOpen(true);
  }

  function handleSaveClick() {
    setPopping(true);
    toggleSaveProduct(product.id);
    setTimeout(() => setPopping(false), 260);
  }

  function handleBackToStorefront() {
    navigate('/');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleViewCategory() {
    selectCategory(product.category);
    navigate(
      product.category && product.category !== 'All'
        ? `/?category=${encodeURIComponent(product.category)}`
        : '/'
    );
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleShareReview() {
    openShareLink({
      type: 'review',
      productIds: [product.id],
      title: product.articleHeadline || product.title,
      subtitle: `${product.brand} — ${product.bestFor}`,
      fallbackUrl: window.location.href,
    });
  }

  return (
    <>
      <section className="flex-1 w-full bg-canvas pb-28 md:pb-20">
        {/* Sticky Top Editorial Bar */}
        <div className="sticky top-0 z-40 bg-canvas/95 backdrop-blur-md border-b border-hairline">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleBackToStorefront}
              className="inline-flex items-center gap-1.5 text-[13px] sm:text-sm font-medium tracking-[0.01em] text-charcoal hover:text-wine transition-colors"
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
                <line x1="19" y1="12" x2="5" y2="12" />
                <polyline points="12 19 5 12 12 5" />
              </svg>
              <span>Back to {backLabel}</span>
            </button>

            <div className="flex items-center gap-2 sm:gap-2.5">
              <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-muted tabular-nums-lining px-2.5 py-1 rounded-full bg-surface border border-hairline">
                <svg
                  className="w-3.5 h-3.5 text-gold"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
                <span>{product.readTime || '2 min read'}</span>
              </span>

              <button
                type="button"
                onClick={handleShareReview}
                aria-label="Share Review"
                title="Share Review"
                className="w-8 h-8 rounded-full border border-hairline bg-surface flex items-center justify-center text-charcoal/75 hover:text-wine hover:border-gold/60 transition-colors"
              >
                <svg
                  className="w-3.5 h-3.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="18" cy="5" r="3" />
                  <circle cx="6" cy="12" r="3" />
                  <circle cx="18" cy="19" r="3" />
                  <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
                  <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
                </svg>
              </button>

              <button
                type="button"
                onClick={handleSaveClick}
                aria-label="Save Product"
                className={`w-8 h-8 rounded-full border ${
                  saved ? 'border-wine/40 bg-blush' : 'border-hairline bg-surface'
                } flex items-center justify-center hover:scale-105 transition-transform ${
                  popping ? 'animate-heart-pop' : ''
                }`}
              >
                <svg
                  className={`w-4 h-4 ${saved ? 'fill-wine text-wine' : 'text-charcoal/75'}`}
                  viewBox="0 0 24 24"
                  fill={saved ? 'currentColor' : 'none'}
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                </svg>
              </button>
            </div>
          </div>
          {/* Reading Progress Indicator */}
          <div className="h-[2px] w-full bg-transparent overflow-hidden">
            <div
              className="h-full bg-wine transition-[width] duration-75"
              style={{ width: `${readProgress}%` }}
            />
          </div>
        </div>

        {/* Editorial Content Container */}
        <article className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 animate-slide-up">
          {product.articleType === 'lookbook' ? (
            <RecreateLookArticle
              product={product}
              heroSlides={heroSlides}
              lookSlides={lookSlides}
              renderStoreButtons={renderStoreButtons}
            />
          ) : (
            <>
              {/* Editorial Hero Card */}
              <div className="bg-surface rounded-3xl border border-hairline overflow-hidden shadow-xs">
                <div className="grid grid-cols-1 md:grid-cols-12">
                  <EditorialGallery
                    key={product.id}
                    product={product}
                    slides={heroSlides}
                    onJumpToLook={lookSlides.length > 0 ? scrollToLookSection : null}
                  />

                  <div className="md:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-center space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="editorial-eyebrow">
                        {product.brand} &bull; RoopSetu Review
                      </span>
                      <span className="sm:hidden text-[11px] text-muted tabular-nums-lining">
                        {product.readTime || '2 min read'}
                      </span>
                    </div>
                    <h1 className="editorial-h1">{product.articleHeadline}</h1>
                    <p className="text-sm sm:text-[15px] text-muted leading-[1.65]">
                      {product.quickVerdict || product.title}
                    </p>
                    <p className="text-xs sm:text-sm font-semibold text-charcoal pt-1">
                      {product.title}
                    </p>
                    {product.updatedAt && (
                      <p className="text-[11px] text-muted">
                        Review verified: {product.updatedAt}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-2.5 pt-2">
                      {renderStoreButtons(
                        'flex-1 sm:flex-none px-5 h-11 text-[13px] sm:text-sm tracking-[0.01em]'
                      )}
                      {canCompare && (
                        <button
                          type="button"
                          onClick={handleOpenCompare}
                          className="w-full sm:w-auto px-4 h-11 rounded-xl border border-hairline bg-canvas hover:border-wine/40 text-charcoal hover:text-wine text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <span>Compare with another pick</span>
                          <span aria-hidden="true">⇄</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Centered Comfortable Reading Column */}
              <div className="max-w-3xl mx-auto pt-9 sm:pt-12 space-y-10 sm:space-y-12">
                {/* Section 1: The Real Take */}
                <section className="space-y-3">
                  <p className="editorial-eyebrow">The Real Take</p>
                  <p className="editorial-prose editorial-dropcap">{product.introStory}</p>
                </section>

                {/* Section 2: Why This One Is Actually Better */}
                <section className="space-y-4">
                  <div className="space-y-1.5">
                    <p className="editorial-eyebrow">What Sets It Apart</p>
                    <h2 className="editorial-h2">Why This One Is Actually Better</h2>
                  </div>
                  <div className="space-y-3">
                    {whyBetter.map((pt, idx) => (
                      <div
                        key={`${pt.title}-${idx}`}
                        className="bg-surface rounded-2xl border border-hairline p-4 sm:p-5 flex items-start gap-3.5"
                      >
                        <span className="w-7 h-7 rounded-full bg-blush text-wine font-brand text-base font-semibold tabular-nums-lining flex items-center justify-center shrink-0 mt-0.5">
                          {idx + 1}
                        </span>
                        <div className="space-y-1">
                          <h3 className="text-[15px] font-semibold tracking-[-0.01em] text-charcoal">
                            {pt.title}
                          </h3>
                          <p className="text-sm text-bodyInk/85 leading-[1.65]">{pt.detail}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Section 3: Honest Verdict (2-Column Card) */}
                <section className="space-y-4">
                  <div className="space-y-1.5">
                    <p className="editorial-eyebrow">Honest Verdict</p>
                    <h2 className="editorial-h2">Should You Actually Buy It?</h2>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="rounded-2xl bg-sageTint border border-emerald-200/70 p-5 sm:p-6 space-y-3.5">
                      <h3 className="text-[15px] font-semibold tracking-[-0.01em] text-emerald-950">
                        Worth Buying If…
                      </h3>
                      <ul className="space-y-2.5">
                        {buyIf.map((pt, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-2.5 text-sm text-bodyInk leading-[1.6]"
                          >
                            <span className="w-2 h-2 rounded-full bg-emerald-600 shrink-0 mt-2" />
                            <span>{pt}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-2xl bg-amberTint border border-amber-200/80 p-5 sm:p-6 space-y-3.5">
                      <h3 className="text-[15px] font-semibold tracking-[-0.01em] text-amber-950">
                        Skip It If…
                      </h3>
                      <ul className="space-y-2.5">
                        {skipIfList.map((pt, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-2.5 text-sm text-bodyInk leading-[1.6]"
                          >
                            <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0 mt-2" />
                            <span>{pt}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </section>

                {/* Section 4: How to Get the Best Results */}
                <section className="rounded-2xl bg-surface border border-hairline border-l-[3px] border-l-gold p-6 sm:p-7 space-y-2.5">
                  <p className="editorial-eyebrow">
                    How to Get the Best Results &bull; Beautician’s Tip
                  </p>
                  <blockquote className="editorial-tip-quote">
                    “{product.howToUse}”
                  </blockquote>
                </section>

                {/* Section 4.5: Interactive Bridal / Styled Look (Multi-Product Photo Tags) */}
                {lookSlides.length > 0 && (
                  <ShopLookSection key={product.id} lookSlides={lookSlides} />
                )}

                {/* Section 5: Ready to Try It? Editorial CTA Card */}
                <section className="bg-surface rounded-2xl border border-hairline p-4 sm:p-6 space-y-4 shadow-xs">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <img
                        src={imgSrc}
                        alt={product.title}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = SVG_PLACEHOLDER;
                        }}
                        className="w-16 h-20 rounded-xl object-cover bg-blush/40 shrink-0"
                      />
                      <div className="min-w-0 space-y-0.5">
                        <p className="editorial-eyebrow">Ready to Try It?</p>
                        <h3 className="text-sm sm:text-[15px] font-semibold tracking-[-0.01em] text-charcoal leading-snug">
                          {product.title}
                        </h3>
                        <p className="text-xs font-medium text-muted">{product.brand}</p>
                      </div>
                    </div>
                    <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
                      {renderStoreButtons(
                        'flex-1 sm:flex-none px-4 h-10 text-[13px] tracking-[0.01em]'
                      )}
                      {canCompare && (
                        <button
                          type="button"
                          onClick={handleOpenCompare}
                          className="w-full sm:w-auto px-3.5 h-10 rounded-xl border border-hairline bg-canvas hover:border-wine/40 text-charcoal hover:text-wine text-xs font-semibold inline-flex items-center justify-center gap-1 transition-colors"
                        >
                          Compare ⇄
                        </button>
                      )}
                    </div>
                  </div>
                </section>
              </div>
            </>
          )}

          {/* Section 6: More Picks in [Category] */}
          {related.length > 0 && (
            <section className="pt-12 sm:pt-14 mt-10 border-t border-hairline space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="editorial-h2">More Picks in {product.category}</h2>
                <button
                  type="button"
                  onClick={handleViewCategory}
                  className="text-[13px] font-semibold text-wine hover:underline"
                >
                  View all &rarr;
                </button>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5">
                {related.map((item) => (
                  <ProductCard key={item.id} product={item} />
                ))}
              </div>
            </section>
          )}
        </article>

        {/* Mobile Sticky Bottom Buy Bar (< md) */}
        <div className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-surface/95 backdrop-blur-md border-t border-hairline px-4 py-3 shadow-[0_-8px_24px_rgba(31,27,24,0.08)]">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted truncate">
                {product.brand}
              </p>
              <p className="text-xs font-semibold text-charcoal truncate">
                {product.title}
              </p>
            </div>
            {product.primaryUrl ? (
              <button
                type="button"
                onClick={() =>
                  openAffiliateLink(
                    product.primaryStore || 'Store',
                    product.primaryUrl || '',
                    product.title,
                    showToast,
                    product.id
                  )
                }
                className="px-5 h-10 rounded-xl bg-wine hover:bg-wineHover text-white text-[13px] font-semibold tracking-[0.01em] transition-colors shrink-0"
              >
                Buy on {product.primaryStore || 'Store'} ↗
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  document
                    .getElementById('used-products')
                    ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }
                className="px-5 h-10 rounded-xl bg-wine hover:bg-wineHover text-white text-[13px] font-semibold tracking-[0.01em] transition-colors shrink-0"
              >
                View {(product.lookProducts || []).length} Products &uarr;
              </button>
            )}
          </div>
        </div>
      </section>

      <Footer />
    </>
  );
}
