import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import pg from 'pg';

const { Pool } = pg;
const ROOT_DIR = path.resolve(import.meta.dirname, '..');
const DEFAULT_SQLITE_PATH = path.join(ROOT_DIR, 'server', 'data', 'roopsetu.db');

const PG_SCHEMA_SQL = fs.readFileSync(
  path.join(import.meta.dirname, 'schema.sql'),
  'utf8'
);

const SQLITE_SCHEMA_SQL = `
  CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY,
    category TEXT NOT NULL,
    title TEXT NOT NULL,
    brand TEXT NOT NULL,
    price INTEGER NOT NULL,
    best_for TEXT NOT NULL,
    image TEXT NOT NULL,
    gallery_json TEXT NOT NULL DEFAULT '[]',
    article_type TEXT NOT NULL DEFAULT 'review',
    look_products_json TEXT NOT NULL DEFAULT '[]',
    tags_json TEXT NOT NULL,
    article_headline TEXT NOT NULL,
    read_time TEXT NOT NULL,
    quick_verdict TEXT NOT NULL DEFAULT '',
    intro_story TEXT NOT NULL,
    why_better_json TEXT NOT NULL,
    buy_if_json TEXT NOT NULL,
    skip_if_json TEXT NOT NULL,
    how_to_use TEXT NOT NULL,
    primary_store TEXT NOT NULL,
    primary_url TEXT NOT NULL,
    secondary_store TEXT NOT NULL DEFAULT '',
    secondary_url TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
  CREATE INDEX IF NOT EXISTS idx_products_sort ON products(sort_order ASC, created_at DESC);

  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    role TEXT NOT NULL DEFAULT 'admin',
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    sid TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    role TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

  CREATE TABLE IF NOT EXISTS shares (
    code TEXT PRIMARY KEY,
    type TEXT NOT NULL,
    product_ids_json TEXT NOT NULL,
    title TEXT NOT NULL DEFAULT '',
    clicks INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    last_visited_at TEXT
  );

  CREATE TABLE IF NOT EXISTS affiliate_clicks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id TEXT NOT NULL,
    title TEXT NOT NULL,
    store TEXT NOT NULL,
    clicked_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS analytics_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_type TEXT NOT NULL,
    product_id TEXT NOT NULL DEFAULT '',
    title TEXT NOT NULL DEFAULT '',
    channel TEXT NOT NULL DEFAULT '',
    path TEXT NOT NULL DEFAULT '/',
    source TEXT NOT NULL DEFAULT 'direct',
    visitor_hash TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_analytics_created ON analytics_events(created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_analytics_type_prod ON analytics_events(event_type, product_id);

  CREATE TABLE IF NOT EXISTS media (
    id TEXT PRIMARY KEY,
    mime_type TEXT NOT NULL,
    data BLOB NOT NULL,
    created_at TEXT NOT NULL
  );
`;

function shouldUseSsl(connectionString) {
  const lower = String(connectionString || '').toLowerCase();
  if (lower.includes('sslmode=disable')) return false;
  if (lower.includes('localhost') || lower.includes('127.0.0.1')) {
    return lower.includes('sslmode=require');
  }
  return true;
}

function translatePgPlaceholdersToSqlite(sql, params = []) {
  const ordered = [];
  const translated = String(sql).replace(/\$(\d+)/g, (_, idxStr) => {
    const val = params[Number(idxStr) - 1];
    ordered.push(val === undefined ? null : val);
    return '?';
  });
  return { sql: translated, params: ordered };
}

export async function createDatabase({
  databaseUrl = process.env.DATABASE_URL,
  sqlitePath = process.env.SQLITE_PATH || DEFAULT_SQLITE_PATH,
} = {}) {
  const trimmedUrl = String(databaseUrl || '').trim();

  if (trimmedUrl) {
    const pool = new Pool({
      connectionString: trimmedUrl,
      ssl: shouldUseSsl(trimmedUrl) ? { rejectUnauthorized: false } : false,
      max: 10,
    });

    await pool.query(PG_SCHEMA_SQL);
    await pool.query(
      "ALTER TABLE products ADD COLUMN IF NOT EXISTS gallery_json JSONB NOT NULL DEFAULT '[]'::jsonb"
    );
    await pool.query(
      "ALTER TABLE products ADD COLUMN IF NOT EXISTS article_type TEXT NOT NULL DEFAULT 'review'"
    );
    await pool.query(
      "ALTER TABLE products ADD COLUMN IF NOT EXISTS look_products_json JSONB NOT NULL DEFAULT '[]'::jsonb"
    );

    return {
      dialect: 'postgres',
      async query(sql, params = []) {
        const res = await pool.query(sql, params);
        return res.rows;
      },
      async queryOne(sql, params = []) {
        const res = await pool.query(sql, params);
        return res.rows[0] || null;
      },
      async execute(sql, params = []) {
        const res = await pool.query(sql, params);
        return { rowCount: res.rowCount || 0 };
      },
      async transaction(fn) {
        const client = await pool.connect();
        try {
          await client.query('BEGIN');
          const tx = {
            async query(sql, params = []) {
              const res = await client.query(sql, params);
              return res.rows;
            },
            async queryOne(sql, params = []) {
              const res = await client.query(sql, params);
              return res.rows[0] || null;
            },
            async execute(sql, params = []) {
              const res = await client.query(sql, params);
              return { rowCount: res.rowCount || 0 };
            },
          };
          const out = await fn(tx);
          await client.query('COMMIT');
          return out;
        } catch (err) {
          await client.query('ROLLBACK');
          throw err;
        } finally {
          client.release();
        }
      },
      async close() {
        await pool.end();
      },
    };
  }

  // Local SQLite fallback when DATABASE_URL is not configured (e.g., offline tests)
  if (sqlitePath !== ':memory:') {
    fs.mkdirSync(path.dirname(sqlitePath), { recursive: true });
  }
  const sqlite = new DatabaseSync(sqlitePath);
  sqlite.exec('PRAGMA journal_mode = WAL;');
  sqlite.exec('PRAGMA foreign_keys = ON;');
  sqlite.exec('PRAGMA busy_timeout = 5000;');
  sqlite.exec(SQLITE_SCHEMA_SQL);
  const prodCols = sqlite.prepare('PRAGMA table_info(products)').all();
  if (!prodCols.some((c) => c.name === 'gallery_json')) {
    sqlite.exec("ALTER TABLE products ADD COLUMN gallery_json TEXT NOT NULL DEFAULT '[]'");
  }
  if (!prodCols.some((c) => c.name === 'article_type')) {
    sqlite.exec("ALTER TABLE products ADD COLUMN article_type TEXT NOT NULL DEFAULT 'review'");
  }
  if (!prodCols.some((c) => c.name === 'look_products_json')) {
    sqlite.exec("ALTER TABLE products ADD COLUMN look_products_json TEXT NOT NULL DEFAULT '[]'");
  }

  function runQuery(sql, params = []) {
    const t = translatePgPlaceholdersToSqlite(sql, params);
    return sqlite.prepare(t.sql).all(...t.params);
  }

  function runExecute(sql, params = []) {
    const t = translatePgPlaceholdersToSqlite(sql, params);
    const info = sqlite.prepare(t.sql).run(...t.params);
    return { rowCount: Number(info.changes) || 0 };
  }

  return {
    dialect: 'sqlite',
    async query(sql, params = []) {
      return runQuery(sql, params);
    },
    async queryOne(sql, params = []) {
      const rows = runQuery(sql, params);
      return rows[0] || null;
    },
    async execute(sql, params = []) {
      return runExecute(sql, params);
    },
    async transaction(fn) {
      sqlite.exec('BEGIN IMMEDIATE');
      try {
        const tx = {
          async query(sql, params = []) {
            return runQuery(sql, params);
          },
          async queryOne(sql, params = []) {
            const rows = runQuery(sql, params);
            return rows[0] || null;
          },
          async execute(sql, params = []) {
            return runExecute(sql, params);
          },
        };
        const out = await fn(tx);
        sqlite.exec('COMMIT');
        return out;
      } catch (err) {
        sqlite.exec('ROLLBACK');
        throw err;
      }
    },
    async close() {
      sqlite.close();
    },
  };
}

