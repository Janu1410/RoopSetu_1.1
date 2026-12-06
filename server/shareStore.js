import crypto from 'node:crypto';

const ALLOWED_TYPES = new Set(['review', 'compare', 'saved']);

function parseJsonField(val, fallback) {
  if (val == null) return fallback;
  if (typeof val !== 'string') return val;
  try {
    return JSON.parse(val);
  } catch {
    return fallback;
  }
}

function rowToShare(row) {
  return {
    code: row.code,
    type: row.type,
    productIds: parseJsonField(row.product_ids_json, []),
    title: row.title || '',
    clicks: Number(row.clicks) || 0,
    createdAt: row.created_at,
    lastVisitedAt: row.last_visited_at || null,
  };
}

export function createShareStore(db) {
  async function createShare({ type, productIds, title }, validProductIds) {
    if (!ALLOWED_TYPES.has(type)) {
      return { error: 'Share type must be review, compare, or saved' };
    }
    const rawIds = Array.isArray(productIds) ? productIds : [];
    const uniqueIds = Array.from(
      new Set(
        rawIds
          .map((id) => String(id || '').trim())
          .filter((id) => id && (!validProductIds || validProductIds.has(id)))
      )
    ).slice(0, type === 'compare' ? 3 : 20);

    if (uniqueIds.length === 0) {
      return { error: 'At least one valid product is required to share' };
    }
    if (type === 'review' && uniqueIds.length !== 1) {
      uniqueIds.length = 1;
    }

    const idsJson = JSON.stringify(uniqueIds);
    const existingRows = await db.query('SELECT * FROM shares WHERE type = $1', [type]);
    for (const row of existingRows) {
      const existingIds = parseJsonField(row.product_ids_json, []);
      if (JSON.stringify(existingIds) === idsJson) {
        return { share: rowToShare(row) };
      }
    }

    let code = '';
    for (let i = 0; i < 6; i += 1) {
      const candidate = crypto.randomBytes(4).toString('base64url').slice(0, 6);
      const conflict = await db.queryOne('SELECT code FROM shares WHERE code = $1', [
        candidate,
      ]);
      if (!conflict) {
        code = candidate;
        break;
      }
    }
    if (!code) code = crypto.randomBytes(5).toString('hex');

    const safeTitle = String(title || '').trim().slice(0, 140);
    const nowIso = new Date().toISOString();
    await db.execute(
      `INSERT INTO shares (code, type, product_ids_json, title, clicks, created_at)
       VALUES ($1, $2, $3, $4, 0, $5)`,
      [code, type, idsJson, safeTitle, nowIso]
    );

    return {
      share: {
        code,
        type,
        productIds: uniqueIds,
        title: safeTitle,
        clicks: 0,
        createdAt: nowIso,
        lastVisitedAt: null,
      },
    };
  }

  async function getShare(code, { incrementClick = false } = {}) {
    const cleanCode = String(code || '').replace(/[^a-zA-Z0-9_-]/g, '');
    if (!cleanCode) return null;

    if (incrementClick) {
      const nowIso = new Date().toISOString();
      await db.execute(
        'UPDATE shares SET clicks = clicks + 1, last_visited_at = $1 WHERE code = $2',
        [nowIso, cleanCode]
      );
    }

    const row = await db.queryOne('SELECT * FROM shares WHERE code = $1', [cleanCode]);
    return row ? rowToShare(row) : null;
  }

  async function getSummary() {
    const agg = await db.queryOne(
      'SELECT COUNT(*) AS total_links, COALESCE(SUM(clicks), 0) AS total_visits FROM shares'
    );
    const topRows = await db.query(
      'SELECT * FROM shares ORDER BY clicks DESC, created_at DESC LIMIT 5'
    );
    return {
      totalLinks: Number(agg?.total_links) || 0,
      totalVisits: Number(agg?.total_visits) || 0,
      topShares: topRows.map(rowToShare),
    };
  }

  return {
    createShare,
    getShare,
    getSummary,
  };
}
