import React from 'react';
import { useAdmin } from '../context/AdminContext';

export default function AdminAnalyticsBar() {
  const { products, analytics } = useAdmin();
  const ov = analytics.overview || {};
  const shareSummary = analytics.shares || { totalLinks: 0, totalVisits: 0 };

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
      <div className="bg-surface rounded-2xl border border-hairline p-3.5 sm:px-4 sm:py-3.5">
        <div className="flex items-center justify-between gap-1">
          <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-muted">
            Visitors
          </p>
          <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-emerald-700 bg-sageTint px-1.5 py-0.5 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
            Live
          </span>
        </div>
        <p className="text-xl sm:text-2xl font-bold tabular-nums-lining text-charcoal mt-1">
          {ov.uniqueVisitors || 0}
        </p>
        <p className="text-[11px] text-muted mt-0.5 tabular-nums-lining truncate">
          {ov.totalViews || 0} page views &bull; {products.length} posts
        </p>
      </div>

      <div className="bg-surface rounded-2xl border border-hairline p-3.5 sm:px-4 sm:py-3.5">
        <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-muted">
          Post Reads
        </p>
        <p className="text-xl sm:text-2xl font-bold tabular-nums-lining text-charcoal mt-1">
          {ov.reviewViews || 0}
        </p>
        <p className="text-[11px] text-muted mt-0.5 tabular-nums-lining truncate">
          {ov.saveActions || 0} saves &bull; {ov.compareOpens || 0} compares
        </p>
      </div>

      <div className="bg-surface rounded-2xl border border-hairline p-3.5 sm:px-4 sm:py-3.5">
        <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-muted">
          Shared Links
        </p>
        <p className="text-xl sm:text-2xl font-bold tabular-nums-lining text-charcoal mt-1">
          {ov.shareClicks || 0}
        </p>
        <p className="text-[11px] text-muted mt-0.5 tabular-nums-lining truncate">
          {shareSummary.totalVisits || 0} link visits &bull; {shareSummary.totalLinks || 0} links
        </p>
      </div>

      <div className="bg-surface rounded-2xl border border-hairline p-3.5 sm:px-4 sm:py-3.5">
        <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-muted">
          Buy Clicks
        </p>
        <div className="flex items-baseline gap-1.5 mt-1">
          <p className="text-xl sm:text-2xl font-bold tabular-nums-lining text-wine">
            {ov.storeClicks ?? analytics.totalClicks ?? 0}
          </p>
          <span className="text-[11px] font-semibold text-goldInk tabular-nums-lining">
            ({ov.ctrPercent || 0}% rate)
          </span>
        </div>
        <p className="text-[11px] text-muted mt-0.5 truncate">
          Clicks to Nykaa, Amazon &amp; stores
        </p>
      </div>
    </div>
  );
}
