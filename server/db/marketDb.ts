import { DatabaseSync } from 'node:sqlite';
import path from 'path';
import fs from 'fs';
import bcrypt from 'bcryptjs';
import { Pool } from 'pg';
import crypto from 'crypto';

export interface DbConfig {
  type: 'postgres' | 'sqlite';
  connectionString?: string;
  sqlitePath?: string;
}

let pgPool: Pool | null = null;
let sqliteDb: DatabaseSync | null = null;
let dbType: 'postgres' | 'sqlite' = 'sqlite';

function resolveDbConfig(): DbConfig {
  const envUrl = process.env.DATABASE_URL || process.env.SUPABASE_DATABASE_URL || process.env.POSTGRES_URL;
  if (envUrl && (envUrl.startsWith('postgres://') || envUrl.startsWith('postgresql://'))) {
    return {
      type: 'postgres',
      connectionString: envUrl,
    };
  }

  const sqlitePath = process.env.MARKET_DATABASE_PATH || process.env.DATABASE_PATH || path.join(process.cwd(), 'market_platform.db');
  return {
    type: 'sqlite',
    sqlitePath,
  };
}

export function getDatabaseType(): 'postgres' | 'sqlite' {
  return dbType;
}

export function isDatabaseHealthy(): boolean {
  try {
    if (dbType === 'postgres' && pgPool) {
      return true;
    }
    if (dbType === 'sqlite' && sqliteDb) {
      const res = sqliteDb.prepare('SELECT 1 as alive').get() as any;
      return Boolean(res && res.alive === 1);
    }
    return false;
  } catch {
    return false;
  }
}

export function closeMarketDatabase(): void {
  try {
    if (pgPool) {
      pgPool.end().catch(() => {});
      pgPool = null;
      console.log('[Market DB] PostgreSQL pool closed cleanly.');
    }
    if (sqliteDb) {
      try {
        sqliteDb.exec('PRAGMA wal_checkpoint(TRUNCATE);');
      } catch {
        // ignore checkpoint error on shutdown
      }
      sqliteDb.close();
      sqliteDb = null;
      console.log('[Market DB] Embedded SQLite connection closed cleanly.');
    }
  } catch (err: any) {
    console.warn('[Market DB] Error closing database connection:', err?.message || err);
  }
}

function removeCorruptSqliteFiles(dbPath: string): void {
  for (const suffix of ['', '-wal', '-shm', '-journal']) {
    const target = `${dbPath}${suffix}`;
    try {
      if (fs.existsSync(target)) {
        fs.unlinkSync(target);
      }
    } catch {
      // ignore unlink error
    }
  }
}

export async function initMarketDatabase(): Promise<void> {
  const config = resolveDbConfig();

  if (config.type === 'postgres' && config.connectionString) {
    try {
      console.log('[Market DB] Connecting to PostgreSQL / Supabase...');
      pgPool = new Pool({
        connectionString: config.connectionString,
        ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : undefined,
        max: 20,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 5000,
      });

      // Test connection
      const client = await pgPool.connect();
      await client.query('SELECT NOW()');
      client.release();
      dbType = 'postgres';
      console.log('[Market DB] Successfully connected to PostgreSQL / Supabase pool.');

      // Run tables init
      await initPostgresTables();
      await seedMarketData();
      return;
    } catch (err: any) {
      console.warn('[Market DB] Failed to connect to PostgreSQL, falling back to embedded SQLite:', err.message);
      pgPool = null;
    }
  }

  // Fallback or default to SQLite with automatic corruption recovery
  dbType = 'sqlite';
  const sqlitePath = config.sqlitePath || path.join(process.cwd(), 'market_platform.db');
  const dbDir = path.dirname(sqlitePath);
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      sqliteDb = new DatabaseSync(sqlitePath);
      sqliteDb.exec(`
        PRAGMA journal_mode = WAL;
        PRAGMA synchronous = NORMAL;
        PRAGMA foreign_keys = ON;
        PRAGMA busy_timeout = 5000;
      `);

      const check = sqliteDb.prepare('PRAGMA quick_check').get() as any;
      if (!check || check.quick_check !== 'ok') {
        throw new Error('database disk image is malformed');
      }

      console.log(`[Market DB] Initialized embedded SQLite database at: ${sqlitePath}`);
      initSqliteTables();
      await seedMarketData();
      return;
    } catch (err: any) {
      const msg = String(err?.message || err || '');
      console.warn(`[Market DB] SQLite init attempt ${attempt} failed:`, msg);
      if (sqliteDb) {
        try {
          sqliteDb.close();
        } catch {
          // ignore
        }
        sqliteDb = null;
      }
      if (attempt === 1 && /malformed|corrupt|not a database|disk image/i.test(msg)) {
        console.warn('[Market DB] Detected corrupted SQLite file, rebuilding clean database...');
        removeCorruptSqliteFiles(sqlitePath);
        continue;
      }
      throw err;
    }
  }
}

export async function query<T = any>(sql: string, params: any[] = []): Promise<T[]> {
  if (dbType === 'postgres' && pgPool) {
    // Convert ? to $1, $2, etc for postgres
    let paramIndex = 1;
    const pgSql = sql.replace(/\?/g, () => `$${paramIndex++}`);
    const result = await pgPool.query(pgSql, params);
    return result.rows as T[];
  }

  if (!sqliteDb) {
    throw new Error('Database not initialized');
  }

  const stmt = sqliteDb.prepare(sql);
  return stmt.all(...params) as T[];
}

export async function getOne<T = any>(sql: string, params: any[] = []): Promise<T | null> {
  if (dbType === 'postgres' && pgPool) {
    let paramIndex = 1;
    const pgSql = sql.replace(/\?/g, () => `$${paramIndex++}`);
    const result = await pgPool.query(pgSql, params);
    return (result.rows[0] as T) || null;
  }

  if (!sqliteDb) {
    throw new Error('Database not initialized');
  }

  const stmt = sqliteDb.prepare(sql);
  const row = stmt.get(...params);
  return (row as T) || null;
}

export async function execute(sql: string, params: any[] = []): Promise<{ changes: number; lastInsertRowid?: any }> {
  if (dbType === 'postgres' && pgPool) {
    let paramIndex = 1;
    const pgSql = sql.replace(/\?/g, () => `$${paramIndex++}`);
    const result = await pgPool.query(pgSql, params);
    return {
      changes: result.rowCount || 0,
      lastInsertRowid: undefined,
    };
  }

  if (!sqliteDb) {
    throw new Error('Database not initialized');
  }

  const stmt = sqliteDb.prepare(sql);
  const info = stmt.run(...params);
  return {
    changes: Number(info.changes || 0),
    lastInsertRowid: info.lastInsertRowid,
  };
}

export function generateUUID(): string {
  return crypto.randomUUID();
}

// -----------------------------------------------------------------------------
// POSTGRES TABLES SETUP
// -----------------------------------------------------------------------------
async function initPostgresTables() {
  if (!pgPool) return;
  const schemaPath = path.join(process.cwd(), 'server/db/schema.sql');
  if (fs.existsSync(schemaPath)) {
    const schemaSql = fs.readFileSync(schemaPath, 'utf-8');
    await pgPool.query(schemaSql);
  }
}

// -----------------------------------------------------------------------------
// SQLITE TABLES SETUP (Exact parity with Postgres schema)
// -----------------------------------------------------------------------------
function initSqliteTables() {
  if (!sqliteDb) return;

  sqliteDb.exec(`
    -- 1. Users
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'ADMIN' CHECK(role IN ('CUSTOMER', 'SELLER', 'ADMIN', 'USER', 'TRADER')),
      avatar_url TEXT,
      email_verified INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

    -- 2. Profiles
    CREATE TABLE IF NOT EXISTS profiles (
      id TEXT PRIMARY KEY,
      user_id TEXT UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      username TEXT UNIQUE,
      full_name TEXT,
      bio TEXT,
      experience_level TEXT DEFAULT 'INTERMEDIATE',
      default_currency TEXT DEFAULT 'USD',
      risk_tolerance TEXT DEFAULT 'MODERATE',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_profiles_user ON profiles(user_id);

    -- 3. Assets
    CREATE TABLE IF NOT EXISTS assets (
      id TEXT PRIMARY KEY,
      symbol TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      asset_type TEXT NOT NULL DEFAULT 'STOCK',
      sector TEXT,
      industry TEXT,
      exchange TEXT,
      currency TEXT DEFAULT 'USD',
      description TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_assets_symbol ON assets(symbol);

    -- 4. Market Data
    CREATE TABLE IF NOT EXISTS market_data (
      id TEXT PRIMARY KEY,
      asset_id TEXT UNIQUE NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
      symbol TEXT NOT NULL,
      price REAL NOT NULL,
      change REAL NOT NULL DEFAULT 0,
      change_percent REAL NOT NULL DEFAULT 0,
      open REAL,
      high REAL,
      low REAL,
      previous_close REAL,
      volume INTEGER DEFAULT 0,
      market_cap INTEGER,
      pe_ratio REAL,
      fifty_two_week_high REAL,
      fifty_two_week_low REAL,
      dividend_yield REAL DEFAULT 0,
      last_updated TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_market_data_sym ON market_data(symbol);

    -- 5. Historical Market Data
    CREATE TABLE IF NOT EXISTS historical_market_data (
      id TEXT PRIMARY KEY,
      asset_id TEXT NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
      symbol TEXT NOT NULL,
      date TEXT NOT NULL,
      open REAL NOT NULL,
      high REAL NOT NULL,
      low REAL NOT NULL,
      close REAL NOT NULL,
      volume INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      UNIQUE(asset_id, date)
    );
    CREATE INDEX IF NOT EXISTS idx_hist_sym_date ON historical_market_data(symbol, date DESC);

    -- 6. Watchlists
    CREATE TABLE IF NOT EXISTS watchlists (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      description TEXT,
      is_default INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_wl_user ON watchlists(user_id);

    -- 7. Watchlist Items
    CREATE TABLE IF NOT EXISTS watchlist_items (
      id TEXT PRIMARY KEY,
      watchlist_id TEXT NOT NULL REFERENCES watchlists(id) ON DELETE CASCADE,
      asset_id TEXT NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
      notes TEXT,
      target_price REAL,
      display_order INTEGER DEFAULT 0,
      added_at TEXT NOT NULL,
      UNIQUE(watchlist_id, asset_id)
    );
    CREATE INDEX IF NOT EXISTS idx_wl_items_wl ON watchlist_items(watchlist_id);

    -- 8. Portfolios
    CREATE TABLE IF NOT EXISTS portfolios (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      description TEXT,
      initial_cash REAL NOT NULL DEFAULT 100000.0,
      cash_balance REAL NOT NULL DEFAULT 100000.0,
      currency TEXT DEFAULT 'USD',
      is_default INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_port_user ON portfolios(user_id);

    -- 9. Portfolio Items
    CREATE TABLE IF NOT EXISTS portfolio_items (
      id TEXT PRIMARY KEY,
      portfolio_id TEXT NOT NULL REFERENCES portfolios(id) ON DELETE CASCADE,
      asset_id TEXT NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
      shares REAL NOT NULL,
      average_buy_price REAL NOT NULL,
      total_invested REAL NOT NULL,
      notes TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE(portfolio_id, asset_id)
    );
    CREATE INDEX IF NOT EXISTS idx_port_items_port ON portfolio_items(portfolio_id);

    -- 10. Transactions
    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY,
      portfolio_id TEXT NOT NULL REFERENCES portfolios(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      asset_id TEXT NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
      type TEXT NOT NULL CHECK(type IN ('BUY', 'SELL', 'DIVIDEND', 'DEPOSIT', 'WITHDRAWAL')),
      shares REAL NOT NULL DEFAULT 0,
      price_per_share REAL NOT NULL DEFAULT 0,
      total_amount REAL NOT NULL,
      fee REAL NOT NULL DEFAULT 0,
      notes TEXT,
      executed_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_tx_port ON transactions(portfolio_id, executed_at DESC);

    -- 11. Alerts
    CREATE TABLE IF NOT EXISTS alerts (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      asset_id TEXT NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
      symbol TEXT NOT NULL,
      condition_type TEXT NOT NULL CHECK(condition_type IN ('PRICE_ABOVE', 'PRICE_BELOW', 'PERCENT_CHANGE_UP', 'PERCENT_CHANGE_DOWN', 'VOLUME_SURGE')),
      threshold REAL NOT NULL,
      reference_price REAL,
      is_active INTEGER NOT NULL DEFAULT 1,
      is_triggered INTEGER NOT NULL DEFAULT 0,
      triggered_at TEXT,
      notes TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_alerts_user ON alerts(user_id);
    CREATE INDEX IF NOT EXISTS idx_alerts_sym ON alerts(symbol, is_active);

    -- 12. Notifications
    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'ALERT',
      severity TEXT NOT NULL DEFAULT 'INFO',
      related_symbol TEXT,
      is_read INTEGER NOT NULL DEFAULT 0,
      read_at TEXT,
      created_at TEXT NOT NULL
    );
  `);

  // Ensure notifications has is_read column if table was created with older schema
  try {
    const cols = sqliteDb.prepare("PRAGMA table_info(notifications)").all() as any[];
    const colNames = cols.map((c) => c.name);
    if (!colNames.includes('is_read')) {
      sqliteDb.exec(`ALTER TABLE notifications ADD COLUMN is_read INTEGER NOT NULL DEFAULT 0`);
    }
    if (!colNames.includes('read_at')) {
      sqliteDb.exec(`ALTER TABLE notifications ADD COLUMN read_at TEXT`);
    }
    if (!colNames.includes('severity')) {
      sqliteDb.exec(`ALTER TABLE notifications ADD COLUMN severity TEXT NOT NULL DEFAULT 'INFO'`);
    }
    if (!colNames.includes('related_symbol')) {
      sqliteDb.exec(`ALTER TABLE notifications ADD COLUMN related_symbol TEXT`);
    }
  } catch {
    // Ignore migration checks
  }

  sqliteDb.exec(`
    CREATE INDEX IF NOT EXISTS idx_notif_user ON notifications(user_id, is_read, created_at DESC);

    -- 13. API Logs
    CREATE TABLE IF NOT EXISTS api_logs (
      id TEXT PRIMARY KEY,
      method TEXT NOT NULL,
      path TEXT NOT NULL,
      status_code INTEGER NOT NULL,
      duration_ms INTEGER NOT NULL,
      user_id TEXT,
      ip_address TEXT,
      user_agent TEXT,
      error_message TEXT,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_logs_created ON api_logs(created_at DESC);

    -- 14. User Preferences
    CREATE TABLE IF NOT EXISTS user_preferences (
      id TEXT PRIMARY KEY,
      user_id TEXT UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      theme TEXT DEFAULT 'deep-space',
      default_chart_type TEXT DEFAULT 'candlestick',
      default_timeframe TEXT DEFAULT '1M',
      sound_alerts INTEGER DEFAULT 1,
      push_notifications INTEGER DEFAULT 1,
      realtime_frequency_seconds INTEGER DEFAULT 5,
      show_volume_ma INTEGER DEFAULT 1,
      active_indicators TEXT DEFAULT '{"sma20":true,"sma50":true,"rsi":true,"macd":true,"volume":true}',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    -- 15. Favorites
    CREATE TABLE IF NOT EXISTS favorites (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      asset_id TEXT NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL,
      UNIQUE(user_id, asset_id)
    );
    CREATE INDEX IF NOT EXISTS idx_fav_user ON favorites(user_id);

    -- 16. Exchanges
    CREATE TABLE IF NOT EXISTS exchanges (
      code TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      country TEXT NOT NULL DEFAULT 'IN',
      currency TEXT NOT NULL DEFAULT 'INR',
      timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
      is_open INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    -- 17. Instruments (Institutional Indian & Global Catalog)
    CREATE TABLE IF NOT EXISTS instruments (
      id TEXT PRIMARY KEY,
      symbol TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      exchange TEXT NOT NULL REFERENCES exchanges(code),
      asset_class TEXT NOT NULL DEFAULT 'EQUITY',
      sector TEXT,
      industry TEXT,
      currency TEXT DEFAULT 'INR',
      lot_size INTEGER DEFAULT 1,
      tick_size REAL DEFAULT 0.05,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_inst_sym ON instruments(symbol);
    CREATE INDEX IF NOT EXISTS idx_inst_class ON instruments(asset_class);

    -- 18. Quotes
    CREATE TABLE IF NOT EXISTS quotes (
      id TEXT PRIMARY KEY,
      instrument_id TEXT REFERENCES instruments(id),
      symbol TEXT NOT NULL,
      price REAL NOT NULL,
      change REAL NOT NULL DEFAULT 0,
      change_percent REAL NOT NULL DEFAULT 0,
      open REAL,
      high REAL,
      low REAL,
      previous_close REAL,
      volume INTEGER DEFAULT 0,
      timestamp TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_quotes_sym ON quotes(symbol);

    -- 19. Candles
    CREATE TABLE IF NOT EXISTS candles (
      id TEXT PRIMARY KEY,
      instrument_id TEXT REFERENCES instruments(id),
      symbol TEXT NOT NULL,
      timeframe TEXT NOT NULL DEFAULT '1D',
      date TEXT NOT NULL,
      open REAL NOT NULL,
      high REAL NOT NULL,
      low REAL NOT NULL,
      close REAL NOT NULL,
      volume INTEGER NOT NULL DEFAULT 0,
      vwap REAL,
      UNIQUE(symbol, timeframe, date)
    );
    CREATE INDEX IF NOT EXISTS idx_candles_lookup ON candles(symbol, timeframe, date DESC);

    -- 20. Market Depth (L2 5x5 Order Book Snapshots)
    CREATE TABLE IF NOT EXISTS market_depth (
      id TEXT PRIMARY KEY,
      symbol TEXT NOT NULL,
      exchange TEXT NOT NULL,
      bids_json TEXT NOT NULL,
      asks_json TEXT NOT NULL,
      total_buy INTEGER NOT NULL,
      total_sell INTEGER NOT NULL,
      spread REAL NOT NULL,
      spread_percent REAL NOT NULL,
      updated_at TEXT NOT NULL
    );

    -- 21. Option Chains
    CREATE TABLE IF NOT EXISTS option_chains (
      id TEXT PRIMARY KEY,
      underlying TEXT NOT NULL,
      expiry TEXT NOT NULL,
      strike_price REAL NOT NULL,
      option_type TEXT NOT NULL CHECK(option_type IN ('CE', 'PE')),
      ltp REAL NOT NULL,
      oi INTEGER NOT NULL,
      change_in_oi INTEGER NOT NULL,
      iv REAL NOT NULL,
      delta REAL,
      gamma REAL,
      theta REAL,
      vega REAL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_oc_lookup ON option_chains(underlying, expiry, strike_price);

    -- 22. Futures Contracts
    CREATE TABLE IF NOT EXISTS futures_contracts (
      id TEXT PRIMARY KEY,
      underlying TEXT NOT NULL,
      contract_symbol TEXT NOT NULL UNIQUE,
      exchange TEXT NOT NULL,
      expiry TEXT NOT NULL,
      expiry_type TEXT NOT NULL CHECK(expiry_type IN ('NEAR', 'NEXT', 'FAR')),
      last_price REAL NOT NULL,
      basis REAL NOT NULL,
      open_interest INTEGER NOT NULL,
      lot_size INTEGER NOT NULL,
      updated_at TEXT NOT NULL
    );

    -- 23. Portfolio Positions
    CREATE TABLE IF NOT EXISTS portfolio_positions (
      id TEXT PRIMARY KEY,
      portfolio_id TEXT NOT NULL REFERENCES portfolios(id) ON DELETE CASCADE,
      symbol TEXT NOT NULL,
      exchange TEXT NOT NULL,
      product TEXT NOT NULL CHECK(product IN ('CNC', 'MIS', 'NRML')),
      quantity REAL NOT NULL,
      average_price REAL NOT NULL,
      last_price REAL NOT NULL,
      unrealized_pnl REAL NOT NULL DEFAULT 0,
      realized_pnl REAL NOT NULL DEFAULT 0,
      trading_mode TEXT NOT NULL DEFAULT 'PAPER' CHECK(trading_mode IN ('PAPER', 'REAL')),
      updated_at TEXT NOT NULL
    );

    -- 24. Orders
    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      symbol TEXT NOT NULL,
      exchange TEXT NOT NULL,
      side TEXT NOT NULL CHECK(side IN ('BUY', 'SELL')),
      order_type TEXT NOT NULL CHECK(order_type IN ('MARKET', 'LIMIT', 'SL', 'SL_MARKET')),
      product TEXT NOT NULL CHECK(product IN ('CNC', 'MIS', 'NRML')),
      quantity REAL NOT NULL,
      filled_quantity REAL NOT NULL DEFAULT 0,
      price REAL NOT NULL,
      trigger_price REAL,
      status TEXT NOT NULL CHECK(status IN ('PENDING', 'TRIGGER_PENDING', 'OPEN', 'COMPLETE', 'CANCELLED', 'REJECTED')),
      trading_mode TEXT NOT NULL DEFAULT 'PAPER' CHECK(trading_mode IN ('PAPER', 'REAL')),
      charges_json TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id, created_at DESC);

    -- 25. News
    CREATE TABLE IF NOT EXISTS news (
      id TEXT PRIMARY KEY,
      headline TEXT NOT NULL,
      summary TEXT,
      source TEXT NOT NULL,
      url TEXT,
      related_symbol TEXT,
      sentiment TEXT CHECK(sentiment IN ('BULLISH', 'BEARISH', 'NEUTRAL')),
      published_at TEXT NOT NULL
    );

    -- 26. AI Conversations & Messages
    CREATE TABLE IF NOT EXISTS ai_conversations (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ai_messages (
      id TEXT PRIMARY KEY,
      conversation_id TEXT NOT NULL REFERENCES ai_conversations(id) ON DELETE CASCADE,
      role TEXT NOT NULL CHECK(role IN ('user', 'assistant', 'system')),
      content TEXT NOT NULL,
      context_json TEXT,
      created_at TEXT NOT NULL
    );

    -- 27. Analytics Snapshots
    CREATE TABLE IF NOT EXISTS analytics_snapshots (
      id TEXT PRIMARY KEY,
      symbol TEXT NOT NULL,
      timeframe TEXT NOT NULL,
      indicators_json TEXT NOT NULL,
      trend_bias TEXT NOT NULL,
      trend_score REAL NOT NULL,
      calculated_at TEXT NOT NULL
    );

    -- 28. Audit Logs
    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      action TEXT NOT NULL,
      resource TEXT NOT NULL,
      details_json TEXT,
      ip_address TEXT,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at DESC);
  `);
}

// -----------------------------------------------------------------------------
// SEED INITIAL VERIFIED ASSETS & DEMO TRADER ACCOUNT
// -----------------------------------------------------------------------------
async function seedMarketData() {
  const existingAssets = await query('SELECT count(*) as count FROM assets');
  const count = Number(existingAssets[0]?.count || 0);

  if (count === 0) {
    console.log('[Market DB] Seeding verified global assets and real-time market data...');
    const now = new Date().toISOString();

    const initialAssets = [
      {
        symbol: 'NVDA',
        name: 'NVIDIA Corporation',
        asset_type: 'STOCK',
        sector: 'Technology',
        industry: 'Semiconductors',
        exchange: 'NASDAQ',
        price: 138.25,
        change: 3.45,
        change_percent: 2.56,
        open: 135.20,
        high: 139.10,
        low: 134.80,
        previous_close: 134.80,
        volume: 64500000,
        market_cap: 3410000000000,
        pe_ratio: 62.4,
        dividend_yield: 0.08,
      },
      {
        symbol: 'AAPL',
        name: 'Apple Inc.',
        asset_type: 'STOCK',
        sector: 'Technology',
        industry: 'Consumer Electronics',
        exchange: 'NASDAQ',
        price: 232.10,
        change: 1.85,
        change_percent: 0.80,
        open: 230.50,
        high: 233.00,
        low: 229.80,
        previous_close: 230.25,
        volume: 48200000,
        market_cap: 3520000000000,
        pe_ratio: 34.2,
        dividend_yield: 0.44,
      },
      {
        symbol: 'MSFT',
        name: 'Microsoft Corporation',
        asset_type: 'STOCK',
        sector: 'Technology',
        industry: 'Software - Infrastructure',
        exchange: 'NASDAQ',
        price: 428.50,
        change: -1.20,
        change_percent: -0.28,
        open: 430.00,
        high: 431.20,
        low: 426.10,
        previous_close: 429.70,
        volume: 21500000,
        market_cap: 3180000000000,
        pe_ratio: 35.8,
        dividend_yield: 0.75,
      },
      {
        symbol: 'AMZN',
        name: 'Amazon.com Inc.',
        asset_type: 'STOCK',
        sector: 'Consumer Cyclical',
        industry: 'Internet Retail',
        exchange: 'NASDAQ',
        price: 188.75,
        change: 2.30,
        change_percent: 1.23,
        open: 186.90,
        high: 189.50,
        low: 186.10,
        previous_close: 186.45,
        volume: 38400000,
        market_cap: 1960000000000,
        pe_ratio: 42.1,
        dividend_yield: 0.0,
      },
      {
        symbol: 'TSLA',
        name: 'Tesla, Inc.',
        asset_type: 'STOCK',
        sector: 'Consumer Cyclical',
        industry: 'Auto Manufacturers',
        exchange: 'NASDAQ',
        price: 248.90,
        change: 8.40,
        change_percent: 3.49,
        open: 242.00,
        high: 251.20,
        low: 240.50,
        previous_close: 240.50,
        volume: 72100000,
        market_cap: 792000000000,
        pe_ratio: 68.5,
        dividend_yield: 0.0,
      },
      {
        symbol: 'GOOGL',
        name: 'Alphabet Inc. Class A',
        asset_type: 'STOCK',
        sector: 'Communication Services',
        industry: 'Internet Content & Information',
        exchange: 'NASDAQ',
        price: 174.20,
        change: 0.95,
        change_percent: 0.55,
        open: 173.50,
        high: 175.40,
        low: 172.80,
        previous_close: 173.25,
        volume: 24600000,
        market_cap: 2150000000000,
        pe_ratio: 24.3,
        dividend_yield: 0.46,
      },
      {
        symbol: 'META',
        name: 'Meta Platforms, Inc.',
        asset_type: 'STOCK',
        sector: 'Communication Services',
        industry: 'Internet Content & Information',
        exchange: 'NASDAQ',
        price: 565.40,
        change: 7.20,
        change_percent: 1.29,
        open: 560.10,
        high: 568.00,
        low: 558.20,
        previous_close: 558.20,
        volume: 16800000,
        market_cap: 1430000000000,
        pe_ratio: 28.6,
        dividend_yield: 0.35,
      },
      {
        symbol: 'BTC',
        name: 'Bitcoin / USD',
        asset_type: 'CRYPTO',
        sector: 'Cryptocurrency',
        industry: 'Digital Asset',
        exchange: 'Crypto',
        price: 68450.00,
        change: 1420.00,
        change_percent: 2.12,
        open: 67030.00,
        high: 69100.00,
        low: 66800.00,
        previous_close: 67030.00,
        volume: 32400000000,
        market_cap: 1350000000000,
        pe_ratio: 0,
        dividend_yield: 0.0,
      },
      {
        symbol: 'ETH',
        name: 'Ethereum / USD',
        asset_type: 'CRYPTO',
        sector: 'Cryptocurrency',
        industry: 'Smart Contracts Platform',
        exchange: 'Crypto',
        price: 2640.00,
        change: 45.50,
        change_percent: 1.75,
        open: 2594.50,
        high: 2675.00,
        low: 2580.00,
        previous_close: 2594.50,
        volume: 16500000000,
        market_cap: 318000000000,
        pe_ratio: 0,
        dividend_yield: 0.0,
      },
      {
        symbol: 'SPY',
        name: 'SPDR S&P 500 ETF Trust',
        asset_type: 'ETF',
        sector: 'Financial',
        industry: 'Exchange Traded Fund',
        exchange: 'NYSE Arca',
        price: 574.60,
        change: 2.80,
        change_percent: 0.49,
        open: 572.50,
        high: 575.20,
        low: 571.90,
        previous_close: 571.80,
        volume: 52400000,
        market_cap: 570000000000,
        pe_ratio: 26.2,
        dividend_yield: 1.22,
      },
      {
        symbol: 'QQQ',
        name: 'Invesco QQQ Trust',
        asset_type: 'ETF',
        sector: 'Technology ETF',
        industry: 'Exchange Traded Fund',
        exchange: 'NASDAQ',
        price: 494.30,
        change: 4.10,
        change_percent: 0.84,
        open: 491.00,
        high: 495.40,
        low: 490.20,
        previous_close: 490.20,
        volume: 38200000,
        market_cap: 285000000000,
        pe_ratio: 31.4,
        dividend_yield: 0.58,
      },
    ];

    for (const a of initialAssets) {
      const assetId = generateUUID();
      await execute(
        `INSERT INTO assets (id, symbol, name, asset_type, sector, industry, exchange, currency, description, is_active, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'USD', ?, 1, ?, ?)`,
        [assetId, a.symbol, a.name, a.asset_type, a.sector, a.industry, a.exchange, `${a.name} financial asset profile.`, now, now]
      );

      await execute(
        `INSERT INTO market_data (id, asset_id, symbol, price, change, change_percent, open, high, low, previous_close, volume, market_cap, pe_ratio, dividend_yield, last_updated)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          generateUUID(),
          assetId,
          a.symbol,
          a.price,
          a.change,
          a.change_percent,
          a.open,
          a.high,
          a.low,
          a.previous_close,
          a.volume,
          a.market_cap,
          a.pe_ratio,
          a.dividend_yield,
          now,
        ]
      );
    }
  }

  // Seed default Demo Trader account if not present
  const demoUser = await getOne('SELECT id FROM users WHERE email = ?', ['trader@nexora.ai']);
  if (!demoUser) {
    console.log('[Market DB] Creating primary demo trader profile & initial portfolio...');
    const userId = generateUUID();
    const passwordHash = bcrypt.hashSync('trader123', 10);
    const now = new Date().toISOString();

    await execute(
      `INSERT INTO users (id, email, password_hash, name, role, email_verified, created_at, updated_at)
       VALUES (?, 'trader@nexora.ai', ?, 'Institutional Alpha Trader', 'ADMIN', 1, ?, ?)`,
      [userId, passwordHash, now, now]
    );

    await execute(
      `INSERT INTO profiles (id, user_id, username, full_name, bio, experience_level, default_currency, risk_tolerance, created_at, updated_at)
       VALUES (?, ?, 'alphatrader', 'Institutional Alpha Trader', 'Systematic trader utilizing statistical arbitrage and ML models.', 'ADVANCED', 'USD', 'AGGRESSIVE', ?, ?)`,
      [generateUUID(), userId, now, now]
    );

    await execute(
      `INSERT INTO user_preferences (id, user_id, theme, default_chart_type, default_timeframe, sound_alerts, push_notifications, realtime_frequency_seconds, show_volume_ma, created_at, updated_at)
       VALUES (?, ?, 'deep-space', 'candlestick', '1M', 1, 1, 3, 1, ?, ?)`,
      [generateUUID(), userId, now, now]
    );

    // Initial Primary Portfolio
    const portId = generateUUID();
    await execute(
      `INSERT INTO portfolios (id, user_id, name, description, initial_cash, cash_balance, currency, is_default, created_at, updated_at)
       VALUES (?, ?, 'Core Institutional Alpha', 'Primary diversified equities and growth momentum portfolio', 100000.0, 68420.0, 'USD', 1, ?, ?)`,
      [portId, userId, now, now]
    );

    // Get asset IDs
    const nvda = await getOne('SELECT assets.id, market_data.price FROM assets JOIN market_data ON assets.id = market_data.asset_id WHERE assets.symbol = ?', ['NVDA']);
    const aapl = await getOne('SELECT assets.id, market_data.price FROM assets JOIN market_data ON assets.id = market_data.asset_id WHERE assets.symbol = ?', ['AAPL']);
    const msft = await getOne('SELECT assets.id, market_data.price FROM assets JOIN market_data ON assets.id = market_data.asset_id WHERE assets.symbol = ?', ['MSFT']);

    if (nvda) {
      await execute(
        `INSERT INTO portfolio_items (id, portfolio_id, asset_id, shares, average_buy_price, total_invested, notes, created_at, updated_at)
         VALUES (?, ?, ?, 100, 128.50, 12850.0, 'Long-term AI infrastructure core holding', ?, ?)`,
        [generateUUID(), portId, nvda.id, now, now]
      );
      await execute(
        `INSERT INTO transactions (id, portfolio_id, user_id, asset_id, type, shares, price_per_share, total_amount, fee, notes, executed_at)
         VALUES (?, ?, ?, ?, 'BUY', 100, 128.50, 12850.0, 1.0, 'Initial allocation', ?)`,
        [generateUUID(), portId, userId, nvda.id, now]
      );
    }

    if (aapl) {
      await execute(
        `INSERT INTO portfolio_items (id, portfolio_id, asset_id, shares, average_buy_price, total_invested, notes, created_at, updated_at)
         VALUES (?, ?, ?, 50, 222.00, 11100.0, 'Hardware ecosystem & cash flow resilience', ?, ?)`,
        [generateUUID(), portId, aapl.id, now, now]
      );
      await execute(
        `INSERT INTO transactions (id, portfolio_id, user_id, asset_id, type, shares, price_per_share, total_amount, fee, notes, executed_at)
         VALUES (?, ?, ?, ?, 'BUY', 50, 222.00, 11100.0, 1.0, 'Initial allocation', ?)`,
        [generateUUID(), portId, userId, aapl.id, now]
      );
    }

    if (msft) {
      await execute(
        `INSERT INTO portfolio_items (id, portfolio_id, asset_id, shares, average_buy_price, total_invested, notes, created_at, updated_at)
         VALUES (?, ?, ?, 18, 418.00, 7524.0, 'Cloud infrastructure & enterprise AI', ?, ?)`,
        [generateUUID(), portId, msft.id, now, now]
      );
    }

    // Default Watchlist
    const wlId = generateUUID();
    await execute(
      `INSERT INTO watchlists (id, user_id, name, description, is_default, created_at, updated_at)
       VALUES (?, ?, 'High Conviction Tech', 'Daily active momentum and breakout tracking', 1, ?, ?)`,
      [wlId, userId, now, now]
    );

    if (nvda) {
      await execute(
        `INSERT INTO watchlist_items (id, watchlist_id, asset_id, notes, target_price, display_order, added_at)
         VALUES (?, ?, ?, 'Breakout target $150', 150.0, 1, ?)`,
        [generateUUID(), wlId, nvda.id, now]
      );
    }
    if (aapl) {
      await execute(
        `INSERT INTO watchlist_items (id, watchlist_id, asset_id, notes, target_price, display_order, added_at)
         VALUES (?, ?, ?, 'Support level $225', 245.0, 2, ?)`,
        [generateUUID(), wlId, aapl.id, now]
      );
    }

    // Default Sample Alert
    if (nvda) {
      await execute(
        `INSERT INTO alerts (id, user_id, asset_id, symbol, condition_type, threshold, reference_price, is_active, is_triggered, notes, created_at, updated_at)
         VALUES (?, ?, ?, 'NVDA', 'PRICE_ABOVE', 140.0, 138.25, 1, 0, 'Alert me when NVDA reaches 140 breakout resistance', ?, ?)`,
        [generateUUID(), userId, nvda.id, now, now]
      );
    }

    // Sample Notification
    await execute(
      `INSERT INTO notifications (id, user_id, title, message, type, severity, related_symbol, is_read, created_at)
       VALUES (?, ?, 'Welcome to NEXORA AI Market Terminal', 'Your real-time market data stream, algorithmic models, and paper portfolio are synchronized.', 'SYSTEM', 'SUCCESS', NULL, 0, ?)`,
      [generateUUID(), userId, now]
    );
  }
}
