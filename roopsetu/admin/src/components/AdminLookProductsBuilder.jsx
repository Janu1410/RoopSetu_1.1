import React, { useState } from 'react';
import { STORE_OPTIONS, SVG_PLACEHOLDER } from '../../../shared/catalogConstants.js';
import { useAdmin } from '../context/AdminContext';

function createEmptyLookProduct() {
  return {
    id: `look-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    productId: '',
    title: '',
    brand: '',
    role: '',
    image: '',
    description: '',
    whyBest: '',
    store: 'Amazon',
    buyUrl: '',
  };
}

function compressThumbFile(file) {
  return new Promise((resolve) => {
    if (!file || !file.type.startsWith('image/')) {
      resolve(null);
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const MAX_W = 480;
        let w = img.width;
        let h = img.height;
        if (w > MAX_W) {
          h = Math.round((h * MAX_W) / w);
          w = MAX_W;
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = () => resolve(null);
      img.src = ev.target.result;
    };
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
}

/**
 * Repeater builder in Admin Studio for "Recreate This Look" articles.
 * Each item captures the used product's name, 1-2 line description,
 * "Why This Is Best" reason, optional thumbnail, and store buy link.
 */
export default function AdminLookProductsBuilder({ lookProducts, onChange }) {
  const { products, uploadImage, showToast } = useAdmin();
  const [uploadingId, setUploadingId] = useState(null);

  const items =
    Array.isArray(lookProducts) && lookProducts.length > 0
      ? lookProducts
      : [];

  function addItem() {
    onChange([...items, createEmptyLookProduct()]);
  }

  function updateItem(id, patch) {
    onChange(items.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  }

  function removeItem(id) {
    onChange(items.filter((item) => item.id !== id));
  }

  function moveItem(index, dir) {
    const target = index + dir;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onChange(next);
  }

  function handleLinkCatalogProduct(itemId, catalogId) {
    if (!catalogId) {
      updateItem(itemId, { productId: '' });
      return;
    }
    const matched = products.find((p) => p.id === catalogId);
    if (!matched) return;
    updateItem(itemId, {
      productId: matched.id,
      title: matched.title || '',
      brand: matched.brand || '',
      image: matched.image || '',
      store: matched.primaryStore || 'Amazon',
      buyUrl: matched.primaryUrl || '',
    });
    showToast(`Linked "${matched.title}"`);
  }

  async function handleThumbUpload(itemId, file) {
    if (!file || !file.type.startsWith('image/')) return;
    setUploadingId(itemId);
    const compressed = await compressThumbFile(file);
    if (compressed) {
      const storedUrl = await uploadImage(compressed);
      updateItem(itemId, { image: storedUrl });
      showToast('Product photo attached');
    }
    setUploadingId(null);
  }

  return (
    <div className="p-4 sm:p-5 rounded-2xl bg-blush/20 border border-wine/20 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-charcoal">
            Used Products to Recreate This Look *
          </h3>
          <p className="text-[11px] text-muted">
            Shown right below your big Recreate Look photo. Add a short 1–2 line description and why each product is best.
          </p>
        </div>
        <button
          type="button"
          onClick={addItem}
          className="px-3.5 py-1.5 rounded-full bg-wine hover:bg-wineHover text-white text-xs font-semibold transition-colors"
        >
          + Add Used Product
        </button>
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-wine/35 bg-surface p-5 text-center space-y-2.5">
          <p className="text-xs font-medium text-charcoal">
            No used products added yet for this look.
          </p>
          <p className="text-[11px] text-muted">
            Click &ldquo;+ Add Used Product&rdquo; to list the shade, brush, gel, or kit used to recreate this look.
          </p>
          <button
            type="button"
            onClick={addItem}
            className="px-4 py-1.5 rounded-full bg-blush text-wine hover:bg-wine hover:text-white text-xs font-semibold transition-colors"
          >
            + Add First Used Product
          </button>
        </div>
      ) : (
        <div className="space-y-3.5">
          {items.map((item, idx) => (
            <div
              key={item.id}
              className="rounded-2xl bg-surface border border-hairline p-4 space-y-3.5 shadow-xs"
            >
              {/* Card Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-hairline/80">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-wine text-white text-[11px] font-bold flex items-center justify-center">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="text-xs font-semibold text-charcoal">
                    {item.title.trim() || `Used Product #${idx + 1}`}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  {products.length > 0 && (
                    <select
                      value={item.productId || ''}
                      onChange={(e) => handleLinkCatalogProduct(item.id, e.target.value)}
                      className="max-w-[180px] px-2.5 py-1 rounded-lg border border-hairline bg-canvas text-[11px] text-charcoal focus:outline-none focus:border-wine/50"
                      title="Optionally auto-fill from an existing RoopSetu review"
                    >
                      <option value="">Auto-fill from catalog...</option>
                      {products.map((prod) => (
                        <option key={prod.id} value={prod.id}>
                          {prod.brand} — {prod.title}
                        </option>
                      ))}
                    </select>
                  )}
                  <button
                    type="button"
                    onClick={() => moveItem(idx, -1)}
                    disabled={idx === 0}
                    title="Move up"
                    className="px-2 py-1 rounded-lg border border-hairline bg-canvas text-[11px] disabled:opacity-40"
                  >
                    &uarr;
                  </button>
                  <button
                    type="button"
                    onClick={() => moveItem(idx, 1)}
                    disabled={idx === items.length - 1}
                    title="Move down"
                    className="px-2 py-1 rounded-lg border border-hairline bg-canvas text-[11px] disabled:opacity-40"
                  >
                    &darr;
                  </button>
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    className="px-2.5 py-1 rounded-lg border border-hairline bg-canvas text-[11px] text-muted hover:text-wine"
                  >
                    Remove
                  </button>
                </div>
              </div>

              {/* Fields Grid */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-start">
                {/* Small Optional Thumbnail */}
                <div className="md:col-span-3 space-y-2">
                  <div className="flex items-center gap-2.5 md:block md:space-y-2">
                    <div className="w-16 h-16 md:w-full md:aspect-square md:max-w-[120px] rounded-xl border border-hairline bg-canvas overflow-hidden flex items-center justify-center shrink-0">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.title || 'Used product'}
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = SVG_PLACEHOLDER;
                          }}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-[10px] text-muted text-center px-2">
                          Optional photo
                        </span>
                      )}
                    </div>
                    <div className="flex-1 space-y-1.5">
                      <label className="inline-flex items-center justify-center px-2.5 py-1 rounded-lg border border-hairline bg-canvas hover:border-wine/40 text-[11px] font-medium text-charcoal cursor-pointer">
                        {uploadingId === item.id ? 'Uploading...' : 'Upload Photo'}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            if (e.target.files?.[0]) {
                              handleThumbUpload(item.id, e.target.files[0]);
                            }
                            e.target.value = '';
                          }}
                        />
                      </label>
                      {item.image && (
                        <button
                          type="button"
                          onClick={() => updateItem(item.id, { image: '' })}
                          className="ml-2 text-[10px] text-muted hover:text-wine"
                        >
                          Clear
                        </button>
                      )}
                      <input
                        type="url"
                        value={item.image.startsWith('http') ? item.image : ''}
                        onChange={(e) => updateItem(item.id, { image: e.target.value.trim() })}
                        placeholder="Or paste photo URL"
                        className="w-full px-2.5 py-1 text-[11px] bg-canvas border border-hairline rounded-lg focus:outline-none focus:border-wine/50"
                      />
                    </div>
                  </div>
                </div>

                {/* Product Metadata + 1-2 Line Description + Why Best + Store Link */}
                <div className="md:col-span-9 space-y-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div className="sm:col-span-1">
                      <label className="block text-[11px] font-medium text-charcoal mb-1">
                        Product Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={item.title}
                        onChange={(e) => updateItem(item.id, { title: e.target.value })}
                        placeholder="e.g., Swiss Beauty Gel Polish #18"
                        className="w-full px-2.5 py-1.5 text-xs bg-canvas border border-hairline rounded-xl focus:outline-none focus:border-wine/50"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-charcoal mb-1">
                        Brand
                      </label>
                      <input
                        type="text"
                        value={item.brand}
                        onChange={(e) => updateItem(item.id, { brand: e.target.value })}
                        placeholder="e.g., Swiss Beauty"
                        className="w-full px-2.5 py-1.5 text-xs bg-canvas border border-hairline rounded-xl focus:outline-none focus:border-wine/50"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-charcoal mb-1">
                        Step / Role Tag
                      </label>
                      <input
                        type="text"
                        value={item.role}
                        onChange={(e) => updateItem(item.id, { role: e.target.value })}
                        placeholder="e.g., Main Burgundy Shade"
                        className="w-full px-2.5 py-1.5 text-xs bg-canvas border border-hairline rounded-xl focus:outline-none focus:border-wine/50"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-charcoal mb-1">
                      Simple 1–2 Line Description *
                    </label>
                    <textarea
                      rows={2}
                      required
                      value={item.description}
                      onChange={(e) => updateItem(item.id, { description: e.target.value })}
                      placeholder="Write 1–2 simple lines on what this product does in the look..."
                      className="w-full px-3 py-1.5 text-xs bg-canvas border border-hairline rounded-xl focus:outline-none focus:border-wine/50 leading-relaxed"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-wine mb-1">
                      Why This Is Best *
                    </label>
                    <input
                      type="text"
                      required
                      value={item.whyBest}
                      onChange={(e) => updateItem(item.id, { whyBest: e.target.value })}
                      placeholder="e.g., Gives rich burgundy colour in 1 coat without streaking or chipping"
                      className="w-full px-3 py-1.5 text-xs bg-blush/35 border border-wine/20 rounded-xl focus:outline-none focus:border-wine/60"
                    />
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <select
                      value={item.store || 'Amazon'}
                      onChange={(e) => updateItem(item.id, { store: e.target.value })}
                      className="sm:w-28 px-2.5 py-1.5 text-xs bg-canvas border border-hairline rounded-xl focus:outline-none focus:border-wine/50"
                    >
                      {STORE_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                    <input
                      type="url"
                      value={item.buyUrl}
                      onChange={(e) => updateItem(item.id, { buyUrl: e.target.value })}
                      placeholder="Buy URL (https://...) — optional"
                      className="flex-1 min-w-0 px-3 py-1.5 text-xs bg-canvas border border-hairline rounded-xl focus:outline-none focus:border-wine/50"
                    />
                  </div>
                </div>
              </div>
            </div>
          ))}

          <button
            type="button"
            onClick={addItem}
            className="w-full py-2.5 rounded-xl border border-dashed border-wine/40 bg-surface hover:bg-blush/40 text-xs font-semibold text-wine transition-colors"
          >
            + Add Another Used Product
          </button>
        </div>
      )}
    </div>
  );
}
