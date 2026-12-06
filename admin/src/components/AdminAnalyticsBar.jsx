import React from 'react';
import { useAdmin } from '../context/AdminContext';

export default function AdminAnalyticsBar() {
  const { products, analytics } = useAdmin();
  const ov = analytics.overview || {};
  const shareSummary = analytics.shares || { totalLinks: 0, totalVisits: 0 };

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      <div className="bg-surface rounded-2xl border border-hairline px-4 py-3">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
          Unique Visitors
        </p>
        <p className="text-xl font-bold tabular-nums-lining text-charcoal mt-0.5">
          {ov.uniqueVisitors || 0}
        </p>
        <p className="text-[11px] text-muted mt-0.5 tabular-nums-lining">
          {ov.totalViews || 0} total views &bull; {products.length} reviews
        </p>
      </div>

      <div className="bg-surface rounded-2xl border border-hairline px-4 py-3">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
          Review Views
        </p>
        <p className="text-xl font-bold tabular-nums-lining text-charcoal mt-0.5">
          {ov.reviewViews || 0}
        </p>
        <p className="text-[11px] text-muted mt-0.5 tabular-nums-lining">
          {ov.saveActions || 0} saves &bull; {ov.compareOpens || 0} compares
        </p>
      </div>

      <div className="bg-surface rounded-2xl border border-hairline px-4 py-3">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
          Shares &amp; Visits
        </p>
        <p className="text-xl font-bold tabular-nums-lining text-charcoal mt-0.5">
          {ov.shareClicks || 0}{' '}
          <span className="text-xs font-medium text-muted">
            shares / {shareSummary.totalVisits || 0} link visits
          </span>
        </p>
        <p className="text-[11px] text-muted mt-0.5 tabular-nums-lining">
          {shareSummary.totalLinks || 0} active short links
        </p>
      </div>

      <div className="bg-surface rounded-2xl border border-hairline px-4 py-3">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
          Store Clicks &amp; CTR
        </p>
        <p className="text-xl font-bold tabular-nums-lining text-wine mt-0.5">
          {ov.storeClicks ?? analytics.totalClicks ?? 0}{' '}
          <span className="text-xs font-semibold text-goldInk">
            ({ov.ctrPercent || 0}% CTR)
          </span>
        </p>
        <p className="text-[11px] text-muted mt-0.5">
          Buy-button clicks ÷ review views
        </p>
      </div>
    </div>
  );
}
