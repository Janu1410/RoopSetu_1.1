import fs from 'node:fs';
import path from 'node:path';

/**
 * Vite dev middleware to read/write shared/catalog.json.
 * Public storefront enables read-only (allowWrite: false);
 * Private admin studio enables read/write (allowWrite: true).
 */
export function createCatalogSyncPlugin({ catalogFile, allowWrite = false }) {
  return {
    name: 'roopsetu-catalog-sync',
    configureServer(server) {
      server.middlewares.use('/api/catalog', (req, res, next) => {
        if (req.method === 'GET') {
          try {
            const raw = fs.readFileSync(catalogFile, 'utf8');
            res.setHeader('Content-Type', 'application/json');
            res.setHeader('Cache-Control', 'no-store');
            res.end(raw);
          } catch (err) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: 'Failed to read catalog' }));
          }
          return;
        }

        if (req.method === 'PUT' && allowWrite) {
          let body = '';
          req.on('data', (chunk) => {
            body += chunk;
            if (body.length > 10 * 1024 * 1024) {
              req.destroy();
            }
          });
          req.on('end', () => {
            try {
              const parsed = JSON.parse(body);
              if (!parsed || !Array.isArray(parsed.products)) {
                res.statusCode = 400;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ error: 'Invalid products payload' }));
                return;
              }
              const payload = JSON.stringify({ products: parsed.products }, null, 2);
              fs.writeFileSync(catalogFile, payload, 'utf8');
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ ok: true, count: parsed.products.length }));
            } catch (err) {
              res.statusCode = 400;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ error: 'Invalid JSON body' }));
            }
          });
          return;
        }

        next();
      });
    },
  };
}
