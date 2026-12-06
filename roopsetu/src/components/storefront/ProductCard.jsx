import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { SVG_PLACEHOLDER } from '../../data/catalog';
import { formatINR } from '../../utils/format';
import { useCatalog } from '../../context/CatalogContext';

export default function ProductCard({ product }) {
  const { savedIds, compareIds, toggleSaveProduct, toggleCompareProduct } = useCatalog();
  const [popping, setPopping] = useState(false);

  const saved = savedIds.includes(product.id);
  const compared = compareIds.includes(product.id);
  const imgSrc = product.image || SVG_PLACEHOLDER;
  const reviewPath = `/review/${product.id}`;

  function handleSaveClick(e) {
    e.preventDefault();
    e.stopPropagation();
    setPopping(true);
    toggleSaveProduct(product.id);
    setTimeout(() => setPopping(false), 260);
  }

  function handleCompareClick(e) {
    e.preventDefault();
    e.stopPropagation();
    toggleCompareProduct(product.id);
  }

  return (
    <article className="group bg-surface rounded-2xl border border-hairline overflow-hidden flex flex-col transition-all duration-200 hover:shadow-md hover:border-gold/40 focus-within:ring-2 focus-within:ring-wine/25">
      <div className="relative aspect-[4/5] bg-blush/50 overflow-hidden">
        <Link
          to={reviewPath}
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="block w-full h-full focus:outline-none"
        >
          <img
            src={imgSrc}
            alt={product.title}
            loading="lazy"
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = SVG_PLACEHOLDER;
            }}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        </Link>

        <span className="pointer-events-none absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-surface/90 backdrop-blur-md text-[11px] font-semibold text-charcoal tracking-[0.04em] shadow-xs">
          {product.bestFor}
        </span>

        <button
          type="button"
          onClick={handleSaveClick}
          aria-label={saved ? `Remove ${product.title} from saved` : `Save ${product.title}`}
          aria-pressed={saved}
          className={`absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-surface/90 backdrop-blur-md flex items-center justify-center shadow-xs hover:scale-105 transition-transform ${
            popping ? 'animate-heart-pop' : ''
          }`}
        >
          <svg
            className={`w-4 h-4 ${saved ? 'fill-wine text-wine' : 'text-charcoal/75'}`}
            viewBox="0 0 24 24"
            fill={saved ? 'currentColor' : 'none'}
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
          </svg>
        </button>
      </div>

      <div className="p-3.5 sm:p-4 flex-1 flex flex-col justify-between gap-3">
        <Link
          to={reviewPath}
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="space-y-1.5 block focus:outline-none"
        >
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
            {product.brand}
          </p>
          <h2 className="card-title text-[15px] font-semibold tracking-[-0.01em] text-charcoal leading-[1.38] line-clamp-2 group-hover:text-wine transition-colors">
            {product.title}
          </h2>
        </Link>

        <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-hairline/80">
          {Number(product.price) > 0 ? (
            <span className="text-[1.05rem] font-bold tabular-nums-lining text-charcoal">
              {formatINR(product.price)}
            </span>
          ) : product.articleType === 'lookbook' &&
            Array.isArray(product.lookProducts) &&
            product.lookProducts.length > 0 ? (
            <span className="text-[11px] font-semibold text-wine truncate">
              Look &bull; {product.lookProducts.length}{' '}
              {product.lookProducts.length === 1 ? 'item' : 'items'}
            </span>
          ) : (
            <span className="text-[11px] font-medium text-muted truncate">
              {product.category}
            </span>
          )}
          <button
            type="button"
            onClick={handleCompareClick}
            aria-pressed={compared}
            title={compared ? 'Remove from compare' : 'Add to compare'}
            className={`h-7 px-2.5 rounded-full text-[11px] font-medium tracking-[0.01em] transition-colors inline-flex items-center gap-1 border ${
              compared
                ? 'bg-blush text-wine border-wine/30'
                : 'bg-canvas text-charcoal/80 border-hairline hover:border-gold/60 hover:text-charcoal'
            }`}
          >
            {compared ? '✓ Added' : '+ Compare'}
          </button>
        </div>
      </div>
    </article>
  );
}
