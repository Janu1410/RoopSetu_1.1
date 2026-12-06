import React from 'react';
import { CATEGORY_TABS, SVG_PLACEHOLDER } from '../../../shared/catalogConstants.js';
import { STOREFRONT_URL, useAdmin } from '../context/AdminContext';
import AdminAnalyticsBar from './AdminAnalyticsBar';

const CATEGORIES = CATEGORY_TABS.filter((c) => c !== 'All');

function formatINR(num) {
  return '₹' + (Number(num) || 0).toLocaleString('en-IN');
}

export default function AdminOverview({
  onOpenEditor,
  onOpenCatalog,
  onEditProduct,
}) {
  const { products } = useAdmin();
  const recentProducts = products.slice(0, 5);

  const categoryCounts = CATEGORIES.map((cat) => ({
    cat,
    count: products.filter((p) => p.category === cat).length,
  }));

  return (
    <div className="space-y-6">
      <AdminAnalyticsBar />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Recent Products */}
        <section className="lg:col-span-7 bg-surface rounded-2xl border border-hairline p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-hairline pb-3">
            <div>
              <h2 className="text-sm font-bold text-charcoal">Recent Reviews</h2>
              <p className="text-[11px] text-muted">
                Latest products published to your storefront
              </p>
            </div>
            {products.length > 0 && (
              <button
                type="button"
                onClick={onOpenCatalog}
                className="text-xs font-semibold text-wine hover:underline"
              >
                View all &rarr;
              </button>
            )}
          </div>

          {recentProducts.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <p className="text-sm font-semibold text-charcoal">
                No products added yet
              </p>
              <p className="text-xs text-muted max-w-xs mx-auto">
                Add your first product &amp; editorial review to make it visible on the storefront.
              </p>
              <button
                type="button"
                onClick={onOpenEditor}
                className="px-4 py-2 rounded-full bg-wine hover:bg-wineHover text-white text-xs font-semibold transition-colors"
              >
                + Add First Review
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {recentProducts.map((p) => (
                <div
                  key={p.id}
                  className="p-2.5 rounded-xl bg-canvas/70 border border-hairline flex items-center gap-3"
                >
                  <img
                    src={p.image || SVG_PLACEHOLDER}
                    alt={p.title}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = SVG_PLACEHOLDER;
                    }}
                    className="w-11 h-12 rounded-lg object-cover bg-blush/40 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-muted truncate">
                      {p.category} &bull; {p.brand}
                    </p>
                    <h3 className="text-xs font-semibold text-charcoal truncate">
                      {p.title}
                    </h3>
                    {Number(p.price) > 0 && (
                      <p className="text-xs font-bold tabular-nums-lining text-wine">
                        {formatINR(p.price)}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <a
                      href={`${STOREFRONT_URL}/review/${p.id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1 rounded-lg border border-hairline bg-surface text-[11px] font-medium text-muted hover:text-wine transition-colors"
                    >
                      Live ↗
                    </a>
                    <button
                      type="button"
                      onClick={() => onEditProduct(p)}
                      className="px-2.5 py-1 rounded-lg border border-hairline bg-surface text-[11px] font-medium text-charcoal hover:border-wine/40 hover:text-wine transition-colors"
                    >
                      Edit
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Category Breakdown */}
        <section className="lg:col-span-5 bg-surface rounded-2xl border border-hairline p-5 space-y-4">
          <div className="border-b border-hairline pb-3">
            <h2 className="text-sm font-bold text-charcoal">Category Coverage</h2>
            <p className="text-[11px] text-muted">
              Live reviews across all 7 RoopSetu categories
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
                      {count} {count === 1 ? 'review' : 'reviews'}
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
