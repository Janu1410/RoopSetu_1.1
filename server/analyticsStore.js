import crypto from 'node:crypto';

const ALLOWED_EVENTS = new Set([
  'page_view',
  'review_view',
  'share_click',
  'save_toggle',
  'compare_open',
  'store_click',
]);

function normalizeSource({ utmSource, referrer }) {
  const utm = String(utmSource || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_.-]/g, '')
    .slice(0, 40);
  if (utm) return utm;

  const ref = String(referrer || '').trim();
  if (!ref) return 'direct';
  try {
    const host = new URL(ref).hostname.toLowerCase().replace(/^www\./, '');
    if (host.includes('instagram')) return 'instagram';
    if (host.includes('whatsapp') || host === 'wa.me') return 'whatsapp';
    if (host.includes('google')) return 'google';
    if (host.includes('facebook') || host === 'fb.com' || host === 'l.facebook.com') {
      return 'facebook';
    }
    if (host.includes('youtube') || host === 'youtu.be') return 'youtube';
    if (host.includes('pinterest')) return 'pinterest';
    if (host === 't.co' || host.includes('twitter') || host.includes('x.com')) return 'x';
    return host.slice(0, 50) || 'direct';
  } catch {
    return 'direct';
  }
}

function toIsoDate(val) {
  if (val instanceof Date) return val.toISOString().slice(0, 10);
  return String(val || '').slice(0, 10);
}

export function createAnalyticsStore(db, { hashSecret = 'roopsetu-analytics' } = {}) {
  function buildVisitorHash({ ip, userAgent, dateStr }) {
    return crypto
      .createHash('sha256')
      .update(`${dateStr}|${ip || 'unknown'}|${userAgent || ''}|${hashSecret}`)
      .digest('hex')
      .slice(0, 24);
  }

  async function recordEvent({
    eventType,
    productId = '',
    title = '',
    channel = '',
    path = '/',
    referrer = '',
    utmSource = '',
    ip = '',
    userAgent = '',
  }) {
    if (!ALLOWED_EVENTS.has(eventType)) {
      return { error: 'Unsupported analytics event type' };
    }

    const nowIso = new Date().toISOString();
    const dateStr = nowIso.slice(0, 10);
    const source = normalizeSource({ utmSource, referrer });
    const visitorHash = buildVisitorHash({ ip, userAgent, dateStr });

    await db.execute(
      `INSERT INTO analytics_events (
        event_type, product_id, title, channel, path, source, visitor_hash, created_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        eventType,
        String(productId || '').slice(0, 120),
        String(title || '').slice(0, 160),
        String(channel || '').slice(0, 60),
        String(path || '/').slice(0, 200),
        source,
        visitorHash,
        nowIso,
      ]
    );

    return { ok: true };
  }

  async function getDashboardSummary({ days = 30 } = {}) {
    const numDays = Number(days);
    const hasCutoff = Number.isFinite(numDays) && numDays > 0;
    const cutoffIso = hasCutoff
      ? new Date(Date.now() - numDays * 24 * 60 * 60 * 1000).toISOString()
      : null;

    const rows = hasCutoff
      ? await db.query(
          'SELECT event_type, product_id, title, channel, source, visitor_hash, created_at FROM analytics_events WHERE created_at >= $1 ORDER BY created_at ASC',
          [cutoffIso]
        )
      : await db.query(
          'SELECT event_type, product_id, title, channel, source, visitor_hash, created_at FROM analytics_events ORDER BY created_at ASC'
        );

    const uniqueVisitorSet = new Set();
    let pageViews = 0;
    let reviewViews = 0;
    let shareClicks = 0;
    let saveActions = 0;
    let compareOpens = 0;
    let storeClicks = 0;

    const productMap = new Map();
    const shareChannelMap = new Map();
    const sourceMap = new Map();
    const storeMap = new Map();
    const dailyMap = new Map();

    // Seed last N days (up to 14 days for compact chart) so empty days still show cleanly
    const chartDays = hasCutoff ? Math.min(numDays, 14) : 14;
    for (let i = chartDays - 1; i >= 0; i -= 1) {
      const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
      dailyMap.set(d, {
        date: d,
        visitorsSet: new Set(),
        views: 0,
        shares: 0,
        clicks: 0,
      });
    }

    for (const r of rows) {
      const type = r.event_type;
      const pid = r.product_id || '';
      const dateStr = toIsoDate(r.created_at);
      const src = r.source || 'direct';
      const vHash = r.visitor_hash;

      if (vHash) uniqueVisitorSet.add(vHash);

      if (!sourceMap.has(src)) {
        sourceMap.set(src, { source: src, visitorsSet: new Set(), events: 0 });
      }
      const srcEntry = sourceMap.get(src);
      srcEntry.events += 1;
      if (vHash) srcEntry.visitorsSet.add(vHash);

      let dayBucket = dailyMap.get(dateStr);
      if (!dayBucket && (!hasCutoff || numDays <= 14)) {
        dayBucket = { date: dateStr, visitorsSet: new Set(), views: 0, shares: 0, clicks: 0 };
        dailyMap.set(dateStr, dayBucket);
      }
      if (dayBucket && vHash) dayBucket.visitorsSet.add(vHash);

      const ensureProduct = () => {
        if (!pid) return null;
        if (!productMap.has(pid)) {
          productMap.set(pid, {
            id: pid,
            title: r.title || pid,
            views: 0,
            shares: 0,
            saves: 0,
            clicks: 0,
          });
        }
        const entry = productMap.get(pid);
        if (r.title) entry.title = r.title;
        return entry;
      };

      if (type === 'page_view') {
        pageViews += 1;
        if (dayBucket) dayBucket.views += 1;
      } else if (type === 'review_view') {
        reviewViews += 1;
        if (dayBucket) dayBucket.views += 1;
        const p = ensureProduct();
        if (p) p.views += 1;
      } else if (type === 'share_click') {
        shareClicks += 1;
        if (dayBucket) dayBucket.shares += 1;
        const ch = r.channel || 'copy';
        shareChannelMap.set(ch, (shareChannelMap.get(ch) || 0) + 1);
        const p = ensureProduct();
        if (p) p.shares += 1;
      } else if (type === 'save_toggle') {
        saveActions += 1;
        const p = ensureProduct();
        if (p) p.saves += 1;
      } else if (type === 'compare_open') {
        compareOpens += 1;
      } else if (type === 'store_click') {
        storeClicks += 1;
        if (dayBucket) dayBucket.clicks += 1;
        const st = r.channel || 'Store';
        storeMap.set(st, (storeMap.get(st) || 0) + 1);
        const p = ensureProduct();
        if (p) p.clicks += 1;
      }
    }

    const totalViews = pageViews + reviewViews;
    const ctrBasis = reviewViews > 0 ? reviewViews : totalViews;
    const ctrPercent =
      ctrBasis > 0 ? Math.round((storeClicks / ctrBasis) * 1000) / 10 : 0;

    const productFunnel = Array.from(productMap.values())
      .map((p) => ({
        ...p,
        ctrPercent: p.views > 0 ? Math.round((p.clicks / p.views) * 1000) / 10 : 0,
      }))
      .sort((a, b) => b.views - a.views || b.clicks - a.clicks)
      .slice(0, 15);

    const byProduct = {};
    for (const p of productFunnel) {
      byProduct[p.id] = { id: p.id, title: p.title, clicks: p.clicks };
    }

    const byStore = {};
    for (const [st, count] of storeMap.entries()) {
      byStore[st] = count;
    }

    return {
      rangeDays: hasCutoff ? numDays : 0,
      totalClicks: storeClicks,
      byProduct,
      byStore,
      overview: {
        uniqueVisitors: uniqueVisitorSet.size,
        pageViews,
        reviewViews,
        totalViews,
        shareClicks,
        saveActions,
        compareOpens,
        storeClicks,
        ctrPercent,
      },
      dailyTrend: Array.from(dailyMap.values())
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((d) => ({
          date: d.date,
          visitors: d.visitorsSet.size,
          views: d.views,
          shares: d.shares,
          clicks: d.clicks,
        })),
      productFunnel,
      shareChannels: Array.from(shareChannelMap.entries())
        .map(([channel, count]) => ({ channel, count }))
        .sort((a, b) => b.count - a.count),
      trafficSources: Array.from(sourceMap.values())
        .map((s) => ({
          source: s.source,
          visitors: s.visitorsSet.size,
          events: s.events,
        }))
        .sort((a, b) => b.visitors - a.visitors || b.events - a.events),
      storeBreakdown: Array.from(storeMap.entries())
        .map(([store, clicks]) => ({ store, clicks }))
        .sort((a, b) => b.clicks - a.clicks),
    };
  }

  return {
    recordEvent,
    getDashboardSummary,
  };
}
