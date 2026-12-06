import React, { useRef, useState } from 'react';
import { STORE_OPTIONS, SVG_PLACEHOLDER } from '../../../shared/catalogConstants.js';
import { useAdmin } from '../context/AdminContext';

const CAPTION_PRESETS = [
  'Product Shot',
  'How It Looks',
  'Bridal Look',
  'Texture / Swatch',
  'Before & After',
];

const EMPTY_PIN_DRAFT = {
  mode: 'catalog',
  productId: '',
  label: '',
  brand: '',
  price: '',
  description: '',
  whyBest: '',
  store: 'Nykaa',
  buyUrl: '',
};

function compressImageFile(file) {
  return new Promise((resolve) => {
    if (!file || !file.type.startsWith('image/')) {
      resolve(null);
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const MAX_W = 900;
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

export default function AdminLookGalleryBuilder({ gallery, onChange }) {
  const { products, uploadImage, showToast } = useAdmin();
  const multiFileRef = useRef(null);

  const [urlInput, setUrlInput] = useState('');
  const [captionInput, setCaptionInput] = useState('How It Looks');
  const [uploading, setUploading] = useState(false);

  // Active gallery item ID open for click-to-pin product tagging
  const [taggingItemId, setTaggingItemId] = useState(null);
  const [pendingCoords, setPendingCoords] = useState(null);
  const [pinDraft, setPinDraft] = useState(EMPTY_PIN_DRAFT);

  const items = Array.isArray(gallery) ? gallery : [];
  const taggingItem = items.find((g) => g.id === taggingItemId) || null;

  async function handleFilesSelected(fileList) {
    const files = Array.from(fileList || []).filter((f) =>
      f.type.startsWith('image/')
    );
    if (files.length === 0) return;

    setUploading(true);
    const added = [];
    for (const file of files) {
      const compressed = await compressImageFile(file);
      if (!compressed) continue;
      const storedUrl = await uploadImage(compressed);
      added.push({
        id: `gal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        url: storedUrl,
        caption: captionInput.trim() || 'How It Looks',
        isLook: captionInput.toLowerCase().includes('look'),
        hotspots: [],
      });
    }
    setUploading(false);

    if (added.length > 0) {
      onChange([...items, ...added]);
      showToast(
        `Added ${added.length} ${added.length === 1 ? 'photo' : 'photos'} to gallery`
      );
    }
  }

  function handleAddUrl() {
    const clean = urlInput.trim();
    if (!clean) return;
    if (!/^https?:\/\//i.test(clean) && !clean.startsWith('/media/')) {
      showToast('Enter a valid http(s) image URL');
      return;
    }
    const newItem = {
      id: `gal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      url: clean,
      caption: captionInput.trim() || 'How It Looks',
      isLook: captionInput.toLowerCase().includes('look'),
      hotspots: [],
    };
    onChange([...items, newItem]);
    setUrlInput('');
    showToast('Photo added to gallery');
  }

  function updateItem(id, patch) {
    onChange(items.map((g) => (g.id === id ? { ...g, ...patch } : g)));
  }

  function removeItem(id) {
    if (taggingItemId === id) {
      setTaggingItemId(null);
      setPendingCoords(null);
    }
    onChange(items.filter((g) => g.id !== id));
  }

  function moveItem(index, dir) {
    const target = index + dir;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onChange(next);
  }

  function handleImageClickForPin(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 1000) / 10;
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 1000) / 10;
    setPendingCoords({
      x: Math.min(98, Math.max(2, x)),
      y: Math.min(98, Math.max(2, y)),
    });
  }

  function handleSavePin() {
    if (!taggingItem || !pendingCoords) return;

    let spot;
    if (pinDraft.mode === 'catalog') {
      const selected = products.find((p) => p.id === pinDraft.productId);
      if (!selected) {
        showToast('Please select a product from catalog or switch to Custom');
        return;
      }
      spot = {
        id: `pin-${Date.now()}`,
        x: pendingCoords.x,
        y: pendingCoords.y,
        productId: selected.id,
        label: selected.title,
        brand: selected.brand,
        price: selected.price,
        image: selected.image,
        description: pinDraft.description.trim(),
        whyBest: pinDraft.whyBest.trim(),
        store: selected.primaryStore,
        buyUrl: selected.primaryUrl,
      };
    } else {
      if (!pinDraft.label.trim()) {
        showToast('Enter a product name for this pin');
        return;
      }
      const cleanBuyUrl = pinDraft.buyUrl.trim();
      if (cleanBuyUrl && !/^https?:\/\//i.test(cleanBuyUrl)) {
        showToast('Store URL must start with http:// or https://');
        return;
      }
      spot = {
        id: `pin-${Date.now()}`,
        x: pendingCoords.x,
        y: pendingCoords.y,
        productId: '',
        label: pinDraft.label.trim(),
        brand: pinDraft.brand.trim(),
        price: Number(pinDraft.price) || 0,
        image: '',
        description: pinDraft.description.trim(),
        whyBest: pinDraft.whyBest.trim(),
        store: pinDraft.store,
        buyUrl: cleanBuyUrl,
      };
    }

    const nextSpots = [...(taggingItem.hotspots || []), spot];
    updateItem(taggingItem.id, { hotspots: nextSpots, isLook: true });
    setPendingCoords(null);
    setPinDraft(EMPTY_PIN_DRAFT);
    showToast('Product pinned on look photo');
  }

  function handleRemovePin(itemId, pinId) {
    const item = items.find((g) => g.id === itemId);
    if (!item) return;
    const nextSpots = (item.hotspots || []).filter((s) => s.id !== pinId);
    updateItem(itemId, { hotspots: nextSpots });
  }

  return (
    <div className="pt-5 border-t border-hairline space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-charcoal">
            More Photos, “How It Looks” &amp; Shop-the-Look Tags
          </h2>
          <p className="text-[11px] text-muted">
            Add extra product angles or styled/bridal look photos, and tag multiple products inside one look photo.
          </p>
        </div>
        <span className="text-[11px] font-medium text-wine bg-blush px-2.5 py-0.5 rounded-full">
          {items.length} {items.length === 1 ? 'extra photo' : 'extra photos'}
        </span>
      </div>

      {/* Add Photo Controls */}
      <div className="p-4 rounded-2xl bg-canvas border border-hairline space-y-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-medium text-muted mr-1">Label:</span>
          {CAPTION_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setCaptionInput(preset)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors ${
                captionInput === preset
                  ? 'bg-wine text-white border-wine'
                  : 'bg-surface text-charcoal border-hairline hover:border-wine/40'
              }`}
            >
              {preset}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
          <input
            type="text"
            value={captionInput}
            onChange={(e) => setCaptionInput(e.target.value)}
            placeholder="Photo label (e.g., Bridal Look)"
            className="sm:col-span-3 px-3 py-2 text-xs bg-surface border border-hairline rounded-xl focus:outline-none focus:border-wine/50"
          />

          <div className="sm:col-span-6 flex gap-2">
            <input
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="Paste extra image URL (https://...)"
              className="flex-1 min-w-0 px-3 py-2 text-xs bg-surface border border-hairline rounded-xl focus:outline-none focus:border-wine/50"
            />
            <button
              type="button"
              onClick={handleAddUrl}
              className="px-3.5 py-2 rounded-xl border border-hairline bg-surface hover:border-wine/40 text-xs font-semibold text-charcoal shrink-0"
            >
              Add URL
            </button>
          </div>

          <div className="sm:col-span-3">
            <input
              ref={multiFileRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                handleFilesSelected(e.target.files);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => multiFileRef.current?.click()}
              className="w-full py-2 px-3 rounded-xl bg-charcoal hover:bg-wine text-white text-xs font-semibold transition-colors disabled:opacity-60"
            >
              {uploading ? 'Uploading...' : '+ Upload Photos'}
            </button>
          </div>
        </div>
      </div>

      {/* Gallery Cards */}
      {items.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {items.map((item, idx) => {
            const spotCount = Array.isArray(item.hotspots) ? item.hotspots.length : 0;
            const isTagging = taggingItemId === item.id;

            return (
              <div
                key={item.id}
                className={`rounded-2xl border p-3 bg-canvas/70 space-y-2.5 transition-colors ${
                  isTagging ? 'border-wine ring-2 ring-wine/15' : 'border-hairline'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <img
                    src={item.url || SVG_PLACEHOLDER}
                    alt={item.caption || 'Gallery item'}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = SVG_PLACEHOLDER;
                    }}
                    className="w-16 h-20 rounded-xl object-cover bg-blush/40 shrink-0"
                  />
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <input
                      type="text"
                      value={item.caption || ''}
                      onChange={(e) => updateItem(item.id, { caption: e.target.value })}
                      placeholder="Caption / Label"
                      className="w-full px-2.5 py-1 text-xs bg-surface border border-hairline rounded-lg focus:outline-none focus:border-wine/50"
                    />
                    <div className="flex flex-wrap items-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveItem(idx, -1)}
                        disabled={idx === 0}
                        title="Move up"
                        className="px-2 py-0.5 rounded border border-hairline bg-surface text-[10px] disabled:opacity-40"
                      >
                        &uarr;
                      </button>
                      <button
                        type="button"
                        onClick={() => moveItem(idx, 1)}
                        disabled={idx === items.length - 1}
                        title="Move down"
                        className="px-2 py-0.5 rounded border border-hairline bg-surface text-[10px] disabled:opacity-40"
                      >
                        &darr;
                      </button>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className="px-2 py-0.5 rounded border border-hairline bg-surface text-[10px] text-muted hover:text-wine"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setTaggingItemId(isTagging ? null : item.id);
                    setPendingCoords(null);
                    setPinDraft(EMPTY_PIN_DRAFT);
                  }}
                  className={`w-full h-8 rounded-xl text-[11px] font-semibold border transition-colors ${
                    isTagging || spotCount > 0
                      ? 'bg-blush text-wine border-wine/30 hover:bg-wine hover:text-white'
                      : 'bg-surface text-charcoal border-hairline hover:border-wine/40'
                  }`}
                >
                  {isTagging
                    ? 'Done Tagging Look'
                    : spotCount > 0
                    ? `Tag Products in Photo (${spotCount} pinned)`
                    : '+ Tag Products in This Look Photo'}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Interactive Click-to-Pin Bridal / Look Tagging Workspace */}
      {taggingItem && (
        <div className="rounded-2xl border border-wine/30 bg-blush/20 p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-charcoal">
                Click Anywhere on the Photo to Pin a Product
              </h3>
              <p className="text-[11px] text-muted">
                Example: On a Bridal Look photo, tap the lipstick, choker, nail art, and saree to tag each product.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setTaggingItemId(null);
                setPendingCoords(null);
              }}
              className="px-3 py-1 rounded-full bg-surface border border-hairline text-xs font-medium text-charcoal hover:border-wine/40"
            >
              Close Tagger
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
            {/* Clickable Look Photo Canvas */}
            <div className="md:col-span-6 relative rounded-2xl overflow-hidden border border-hairline bg-surface aspect-[4/5] cursor-crosshair select-none">
              <img
                src={taggingItem.url || SVG_PLACEHOLDER}
                alt="Click to place product pin"
                onClick={handleImageClickForPin}
                className="w-full h-full object-cover"
              />

              {/* Existing Saved Pins */}
              {(taggingItem.hotspots || []).map((spot, idx) => (
                <div
                  key={spot.id}
                  style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
                  title={spot.label}
                  className="absolute -translate-x-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-wine text-white text-xs font-bold flex items-center justify-center ring-2 ring-white shadow-md pointer-events-none"
                >
                  {idx + 1}
                </div>
              ))}

              {/* New Pending Pin Marker */}
              {pendingCoords && (
                <div
                  style={{ left: `${pendingCoords.x}%`, top: `${pendingCoords.y}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-gold text-white text-xs font-bold flex items-center justify-center ring-4 ring-white shadow-lg animate-pulse pointer-events-none"
                >
                  +
                </div>
              )}
            </div>

            {/* Right Pin Form + List */}
            <div className="md:col-span-6 space-y-4">
              {pendingCoords ? (
                <div className="bg-surface rounded-2xl border border-hairline p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-wine">
                      New Pin at ({pendingCoords.x}%, {pendingCoords.y}%)
                    </p>
                    <button
                      type="button"
                      onClick={() => setPendingCoords(null)}
                      className="text-[11px] text-muted hover:text-charcoal"
                    >
                      Cancel
                    </button>
                  </div>

                  {/* Mode Switch: Catalog Product vs Custom Link */}
                  <div className="grid grid-cols-2 gap-1.5 bg-canvas p-1 rounded-xl border border-hairline">
                    <button
                      type="button"
                      onClick={() => setPinDraft((p) => ({ ...p, mode: 'catalog' }))}
                      className={`py-1.5 rounded-lg text-[11px] font-semibold transition-colors ${
                        pinDraft.mode === 'catalog'
                          ? 'bg-wine text-white'
                          : 'text-charcoal hover:bg-surface'
                      }`}
                    >
                      From Catalog
                    </button>
                    <button
                      type="button"
                      onClick={() => setPinDraft((p) => ({ ...p, mode: 'custom' }))}
                      className={`py-1.5 rounded-lg text-[11px] font-semibold transition-colors ${
                        pinDraft.mode === 'custom'
                          ? 'bg-wine text-white'
                          : 'text-charcoal hover:bg-surface'
                      }`}
                    >
                      Custom Product
                    </button>
                  </div>

                  {pinDraft.mode === 'catalog' ? (
                    <div className="space-y-2">
                      <select
                        value={pinDraft.productId}
                        onChange={(e) =>
                          setPinDraft((p) => ({ ...p, productId: e.target.value }))
                        }
                        className="w-full px-3 py-2 text-xs bg-canvas border border-hairline rounded-xl focus:outline-none focus:border-wine/50"
                      >
                        <option value="">Select a published product...</option>
                        {products.map((prod) => (
                          <option key={prod.id} value={prod.id}>
                            {prod.brand} — {prod.title}
                            {Number(prod.price) > 0 ? ` (₹${prod.price})` : ''}
                          </option>
                        ))}
                      </select>
                      {products.length === 0 && (
                        <p className="text-[11px] text-muted">
                          No other products in catalog yet — switch to &ldquo;Custom Product&rdquo; to tag external items directly.
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <input
                        type="text"
                        value={pinDraft.label}
                        onChange={(e) =>
                          setPinDraft((p) => ({ ...p, label: e.target.value }))
                        }
                        placeholder="Product Name * (e.g., Kundan Bridal Choker)"
                        className="w-full px-3 py-1.5 text-xs bg-canvas border border-hairline rounded-xl"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={pinDraft.brand}
                          onChange={(e) =>
                            setPinDraft((p) => ({ ...p, brand: e.target.value }))
                          }
                          placeholder="Brand"
                          className="px-3 py-1.5 text-xs bg-canvas border border-hairline rounded-xl"
                        />
                        <input
                          type="number"
                          min="1"
                          value={pinDraft.price}
                          onChange={(e) =>
                            setPinDraft((p) => ({ ...p, price: e.target.value }))
                          }
                          placeholder="Price (₹)"
                          className="px-3 py-1.5 text-xs bg-canvas border border-hairline rounded-xl"
                        />
                      </div>
                      <div className="flex gap-2">
                        <select
                          value={pinDraft.store}
                          onChange={(e) =>
                            setPinDraft((p) => ({ ...p, store: e.target.value }))
                          }
                          className="w-24 px-2 py-1.5 text-xs bg-canvas border border-hairline rounded-xl"
                        >
                          {STORE_OPTIONS.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                        <input
                          type="url"
                          value={pinDraft.buyUrl}
                          onChange={(e) =>
                            setPinDraft((p) => ({ ...p, buyUrl: e.target.value }))
                          }
                          placeholder="Store URL (https://...)"
                          className="flex-1 min-w-0 px-3 py-1.5 text-xs bg-canvas border border-hairline rounded-xl"
                        />
                      </div>
                    </div>
                  )}

                  <div className="space-y-2 pt-1">
                    <input
                      type="text"
                      value={pinDraft.description}
                      onChange={(e) =>
                        setPinDraft((p) => ({ ...p, description: e.target.value }))
                      }
                      placeholder="1-line description (optional)"
                      className="w-full px-3 py-1.5 text-xs bg-canvas border border-hairline rounded-xl"
                    />
                    <input
                      type="text"
                      value={pinDraft.whyBest}
                      onChange={(e) =>
                        setPinDraft((p) => ({ ...p, whyBest: e.target.value }))
                      }
                      placeholder="Why this is best (optional)"
                      className="w-full px-3 py-1.5 text-xs bg-blush/35 border border-wine/20 rounded-xl"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handleSavePin}
                    className="w-full h-9 rounded-xl bg-wine hover:bg-wineHover text-white text-xs font-semibold transition-colors"
                  >
                    Save Pin to Look Photo
                  </button>
                </div>
              ) : (
                <div className="bg-surface rounded-2xl border border-dashed border-wine/40 p-4 text-center text-xs text-muted">
                  Tap anywhere on the photo on the left to drop a numbered pin.
                </div>
              )}

              {/* Existing Pinned Items */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-charcoal">
                  Pinned Products ({(taggingItem.hotspots || []).length})
                </p>
                {(taggingItem.hotspots || []).length === 0 ? (
                  <p className="text-xs text-muted">No products pinned on this photo yet.</p>
                ) : (
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {(taggingItem.hotspots || []).map((spot, idx) => (
                      <div
                        key={spot.id}
                        className="bg-surface rounded-xl border border-hairline px-3 py-2 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-5 h-5 rounded-full bg-wine text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <div className="min-w-0">
                            <p className="font-semibold text-charcoal truncate">
                              {spot.label}
                            </p>
                            <p className="text-[10px] text-muted truncate">
                              {spot.brand ? `${spot.brand} • ` : ''}
                              {spot.price > 0 ? `₹${spot.price} • ` : ''}
                              ({spot.x}%, {spot.y}%)
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemovePin(taggingItem.id, spot.id)}
                          className="text-[11px] text-muted hover:text-wine shrink-0"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
