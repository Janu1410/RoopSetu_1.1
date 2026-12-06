import React from 'react';
import { useLocation } from 'react-router-dom';
import { SVG_PLACEHOLDER } from '../../data/catalog';
import { useCatalog } from '../../context/CatalogContext';

export default function FloatingCompareBar() {
  const { pathname } = useLocation();
  const {
    products,
    compareIds,
    toggleCompareProduct,
    clearCompare,
    setCompareModalOpen,
  } = useCatalog();

  const items = compareIds
    .map((id) => products.find((p) => p.id === id))
    .filter(Boolean);

  const isEditorial = pathname.startsWith('/review/');
  // Keep mobile screens clutter-free: only surface the floating bar when 2+ items
  // are actively being compared outside the review bottom-bar area.
  if (items.length < 2 || isEditorial) return null;

  const isReady = items.length >= 2;

  return (
    <div
      className={`fixed left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] max-w-xl animate-slide-up ${
        isEditorial ? 'bottom-20 md:bottom-5' : 'bottom-5'
      }`}
    >
      <div className="bg-charcoal text-white rounded-2xl sm:rounded-full shadow-[0_16px_40px_rgba(31,26,24,0.28)] ring-1 ring-gold/45 pl-3 pr-2.5 py-2.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex items-center gap-1.5 shrink-0">
            {items.map((p) => (
              <div key={p.id} className="relative group/thumb">
                <img
                  src={p.image || SVG_PLACEHOLDER}
                  alt={p.title}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = SVG_PLACEHOLDER;
                  }}
                  className="w-8 h-8 rounded-full object-cover ring-2 ring-gold/60 bg-blush"
                />
                <button
                  type="button"
                  onClick={() => toggleCompareProduct(p.id)}
                  aria-label={`Remove ${p.title} from compare`}
                  className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-surface text-charcoal text-[10px] font-bold leading-none flex items-center justify-center shadow-xs hover:bg-wine hover:text-white transition-colors"
                >
                  &times;
                </button>
              </div>
            ))}
          </div>

          <div className="min-w-0 leading-tight">
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-semibold tabular-nums-lining whitespace-nowrap">
                Compare ({items.length}/3)
              </span>
              <button
                type="button"
                onClick={clearCompare}
                className="text-[11px] text-white/65 hover:text-white underline underline-offset-2 transition-colors"
              >
                Clear
              </button>
            </div>
            <p
              className={`text-[11px] truncate ${
                isReady ? 'text-gold font-medium' : 'text-white/75'
              }`}
            >
              {isReady
                ? 'Ready — click Compare Now'
                : 'Select 1 more product to compare'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setCompareModalOpen(true)}
          className={`px-4 py-2 rounded-full text-xs font-semibold transition-all inline-flex items-center gap-1.5 shrink-0 shadow-xs ${
            isReady
              ? 'bg-wine hover:bg-wineHover text-white ring-2 ring-white/20'
              : 'bg-white/15 hover:bg-wine text-white'
          }`}
        >
          <span>{isReady ? 'Compare Now' : 'View (1)'}</span>
          <svg
            className="w-3.5 h-3.5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="5" y1="12" x2="19" y2="12" />
            <polyline points="12 5 19 12 12 19" />
          </svg>
        </button>
      </div>
    </div>
  );
}
