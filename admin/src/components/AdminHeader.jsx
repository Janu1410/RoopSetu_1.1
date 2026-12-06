import React from 'react';
import { STOREFRONT_URL, useAdmin } from '../context/AdminContext';

const TAB_META = {
  overview: {
    title: 'Overview',
    subtitle: 'Catalog health, clicks, and quick actions',
  },
  catalog: {
    title: 'Products & Reviews',
    subtitle: 'Search, edit, copy, or remove live items',
  },
  editor: {
    title: 'Add / Edit Review',
    subtitle: 'Publish products and editorial reviews live',
  },
  analytics: {
    title: 'Analytics & Shares',
    subtitle: 'Store clicks, top picks, and shared links',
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
    openConfirmModal,
    clearAllProducts,
    showToast,
  } = useAdmin();

  const meta = TAB_META[activeTab] || TAB_META.overview;
  const heading =
    activeTab === 'editor' && editingProductId ? 'Edit Review' : meta.title;

  function handleClearCatalog() {
    openConfirmModal({
      title: 'Clear All Products?',
      message: 'This removes every product review from the storefront database.',
      onConfirm: async () => {
        const ok = await clearAllProducts();
        if (!ok) return;
        if (onResetForm) onResetForm();
        showToast('All products cleared');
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
    showToast('Exported roopsetu-editorial-catalog.json');
  }

  return (
    <header className="sticky top-0 z-30 bg-surface/95 backdrop-blur-md border-b border-hairline">
      <div className="px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        {/* Left: Mobile Sidebar Toggle + Current Section Title */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open Navigation"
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

        {/* Right: Common Global Horizontal Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {activeTab !== 'editor' && (
            <button
              type="button"
              onClick={onNewReview}
              className="h-8 px-3 sm:px-3.5 rounded-full bg-wine hover:bg-wineHover text-white text-[11px] sm:text-xs font-semibold transition-colors inline-flex items-center gap-1"
            >
              <span>+ New Review</span>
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
            className="hidden sm:inline-flex items-center h-8 px-3 rounded-full border border-hairline bg-surface hover:border-charcoal/30 text-xs font-medium text-charcoal transition-colors"
          >
            Export JSON
          </button>

          <a
            href={STOREFRONT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="h-8 px-3 rounded-full border border-hairline bg-canvas hover:border-wine/40 hover:text-wine text-[11px] sm:text-xs font-medium text-charcoal transition-colors inline-flex items-center gap-1"
          >
            <span>Storefront</span>
            <span aria-hidden="true">↗</span>
          </a>
        </div>
      </div>
    </header>
  );
}
