import React from 'react';
import { CATEGORY_TABS, SVG_PLACEHOLDER } from '../../../shared/catalogConstants.js';
import { useAdmin } from '../context/AdminContext';
import AdminAnalyticsBar from './AdminAnalyticsBar';

const CATEGORIES = CATEGORY_TABS.filter((c) => c !== 'All');

export default function AdminOverview({
  onOpenEditor,
  onOpenCatalog,
  onOpenInsights,
  onEditProduct,
}) {
  const { products, storefrontUrl } = useAdmin();
  const recentProducts = products.slice(0, 5);
  const lookCount = products.filter((p) => p.articleType === 'lookbook').length;
  const reviewCount = products.length - lookCount;

  const categoryCounts = CATEGORIES.map((cat) => ({
    cat,
    count: products.filter((p) => p.category === cat).length,
  }));

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Quick Actions Banner (Mobile + Desktop friendly) */}
      <section className="bg-surface rounded-2xl border border-hairline p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-wine">
            RoopSetu Studio
          </p>
          <h2 className="text-base sm:text-lg font-bold text-charcoal">
            What would you like to publish today?
          </h2>
          <p className="text-xs text-muted">
            {products.length === 0
              ? 'Start by adding a single product review or a Recreate This Look guide.'
              : `${reviewCount} product ${reviewCount === 1 ? 'review' : 'reviews'} and ${lookCount} look ${lookCount === 1 ? 'guide' : 'guides'} live on your website.`}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onOpenEditor('review')}
            className="h-10 px-4 rounded-xl bg-wine hover:bg-wineHover text-white text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1.5 shadow-xs"
          >
            <span>+ Product Review</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenEditor('lookbook')}
            className="h-10 px-4 rounded-xl border border-wine/30 bg-blush/60 hover:bg-wine hover:text-white text-wine text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1.5"
          >
            <span>+ Recreate Look</span>
          </button>
        </div>
      </section>

      {/* Live Storefront Insights Strip */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between gap-2 px-0.5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-muted">
            Live Insights (Last 30 Days)
          </h2>
          {onOpenInsights && (
            <button
              type="button"
              onClick={onOpenInsights}
              className="text-xs font-semibold text-wine hover:underline"
            >
              Full Insights &rarr;
            </button>
          )}
        </div>
        <AdminAnalyticsBar />
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
        {/* Recent Posts */}
        <section className="lg:col-span-7 bg-surface rounded-2xl border border-hairline p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-hairline pb-3">
            <div>
              <h2 className="text-sm font-bold text-charcoal">Recent Posts</h2>
              <p className="text-[11px] text-muted">
                Latest reviews &amp; look guides published on your site
              </p>
            </div>
            {products.length > 0 && (
              <button
                type="button"
                onClick={onOpenCatalog}
                className="text-xs font-semibold text-wine hover:underline shrink-0"
              >
                View all &rarr;
              </button>
            )}
          </div>

          {recentProducts.length === 0 ? (
            <div className="py-8 text-center space-y-3">
              <p className="text-sm font-semibold text-charcoal">
                No posts published yet
              </p>
              <p className="text-xs text-muted max-w-xs mx-auto">
                Publish a product review or a Recreate This Look post to see it here.
              </p>
              <button
                type="button"
                onClick={() => onOpenEditor('lookbook')}
                className="px-4 py-2 rounded-full bg-wine hover:bg-wineHover text-white text-xs font-semibold transition-colors"
              >
                + Create First Look or Review
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {recentProducts.map((p) => {
                const isLook = p.articleType === 'lookbook';
                return (
                  <div
                    key={p.id}
                    className="p-3 rounded-xl bg-canvas/70 border border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={p.image || SVG_PLACEHOLDER}
                        alt={p.title}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = SVG_PLACEHOLDER;
                        }}
                        className="w-11 h-12 rounded-lg object-cover bg-blush/40 shrink-0"
                      />
                      <div className="flex-1 min-w-0 space-y-0.5">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className={`px-1.5 py-0.5 rounded-full text-[9px] font-bold uppercase shrink-0 ${
                              isLook
                                ? 'bg-blush text-wine'
                                : 'bg-surface border border-hairline text-muted'
                            }`}
                          >
                            {isLook ? 'Look' : 'Review'}
                          </span>
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted truncate">
                            {p.category} &bull; {p.brand}
                          </p>
                        </div>
                        <h3 className="text-xs sm:text-[13px] font-semibold text-charcoal truncate">
                          {p.title}
                        </h3>
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-1.5 shrink-0 pt-1 sm:pt-0 border-t sm:border-t-0 border-hairline/60">
                      {storefrontUrl && (
                        <a
                          href={`${storefrontUrl}/review/${p.id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1.5 rounded-lg border border-hairline bg-surface text-[11px] font-medium text-muted hover:text-wine transition-colors"
                        >
                          View ↗
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => onEditProduct(p)}
                        className="px-3 py-1.5 rounded-lg border border-hairline bg-surface text-[11px] font-semibold text-charcoal hover:border-wine/40 hover:text-wine transition-colors"
                      >
                        Edit
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Category Breakdown */}
        <section className="lg:col-span-5 bg-surface rounded-2xl border border-hairline p-4 sm:p-5 space-y-4">
          <div className="border-b border-hairline pb-3">
            <h2 className="text-sm font-bold text-charcoal">Posts by Category</h2>
            <p className="text-[11px] text-muted">
              Live posts across all 7 beauty &amp; style categories
            </p>
          </div>

          <div className="space-y-2.5">
            {categoryCounts.map(({ cat, count }) => {
              const pct =
                products.length > 0 ? Math.round((count / products.length) * 100) : 0;
              return (
                <div key={cat} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-charcoal">{cat}</span>
                    <span className="tabular-nums-lining text-muted">
                      {count} {count === 1 ? 'post' : 'posts'}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-canvas overflow-hidden">
                    <div
                      className="h-full rounded-full bg-wine transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
