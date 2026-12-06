export function formatINR(num) {
  return '₹' + (Number(num) || 0).toLocaleString('en-IN');
}

const recentVisitTimestamps = new Map();

function sendAnalyticsPayload(endpoint, payloadObj) {
  try {
    const payload = JSON.stringify(payloadObj);
    if (navigator.sendBeacon) {
      const blob = new Blob([payload], { type: 'application/json' });
      navigator.sendBeacon(endpoint, blob);
    } else {
      fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
        keepalive: true,
      }).catch(() => {});
    }
  } catch {
    // Non-blocking analytics
  }
}

function getTrafficContext() {
  if (typeof window === 'undefined') {
    return { path: '/', referrer: '', utmSource: '' };
  }
  const params = new URLSearchParams(window.location.search);
  return {
    path: window.location.pathname || '/',
    referrer: document.referrer || '',
    utmSource: params.get('utm_source') || params.get('ref') || '',
  };
}

export function trackEvent({
  eventType,
  productId = '',
  title = '',
  channel = '',
  path,
}) {
  const ctx = getTrafficContext();
  sendAnalyticsPayload('/api/analytics/event', {
    eventType,
    productId,
    title,
    channel,
    path: path || ctx.path,
    referrer: ctx.referrer,
    utmSource: ctx.utmSource,
  });
}

export function trackVisitOnce(dedupeKey, eventPayload) {
  const now = Date.now();
  const prev = recentVisitTimestamps.get(dedupeKey) || 0;
  if (now - prev < 1500) return;
  recentVisitTimestamps.set(dedupeKey, now);
  trackEvent(eventPayload);
}

export function trackAffiliateClick({ productId, title, store }) {
  const ctx = getTrafficContext();
  sendAnalyticsPayload('/api/analytics/click', {
    productId,
    title,
    store,
    path: ctx.path,
    referrer: ctx.referrer,
    utmSource: ctx.utmSource,
  });
}

export function openAffiliateLink(store, url, title, showToast, productId = '') {
  if (url && /^https?:\/\//i.test(url.trim())) {
    trackAffiliateClick({ productId, title, store });
    window.open(url.trim(), '_blank', 'noopener,noreferrer');
    if (showToast) showToast(`Opening ${store}...`);
  } else {
    if (showToast) showToast(`Add ${store} link for ${title} in Admin`);
  }
}
