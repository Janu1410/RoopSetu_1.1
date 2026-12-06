import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createServers } from '../server/index.js';
import {
  isSafeHttpOrUploadUrl,
  validateProductPayload,
} from '../server/catalogStore.js';

describe('RoopSetu Database, Auth, Media & Share Links', () => {
  let app;
  let publicBase;
  let adminBase;
  let tempDir;

  before(async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'roopsetu-db-test-'));
    app = await createServers({
      publicPort: 0,
      adminPort: 0,
      adminHost: '127.0.0.1',
      adminEmail: 'admin@roopsetu.in',
      adminPassword: 'test-secret-password',
      sessionSecret: 'test-session-secret-123456',
      databaseUrl: '',
      sqlitePath: path.join(tempDir, 'test.db'),
      maxLoginAttempts: 3,
      loginWindowMs: 60_000,
    });

    await new Promise((resolve) => app.publicServer.listen(0, '127.0.0.1', resolve));
    await new Promise((resolve) => app.adminServer.listen(0, '127.0.0.1', resolve));

    publicBase = `http://127.0.0.1:${app.publicServer.address().port}`;
    adminBase = `http://127.0.0.1:${app.adminServer.address().port}`;
  });

  after(async () => {
    await app.close();
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('starts with an empty catalog (no sample products or sample images)', async () => {
    const res = await fetch(`${publicBase}/api/catalog`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.deepEqual(data.products, []);
  });

  it('rejects unsafe javascript: URLs in payload validation', () => {
    assert.equal(isSafeHttpOrUploadUrl('javascript:alert(1)'), false);
    assert.equal(isSafeHttpOrUploadUrl('https://www.amazon.in/dp/B000'), true);
    assert.equal(isSafeHttpOrUploadUrl('/media/img-123.jpg'), true);

    const validOptionalPrice = validateProductPayload({
      title: 'Nail Art Kit',
      brand: 'RoopBrand',
      category: 'Nail Art',
      price: '',
      articleHeadline: 'Headline',
      introStory: 'Story',
      howToUse: 'Tip',
      primaryUrl: 'https://www.amazon.in/dp/B000',
    });
    assert.equal(validOptionalPrice.error, undefined);
    assert.equal(validOptionalPrice.product.price, 0);

    const invalid = validateProductPayload({
      title: 'Test Item',
      brand: 'Brand',
      category: 'Lipsticks',
      price: 499,
      articleHeadline: 'Headline',
      introStory: 'Story',
      howToUse: 'Tip',
      primaryUrl: 'javascript:alert(1)',
    });
    assert.ok(invalid.error);

    const invalidHotspot = validateProductPayload({
      title: 'Bridal Lip',
      brand: 'Brand',
      category: 'Lipsticks',
      price: 499,
      articleHeadline: 'Headline',
      introStory: 'Story',
      howToUse: 'Tip',
      primaryUrl: 'https://www.nykaa.com/lip',
      gallery: [
        {
          id: 'gal-1',
          url: '/media/img-123.jpg',
          caption: 'Bridal Look',
          hotspots: [
            {
              id: 'pin-1',
              x: 42,
              y: 65,
              label: 'Kundan Choker',
              buyUrl: 'javascript:alert(1)',
            },
          ],
        },
      ],
    });
    assert.ok(invalidHotspot.error);

    const validLookbook = validateProductPayload({
      articleType: 'lookbook',
      title: 'Burgundy Bloom Nail Art Essentials',
      brand: 'Multiple Brands',
      category: 'Nail Art',
      articleHeadline: 'How to Recreate Burgundy Bloom Nails at Home',
      introStory: 'A glossy festive manicure you can finish in 15 minutes.',
      lookProducts: [
        {
          id: 'look-1',
          title: 'Burgundy Gel Nail Polish #18',
          brand: 'Swiss Beauty',
          role: 'Main Shade',
          description: 'Rich wine polish that covers smoothly in two thin coats.',
          whyBest: 'Opaque pigment without streaking or fast tip chipping.',
          store: 'Nykaa',
          buyUrl: 'https://www.nykaa.com/burgundy-gel',
        },
      ],
    });
    assert.equal(validLookbook.error, undefined);
    assert.equal(validLookbook.product.articleType, 'lookbook');
    assert.equal(validLookbook.product.lookProducts.length, 1);

    const emptyLookbook = validateProductPayload({
      articleType: 'lookbook',
      title: 'Empty Look',
      brand: 'Multiple Brands',
      category: 'Nail Art',
      articleHeadline: 'Headline',
      introStory: 'Intro',
      lookProducts: [],
      primaryUrl: '',
    });
    assert.ok(emptyLookbook.error);
  });

  it('enforces auth, uploads images to DB, publishes products to storefront, and supports share links + analytics', async () => {
    // Public port must reject admin/write routes
    const pubPut = await fetch(`${publicBase}/api/catalog`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ products: [] }),
    });
    assert.equal(pubPut.status, 404);

    // Unauthenticated admin request fails
    const unauth = await fetch(`${adminBase}/api/catalog`);
    assert.equal(unauth.status, 401);

    // Login
    const loginRes = await fetch(`${adminBase}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@roopsetu.in',
        password: 'test-secret-password',
      }),
    });
    assert.equal(loginRes.status, 200);
    const setCookie = loginRes.headers.get('set-cookie') || '';
    assert.match(setCookie, /roopsetu_admin_session=.*HttpOnly/i);
    const { token } = await loginRes.json();

    const authHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    };

    // Upload image into DB media table
    const tinyPng =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
    const upRes = await fetch(`${adminBase}/api/upload`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ image: tinyPng }),
    });
    assert.equal(upRes.status, 201);
    const upJson = await upRes.json();
    assert.match(upJson.url, /^\/media\/img-.*\.png$/);

    // Public storefront serves the DB-stored image
    const mediaRes = await fetch(`${publicBase}${upJson.url}`);
    assert.equal(mediaRes.status, 200);
    assert.equal(mediaRes.headers.get('content-type'), 'image/png');

    // Admin adds two products -> now visible on public storefront
    for (const item of [
      {
        id: 'prod-1',
        category: 'Lipsticks',
        title: 'Velvet Rose Lipstick',
        brand: 'RoopBrand',
        price: 499,
        bestFor: 'Daily Wear',
        image: upJson.url,
        tags: ['Daily Wear', 'Under ₹600'],
        articleHeadline: 'Why Velvet Rose Works Daily',
        readTime: '2 min read',
        introStory: 'Real daily wear review.',
        whyBetter: [{ title: 'Soft Matte', detail: 'Zero cracking' }],
        buyIf: ['You want daily comfort'],
        skipIf: ['You want glossy finish'],
        howToUse: 'Apply over lip balm.',
        primaryStore: 'Nykaa',
        primaryUrl: 'https://www.nykaa.com/velvet-rose',
      },
      {
        id: 'prod-2',
        category: 'Lipsticks',
        title: 'Berry Matte Liquid',
        brand: 'BerryCo',
        price: 599,
        bestFor: 'Festive',
        image: upJson.url,
        gallery: [
          {
            id: 'gal-how-it-looks',
            url: upJson.url,
            caption: 'How It Looks',
            hotspots: [],
          },
          {
            id: 'gal-bridal-look',
            url: upJson.url,
            caption: 'Bridal Look',
            hotspots: [
              {
                id: 'pin-lip',
                x: 48.5,
                y: 36.2,
                productId: 'prod-1',
                label: 'Velvet Rose Lipstick',
                brand: 'RoopBrand',
                price: 499,
                store: 'Nykaa',
                buyUrl: 'https://www.nykaa.com/velvet-rose',
              },
              {
                id: 'pin-choker',
                x: 51.0,
                y: 64.0,
                productId: '',
                label: 'Kundan Pearl Choker',
                brand: 'Zaveri Pearls',
                price: 1495,
                store: 'Myntra',
                buyUrl: 'https://www.myntra.com/kundan-choker',
              },
            ],
          },
        ],
        tags: ['Festive', 'Under ₹600'],
        articleHeadline: 'Long-Wear Festive Berry',
        readTime: '2 min read',
        introStory: 'Survives festive dinners.',
        whyBetter: [{ title: 'Transfer-Proof', detail: 'Lasts 10 hours' }],
        buyIf: ['You attend weddings'],
        skipIf: ['You hate liquid mattes'],
        howToUse: 'Let set 60 seconds.',
        primaryStore: 'Amazon',
        primaryUrl: 'https://www.amazon.in/berry-matte',
      },
    ]) {
      const createRes = await fetch(`${adminBase}/api/products`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify(item),
      });
      assert.equal(createRes.status, 201);
    }

    // Storefront now returns both admin-created products including gallery & look hotspots
    const pubCat = await (await fetch(`${publicBase}/api/catalog`)).json();
    assert.equal(pubCat.products.length, 2);
    const savedBridalProd = pubCat.products.find((p) => p.id === 'prod-2');
    assert.equal(savedBridalProd.gallery.length, 2);
    assert.equal(savedBridalProd.gallery[1].caption, 'Bridal Look');
    assert.equal(savedBridalProd.gallery[1].hotspots.length, 2);
    assert.equal(savedBridalProd.gallery[1].hotspots[0].productId, 'prod-1');

    // Create & verify a Recreate This Look (lookbook) entry persisted via API
    const lookRes = await fetch(`${adminBase}/api/products`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        id: 'look-nail-1',
        articleType: 'lookbook',
        category: 'Nail Art',
        title: 'Burgundy Bloom Nail Art',
        brand: 'Multiple Brands',
        bestFor: 'Recreate Look',
        image: upJson.url,
        articleHeadline: 'Recreate Burgundy Bloom Nails',
        introStory: 'Clean festive nails with three easy picks.',
        howToUse: 'Prep nails\nApply burgundy polish',
        lookProducts: [
          {
            id: 'item-1',
            productId: 'prod-1',
            title: 'Swiss Beauty Gel #18',
            brand: 'Swiss Beauty',
            role: 'Main Shade',
            description: 'Deep burgundy tint with glass finish.',
            whyBest: 'One-coat colour payoff.',
            store: 'Nykaa',
            buyUrl: 'https://www.nykaa.com/swiss-beauty-gel',
          },
        ],
      }),
    });
    assert.equal(lookRes.status, 201);
    const lookPubCat = await (await fetch(`${publicBase}/api/catalog`)).json();
    const savedLook = lookPubCat.products.find((p) => p.id === 'look-nail-1');
    assert.equal(savedLook.articleType, 'lookbook');
    assert.equal(savedLook.lookProducts.length, 1);
    assert.equal(savedLook.lookProducts[0].whyBest, 'One-coat colour payoff.');
    await fetch(`${adminBase}/api/products/look-nail-1`, {
      method: 'DELETE',
      headers: authHeaders,
    });

    // Dynamic OG + JSON-LD + Sitemap reflect the new DB products without duplicate og:title tags
    const reviewHtml = await (await fetch(`${publicBase}/review/prod-1`)).text();
    assert.match(reviewHtml, /Velvet Rose Lipstick — RoopSetu Review/);
    assert.match(reviewHtml, /application\/ld\+json/);
    assert.equal((reviewHtml.match(/property="og:title"/g) || []).length, 1);
    assert.equal((reviewHtml.match(/name="description"/g) || []).length, 1);

    // Deleting without product ID returns 400
    const emptyDel = await fetch(`${adminBase}/api/products/`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    assert.equal(emptyDel.status, 400);

    const sitemapXml = await (await fetch(`${publicBase}/sitemap.xml`)).text();
    assert.match(sitemapXml, /\/review\/prod-1/);
    assert.match(sitemapXml, /\/review\/prod-2/);

    // Share comparison link -> /s/:code increments visit count & injects OG tags
    const shareRes = await fetch(`${publicBase}/api/share`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'compare',
        productIds: ['prod-1', 'prod-2'],
      }),
    });
    assert.equal(shareRes.status, 201);
    const shareJson = await shareRes.json();

    const shareVisitHtml = await (await fetch(`${publicBase}${shareJson.path}`)).text();
    assert.match(shareVisitHtml, /Compare on RoopSetu: RoopBrand vs BerryCo/);

    // Record storefront visits, review views, share channel clicks, saves, compares, and store click
    await fetch(`${publicBase}/api/analytics/event`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Mobile-Browser-1',
      },
      body: JSON.stringify({
        eventType: 'page_view',
        path: '/',
        utmSource: 'instagram',
      }),
    });
    await fetch(`${publicBase}/api/analytics/event`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Mobile-Browser-1',
      },
      body: JSON.stringify({
        eventType: 'review_view',
        productId: 'prod-1',
        title: 'Velvet Rose Lipstick',
        path: '/review/prod-1',
        utmSource: 'instagram',
      }),
    });
    await fetch(`${publicBase}/api/analytics/event`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Mobile-Browser-1',
      },
      body: JSON.stringify({
        eventType: 'share_click',
        productId: 'prod-1',
        title: 'Velvet Rose Lipstick',
        channel: 'whatsapp',
      }),
    });
    await fetch(`${publicBase}/api/analytics/event`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Mobile-Browser-2',
      },
      body: JSON.stringify({
        eventType: 'review_view',
        productId: 'prod-1',
        title: 'Velvet Rose Lipstick',
        path: '/review/prod-1',
        referrer: 'https://www.google.com/search?q=roopsetu',
      }),
    });
    await fetch(`${publicBase}/api/analytics/event`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Mobile-Browser-2',
      },
      body: JSON.stringify({
        eventType: 'save_toggle',
        productId: 'prod-1',
        title: 'Velvet Rose Lipstick',
      }),
    });
    await fetch(`${publicBase}/api/analytics/click`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Mobile-Browser-2',
      },
      body: JSON.stringify({
        productId: 'prod-1',
        title: 'Velvet Rose Lipstick',
        store: 'Nykaa',
      }),
    });

    const summary = await (
      await fetch(`${adminBase}/api/analytics/summary?days=7`, { headers: authHeaders })
    ).json();
    assert.equal(summary.totalClicks, 1);
    assert.equal(summary.overview.uniqueVisitors, 2);
    assert.equal(summary.overview.pageViews, 1);
    assert.equal(summary.overview.reviewViews, 2);
    assert.equal(summary.overview.shareClicks, 1);
    assert.equal(summary.overview.saveActions, 1);
    assert.equal(summary.overview.storeClicks, 1);
    assert.equal(summary.overview.ctrPercent, 50);
    assert.equal(summary.shareChannels[0].channel, 'whatsapp');
    assert.equal(summary.shareChannels[0].count, 1);
    assert.ok(summary.trafficSources.some((s) => s.source === 'instagram'));
    assert.ok(summary.trafficSources.some((s) => s.source === 'google'));
    assert.equal(summary.productFunnel[0].id, 'prod-1');
    assert.equal(summary.productFunnel[0].views, 2);
    assert.equal(summary.productFunnel[0].clicks, 1);
    assert.equal(summary.shares.totalLinks, 1);
    assert.equal(summary.shares.totalVisits, 1);

    // Admin clears catalog -> storefront returns empty again
    const delRes = await fetch(`${adminBase}/api/catalog`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    assert.equal(delRes.status, 200);
    const afterClear = await (await fetch(`${publicBase}/api/catalog`)).json();
    assert.deepEqual(afterClear.products, []);
  });

  it('enforces rate limiting, password change session rotation, and logout revocation', async () => {
    const temp2 = fs.mkdtempSync(path.join(os.tmpdir(), 'roopsetu-auth-'));
    const app2 = await createServers({
      publicPort: 0,
      adminPort: 0,
      adminHost: '127.0.0.1',
      adminEmail: 'admin@roopsetu.in',
      adminPassword: 'initial-password-1',
      sessionSecret: 'secret-2',
      databaseUrl: '',
      sqlitePath: path.join(temp2, 'auth.db'),
      maxLoginAttempts: 3,
      loginWindowMs: 60_000,
    });
    await new Promise((r) => app2.publicServer.listen(0, '127.0.0.1', r));
    await new Promise((r) => app2.adminServer.listen(0, '127.0.0.1', r));
    const a2 = `http://127.0.0.1:${app2.adminServer.address().port}`;

    try {
      const login = await fetch(`${a2}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'admin@roopsetu.in',
          password: 'initial-password-1',
        }),
      });
      assert.equal(login.status, 200);
      const { token } = await login.json();

      // Password change revokes old token
      const ch = await fetch(`${a2}/api/auth/change-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          currentPassword: 'initial-password-1',
          newPassword: 'new-strong-password-9',
        }),
      });
      assert.equal(ch.status, 200);
      const chJson = await ch.json();

      const oldCheck = await fetch(`${a2}/api/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      assert.equal(oldCheck.status, 401);

      // Logout revokes new token
      await fetch(`${a2}/api/auth/logout`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${chJson.token}` },
      });
      const afterLogout = await fetch(`${a2}/api/auth/me`, {
        headers: { Authorization: `Bearer ${chJson.token}` },
      });
      assert.equal(afterLogout.status, 401);

      // 3 failed logins trigger 429 rate limit
      for (let i = 0; i < 3; i += 1) {
        const bad = await fetch(`${a2}/api/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: 'admin@roopsetu.in', password: 'wrong' }),
        });
        assert.equal(bad.status, 401);
      }
      const blocked = await fetch(`${a2}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'admin@roopsetu.in',
          password: 'new-strong-password-9',
        }),
      });
      assert.equal(blocked.status, 429);
    } finally {
      await app2.close();
      fs.rmSync(temp2, { recursive: true, force: true });
    }
  });
});
