import React, { useEffect } from 'react';
import { useAdmin } from '../context/AdminContext';

const NAV_ITEMS = [
  {
    id: 'overview',
    label: 'Dashboard',
    shortLabel: 'Home',
    icon: (
      <svg
        className="w-4 h-4 shrink-0"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="3" y="3" width="7" height="9" rx="1.5" />
        <rect x="14" y="3" width="7" height="5" rx="1.5" />
        <rect x="14" y="12" width="7" height="9" rx="1.5" />
        <rect x="3" y="16" width="7" height="5" rx="1.5" />
      </svg>
    ),
  },
  {
    id: 'catalog',
    label: 'All Posts',
    shortLabel: 'Posts',
    icon: (
      <svg
        className="w-4 h-4 shrink-0"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
        <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
        <line x1="12" y1="22.08" x2="12" y2="12" />
      </svg>
    ),
  },
  {
    id: 'editor',
    label: 'Write / Edit',
    shortLabel: 'Write',
    icon: (
      <svg
        className="w-4 h-4 shrink-0"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 20h9" />
        <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
      </svg>
    ),
  },
  {
    id: 'analytics',
    label: 'Live Insights',
    shortLabel: 'Insights',
    icon: (
      <svg
        className="w-4 h-4 shrink-0"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <line x1="18" y1="20" x2="18" y2="10" />
        <line x1="12" y1="20" x2="12" y2="4" />
        <line x1="6" y1="20" x2="6" y2="14" />
      </svg>
    ),
  },
];

function SidebarContent({
  activeTab,
  onSelectTab,
  editingProductId,
  onCloseMobile,
}) {
  const {
    products,
    adminUser,
    authRequired,
    setPasswordModalOpen,
    logout,
  } = useAdmin();

  return (
    <div className="flex flex-col h-full bg-surface border-r border-hairline">
      {/* Brand Block */}
      <div className="h-16 px-5 border-b border-hairline flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="brand-wordmark text-xl">
            RoopSetu<span className="text-gold">.</span>
          </span>
          <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-goldInk bg-canvas border border-hairline px-2 py-0.5 rounded-full">
            Admin
          </span>
        </div>

        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close Sidebar"
            className="lg:hidden w-8 h-8 rounded-full hover:bg-canvas flex items-center justify-center text-muted hover:text-charcoal"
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
        )}
      </div>

      {/* Vertical Navigation */}
      <nav className="flex-1 p-3.5 space-y-1 overflow-y-auto" aria-label="Admin Navigation">
        <p className="px-3 pt-1 pb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
          Workspace
        </p>

        {NAV_ITEMS.map((item) => {
          const active = activeTab === item.id;
          const label =
            item.id === 'editor' && editingProductId ? 'Editing Post' : item.label;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectTab(item.id);
                if (onCloseMobile) onCloseMobile();
              }}
              className={`w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl text-[13px] font-medium transition-colors text-left ${
                active
                  ? 'bg-wine text-white shadow-xs'
                  : 'text-charcoal/80 hover:bg-canvas hover:text-charcoal'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                {item.icon}
                <span className="truncate">{label}</span>
              </span>

              {item.id === 'catalog' && (
                <span
                  className={`text-[10px] font-semibold tabular-nums-lining px-2 py-0.5 rounded-full ${
                    active ? 'bg-white/20 text-white' : 'bg-blush text-wine'
                  }`}
                >
                  {products.length}
                </span>
              )}

              {item.id === 'editor' && editingProductId && (
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    active ? 'bg-gold' : 'bg-wine'
                  }`}
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Account & Security Footer */}
      <div className="p-3.5 border-t border-hairline bg-canvas/50 space-y-2.5 shrink-0">
        {adminUser?.email && (
          <div className="px-2.5 py-1.5 rounded-xl bg-surface border border-hairline">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">
              Signed In
            </p>
            <p className="text-xs font-medium text-charcoal truncate">
              {adminUser.email}
            </p>
          </div>
        )}

        {authRequired && (
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => {
                setPasswordModalOpen(true);
                if (onCloseMobile) onCloseMobile();
              }}
              className="h-8 px-2.5 rounded-xl border border-hairline bg-surface hover:border-wine/40 hover:text-wine text-[11px] font-medium text-charcoal transition-colors"
            >
              Password
            </button>
            <button
              type="button"
              onClick={logout}
              className="h-8 px-2.5 rounded-xl border border-hairline bg-surface hover:border-wine/40 hover:text-wine text-[11px] font-medium text-muted transition-colors"
            >
              Sign Out
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function AdminSidebar({
  activeTab,
  onSelectTab,
  editingProductId,
  mobileOpen,
  onCloseMobile,
}) {
  useEffect(() => {
    if (!mobileOpen) return;
    function onKeyDown(e) {
      if (e.key === 'Escape') onCloseMobile();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen, onCloseMobile]);

  return (
    <>
      {/* Desktop Fixed Vertical Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        <SidebarContent
          activeTab={activeTab}
          onSelectTab={onSelectTab}
          editingProductId={editingProductId}
        />
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {mobileOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) onCloseMobile();
          }}
          className="lg:hidden fixed inset-0 z-50 bg-charcoal/45 backdrop-blur-[2px] flex"
        >
          <aside className="w-64 max-w-[82vw] h-full shadow-2xl">
            <SidebarContent
              activeTab={activeTab}
              onSelectTab={onSelectTab}
              editingProductId={editingProductId}
              onCloseMobile={onCloseMobile}
            />
          </aside>
        </div>
      )}

      {/* Mobile Bottom Tab Bar (Quick 1-Tap Navigation on Phones) */}
      <nav
        aria-label="Mobile Admin Navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-surface/95 backdrop-blur-md border-t border-hairline grid grid-cols-4 h-16 px-1 shadow-[0_-6px_20px_rgba(31,26,24,0.06)]"
      >
        {NAV_ITEMS.map((item) => {
          const active = activeTab === item.id;
          const label =
            item.id === 'editor' && editingProductId ? 'Editing' : item.shortLabel;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectTab(item.id);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`flex flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-semibold transition-colors ${
                active ? 'text-wine' : 'text-muted hover:text-charcoal'
              }`}
            >
              <span
                className={`px-3 py-1 rounded-full transition-colors ${
                  active ? 'bg-blush text-wine' : ''
                }`}
              >
                {item.icon}
              </span>
              <span className="leading-none">{label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
