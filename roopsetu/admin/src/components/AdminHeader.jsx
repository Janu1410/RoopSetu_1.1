import React from 'react';
import { useAdmin } from '../context/AdminContext';

const TAB_META = {
  overview: {
    title: 'Dashboard',
    subtitle: 'Quick actions, live insights, and recent posts',
  },
  catalog: {
    title: 'All Posts',
    subtitle: 'Search, edit, copy, or remove live reviews and looks',
  },
  editor: {
    title: 'Write / Edit Post',
    subtitle: 'Publish a single product review or a Recreate This Look guide',
  },
  analytics: {
    title: 'Live Insights',
    subtitle: 'Real-time visitors, reads, shares, and buy clicks',
  },
};

export default function AdminHeader({
  activeTab,
  editingProductId,
  onNewReview,
  onResetForm,
  onOpenMobileMenu,
}) {
  const {
    products,
    storefrontUrl,
    openConfirmModal,
    clearAllProducts,
    showToast,
  } = useAdmin();

  const meta = TAB_META[activeTab] || TAB_META.overview;
  const heading =
    activeTab === 'editor' && editingProductId ? 'Edit Post' : meta.title;

  function handleClearCatalog() {
    openConfirmModal({
      title: 'Clear All Posts?',
      message: 'This removes every product review and look from your live storefront.',
      onConfirm: async () => {
        const ok = await clearAllProducts();
        if (!ok) return;
        if (onResetForm) onResetForm();
        showToast('All posts cleared');
      },
    });
  }

  function handleExportJson() {
    const blob = new Blob(
      [JSON.stringify({ exportedAt: new Date().toISOString(), products }, null, 2)],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'roopsetu-editorial-catalog.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Backup JSON downloaded');
  }

  return (
    <header className="sticky top-0 z-30 bg-surface/95 backdrop-blur-md border-b border-hairline">
      <div className="px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2.5">
        {/* Left: Mobile Account/Menu Toggle + Current Section Title */}
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open Account & Menu"
            className="lg:hidden w-9 h-9 rounded-xl border border-hairline bg-canvas flex items-center justify-center text-charcoal hover:border-wine/40 shrink-0"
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
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>

          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-bold text-charcoal truncate">
              {heading}
            </h1>
            <p className="hidden sm:block text-[11px] text-muted truncate">
              {meta.subtitle}
            </p>
          </div>
        </div>

        {/* Right: Global Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {activeTab !== 'editor' && (
            <button
              type="button"
              onClick={() => onNewReview('review')}
              className="h-8 px-3 sm:px-3.5 rounded-full bg-wine hover:bg-wineHover text-white text-[11px] sm:text-xs font-semibold transition-colors inline-flex items-center gap-1"
            >
              <span>+ New Post</span>
            </button>
          )}

          {products.length > 0 && (
            <button
              type="button"
              onClick={handleClearCatalog}
              className="hidden md:inline-flex items-center h-8 px-3 rounded-full border border-hairline bg-surface hover:border-wine/40 hover:text-wine text-xs font-medium text-muted transition-colors"
            >
              Clear All
            </button>
          )}

          <button
            type="button"
            onClick={handleExportJson}
            className="hidden md:inline-flex items-center h-8 px-3 rounded-full border border-hairline bg-surface hover:border-charcoal/30 text-xs font-medium text-charcoal transition-colors"
          >
            Backup JSON
          </button>

          {storefrontUrl && (
            <a
              href={storefrontUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="h-8 px-2.5 sm:px-3 rounded-full border border-hairline bg-canvas hover:border-wine/40 hover:text-wine text-[11px] sm:text-xs font-medium text-charcoal transition-colors inline-flex items-center gap-1"
            >
              <span>Live Site</span>
              <span aria-hidden="true">↗</span>
            </a>
          )}
        </div>
      </div>
    </header>
  );
}
