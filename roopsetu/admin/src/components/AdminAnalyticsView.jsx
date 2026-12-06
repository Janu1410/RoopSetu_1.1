import React from 'react';
import { useAdmin } from '../context/AdminContext';
import AdminAnalyticsBar from './AdminAnalyticsBar';

const RANGE_OPTIONS = [
  { label: 'Today', days: 1 },
  { label: '7 Days', days: 7 },
  { label: '30 Days', days: 30 },
  { label: 'All Time', days: 0 },
];

const CHANNEL_LABELS = {
  whatsapp: 'WhatsApp',
  copy: 'Copy Link',
  native: 'Phone Share Menu',
};

export default function AdminAnalyticsView() {
  const {
    storefrontUrl,
    analytics,
    analyticsDays,
    changeAnalyticsRange,
    refreshAnalytics,
  } = useAdmin();

  const dailyTrend = analytics.dailyTrend || [];
  const productFunnel = analytics.productFunnel || [];
  const shareChannels = analytics.shareChannels || [];
  const trafficSources = analytics.trafficSources || [];
  const storeBreakdown = analytics.storeBreakdown || [];
  const topShares = analytics.shares?.topShares || [];

  const maxDailyActivity = Math.max(
    1,
    ...dailyTrend.map((d) => Math.max(d.views || 0, d.visitors || 0, d.clicks || 0))
  );

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Header + Time Range Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm sm:text-base font-bold text-charcoal">
              Live Storefront Insights
            </h2>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sageTint text-emerald-800 text-[10px] font-bold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
              Live
            </span>
          </div>
          <p className="text-[11px] text-muted mt-0.5">
            See which reviews &amp; looks people read, save, share, and click to buy
          </p>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {RANGE_OPTIONS.map((opt) => {
            const active = analyticsDays === opt.days;
            return (
              <button
                key={opt.days}
                type="button"
                onClick={() => changeAnalyticsRange(opt.days)}
                className={`h-8 px-3 rounded-full text-xs font-medium border shrink-0 transition-colors ${
                  active
                    ? 'bg-wine text-white border-wine'
                    : 'bg-surface text-charcoal border-hairline hover:border-wine/40'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => refreshAnalytics(analyticsDays)}
            className="h-8 px-3 rounded-full border border-hairline bg-canvas hover:border-wine/40 hover:text-wine text-xs font-medium text-charcoal shrink-0 transition-colors"
          >
            Refresh
          </button>
        </div>
      </div>

      {/* Top Live KPI Cards */}
      <AdminAnalyticsBar />

      {/* Daily Activity Trend Chart */}
      <section className="bg-surface rounded-2xl border border-hairline p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
          <div>
            <h3 className="text-sm font-bold text-charcoal">Daily Activity</h3>
            <p className="text-[11px] text-muted">
              Daily post views compared with buy button clicks
            </p>
          </div>
          <div className="flex items-center gap-4 text-[11px] text-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-gold/75" />
              Views
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-wine" />
              Buy Clicks
            </span>
          </div>
        </div>

        {dailyTrend.length === 0 ? (
          <p className="text-xs text-muted py-6 text-center">No live activity recorded yet.</p>
        ) : (
          <div className="grid grid-flow-col auto-cols-fr gap-1.5 sm:gap-2.5 items-end h-36 pt-2">
            {dailyTrend.map((day) => {
              const viewsH = Math.round(((day.views || 0) / maxDailyActivity) * 100);
              const clicksH = Math.round(((day.clicks || 0) / maxDailyActivity) * 100);
              const shortDate = day.date.slice(5);
              return (
                <div
                  key={day.date}
                  title={`${day.date}: ${day.visitors} visitors, ${day.views} views, ${day.shares} shares, ${day.clicks} buy clicks`}
                  className="flex flex-col items-center gap-1.5 h-full justify-end min-w-0"
                >
                  <div className="w-full flex items-end justify-center gap-0.5 sm:gap-1 h-24">
                    <div
                      className="w-2 sm:w-3 rounded-t bg-gold/75 transition-all"
                      style={{ height: `${Math.max(day.views > 0 ? 8 : 2, viewsH)}%` }}
                    />
                    <div
                      className="w-2 sm:w-3 rounded-t bg-wine transition-all"
                      style={{ height: `${Math.max(day.clicks > 0 ? 8 : 2, clicksH)}%` }}
                    />
                  </div>
                  <span className="text-[9px] sm:text-[10px] text-muted tabular-nums-lining truncate">
                    {shortDate}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Top Performing Posts — Stacked Mobile Cards + Desktop Table */}
      <section className="bg-surface rounded-2xl border border-hairline p-4 sm:p-5 space-y-4">
        <div className="border-b border-hairline pb-3">
          <h3 className="text-sm font-bold text-charcoal">
            Post Performance
          </h3>
          <p className="text-[11px] text-muted">
            How visitors interact with each review and look guide
          </p>
        </div>

        {productFunnel.length === 0 ? (
          <p className="text-xs text-muted py-6 text-center">
            No post visits recorded in this time range yet.
          </p>
        ) : (
          <>
            {/* Mobile Friendly Cards (< md) */}
            <div className="md:hidden space-y-2.5">
              {productFunnel.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl bg-canvas/70 border border-hairline p-3 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    {storefrontUrl ? (
                      <a
                        href={`${storefrontUrl}/review/${item.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-semibold text-charcoal hover:text-wine leading-snug"
                      >
                        {item.title} ↗
                      </a>
                    ) : (
                      <p className="text-xs font-semibold text-charcoal leading-snug">
                        {item.title}
                      </p>
                    )}
                    <span className="px-2 py-0.5 rounded-full bg-blush text-wine text-[10px] font-bold tabular-nums-lining shrink-0">
                      {item.ctrPercent}% click rate
                    </span>
                  </div>

                  <div className="grid grid-cols-4 gap-1.5 text-center bg-surface rounded-lg border border-hairline/80 py-2">
                    <div>
                      <p className="text-[9px] uppercase text-muted">Views</p>
                      <p className="text-xs font-bold tabular-nums-lining text-charcoal">
                        {item.views}
                      </p>
                    </div>
                    <div>
                      <p className="text-[9px] uppercase text-muted">Saves</p>
                      <p className="text-xs font-bold tabular-nums-lining text-charcoal">
                        {item.saves}
                      </p>
                    </div>
                    <div>
                      <p className="text-[9px] uppercase text-muted">Shares</p>
                      <p className="text-xs font-bold tabular-nums-lining text-charcoal">
                        {item.shares}
                      </p>
                    </div>
                    <div>
                      <p className="text-[9px] uppercase text-wine">Clicks</p>
                      <p className="text-xs font-bold tabular-nums-lining text-wine">
                        {item.clicks}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table (>= md) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="text-[10px] uppercase tracking-wider text-muted border-b border-hairline">
                    <th className="pb-2 font-semibold">Post Title</th>
                    <th className="pb-2 font-semibold text-right">Views</th>
                    <th className="pb-2 font-semibold text-right">Shares</th>
                    <th className="pb-2 font-semibold text-right">Saves</th>
                    <th className="pb-2 font-semibold text-right">Buy Clicks</th>
                    <th className="pb-2 font-semibold text-right">Click Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline/70">
                  {productFunnel.map((item) => (
                    <tr key={item.id} className="hover:bg-canvas/60">
                      <td className="py-2.5 pr-3 font-medium text-charcoal max-w-[260px] truncate">
                        {storefrontUrl ? (
                          <a
                            href={`${storefrontUrl}/review/${item.id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:text-wine transition-colors"
                          >
                            {item.title} ↗
                          </a>
                        ) : (
                          <span>{item.title}</span>
                        )}
                      </td>
                      <td className="py-2.5 text-right tabular-nums-lining text-charcoal">
                        {item.views}
                      </td>
                      <td className="py-2.5 text-right tabular-nums-lining text-charcoal">
                        {item.shares}
                      </td>
                      <td className="py-2.5 text-right tabular-nums-lining text-charcoal">
                        {item.saves}
                      </td>
                      <td className="py-2.5 text-right tabular-nums-lining font-bold text-wine">
                        {item.clicks}
                      </td>
                      <td className="py-2.5 text-right tabular-nums-lining text-goldInk font-semibold">
                        {item.ctrPercent}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {/* Bottom 3-Column Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6 items-start">
        {/* Where Visitors Came From */}
        <section className="bg-surface rounded-2xl border border-hairline p-4 sm:p-5 space-y-3.5">
          <div className="border-b border-hairline pb-3">
            <h3 className="text-sm font-bold text-charcoal">Where Visitors Came From</h3>
            <p className="text-[11px] text-muted">Direct visits, Instagram, WhatsApp &amp; Google</p>
          </div>
          {trafficSources.length === 0 ? (
            <p className="text-xs text-muted py-4 text-center">No visitor data yet.</p>
          ) : (
            <div className="space-y-2">
              {trafficSources.map((src) => (
                <div
                  key={src.source}
                  className="flex items-center justify-between px-3 py-2 rounded-xl bg-canvas/70 border border-hairline text-xs"
                >
                  <span className="font-semibold capitalize text-charcoal">
                    {src.source}
                  </span>
                  <span className="tabular-nums-lining text-muted">
                    <strong className="text-charcoal">{src.visitors}</strong> visitors &bull;{' '}
                    {src.events} views
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Share Channels & Most Shared Links */}
        <section className="bg-surface rounded-2xl border border-hairline p-4 sm:p-5 space-y-3.5">
          <div className="border-b border-hairline pb-3">
            <h3 className="text-sm font-bold text-charcoal">Most Shared Links</h3>
            <p className="text-[11px] text-muted">WhatsApp, Copy Link &amp; shared pages</p>
          </div>
          {shareChannels.length === 0 && topShares.length === 0 ? (
            <p className="text-xs text-muted py-4 text-center">No shares recorded yet.</p>
          ) : (
            <div className="space-y-3">
              {shareChannels.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {shareChannels.map((ch) => (
                    <div
                      key={ch.channel}
                      className="px-3 py-1.5 rounded-xl bg-canvas border border-hairline text-xs flex items-center gap-2"
                    >
                      <span className="font-medium text-charcoal">
                        {CHANNEL_LABELS[ch.channel] || ch.channel}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-blush text-wine font-bold tabular-nums-lining text-[11px]">
                        {ch.count}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {topShares.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  {topShares.map((s) => (
                    <div
                      key={s.code}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-canvas/70 border border-hairline text-xs"
                    >
                      <div className="min-w-0">
                        {storefrontUrl ? (
                          <a
                            href={`${storefrontUrl}/s/${s.code}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-semibold text-wine hover:underline"
                          >
                            {s.title || `Share #${s.code}`} ↗
                          </a>
                        ) : (
                          <span className="font-semibold text-charcoal">
                            {s.title || `Share #${s.code}`}
                          </span>
                        )}
                        <span className="ml-1.5 text-[10px] uppercase text-muted">
                          {s.type}
                        </span>
                      </div>
                      <span className="font-bold tabular-nums-lining text-charcoal shrink-0">
                        {s.clicks} visits
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>

        {/* Store Distribution */}
        <section className="bg-surface rounded-2xl border border-hairline p-4 sm:p-5 space-y-3.5">
          <div className="border-b border-hairline pb-3">
            <h3 className="text-sm font-bold text-charcoal">Clicks by Store</h3>
            <p className="text-[11px] text-muted">Amazon, Nykaa, Myntra &amp; more</p>
          </div>
          {storeBreakdown.length === 0 ? (
            <p className="text-xs text-muted py-4 text-center">No store clicks yet.</p>
          ) : (
            <div className="space-y-2">
              {storeBreakdown.map((st) => (
                <div
                  key={st.store}
                  className="flex items-center justify-between px-3 py-2 rounded-xl bg-canvas/70 border border-hairline text-xs"
                >
                  <span className="font-semibold text-charcoal">{st.store}</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-blush text-wine font-bold tabular-nums-lining text-[11px]">
                    {st.clicks}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
