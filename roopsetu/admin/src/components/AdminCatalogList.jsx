import React, { useMemo, useState } from 'react';
import { CATEGORY_TABS, SVG_PLACEHOLDER } from '../../../shared/catalogConstants.js';
import { STOREFRONT_URL, useAdmin } from '../context/AdminContext';

const ADMIN_CATEGORIES = CATEGORY_TABS.filter((c) => c !== 'All');

function formatINR(num) {
  return '₹' + (Number(num) || 0).toLocaleString('en-IN');
}

export default function AdminCatalogList({
  editingProductId,
  onEditProduct,
  onDuplicateProduct,
  onClearForm,
  onAddNew,
}) {
  const { products, deleteProduct, openConfirmModal, showToast } = useAdmin();
  const [adminSearch, setAdminSearch] = useState('');
  const [adminFilterCat, setAdminFilterCat] = useState('All');

  const filteredList = useMemo(() => {
    const q = adminSearch.trim().toLowerCase();
    return products.filter((p) => {
      if (adminFilterCat !== 'All' && p.category !== adminFilterCat) return false;
      if (q && !(p.title + ' ' + p.brand + ' ' + p.category).toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [products, adminFilterCat, adminSearch]);

  function handleDelete(id) {
    openConfirmModal({
      title: 'Delete Product Review?',
      message: 'This removes the product and its editorial review from the live storefront.',
      onConfirm: async () => {
        const ok = await deleteProduct(id);
        if (!ok) return;
        if (editingProductId === id && onClearForm) {
          onClearForm();
        }
        showToast('Product review deleted');
      },
    });
  }

  return (
    <div className="space-y-3.5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-baseline gap-2">
          <h2 className="text-sm sm:text-base font-bold text-charcoal">
            Live Catalog Manager
          </h2>
          <span className="text-[11px] text-muted tabular-nums-lining">
            Showing {filteredList.length} of {products.length}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="search"
            value={adminSearch}
            onChange={(e) => setAdminSearch(e.target.value)}
            placeholder="Search catalog..."
            className="h-8 px-3 text-xs bg-surface border border-hairline rounded-full focus:outline-none focus:border-wine/50 w-44 sm:w-52"
          />
          <select
            value={adminFilterCat}
            onChange={(e) => setAdminFilterCat(e.target.value)}
            className="h-8 px-3 text-xs bg-surface border border-hairline rounded-full focus:outline-none focus:border-wine/50"
          >
            <option value="All">All Categories</option>
            {ADMIN_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {filteredList.length === 0 ? (
          <div className="col-span-full bg-surface rounded-2xl border border-hairline py-12 px-4 text-center space-y-2.5">
            <p className="text-sm font-semibold text-charcoal">
              {products.length === 0
                ? 'Your catalog is empty'
                : 'No products match this filter'}
            </p>
            <p className="text-xs text-muted">
              {products.length === 0
                ? 'Add a product and its honest review to publish it on the storefront.'
                : 'Try clearing the search box or switching category.'}
            </p>
            {products.length === 0 && onAddNew && (
              <button
                type="button"
                onClick={onAddNew}
                className="mt-1 px-4 py-2 rounded-full bg-wine hover:bg-wineHover text-white text-xs font-semibold transition-colors"
              >
                + Add First Review
              </button>
            )}
          </div>
        ) : (
          filteredList.map((p) => (
            <div
              key={p.id}
              className={`bg-surface rounded-2xl border p-3 flex items-center gap-3 transition-colors ${
                editingProductId === p.id ? 'border-wine/50 ring-1 ring-wine/20' : 'border-hairline'
              }`}
            >
              <img
                src={p.image || SVG_PLACEHOLDER}
                alt={p.title}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = SVG_PLACEHOLDER;
                }}
                className="w-12 h-14 rounded-xl object-cover bg-blush/40 shrink-0"
              />
              <div className="flex-1 min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted truncate">
                  {p.category} &bull; {p.brand}
                </p>
                <div className="flex items-center gap-1.5 min-w-0">
                  <h3 className="text-xs font-semibold text-charcoal truncate">
                    {p.title}
                  </h3>
                  {p.articleType === 'lookbook' && (
                    <span className="px-1.5 py-0.5 rounded-full bg-blush text-wine text-[9px] font-bold shrink-0">
                      Look ({(p.lookProducts || []).length})
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 mt-0.5">
                  {Number(p.price) > 0 && (
                    <span className="text-xs font-bold tabular-nums-lining text-wine">
                      {formatINR(p.price)}
                    </span>
                  )}
                  <a
                    href={`${STOREFRONT_URL}/review/${p.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[10px] font-medium text-muted hover:text-wine underline underline-offset-2"
                  >
                    Live ↗
                  </a>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row items-end sm:items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onEditProduct(p)}
                  className="px-2.5 py-1.5 rounded-lg border border-hairline bg-canvas text-[11px] font-medium text-charcoal hover:border-wine/40 hover:text-wine transition-colors"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => onDuplicateProduct(p)}
                  title="Duplicate as new draft"
                  className="px-2.5 py-1.5 rounded-lg border border-hairline text-[11px] font-medium text-muted hover:text-charcoal hover:border-charcoal/30 transition-colors"
                >
                  Copy
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(p.id)}
                  className="px-2.5 py-1.5 rounded-lg border border-hairline text-[11px] font-medium text-muted hover:text-wine hover:border-wine/40 transition-colors"
                >
                  Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
