import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { createDatabase } from './db.js';
import {
  createCatalogStore,
  validateProductPayload,
} from './catalogStore.js';
import { createAuthService } from './authStore.js';
import { createShareStore } from './shareStore.js';
import { createAnalyticsStore } from './analyticsStore.js';

const ROOT_DIR = path.resolve(import.meta.dirname, '..');
const PUBLIC_DIST_DIR = path.join(ROOT_DIR, 'dist');
const ADMIN_DIST_DIR = path.join(ROOT_DIR, 'admin', 'dist');

try {
  if (typeof process.loadEnvFile === 'function') {
    process.loadEnvFile(path.join(ROOT_DIR, '.env'));
  }
} catch {
  // .env is optional
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
};

function escapeAttr(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  res.end(JSON.stringify(payload));
}

function readJsonBody(req, maxBytes = 4 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > maxBytes) {
        req.destroy();
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function serveStaticFile(res, filePath, extraHeaders = {}) {
  try {
    const stat = fs.statSync(filePath);
    if (!stat.isFile()) return false;
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    res.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': stat.size,
      ...extraHeaders,
    });
    fs.createReadStream(filePath).pipe(res);
    return true;
  } catch {
    return false;
  }
}

function buildCookieHeader(token, maxAgeSec = 7 * 24 * 60 * 60) {
  if (!token) {
    return 'roopsetu_admin_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0';
  }
  return `roopsetu_admin_session=${encodeURIComponent(token)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAgeSec}`;
}

function injectMetaTags(html, { title, description, image, url, jsonLd }) {
  // Strip generic default description & Open Graph tags so crawlers only see page-specific tags
  const cleanedHtml = html
    .replace(/<meta\s+name="description"[^>]*>\s*/gi, '')
    .replace(/<meta\s+property="og:(?:type|title|description|image|url)"[^>]*>\s*/gi, '')
    .replace(/<meta\s+name="twitter:card"[^>]*>\s*/gi, '')
    .replace(/<link\s+rel="canonical"[^>]*>\s*/gi, '');

  const metaTags = [
    `<meta name="description" content="${escapeAttr(description)}" />`,
    `<link rel="canonical" href="${escapeAttr(url)}" />`,
    `<meta property="og:type" content="article" />`,
    `<meta property="og:title" content="${escapeAttr(title)}" />`,
    `<meta property="og:description" content="${escapeAttr(description)}" />`,
    image ? `<meta property="og:image" content="${escapeAttr(image)}" />` : '',
    `<meta property="og:url" content="${escapeAttr(url)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    jsonLd ? `<script type="application/ld+json">${jsonLd}</script>` : '',
  ]
    .filter(Boolean)
    .join('\n    ');

  return cleanedHtml
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeAttr(title)}</title>`)
    .replace('</head>', `    ${metaTags}\n  </head>`);
}

function buildReviewMeta(product, siteUrl) {
  const img =
    product.image && product.image.startsWith('/')
      ? `${siteUrl}${product.image}`
      : product.image || '';
  const desc = product.quickVerdict || product.articleHeadline || product.title;
  const offers =
    Number(product.price) > 0
      ? {
          '@type': 'Offer',
          priceCurrency: 'INR',
          price: String(product.price),
          availability: 'https://schema.org/InStock',
          url: product.primaryUrl,
        }
      : undefined;
  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.title,
    brand: { '@type': 'Brand', name: product.brand },
    category: product.category,
    description: desc,
    image: img || undefined,
    ...(offers ? { offers } : {}),
  });
  return {
    title: `${product.title} — RoopSetu Review`,
    description: desc,
    image: img,
    url: `${siteUrl}/review/${encodeURIComponent(product.id)}`,
    jsonLd,
  };
}

function buildShareMeta(share, products, siteUrl) {
  const matched = share.productIds
    .map((id) => products.find((p) => p.id === id))
    .filter(Boolean);
  const first = matched[0];
  const img =
    first?.image && first.image.startsWith('/')
      ? `${siteUrl}${first.image}`
      : first?.image || '';
  const url = `${siteUrl}/s/${encodeURIComponent(share.code)}`;

  if (share.type === 'compare' && matched.length > 0) {
    const names = matched.map((p) => p.brand || p.title).join(' vs ');
    return {
      title: `Compare on RoopSetu: ${names}`,
      description: `Side-by-side honest comparison of ${matched.map((p) => p.title).join(', ')}.`,
      image: img,
      url,
    };
  }
  if (share.type === 'saved' && matched.length > 0) {
    return {
      title: share.title || `${matched.length} Curated Picks on RoopSetu`,
      description: `Shortlisted picks: ${matched.map((p) => p.title).slice(0, 3).join(', ')}.`,
      image: img,
      url,
    };
  }
  if (first) {
    const base = buildReviewMeta(first, siteUrl);
    return { ...base, url };
  }
  return {
    title: 'Shared Picks — RoopSetu',
    description: 'Honest Indian beauty, jewellery & style reviews.',
    image: img,
    url,
  };
}

export async function createServers(config = {}) {
  const serverMode = String(
    config.mode ??
      process.env.SERVER_MODE ??
      (process.env.PORT ? 'public' : 'both')
  ).toLowerCase();

  const renderPort = process.env.PORT ? Number(process.env.PORT) : null;
  const publicPort = Number(
    config.publicPort ?? process.env.PUBLIC_PORT ?? renderPort ?? 4000
  );
  const adminPort = Number(
    config.adminPort ??
      process.env.ADMIN_PORT ??
      (serverMode === 'admin' && renderPort ? renderPort : 4001)
  );
  const adminHost =
    config.adminHost ??
    process.env.ADMIN_HOST ??
    (serverMode === 'admin' && renderPort ? '0.0.0.0' : '127.0.0.1');
  const adminEmail = config.adminEmail ?? process.env.ADMIN_EMAIL ?? 'admin@roopsetu.in';
  const adminPassword =
    config.adminPassword ?? process.env.ADMIN_PASSWORD ?? 'roopsetu-admin-change-me';
  const sessionSecret =
    config.sessionSecret ??
    process.env.SESSION_SECRET ??
    crypto.createHash('sha256').update(adminPassword).digest('hex');
  const siteUrl = (
    config.siteUrl ??
    process.env.PUBLIC_SITE_URL ??
    `http://localhost:${publicPort}`
  ).replace(/\/$/, '');
  const adminStorefrontUrl = String(
    config.storefrontUrl ??
      process.env.STOREFRONT_URL ??
      process.env.PUBLIC_SITE_URL ??
      (serverMode === 'both' ? `http://localhost:${publicPort}` : '')
  )
    .trim()
    .replace(/\/$/, '');

  const db = await createDatabase({
    databaseUrl: config.databaseUrl ?? process.env.DATABASE_URL,
    sqlitePath: config.sqlitePath ?? process.env.SQLITE_PATH,
  });

  const catalogStore = createCatalogStore(db);
  const authService = createAuthService(db, {
    defaultEmail: adminEmail,
    defaultPassword: adminPassword,
    sessionSecret,
    maxAttempts: config.maxLoginAttempts ?? 5,
    windowMs: config.loginWindowMs ?? 15 * 60 * 1000,
  });
  await authService.ensureSeedAdmin();

  const shareStore = createShareStore(db);
  const analyticsStore = createAnalyticsStore(db, { hashSecret: sessionSecret });

  // ==================== 1. PUBLIC STOREFRONT SERVER ====================
  const publicServer = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
      const pathname = decodeURIComponent(url.pathname);

      if (req.method === 'GET' && pathname === '/api/health') {
        return sendJson(res, 200, {
          ok: true,
          service: 'roopsetu-storefront',
          db: db.dialect,
        });
      }

      if (req.method === 'GET' && pathname === '/api/catalog') {
        const products = await catalogStore.readCatalog();
        return sendJson(res, 200, { products });
      }

      if (req.method === 'POST' && pathname === '/api/share') {
        try {
          const body = await readJsonBody(req, 32 * 1024);
          const catalog = await catalogStore.readCatalog();
          const validIds = new Set(catalog.map((p) => p.id));
          const result = await shareStore.createShare(
            {
              type: body.type,
              productIds: body.productIds,
              title: body.title,
            },
            validIds
          );
          if (result.error) {
            return sendJson(res, 400, { error: result.error });
          }
          const sharePath = `/s/${result.share.code}`;
          return sendJson(res, 201, {
            ok: true,
            share: result.share,
            path: sharePath,
            url: `${siteUrl}${sharePath}`,
          });
        } catch {
          return sendJson(res, 400, { error: 'Invalid share payload' });
        }
      }

      if (req.method === 'GET' && pathname.startsWith('/api/share/')) {
        const code = pathname.slice('/api/share/'.length).trim();
        const incrementClick = url.searchParams.get('track') === '1';
        const share = await shareStore.getShare(code, { incrementClick });
        if (!share) {
          return sendJson(res, 404, { error: 'Share link not found' });
        }
        const catalog = await catalogStore.readCatalog();
        const products = share.productIds
          .map((id) => catalog.find((p) => p.id === id))
          .filter(Boolean);
        return sendJson(res, 200, { ok: true, share, products });
      }

      if (req.method === 'POST' && pathname === '/api/analytics/click') {
        try {
          const body = await readJsonBody(req, 16 * 1024);
          await catalogStore.recordClick({
            productId: body.productId,
            title: body.title,
            store: body.store,
          });
          await analyticsStore.recordEvent({
            eventType: 'store_click',
            productId: body.productId,
            title: body.title,
            channel: body.store,
            path: body.path || '/',
            referrer: body.referrer || req.headers.referer || '',
            utmSource: body.utmSource || '',
            ip: req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.socket?.remoteAddress || '',
            userAgent: req.headers['user-agent'] || '',
          });
          return sendJson(res, 200, { ok: true });
        } catch {
          return sendJson(res, 400, { error: 'Invalid analytics payload' });
        }
      }

      if (req.method === 'POST' && pathname === '/api/analytics/event') {
        try {
          const body = await readJsonBody(req, 16 * 1024);
          const result = await analyticsStore.recordEvent({
            eventType: body.eventType,
            productId: body.productId,
            title: body.title,
            channel: body.channel,
            path: body.path,
            referrer: body.referrer || req.headers.referer || '',
            utmSource: body.utmSource || '',
            ip: req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.socket?.remoteAddress || '',
            userAgent: req.headers['user-agent'] || '',
          });
          if (result.error) return sendJson(res, 400, { error: result.error });
          return sendJson(res, 200, { ok: true });
        } catch {
          return sendJson(res, 400, { error: 'Invalid analytics payload' });
        }
      }

      if (req.method === 'GET' && pathname === '/robots.txt') {
        res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end(`User-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml\n`);
        return;
      }

      if (req.method === 'GET' && pathname === '/sitemap.xml') {
        const products = await catalogStore.readCatalog();
        const urls = [
          `${siteUrl}/`,
          ...products.map((p) => `${siteUrl}/review/${encodeURIComponent(p.id)}`),
        ];
        const xml =
          `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
          urls.map((loc) => `  <url><loc>${escapeAttr(loc)}</loc></url>`).join('\n') +
          `\n</urlset>`;
        res.writeHead(200, { 'Content-Type': 'application/xml; charset=utf-8' });
        res.end(xml);
        return;
      }

      // Serve uploaded images stored in PostgreSQL/SQLite media table
      if (req.method === 'GET' && pathname.startsWith('/media/')) {
        const mediaId = pathname.slice('/media/'.length).trim();
        const media = await catalogStore.getMedia(mediaId);
        if (!media) {
          res.writeHead(404);
          res.end('Not found');
          return;
        }
        res.writeHead(200, {
          'Content-Type': media.mimeType,
          'Content-Length': media.data.length,
          'Cache-Control': 'public, max-age=31536000, immutable',
        });
        res.end(media.data);
        return;
      }

      if (pathname.startsWith('/api/')) {
        return sendJson(res, 404, { error: 'Not found' });
      }

      if (req.method === 'GET' && pathname !== '/') {
        const candidate = path.normalize(path.join(PUBLIC_DIST_DIR, pathname));
        if (candidate.startsWith(PUBLIC_DIST_DIR) && serveStaticFile(res, candidate)) {
          return;
        }
      }

      const indexHtmlPath = path.join(PUBLIC_DIST_DIR, 'index.html');
      if (fs.existsSync(indexHtmlPath)) {
        let html = fs.readFileSync(indexHtmlPath, 'utf8');
        if (pathname.startsWith('/review/')) {
          const productId = pathname.slice('/review/'.length).split('/')[0];
          const product = await catalogStore.findProductById(productId);
          if (product) {
            html = injectMetaTags(html, buildReviewMeta(product, siteUrl));
          }
        } else if (pathname.startsWith('/s/')) {
          const code = pathname.slice('/s/'.length).split('/')[0];
          const share = await shareStore.getShare(code, { incrementClick: true });
          if (share) {
            const catalog = await catalogStore.readCatalog();
            html = injectMetaTags(html, buildShareMeta(share, catalog, siteUrl));
          }
        }
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(html);
        return;
      }

      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Storefront build not found. Run npm run build first.');
    } catch (err) {
      console.error('Public server error:', err);
      sendJson(res, 500, { error: 'Internal server error' });
    }
  });

  // ==================== 2. PRIVATE ADMIN STUDIO SERVER ====================
  async function requireAdminAuth(req, res) {
    const session = await authService.authenticateRequest(req);
    if (!session) {
      sendJson(res, 401, { error: 'Unauthorized: Please sign in' });
      return null;
    }
    return session;
  }

  const adminServer = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
      const pathname = decodeURIComponent(url.pathname);
      const clientKey = req.socket?.remoteAddress || 'unknown';

      if (req.method === 'GET' && pathname === '/api/health') {
        return sendJson(res, 200, {
          ok: true,
          service: 'roopsetu-admin',
          db: db.dialect,
        });
      }

      if (req.method === 'POST' && pathname === '/api/auth/login') {
        try {
          const body = await readJsonBody(req, 16 * 1024);
          const result = await authService.login({
            email: body.email,
            password: body.password,
            clientKey,
          });
          if (result.status !== 200) {
            const extra = result.retryAfterSec
              ? { 'Retry-After': String(result.retryAfterSec) }
              : {};
            return sendJson(res, result.status, { error: result.error }, extra);
          }
          return sendJson(
            res,
            200,
            {
              ok: true,
              token: result.token,
              user: result.user,
              storefrontUrl: adminStorefrontUrl,
            },
            { 'Set-Cookie': buildCookieHeader(result.token) }
          );
        } catch {
          return sendJson(res, 400, { error: 'Invalid login payload' });
        }
      }

      if (req.method === 'POST' && pathname === '/api/auth/logout') {
        await authService.logout(req);
        return sendJson(
          res,
          200,
          { ok: true },
          { 'Set-Cookie': buildCookieHeader('') }
        );
      }

      if (req.method === 'GET' && pathname === '/api/auth/me') {
        const session = await requireAdminAuth(req, res);
        if (!session) return;
        return sendJson(res, 200, {
          ok: true,
          user: { id: session.userId, email: session.email, role: session.role },
          storefrontUrl: adminStorefrontUrl,
        });
      }

      if (req.method === 'POST' && pathname === '/api/auth/change-password') {
        const session = await requireAdminAuth(req, res);
        if (!session) return;
        try {
          const body = await readJsonBody(req, 16 * 1024);
          const result = await authService.changePassword({
            userId: session.userId,
            currentPassword: body.currentPassword,
            newPassword: body.newPassword,
          });
          if (result.status !== 200) {
            return sendJson(res, result.status, { error: result.error });
          }
          return sendJson(
            res,
            200,
            {
              ok: true,
              token: result.token,
              user: result.user,
              storefrontUrl: adminStorefrontUrl,
            },
            { 'Set-Cookie': buildCookieHeader(result.token) }
          );
        } catch {
          return sendJson(res, 400, { error: 'Invalid password payload' });
        }
      }

      if (req.method === 'GET' && pathname === '/api/catalog') {
        const session = await requireAdminAuth(req, res);
        if (!session) return;
        const products = await catalogStore.readCatalog();
        return sendJson(res, 200, { products, storefrontUrl: adminStorefrontUrl });
      }

      if (req.method === 'GET' && pathname === '/api/analytics/summary') {
        const session = await requireAdminAuth(req, res);
        if (!session) return;
        const daysParam = url.searchParams.get('days');
        const days = daysParam !== null ? Number(daysParam) : 30;
        const [dashboard, shares] = await Promise.all([
          analyticsStore.getDashboardSummary({ days }),
          shareStore.getSummary(),
        ]);
        return sendJson(res, 200, { ...dashboard, shares });
      }

      if (req.method === 'POST' && pathname === '/api/upload') {
        const session = await requireAdminAuth(req, res);
        if (!session) return;
        try {
          const body = await readJsonBody(req, 5 * 1024 * 1024);
          const saved = await catalogStore.saveUploadedImage(body.image);
          if (saved.error) return sendJson(res, 400, { error: saved.error });
          return sendJson(res, 201, { ok: true, url: saved.url });
        } catch {
          return sendJson(res, 400, { error: 'Failed to process image upload' });
        }
      }

      if (req.method === 'PUT' && pathname === '/api/catalog') {
        const session = await requireAdminAuth(req, res);
        if (!session) return;
        try {
          const body = await readJsonBody(req, 8 * 1024 * 1024);
          if (!Array.isArray(body.products)) {
            return sendJson(res, 400, { error: 'products array is required' });
          }
          const sanitizedList = [];
          for (const item of body.products) {
            const checked = validateProductPayload(item);
            if (checked.error) {
              return sendJson(res, 400, { error: checked.error });
            }
            sanitizedList.push(checked.product);
          }
          await catalogStore.replaceCatalog(sanitizedList);
          return sendJson(res, 200, { ok: true, products: sanitizedList });
        } catch {
          return sendJson(res, 400, { error: 'Invalid catalog payload' });
        }
      }

      if (req.method === 'POST' && pathname === '/api/products') {
        const session = await requireAdminAuth(req, res);
        if (!session) return;
        try {
          const body = await readJsonBody(req, 4 * 1024 * 1024);
          const checked = validateProductPayload(body);
          if (checked.error) return sendJson(res, 400, { error: checked.error });
          await catalogStore.upsertProduct(checked.product);
          const list = await catalogStore.readCatalog();
          return sendJson(res, 201, { ok: true, product: checked.product, products: list });
        } catch {
          return sendJson(res, 400, { error: 'Invalid product payload' });
        }
      }

      if (req.method === 'DELETE' && pathname.startsWith('/api/products/')) {
        const session = await requireAdminAuth(req, res);
        if (!session) return;
        const id = pathname.slice('/api/products/'.length).trim();
        if (!id) {
          return sendJson(res, 400, { error: 'Product ID is required' });
        }
        await catalogStore.deleteProduct(id);
        const list = await catalogStore.readCatalog();
        return sendJson(res, 200, { ok: true, products: list });
      }

      if (req.method === 'DELETE' && pathname === '/api/catalog') {
        const session = await requireAdminAuth(req, res);
        if (!session) return;
        await catalogStore.clearCatalog();
        return sendJson(res, 200, { ok: true, products: [] });
      }

      if (req.method === 'GET' && pathname.startsWith('/media/')) {
        const mediaId = pathname.slice('/media/'.length).trim();
        const media = await catalogStore.getMedia(mediaId);
        if (!media) {
          res.writeHead(404);
          res.end('Not found');
          return;
        }
        res.writeHead(200, {
          'Content-Type': media.mimeType,
          'Content-Length': media.data.length,
        });
        res.end(media.data);
        return;
      }

      if (pathname.startsWith('/api/')) {
        return sendJson(res, 404, { error: 'Not found' });
      }

      if (req.method === 'GET' && pathname !== '/') {
        const candidate = path.normalize(path.join(ADMIN_DIST_DIR, pathname));
        if (candidate.startsWith(ADMIN_DIST_DIR) && serveStaticFile(res, candidate)) {
          return;
        }
      }

      const adminIndex = path.join(ADMIN_DIST_DIR, 'index.html');
      if (fs.existsSync(adminIndex)) {
        res.writeHead(200, {
          'Content-Type': 'text/html; charset=utf-8',
          'X-Robots-Tag': 'noindex, nofollow',
        });
        res.end(fs.readFileSync(adminIndex, 'utf8'));
        return;
      }

      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Admin build not found. Run npm run build:admin first.');
    } catch (err) {
      console.error('Admin server error:', err);
      sendJson(res, 500, { error: 'Internal server error' });
    }
  });

  return {
    db,
    serverMode,
    publicServer,
    adminServer,
    publicPort,
    adminPort,
    adminHost,
    async close() {
      if (publicServer.listening) {
        await new Promise((resolve) => publicServer.close(resolve));
      }
      if (adminServer.listening) {
        await new Promise((resolve) => adminServer.close(resolve));
      }
      await db.close();
    },
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const { db, serverMode, publicServer, adminServer, publicPort, adminPort, adminHost } =
    await createServers();

  if (serverMode === 'both' || serverMode === 'public') {
    publicServer.listen(publicPort, '0.0.0.0', () => {
      console.log(
        `RoopSetu Public Storefront running at http://0.0.0.0:${publicPort} (DB: ${db.dialect})`
      );
    });
  }

  if (serverMode === 'both' || serverMode === 'admin') {
    adminServer.listen(adminPort, adminHost, () => {
      console.log(
        `RoopSetu Private Admin Studio running at http://${adminHost}:${adminPort} (DB: ${db.dialect})`
      );
    });
  }
}
