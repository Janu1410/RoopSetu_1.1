import React, { useEffect, useState } from 'react';
import { trackEvent } from '../../utils/format';
import { useCatalog } from '../../context/CatalogContext';

export default function ShareModal() {
  const { shareModal, closeShareModal, showToast } = useCatalog();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCopied(false);
  }, [shareModal?.url]);

  useEffect(() => {
    if (!shareModal) return;
    function onKeyDown(e) {
      if (e.key === 'Escape') closeShareModal();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [shareModal, closeShareModal]);

  if (!shareModal) return null;

  const { title, subtitle, url, loading, clicks, productId } = shareModal;
  const whatsappText = encodeURIComponent(`${title}\n${url}`);
  const whatsappHref = `https://wa.me/?text=${whatsappText}`;

  async function handleCopy() {
    if (!url) return;
    trackEvent({
      eventType: 'share_click',
      productId: productId || '',
      title,
      channel: 'copy',
    });
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      showToast('Share link copied!');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast('Select and copy the link manually');
    }
  }

  async function handleNativeShare() {
    if (!navigator.share || !url) return;
    trackEvent({
      eventType: 'share_click',
      productId: productId || '',
      title,
      channel: 'native',
    });
    try {
      await navigator.share({ title, text: subtitle || title, url });
    } catch {
      // User dismissed native share sheet
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Share Link"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeShareModal();
      }}
      className="fixed inset-0 z-50 bg-charcoal/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4"
    >
      <div className="w-full sm:max-w-md bg-surface rounded-t-3xl sm:rounded-3xl border border-hairline shadow-2xl p-5 sm:p-6 space-y-5 animate-slide-up">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <p className="editorial-eyebrow">Share via RoopSetu</p>
            <h2 className="text-base font-bold text-charcoal leading-snug">{title}</h2>
            {subtitle && (
              <p className="text-xs text-muted leading-relaxed">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={closeShareModal}
            className="w-8 h-8 rounded-full hover:bg-canvas flex items-center justify-center text-muted hover:text-charcoal transition-colors shrink-0"
            aria-label="Close Share Dialog"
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
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Shareable Short Link Box */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 p-1.5 rounded-2xl bg-canvas border border-hairline">
            <input
              type="text"
              readOnly
              value={loading ? 'Generating short link...' : url}
              onClick={(e) => e.currentTarget.select()}
              aria-label="Share URL"
              className="flex-1 min-w-0 px-2.5 py-1.5 text-xs bg-transparent text-charcoal focus:outline-none tabular-nums-lining"
            />
            <button
              type="button"
              disabled={loading || !url}
              onClick={handleCopy}
              className="px-3.5 py-1.5 rounded-xl bg-wine hover:bg-wineHover disabled:opacity-50 text-white text-xs font-semibold transition-colors shrink-0"
            >
              {copied ? '✓ Copied' : 'Copy Link'}
            </button>
          </div>
          {typeof clicks === 'number' && clicks > 0 && (
            <p className="text-[11px] text-muted px-1 tabular-nums-lining">
              Opened {clicks} {clicks === 1 ? 'time' : 'times'}
            </p>
          )}
        </div>

        {/* Quick Share Channels */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() =>
              trackEvent({
                eventType: 'share_click',
                productId: productId || '',
                title,
                channel: 'whatsapp',
              })
            }
            className="h-10 rounded-xl bg-sageTint border border-emerald-200 hover:border-emerald-300 text-emerald-950 text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <span>Share on WhatsApp</span>
            <span aria-hidden="true">↗</span>
          </a>

          {typeof navigator !== 'undefined' && typeof navigator.share === 'function' ? (
            <button
              type="button"
              disabled={loading || !url}
              onClick={handleNativeShare}
              className="h-10 rounded-xl bg-canvas border border-hairline hover:border-wine/40 text-charcoal text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              More Share Options
            </button>
          ) : (
            <button
              type="button"
              disabled={loading || !url}
              onClick={handleCopy}
              className="h-10 rounded-xl bg-canvas border border-hairline hover:border-wine/40 text-charcoal text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              {copied ? 'Link Ready to Paste' : 'Copy for Instagram'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
