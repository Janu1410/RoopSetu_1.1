import React, { useMemo, useRef, useState } from 'react';
import {
  CATEGORY_TABS,
  PRICE_LIMITS,
  STORE_OPTIONS,
  SVG_PLACEHOLDER,
  getSubFiltersFor,
} from '../../../shared/catalogConstants.js';
import { useAdmin } from '../context/AdminContext';
import AdminLookGalleryBuilder from './AdminLookGalleryBuilder';
import AdminLookProductsBuilder from './AdminLookProductsBuilder';

const ADMIN_CATEGORIES = CATEGORY_TABS.filter((c) => c !== 'All');
const UNIVERSAL_TAGS = ['Bridal', 'Festive', 'Daily Wear', 'Beginner Friendly'];

export const INITIAL_FORM_STATE = {
  articleType: 'review',
  title: '',
  brand: '',
  category: 'Facial & Skin',
  price: '',
  bestFor: 'Best Overall',
  imageData: '',
  imageUrlInput: '',
  gallery: [],
  lookProducts: [],
  tags: [],
  primaryStore: 'Amazon',
  primaryUrl: '',
  secondaryStore: 'Nykaa',
  secondaryUrl: '',
  articleHeadline: '',
  readTime: '2 min read',
  introStory: '',
  whyTitle1: '',
  whyDetail1: '',
  whyTitle2: '',
  whyDetail2: '',
  whyTitle3: '',
  whyDetail3: '',
  buyIf: '',
  skipIf: '',
  howToUse: '',
};

export default function AdminProductForm({
  editingProductId,
  form,
  setForm,
  onClearForm,
}) {
  const { products, storefrontUrl, uploadImage, saveProduct, showToast } = useAdmin();
  const fileInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const availableTags = useMemo(() => {
    const subFilters = getSubFiltersFor(form.category).filter(
      (f, idx) => idx !== 0 && !Object.prototype.hasOwnProperty.call(PRICE_LIMITS, f)
    );
    return Array.from(new Set(subFilters.concat(UNIVERSAL_TAGS)));
  }, [form.category]);

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function handleCategoryChange(nextCat) {
    setForm((prev) => ({
      ...prev,
      category: nextCat,
      tags: [],
    }));
  }

  function handleTagToggle(tag) {
    setForm((prev) => {
      const exists = prev.tags.includes(tag);
      return {
        ...prev,
        tags: exists ? prev.tags.filter((t) => t !== tag) : [...prev.tags, tag],
      };
    });
  }

  function handleImageUpload(file) {
    if (!file || !file.type.startsWith('image/')) return;
    setUploadingImage(true);
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = async () => {
        const MAX_W = 760;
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
        if (ctx) {
          ctx.drawImage(img, 0, 0, w, h);
          const compressed = canvas.toDataURL('image/jpeg', 0.78);
          const storedUrl = await uploadImage(compressed);
          setForm((prev) => ({
            ...prev,
            imageData: storedUrl,
            imageUrlInput: storedUrl.startsWith('http') ? storedUrl : '',
          }));
          showToast(
            storedUrl.startsWith('/media/') || storedUrl.startsWith('/uploads/')
              ? 'Image saved to database'
              : 'Image compressed & ready'
          );
        }
        setUploadingImage(false);
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting) return;

    const checkedTags = [...form.tags];
    const priceVal = Number(form.price) > 0 ? Math.round(Number(form.price)) : 0;
    if (priceVal > 0 && priceVal <= 600 && !checkedTags.includes('Under ₹600')) {
      checkedTags.push('Under ₹600');
    }

    const parseLines = (val) =>
      String(val || '')
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);

    const buyIfLines = parseLines(form.buyIf);
    const skipIfLines = parseLines(form.skipIf);

    const isLookbook = form.articleType === 'lookbook';
    const lookItems = Array.isArray(form.lookProducts) ? form.lookProducts : [];
    if (isLookbook && lookItems.length === 0 && !form.primaryUrl.trim()) {
      showToast('Add at least one used product (or a store URL) for a Recreate This Look article');
      return;
    }

    const productData = {
      id: editingProductId || `prod-${Date.now()}`,
      articleType: isLookbook ? 'lookbook' : 'review',
      category: form.category,
      title: form.title.trim(),
      brand: form.brand.trim(),
      price: priceVal,
      bestFor: form.bestFor.trim() || (isLookbook ? 'Recreate Look' : 'Editor Pick'),
      image: form.imageData || SVG_PLACEHOLDER,
      gallery: Array.isArray(form.gallery) ? form.gallery : [],
      lookProducts: isLookbook ? lookItems : [],
      tags: checkedTags,
      articleHeadline: form.articleHeadline.trim(),
      readTime: form.readTime.trim() || '2 min read',
      quickVerdict: buyIfLines[0] || '',
      introStory: form.introStory.trim(),
      whyBetter: isLookbook
        ? []
        : [
            { title: form.whyTitle1.trim(), detail: form.whyDetail1.trim() },
            { title: form.whyTitle2.trim(), detail: form.whyDetail2.trim() },
            { title: form.whyTitle3.trim(), detail: form.whyDetail3.trim() },
          ].filter((item) => item.title || item.detail),
      buyIf: isLookbook ? [] : buyIfLines,
      skipIf: isLookbook ? [] : skipIfLines,
      howToUse: form.howToUse.trim(),
      primaryStore: form.primaryStore,
      primaryUrl: form.primaryUrl.trim(),
      secondaryStore: form.secondaryStore,
      secondaryUrl: form.secondaryUrl.trim(),
      updatedAt: new Date().toISOString().slice(0, 10),
    };

    const isEdit = Boolean(editingProductId);
    setSubmitting(true);
    const result = await saveProduct(productData, editingProductId);
    setSubmitting(false);

    if (!result?.ok) {
      showToast(result?.error || 'Could not save review — please check fields');
      return;
    }

    onClearForm();
    showToast(
      isEdit ? 'Post updated live!' : 'Post published live!',
      storefrontUrl
        ? {
            label: 'View Live ↗',
            onClick: () => {
              window.open(
                `${storefrontUrl}/review/${productData.id}`,
                '_blank',
                'noopener,noreferrer'
              );
            },
          }
        : null
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-surface rounded-2xl border border-hairline p-5 sm:p-6 space-y-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3.5">
        <div>
          <h1 className="text-base sm:text-lg font-bold text-charcoal">
            {editingProductId
              ? 'Edit Product & Editorial Review'
              : 'Add New Product & Editorial Review'}
          </h1>
          <p className="text-xs text-muted">
            Publishes live to the storefront with its full human-written review page.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {editingProductId && (
            <button
              type="button"
              onClick={onClearForm}
              className="px-3 py-1 rounded-full border border-hairline text-xs font-medium text-muted hover:text-charcoal"
            >
              Cancel Edit
            </button>
          )}
          <span className="text-xs font-semibold text-wine bg-blush px-3 py-1 rounded-full">
            {products.length} Live Reviews
          </span>
        </div>
      </div>

      {/* Article Format Selector */}
      <div className="space-y-2">
        <p className="text-xs font-semibold text-charcoal">Choose Article Layout</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => updateField('articleType', 'review')}
            className={`text-left p-3.5 rounded-2xl border transition-all ${
              form.articleType !== 'lookbook'
                ? 'border-wine bg-blush/50 ring-2 ring-wine/15'
                : 'border-hairline bg-canvas hover:border-wine/40'
            }`}
          >
            <p className="text-xs font-bold text-charcoal">
              Single Product Review
            </p>
            <p className="text-[11px] text-muted mt-0.5">
              Hero photo beside headline, 3 highlight points, and Worth Buying If / Skip It If verdict.
            </p>
          </button>

          <button
            type="button"
            onClick={() =>
              setForm((prev) => ({
                ...prev,
                articleType: 'lookbook',
                bestFor:
                  !prev.bestFor || prev.bestFor === 'Best Overall'
                    ? 'Recreate Look'
                    : prev.bestFor,
                lookProducts:
                  Array.isArray(prev.lookProducts) && prev.lookProducts.length > 0
                    ? prev.lookProducts
                    : [
                        {
                          id: `look-${Date.now()}`,
                          productId: '',
                          title: '',
                          brand: '',
                          role: '',
                          image: '',
                          description: '',
                          whyBest: '',
                          store: 'Nykaa',
                          buyUrl: '',
                        },
                      ],
              }))
            }
            className={`text-left p-3.5 rounded-2xl border transition-all ${
              form.articleType === 'lookbook'
                ? 'border-wine bg-blush/50 ring-2 ring-wine/15'
                : 'border-hairline bg-canvas hover:border-wine/40'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-wine">
                Recreate This Look (Multi-Product)
              </p>
              <span className="px-2 py-0.5 rounded-full bg-wine text-white text-[9px] font-bold uppercase tracking-wider">
                Lookbook
              </span>
            </div>
            <p className="text-[11px] text-muted mt-0.5">
              One big look image on top, followed directly below by each used product, 1–2 line description, and why it&apos;s best.
            </p>
          </button>
        </div>
      </div>

      {/* Top Grid: Image + Core Product Metadata */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Left: Image Upload + URL */}
        <div className="md:col-span-4 space-y-3">
          <label className="block text-xs font-semibold text-charcoal">
            {form.articleType === 'lookbook'
              ? 'Actual Recreate Look Photo (Shown Big First)'
              : 'Product Image'}
          </label>
          <div
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                handleImageUpload(e.dataTransfer.files[0]);
              }
            }}
            className={`border border-dashed hover:border-wine rounded-2xl p-4 bg-canvas text-center cursor-pointer transition-colors ${
              isDragging ? 'border-wine' : 'border-charcoal/25'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  handleImageUpload(e.target.files[0]);
                }
              }}
            />
            {form.imageData ? (
              <div className="relative rounded-xl overflow-hidden aspect-[4/5] max-h-56 mx-auto bg-surface">
                <img
                  src={form.imageData}
                  alt="Preview"
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setForm((prev) => ({ ...prev, imageData: '', imageUrlInput: '' }));
                  }}
                  aria-label="Remove preview image"
                  className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-charcoal/80 hover:bg-wine text-white text-[10px] font-medium transition-colors"
                >
                  Remove
                </button>
              </div>
            ) : (
              <div className="py-6 space-y-1.5">
                <svg
                  className="w-6 h-6 text-wine mx-auto"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="17 8 12 3 7 8" />
                  <line x1="12" y1="3" x2="12" y2="15" />
                </svg>
                <p className="text-xs font-medium text-charcoal">
                  {uploadingImage ? 'Uploading photo...' : 'Click or drop photo'}
                </p>
                <p className="text-[11px] text-muted">Auto-compressed via Canvas</p>
              </div>
            )}
          </div>

          <input
            type="url"
            value={form.imageUrlInput}
            onChange={(e) => {
              const val = e.target.value;
              setForm((prev) => ({
                ...prev,
                imageUrlInput: val,
                imageData: val.trim(),
              }));
            }}
            placeholder="Or paste image URL (https://...)"
            className="w-full px-3 py-2 text-xs bg-canvas border border-hairline rounded-xl focus:outline-none focus:border-wine/50"
          />
        </div>

        {/* Right: Core Details + Dynamic Tags + Store URLs */}
        <div className="md:col-span-8 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="adminTitle"
                className="block text-xs font-medium text-charcoal mb-1"
              >
                {form.articleType === 'lookbook' ? 'Look Title *' : 'Product Name *'}
              </label>
              <input
                id="adminTitle"
                type="text"
                required
                value={form.title}
                onChange={(e) => updateField('title', e.target.value)}
                placeholder={
                  form.articleType === 'lookbook'
                    ? 'e.g., Burgundy Bloom Nail Art Essentials'
                    : 'e.g., Lotus Herbals Radiant Gold Kit'
                }
                className="w-full px-3 py-2 text-xs sm:text-sm bg-canvas border border-hairline rounded-xl focus:outline-none focus:border-wine/50"
              />
            </div>

            <div>
              <label
                htmlFor="adminBrand"
                className="block text-xs font-medium text-charcoal mb-1"
              >
                Brand *
              </label>
              <input
                id="adminBrand"
                type="text"
                required
                value={form.brand}
                onChange={(e) => updateField('brand', e.target.value)}
                placeholder="e.g., Lotus Herbals"
                className="w-full px-3 py-2 text-xs sm:text-sm bg-canvas border border-hairline rounded-xl focus:outline-none focus:border-wine/50"
              />
            </div>

            <div>
              <label
                htmlFor="adminCategory"
                className="block text-xs font-medium text-charcoal mb-1"
              >
                Category *
              </label>
              <select
                id="adminCategory"
                value={form.category}
                onChange={(e) => handleCategoryChange(e.target.value)}
                className="w-full px-3 py-2 text-xs sm:text-sm bg-canvas border border-hairline rounded-xl focus:outline-none focus:border-wine/50"
              >
                {ADMIN_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label
                  htmlFor="adminPrice"
                  className="block text-xs font-medium text-charcoal mb-1"
                >
                  Price (₹)
                </label>
                <input
                  id="adminPrice"
                  type="number"
                  min="0"
                  value={form.price}
                  onChange={(e) => updateField('price', e.target.value)}
                  placeholder="Optional"
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-canvas border border-hairline rounded-xl focus:outline-none focus:border-wine/50"
                />
              </div>

              <div>
                <label
                  htmlFor="adminBestFor"
                  className="block text-xs font-medium text-charcoal mb-1"
                >
                  Best-For Badge *
                </label>
                <input
                  id="adminBestFor"
                  type="text"
                  required
                  value={form.bestFor}
                  onChange={(e) => updateField('bestFor', e.target.value)}
                  placeholder="Best Overall"
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-canvas border border-hairline rounded-xl focus:outline-none focus:border-wine/50"
                />
              </div>
            </div>
          </div>

          {/* Dynamic Category Sub-Filter Checkboxes */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-charcoal">
                Category Sub-Filter Tags
              </p>
              <span className="text-[11px] text-muted">
                Synced for {form.category}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {availableTags.map((tag) => {
                const checked = form.tags.includes(tag);
                return (
                  <label
                    key={tag}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-canvas border border-hairline text-xs cursor-pointer hover:border-wine/40 transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => handleTagToggle(tag)}
                      className="accent-wine"
                    />
                    <span>{tag}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Primary & Secondary Affiliate Store Links */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-charcoal">
                {form.articleType === 'lookbook'
                  ? 'Full Set / Bundle URL (Optional)'
                  : 'Primary Store & URL *'}
              </label>
              <div className="flex gap-2">
                <select
                  value={form.primaryStore}
                  onChange={(e) => updateField('primaryStore', e.target.value)}
                  className="w-28 shrink-0 px-2.5 py-2 text-xs bg-canvas border border-hairline rounded-xl focus:outline-none focus:border-wine/50"
                >
                  {STORE_OPTIONS.map((store) => (
                    <option key={store} value={store}>
                      {store}
                    </option>
                  ))}
                </select>
                <input
                  type="url"
                  required={form.articleType !== 'lookbook'}
                  value={form.primaryUrl}
                  onChange={(e) => updateField('primaryUrl', e.target.value)}
                  placeholder={
                    form.articleType === 'lookbook'
                      ? 'https://... (optional)'
                      : 'https://...'
                  }
                  className="flex-1 min-w-0 px-3 py-2 text-xs bg-canvas border border-hairline rounded-xl focus:outline-none focus:border-wine/50"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-charcoal">
                Secondary Store &amp; URL
              </label>
              <div className="flex gap-2">
                <select
                  value={form.secondaryStore}
                  onChange={(e) => updateField('secondaryStore', e.target.value)}
                  className="w-28 shrink-0 px-2.5 py-2 text-xs bg-canvas border border-hairline rounded-xl focus:outline-none focus:border-wine/50"
                >
                  {STORE_OPTIONS.map((store) => (
                    <option key={store} value={store}>
                      {store}
                    </option>
                  ))}
                </select>
                <input
                  type="url"
                  value={form.secondaryUrl}
                  onChange={(e) => updateField('secondaryUrl', e.target.value)}
                  placeholder="https://... (optional)"
                  className="flex-1 min-w-0 px-3 py-2 text-xs bg-canvas border border-hairline rounded-xl focus:outline-none focus:border-wine/50"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Multi-Image Gallery & Bridal / Styled Look Pin Builder */}
      <AdminLookGalleryBuilder
        gallery={form.gallery}
        onChange={(nextGallery) => updateField('gallery', nextGallery)}
      />

      {/* Editorial Article Builder */}
      <div className="pt-5 border-t border-hairline space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-charcoal">
              Editorial Article Builder
            </h2>
            <p className="text-[11px] text-muted">
              Write a human, trustworthy review so readers feel confident buying.
            </p>
          </div>
          <span className="text-[11px] font-medium text-gold">
            2 min read format
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
          <div className="sm:col-span-9">
            <label
              htmlFor="adminHeadline"
              className="block text-xs font-medium text-charcoal mb-1"
            >
              Article Headline *
            </label>
            <input
              id="adminHeadline"
              type="text"
              required
              value={form.articleHeadline}
              onChange={(e) => updateField('articleHeadline', e.target.value)}
              placeholder="e.g., Why Lotus Herbals Radiant Gold Is Still the Safest Pre-Wedding Facial Kit for Dry Skin"
              className="w-full px-3 py-2 text-xs sm:text-sm bg-canvas border border-hairline rounded-xl focus:outline-none focus:border-wine/50"
            />
          </div>
          <div className="sm:col-span-3">
            <label
              htmlFor="adminReadTime"
              className="block text-xs font-medium text-charcoal mb-1"
            >
              Read Time
            </label>
            <input
              id="adminReadTime"
              type="text"
              value={form.readTime}
              onChange={(e) => updateField('readTime', e.target.value)}
              placeholder="2 min read"
              className="w-full px-3 py-2 text-xs sm:text-sm bg-canvas border border-hairline rounded-xl focus:outline-none focus:border-wine/50"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="adminIntroStory"
            className="block text-xs font-medium text-charcoal mb-1"
          >
            {form.articleType === 'lookbook'
              ? 'About This Look (Short 2–3 Line Intro) *'
              : 'The Real Take (Intro Story) *'}
          </label>
          <textarea
            id="adminIntroStory"
            rows={form.articleType === 'lookbook' ? 2 : 3}
            required
            value={form.introStory}
            onChange={(e) => updateField('introStory', e.target.value)}
            placeholder={
              form.articleType === 'lookbook'
                ? 'Briefly describe this recreated look, skin/nail vibe, and occasion in 2–3 lines...'
                : 'Write a genuine, conversational paragraph about the real problem Indian shoppers face and why this product earned a spot on RoopSetu...'
            }
            className="w-full px-3 py-2 text-xs sm:text-sm bg-canvas border border-hairline rounded-xl focus:outline-none focus:border-wine/50 leading-relaxed"
          />
        </div>

        {form.articleType === 'lookbook' ? (
          <AdminLookProductsBuilder
            lookProducts={form.lookProducts}
            onChange={(nextLookProducts) => updateField('lookProducts', nextLookProducts)}
          />
        ) : (
          <>
            {/* Why It's Better (3 editable points) */}
            <div className="space-y-2.5">
              <label className="block text-xs font-medium text-charcoal">
                Why This One Is Actually Better (3 Highlight Points) *
              </label>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {[1, 2, 3].map((num) => {
                  const titleKey = `whyTitle${num}`;
                  const detailKey = `whyDetail${num}`;
                  const placeholders = [
                    'Point 1 Lead-In (e.g., Gentle Formula)',
                    'Point 2 Lead-In (e.g., Humidity-Proof)',
                    'Point 3 Lead-In (e.g., Value Per Use)',
                  ];
                  return (
                    <div
                      key={num}
                      className="p-3 rounded-xl bg-canvas border border-hairline space-y-2"
                    >
                      <input
                        type="text"
                        required
                        value={form[titleKey]}
                        onChange={(e) => updateField(titleKey, e.target.value)}
                        placeholder={placeholders[num - 1]}
                        className="w-full px-2.5 py-1.5 text-xs font-semibold bg-surface border border-hairline rounded-lg focus:outline-none focus:border-wine/50"
                      />
                      <textarea
                        rows={2}
                        required
                        value={form[detailKey]}
                        onChange={(e) => updateField(detailKey, e.target.value)}
                        placeholder="Explain the real-world difference..."
                        className="w-full px-2.5 py-1.5 text-xs bg-surface border border-hairline rounded-lg focus:outline-none focus:border-wine/50"
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label
                  htmlFor="adminBuyIf"
                  className="block text-xs font-medium text-emerald-800 mb-1"
                >
                  Worth Buying If… (one point per line) *
                </label>
                <textarea
                  id="adminBuyIf"
                  rows={3}
                  required
                  value={form.buyIf}
                  onChange={(e) => updateField('buyIf', e.target.value)}
                  placeholder={'Point 1\nPoint 2\nPoint 3'}
                  className="w-full px-3 py-2 text-xs bg-canvas border border-hairline rounded-xl focus:outline-none focus:border-wine/50 leading-relaxed"
                />
              </div>
              <div>
                <label
                  htmlFor="adminSkipIf"
                  className="block text-xs font-medium text-amber-800 mb-1"
                >
                  Skip It If… (one honest limitation per line) *
                </label>
                <textarea
                  id="adminSkipIf"
                  rows={3}
                  required
                  value={form.skipIf}
                  onChange={(e) => updateField('skipIf', e.target.value)}
                  placeholder={'Honest limitation 1\nHonest limitation 2'}
                  className="w-full px-3 py-2 text-xs bg-canvas border border-hairline rounded-xl focus:outline-none focus:border-wine/50 leading-relaxed"
                />
              </div>
            </div>
          </>
        )}

        <div>
          <label
            htmlFor="adminHowToUse"
            className="block text-xs font-medium text-charcoal mb-1"
          >
            {form.articleType === 'lookbook'
              ? 'Quick Steps to Recreate This Look (Optional — one step per line)'
              : 'How to Get the Best Results (Beautician / Stylist Advice) *'}
          </label>
          <textarea
            id="adminHowToUse"
            rows={form.articleType === 'lookbook' ? 3 : 2}
            required={form.articleType !== 'lookbook'}
            value={form.howToUse}
            onChange={(e) => updateField('howToUse', e.target.value)}
            placeholder={
              form.articleType === 'lookbook'
                ? '1. Prep & buff nails cleanly\n2. Apply 1 thin base coat\n3. Layer 2 coats of burgundy shade & seal with glossy top coat'
                : 'Practical step-by-step advice on how to prep, apply, pair, or care for this product...'
            }
            className="w-full px-3 py-2 text-xs sm:text-sm bg-canvas border border-hairline rounded-xl focus:outline-none focus:border-wine/50 leading-relaxed"
          />
        </div>
      </div>

      <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-hairline">
        <button
          type="button"
          onClick={onClearForm}
          className="px-4 py-2 rounded-full border border-hairline text-xs font-medium text-muted hover:text-charcoal transition-colors"
        >
          Clear Form
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="px-5 py-2 rounded-full bg-wine hover:bg-wineHover disabled:opacity-60 text-white text-xs font-semibold transition-colors"
        >
          {submitting
            ? 'Saving...'
            : editingProductId
            ? 'Save & Update Live'
            : 'Publish Review Live'}
        </button>
      </div>
    </form>
  );
}
