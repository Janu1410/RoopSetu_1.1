import crypto from 'node:crypto';

function parseJsonField(val, fallback) {
  if (val == null) return fallback;
  if (typeof val !== 'string') return val;
  try {
    return JSON.parse(val);
  } catch {
    return fallback;
  }
}

function normalizeHotspot(spot, idx) {
  if (!spot || typeof spot !== 'object') return null;
  const x = Math.min(98, Math.max(2, Number(spot.x) || 50));
  const y = Math.min(98, Math.max(2, Number(spot.y) || 50));
  const label = String(spot.label || '').trim().slice(0, 120);
  const productId = String(spot.productId || '').replace(/[^a-zA-Z0-9_-]/g, '');
  const buyUrl = String(spot.buyUrl || '').trim();
  if (!label && !productId) return null;
  if (buyUrl && !isSafeHttpOrUploadUrl(buyUrl, { allowEmpty: true })) {
    return { invalidUrl: true };
  }
  return {
    id: String(spot.id || `pin-${idx + 1}`).replace(/[^a-zA-Z0-9_-]/g, ''),
    x: Math.round(x * 10) / 10,
    y: Math.round(y * 10) / 10,
    productId,
    label,
    brand: String(spot.brand || '').trim().slice(0, 80),
    price: Number.isFinite(Number(spot.price)) && Number(spot.price) > 0
      ? Math.round(Number(spot.price))
      : 0,
    image: isSafeHttpOrUploadUrl(spot.image, { allowEmpty: true })
      ? String(spot.image || '').trim()
      : '',
    description: String(spot.description || '').trim().slice(0, 280),
    whyBest: String(spot.whyBest || '').trim().slice(0, 180),
    store: String(spot.store || '').trim().slice(0, 40),
    buyUrl,
  };
}

function normalizeLookProduct(item, idx) {
  if (!item || typeof item !== 'object') return null;
  const title = String(item.title || '').trim().slice(0, 140);
  const productId = String(item.productId || '').replace(/[^a-zA-Z0-9_-]/g, '');
  const buyUrl = String(item.buyUrl || '').trim();
  const image = String(item.image || '').trim();
  if (!title && !productId) return null;
  if (buyUrl && !isSafeHttpOrUploadUrl(buyUrl, { allowEmpty: true })) {
    return { invalidUrl: true };
  }
  if (image && !isSafeHttpOrUploadUrl(image, { allowEmpty: true })) {
    return { invalidUrl: true };
  }
  return {
    id: String(item.id || `look-${idx + 1}`).replace(/[^a-zA-Z0-9_-]/g, ''),
    productId,
    title,
    brand: String(item.brand || '').trim().slice(0, 80),
    role: String(item.role || '').trim().slice(0, 60),
    image,
    description: String(item.description || '').trim().slice(0, 320),
    whyBest: String(item.whyBest || '').trim().slice(0, 220),
    store: String(item.store || 'Store').trim().slice(0, 40),
    buyUrl,
  };
}

function normalizeGalleryItem(item, idx) {
  if (!item || typeof item !== 'object') return null;
  const url = String(item.url || '').trim();
  if (!url) return null;
  if (!isSafeHttpOrUploadUrl(url, { allowEmpty: false })) {
    return { invalidUrl: true };
  }
  const rawSpots = Array.isArray(item.hotspots) ? item.hotspots : [];
  const hotspots = [];
  for (let i = 0; i < rawSpots.length; i += 1) {
    const spot = normalizeHotspot(rawSpots[i], i);
    if (spot?.invalidUrl) return { invalidUrl: true };
    if (spot) hotspots.push(spot);
  }
  return {
    id: String(item.id || `gal-${idx + 1}`).replace(/[^a-zA-Z0-9_-]/g, ''),
    url,
    caption: String(item.caption || '').trim().slice(0, 80),
    isLook: Boolean(item.isLook || hotspots.length > 0),
    hotspots,
  };
}

function rowToProduct(row) {
  return {
    id: row.id,
    category: row.category,
    title: row.title,
    brand: row.brand,
    price: Number(row.price) || 0,
    bestFor: row.best_for,
    image: row.image,
    gallery: parseJsonField(row.gallery_json, []),
    articleType: row.article_type === 'lookbook' ? 'lookbook' : 'review',
    lookProducts: parseJsonField(row.look_products_json, []),
    tags: parseJsonField(row.tags_json, []),
    articleHeadline: row.article_headline,
    readTime: row.read_time,
    quickVerdict: row.quick_verdict || '',
    introStory: row.intro_story,
    whyBetter: parseJsonField(row.why_better_json, []),
    buyIf: parseJsonField(row.buy_if_json, []),
    skipIf: parseJsonField(row.skip_if_json, []),
    howToUse: row.how_to_use,
    primaryStore: row.primary_store,
    primaryUrl: row.primary_url,
    secondaryStore: row.secondary_store || '',
    secondaryUrl: row.secondary_url || '',
    updatedAt: row.updated_at || '',
  };
}

export function isSafeHttpOrUploadUrl(val, { allowEmpty = false } = {}) {
  const str = String(val || '').trim();
  if (!str) return allowEmpty;
  if ((str.startsWith('/media/') || str.startsWith('/uploads/')) && !str.includes('..')) {
    return true;
  }
  if (str.startsWith('data:image/svg+xml')) return true;
  if (
    str.startsWith('data:image/jpeg;base64,') ||
    str.startsWith('data:image/png;base64,') ||
    str.startsWith('data:image/webp;base64,')
  ) {
    return str.length <= 2 * 1024 * 1024;
  }
  try {
    const parsed = new URL(str);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function validateProductPayload(raw) {
  if (!raw || typeof raw !== 'object') {
    return { error: 'Product payload must be an object' };
  }
  const title = String(raw.title || '').trim();
  const brand = String(raw.brand || '').trim();
  const category = String(raw.category || '').trim();
  const price =
    raw.price === '' || raw.price == null ? 0 : Number(raw.price);
  const articleType = raw.articleType === 'lookbook' ? 'lookbook' : 'review';
  const articleHeadline = String(raw.articleHeadline || '').trim();
  const introStory = String(raw.introStory || '').trim();
  const howToUse = String(raw.howToUse || '').trim();

  if (!title || !brand || !category) {
    return { error: 'Title, brand, and category are required' };
  }
  if (!Number.isFinite(price) || price < 0) {
    return { error: 'Price must be 0 or a positive number' };
  }
  if (!articleHeadline || !introStory) {
    return { error: 'Article headline and intro story are required' };
  }
  if (articleType === 'review' && !howToUse) {
    return { error: 'Article headline, intro story, and usage tip are required' };
  }
  if (
    !isSafeHttpOrUploadUrl(raw.primaryUrl, {
      allowEmpty: articleType === 'lookbook',
    })
  ) {
    return { error: 'Primary store URL must be a valid http(s) URL' };
  }
  if (!isSafeHttpOrUploadUrl(raw.secondaryUrl, { allowEmpty: true })) {
    return { error: 'Secondary store URL must be a valid http(s) URL' };
  }
  if (raw.image && !isSafeHttpOrUploadUrl(raw.image, { allowEmpty: true })) {
    return { error: 'Product image URL must be http(s) or a valid upload path' };
  }

  const gallery = [];
  if (Array.isArray(raw.gallery)) {
    for (let i = 0; i < raw.gallery.length && i < 12; i += 1) {
      const normalized = normalizeGalleryItem(raw.gallery[i], i);
      if (normalized?.invalidUrl) {
        return { error: 'Gallery image and tagged product URLs must be valid http(s) or upload paths' };
      }
      if (normalized) gallery.push(normalized);
    }
  }

  const lookProducts = [];
  if (Array.isArray(raw.lookProducts)) {
    for (let i = 0; i < raw.lookProducts.length && i < 16; i += 1) {
      const normalized = normalizeLookProduct(raw.lookProducts[i], i);
      if (normalized?.invalidUrl) {
        return { error: 'Used product images and store URLs must be valid http(s) or upload paths' };
      }
      if (normalized) lookProducts.push(normalized);
    }
  }

  if (
    articleType === 'lookbook' &&
    lookProducts.length === 0 &&
    !String(raw.primaryUrl || '').trim()
  ) {
    return {
      error: 'Add at least one used product (or a store URL) for a Recreate This Look article',
    };
  }

  const sanitized = {
    id: String(raw.id || `prod-${Date.now()}`).replace(/[^a-zA-Z0-9_-]/g, ''),
    category,
    title,
    brand,
    price: Math.round(price),
    bestFor: String(raw.bestFor || 'Editor Pick').trim(),
    image: String(raw.image || '').trim(),
    gallery,
    articleType,
    lookProducts,
    tags: Array.isArray(raw.tags)
      ? raw.tags.map((t) => String(t).trim()).filter(Boolean)
      : [],
    articleHeadline,
    readTime: String(raw.readTime || '2 min read').trim(),
    quickVerdict: String(raw.quickVerdict || '').trim(),
    introStory,
    whyBetter: Array.isArray(raw.whyBetter)
      ? raw.whyBetter
          .map((item) => ({
            title: String(item?.title || '').trim(),
            detail: String(item?.detail || '').trim(),
          }))
          .filter((item) => item.title || item.detail)
      : [],
    buyIf: Array.isArray(raw.buyIf)
      ? raw.buyIf.map((s) => String(s).trim()).filter(Boolean)
      : [],
    skipIf: Array.isArray(raw.skipIf)
      ? raw.skipIf.map((s) => String(s).trim()).filter(Boolean)
      : [],
    howToUse,
    primaryStore: String(raw.primaryStore || 'Amazon').trim(),
    primaryUrl: String(raw.primaryUrl || '').trim(),
    secondaryStore: String(raw.secondaryStore || 'Nykaa').trim(),
    secondaryUrl: String(raw.secondaryUrl || '').trim(),
    updatedAt: raw.updatedAt || new Date().toISOString().slice(0, 10),
  };

  return { product: sanitized };
}

export function createCatalogStore(db) {
  async function readCatalog() {
    const rows = await db.query(
      'SELECT * FROM products ORDER BY sort_order ASC, created_at DESC'
    );
    return rows.map(rowToProduct);
  }

  async function findProductById(id) {
    const row = await db.queryOne('SELECT * FROM products WHERE id = $1', [id]);
    return row ? rowToProduct(row) : null;
  }

  async function upsertProduct(product) {
    const existing = await db.queryOne('SELECT sort_order FROM products WHERE id = $1', [
      product.id,
    ]);
    let sortOrder = existing ? Number(existing.sort_order) : 0;
    if (!existing) {
      const minRow = await db.queryOne(
        'SELECT COALESCE(MIN(sort_order), 1) AS min_sort FROM products'
      );
      sortOrder = (Number(minRow?.min_sort) || 1) - 1;
    }

    const nowIso = new Date().toISOString();
    await db.execute(
      `INSERT INTO products (
        id, category, title, brand, price, best_for, image, gallery_json,
        article_type, look_products_json, tags_json,
        article_headline, read_time, quick_verdict, intro_story,
        why_better_json, buy_if_json, skip_if_json, how_to_use,
        primary_store, primary_url, secondary_store, secondary_url,
        updated_at, sort_order, created_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8,
        $9, $10, $11,
        $12, $13, $14, $15,
        $16, $17, $18, $19,
        $20, $21, $22, $23,
        $24, $25, $26
      )
      ON CONFLICT (id) DO UPDATE SET
        category = EXCLUDED.category,
        title = EXCLUDED.title,
        brand = EXCLUDED.brand,
        price = EXCLUDED.price,
        best_for = EXCLUDED.best_for,
        image = EXCLUDED.image,
        gallery_json = EXCLUDED.gallery_json,
        article_type = EXCLUDED.article_type,
        look_products_json = EXCLUDED.look_products_json,
        tags_json = EXCLUDED.tags_json,
        article_headline = EXCLUDED.article_headline,
        read_time = EXCLUDED.read_time,
        quick_verdict = EXCLUDED.quick_verdict,
        intro_story = EXCLUDED.intro_story,
        why_better_json = EXCLUDED.why_better_json,
        buy_if_json = EXCLUDED.buy_if_json,
        skip_if_json = EXCLUDED.skip_if_json,
        how_to_use = EXCLUDED.how_to_use,
        primary_store = EXCLUDED.primary_store,
        primary_url = EXCLUDED.primary_url,
        secondary_store = EXCLUDED.secondary_store,
        secondary_url = EXCLUDED.secondary_url,
        updated_at = EXCLUDED.updated_at`,
      [
        product.id,
        product.category,
        product.title,
        product.brand,
        product.price,
        product.bestFor,
        product.image,
        JSON.stringify(product.gallery || []),
        product.articleType || 'review',
        JSON.stringify(product.lookProducts || []),
        JSON.stringify(product.tags),
        product.articleHeadline,
        product.readTime,
        product.quickVerdict,
        product.introStory,
        JSON.stringify(product.whyBetter),
        JSON.stringify(product.buyIf),
        JSON.stringify(product.skipIf),
        product.howToUse,
        product.primaryStore,
        product.primaryUrl,
        product.secondaryStore,
        product.secondaryUrl,
        product.updatedAt,
        sortOrder,
        nowIso,
      ]
    );
    return product;
  }

  async function replaceCatalog(products) {
    const nowIso = new Date().toISOString();
    await db.transaction(async (tx) => {
      await tx.execute('DELETE FROM products');
      for (let idx = 0; idx < products.length; idx += 1) {
        const p = products[idx];
        await tx.execute(
          `INSERT INTO products (
            id, category, title, brand, price, best_for, image, gallery_json,
            article_type, look_products_json, tags_json,
            article_headline, read_time, quick_verdict, intro_story,
            why_better_json, buy_if_json, skip_if_json, how_to_use,
            primary_store, primary_url, secondary_store, secondary_url,
            updated_at, sort_order, created_at
          ) VALUES (
            $1, $2, $3, $4, $5, $6, $7, $8,
            $9, $10, $11,
            $12, $13, $14, $15,
            $16, $17, $18, $19,
            $20, $21, $22, $23,
            $24, $25, $26
          )`,
          [
            p.id,
            p.category,
            p.title,
            p.brand,
            p.price,
            p.bestFor,
            p.image,
            JSON.stringify(p.gallery || []),
            p.articleType || 'review',
            JSON.stringify(p.lookProducts || []),
            JSON.stringify(p.tags),
            p.articleHeadline,
            p.readTime,
            p.quickVerdict,
            p.introStory,
            JSON.stringify(p.whyBetter),
            JSON.stringify(p.buyIf),
            JSON.stringify(p.skipIf),
            p.howToUse,
            p.primaryStore,
            p.primaryUrl,
            p.secondaryStore,
            p.secondaryUrl,
            p.updatedAt,
            idx,
            nowIso,
          ]
        );
      }
    });
  }

  async function deleteProduct(id) {
    await db.execute('DELETE FROM products WHERE id = $1', [id]);
  }

  async function clearCatalog() {
    await db.execute('DELETE FROM products');
  }

  async function recordClick({ productId, title, store }) {
    const pid = String(productId || 'unknown').slice(0, 80);
    const storeName = String(store || 'Store').slice(0, 40);
    const safeTitle = String(title || pid).slice(0, 120);
    await db.execute(
      'INSERT INTO affiliate_clicks (product_id, title, store, clicked_at) VALUES ($1, $2, $3, $4)',
      [pid, safeTitle, storeName, new Date().toISOString()]
    );
  }

  async function readAnalytics() {
    const totalRow = await db.queryOne('SELECT COUNT(*) AS total FROM affiliate_clicks');
    const productRows = await db.query(
      'SELECT product_id, MAX(title) AS title, COUNT(*) AS clicks FROM affiliate_clicks GROUP BY product_id'
    );
    const storeRows = await db.query(
      'SELECT store, COUNT(*) AS clicks FROM affiliate_clicks GROUP BY store'
    );

    const byProduct = {};
    for (const r of productRows) {
      byProduct[r.product_id] = {
        id: r.product_id,
        title: r.title,
        clicks: Number(r.clicks) || 0,
      };
    }

    const byStore = {};
    for (const r of storeRows) {
      byStore[r.store] = Number(r.clicks) || 0;
    }

    return {
      totalClicks: Number(totalRow?.total) || 0,
      byProduct,
      byStore,
    };
  }

  async function saveUploadedImage(base64DataUrl) {
    const match = String(base64DataUrl || '').match(
      /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/
    );
    if (!match) {
      return { error: 'Only JPEG, PNG, or WebP images are supported' };
    }
    const rawExt = match[1] === 'jpeg' ? 'jpg' : match[1];
    const mimeType = rawExt === 'jpg' ? 'image/jpeg' : `image/${rawExt}`;
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length > 3 * 1024 * 1024) {
      return { error: 'Image must be smaller than 3MB' };
    }
    const id = `img-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${rawExt}`;
    await db.execute(
      'INSERT INTO media (id, mime_type, data, created_at) VALUES ($1, $2, $3, $4)',
      [id, mimeType, buffer, new Date().toISOString()]
    );
    return { url: `/media/${id}` };
  }

  async function getMedia(id) {
    const cleanId = String(id || '').replace(/[^a-zA-Z0-9_.-]/g, '');
    if (!cleanId) return null;
    const row = await db.queryOne('SELECT mime_type, data FROM media WHERE id = $1', [cleanId]);
    if (!row) return null;
    return {
      mimeType: row.mime_type,
      data: Buffer.isBuffer(row.data) ? row.data : Buffer.from(row.data),
    };
  }

  return {
    readCatalog,
    findProductById,
    upsertProduct,
    replaceCatalog,
    deleteProduct,
    clearCatalog,
    recordClick,
    readAnalytics,
    saveUploadedImage,
    getMedia,
  };
}
