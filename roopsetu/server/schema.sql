-- RoopSetu PostgreSQL (Neon) Production Schema
-- Automatically executed on server startup when DATABASE_URL is set.

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  brand TEXT NOT NULL,
  price INTEGER NOT NULL,
  best_for TEXT NOT NULL,
  image TEXT NOT NULL,
  gallery_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  article_type TEXT NOT NULL DEFAULT 'review',
  look_products_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  tags_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  article_headline TEXT NOT NULL,
  read_time TEXT NOT NULL,
  quick_verdict TEXT NOT NULL DEFAULT '',
  intro_story TEXT NOT NULL,
  why_better_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  buy_if_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  skip_if_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  how_to_use TEXT NOT NULL,
  primary_store TEXT NOT NULL,
  primary_url TEXT NOT NULL,
  secondary_store TEXT NOT NULL DEFAULT '',
  secondary_url TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX IF NOT EXISTS idx_products_sort ON products(sort_order ASC, created_at DESC);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin',
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sessions (
  sid TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role TEXT NOT NULL,
  created_at BIGINT NOT NULL,
  expires_at BIGINT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

CREATE TABLE IF NOT EXISTS shares (
  code TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  product_ids_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  title TEXT NOT NULL DEFAULT '',
  clicks INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_visited_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS affiliate_clicks (
  id BIGSERIAL PRIMARY KEY,
  product_id TEXT NOT NULL,
  title TEXT NOT NULL,
  store TEXT NOT NULL,
  clicked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS analytics_events (
  id BIGSERIAL PRIMARY KEY,
  event_type TEXT NOT NULL,
  product_id TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL DEFAULT '',
  channel TEXT NOT NULL DEFAULT '',
  path TEXT NOT NULL DEFAULT '/',
  source TEXT NOT NULL DEFAULT 'direct',
  visitor_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_analytics_created ON analytics_events(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_type_prod ON analytics_events(event_type, product_id);

CREATE TABLE IF NOT EXISTS media (
  id TEXT PRIMARY KEY,
  mime_type TEXT NOT NULL,
  data BYTEA NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
