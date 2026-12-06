# RoopSetu — Curated Beauty, Jewellery & Style Reviews

Full-stack React + Tailwind CSS storefront, private Admin Studio dashboard, and Node + Neon PostgreSQL backend.

## Folder Layout
- `src/` — Public storefront & editorial review pages
- `admin/` — Separate Private Admin Studio dashboard (never bundled into public `dist/`)
- `server/` — Node HTTP server, PostgreSQL/SQLite adapter, auth, media storage, share links, and analytics
- `shared/` — Shared category definitions and constants

## Local Development & Production Server
```bash
npm install
npm --prefix admin install
npm run build:all
npm start
```
- Public Storefront: `http://localhost:4000`
- Private Admin Studio: `http://127.0.0.1:4001`

## Deploy on Render (Keeping Admin Private)
1. Push this `roopsetu/` folder to your GitHub repository (or set **Root Directory** to `roopsetu` if pushing the parent folder).
2. Create a **New Web Service** on Render connected to your GitHub repo:
   - **Runtime:** `Node`
   - **Build Command:** `npm run build:render`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
3. Add Environment Variables on Render:
   - `SERVER_MODE=public` *(serves only the public storefront on Render's `PORT`; Admin stays completely off the public URL)*
   - `DATABASE_URL=<your Neon PostgreSQL connection string>`
   - `PUBLIC_SITE_URL=https://your-app.onrender.com`
   - `SESSION_SECRET=<random secret>`
4. Manage your catalog privately from your own computer (`npm start` locally with the same `DATABASE_URL` in `.env`, opening `http://127.0.0.1:4001`), or deploy a separate private Render service with `SERVER_MODE=admin`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `SESSION_SECRET`, `DATABASE_URL`, and `STOREFRONT_URL`.
