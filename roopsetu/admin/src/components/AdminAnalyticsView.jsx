import React from 'react';
import { STOREFRONT_URL, useAdmin } from '../context/AdminContext';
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
  native: 'System Share',
};

export default function AdminAnalyticsView() {
  const {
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
    <div className="space-y-6">
      {/* Header + Time Range Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-charcoal">
            Visitor, Share &amp; Conversion Analytics
          </h2>
          <p className="text-[11px] text-muted">
            First-party tracking stored in PostgreSQL across storefront, reviews, and share links
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {RANGE_OPTIONS.map((opt) => {
            const active = analyticsDays === opt.days;
            return (
              <button
                key={opt.days}
                type="button"
                onClick={() => changeAnalyticsRange(opt.days)}
                className={`h-8 px-3 rounded-full text-xs font-medium border transition-colors ${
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
            className="h-8 px-3 rounded-full border border-hairline bg-canvas hover:border-wine/40 hover:text-wine text-xs font-medium text-charcoal transition-colors"
          >
            Refresh
          </button>
        </div>
      </div>

      {/* Top KPI Cards */}
      <AdminAnalyticsBar />

      {/* Daily Activity Trend Chart */}
      <section className="bg-surface rounded-2xl border border-hairline p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
          <div>
            <h3 className="text-sm font-bold text-charcoal">Daily Activity Trend</h3>
            <p className="text-[11px] text-muted">
              Page/review views vs. store clicks over recent days
            </p>
          </div>
          <div className="flex items-center gap-4 text-[11px] text-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-gold/75" />
              Views
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-wine" />
              Store Clicks
            </span>
          </div>
        </div>

        {dailyTrend.length === 0 ? (
          <p className="text-xs text-muted py-6 text-center">No activity recorded yet.</p>
        ) : (
          <div className="grid grid-flow-col auto-cols-fr gap-1.5 sm:gap-2.5 items-end h-36 pt-2">
            {dailyTrend.map((day) => {
              const viewsH = Math.round(((day.views || 0) / maxDailyActivity) * 100);
              const clicksH = Math.round(((day.clicks || 0) / maxDailyActivity) * 100);
              const shortDate = day.date.slice(5);
              return (
                <div
                  key={day.date}
                  title={`${day.date}: ${day.visitors} visitors, ${day.views} views, ${day.shares} shares, ${day.clicks} clicks`}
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

      {/* Per-Product Conversion Funnel */}
      <section className="bg-surface rounded-2xl border border-hairline p-5 space-y-4">
        <div className="border-b border-hairline pb-3">
          <h3 className="text-sm font-bold text-charcoal">
            Product Review Funnel
          </h3>
          <p className="text-[11px] text-muted">
            How outside visitors move from reading a review to sharing and buying
          </p>
        </div>

        {productFunnel.length === 0 ? (
          <p className="text-xs text-muted py-6 text-center">
            No product review activity recorded in this time range.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[560px]">
              <thead>
                <tr className="text-[10px] uppercase tracking-wider text-muted border-b border-hairline">
                  <th className="pb-2 font-semibold">Product</th>
                  <th className="pb-2 font-semibold text-right">Review Views</th>
                  <th className="pb-2 font-semibold text-right">Shares</th>
                  <th className="pb-2 font-semibold text-right">Saves</th>
                  <th className="pb-2 font-semibold text-right">Store Clicks</th>
                  <th className="pb-2 font-semibold text-right">CTR</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline/70">
                {productFunnel.map((item) => (
                  <tr key={item.id} className="hover:bg-canvas/60">
                    <td className="py-2.5 pr-3 font-medium text-charcoal max-w-[240px] truncate">
                      <a
                        href={`${STOREFRONT_URL}/review/${item.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-wine transition-colors"
                      >
                        {item.title}
                      </a>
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
        )}
      </section>

      {/* Bottom 3-Column Breakdown: Traffic Sources, Share Channels, Store Clicks */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Traffic Sources */}
        <section className="bg-surface rounded-2xl border border-hairline p-5 space-y-3.5">
          <div className="border-b border-hairline pb-3">
            <h3 className="text-sm font-bold text-charcoal">Traffic Sources</h3>
            <p className="text-[11px] text-muted">Referrers &amp; `?utm_source=` tags</p>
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
                    {src.events} events
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Share Channels & Top Links */}
        <section className="bg-surface rounded-2xl border border-hairline p-5 space-y-3.5">
          <div className="border-b border-hairline pb-3">
            <h3 className="text-sm font-bold text-charcoal">Share Channels &amp; Links</h3>
            <p className="text-[11px] text-muted">WhatsApp vs. Copy Link &amp; `/s/:code`</p>
          </div>
          {shareChannels.length === 0 && topShares.length === 0 ? (
            <p className="text-xs text-muted py-4 text-center">No share activity yet.</p>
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
                        <a
                          href={`${STOREFRONT_URL}/s/${s.code}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-wine hover:underline"
                        >
                          /s/{s.code} ↗
                        </a>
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
        <section className="bg-surface rounded-2xl border border-hairline p-5 space-y-3.5">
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
