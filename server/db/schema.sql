-- ==============================================================================
-- MARKET PLATFORM PRODUCTION DATABASE SCHEMA (POSTGRESQL / SUPABASE COMPATIBLE)
-- ==============================================================================

-- Enable UUID extension if supported
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. USERS TABLE
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  name VARCHAR(255) NOT NULL,
  role VARCHAR(50) NOT NULL DEFAULT 'USER' CHECK(role IN ('USER', 'TRADER', 'ADMIN')),
  avatar_url TEXT,
  email_verified BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- 2. PROFILES TABLE
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  username VARCHAR(100) UNIQUE,
  full_name VARCHAR(255),
  bio TEXT,
  experience_level VARCHAR(50) DEFAULT 'INTERMEDIATE' CHECK(experience_level IN ('BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'PRO')),
  default_currency VARCHAR(10) DEFAULT 'USD',
  risk_tolerance VARCHAR(50) DEFAULT 'MODERATE' CHECK(risk_tolerance IN ('CONSERVATIVE', 'MODERATE', 'AGGRESSIVE')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_profiles_user_id ON profiles(user_id);

-- 3. ASSETS TABLE
CREATE TABLE IF NOT EXISTS assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  symbol VARCHAR(20) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  asset_type VARCHAR(50) NOT NULL DEFAULT 'STOCK' CHECK(asset_type IN ('STOCK', 'CRYPTO', 'ETF', 'COMMODITY', 'FOREX')),
  sector VARCHAR(100),
  industry VARCHAR(100),
  exchange VARCHAR(50),
  currency VARCHAR(10) DEFAULT 'USD',
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_assets_symbol ON assets(symbol);
CREATE INDEX IF NOT EXISTS idx_assets_type ON assets(asset_type);

-- 4. MARKET_DATA TABLE (Latest quotes & stats)
CREATE TABLE IF NOT EXISTS market_data (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_id UUID UNIQUE NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
  symbol VARCHAR(20) NOT NULL,
  price NUMERIC(18, 4) NOT NULL,
  change NUMERIC(18, 4) NOT NULL DEFAULT 0,
  change_percent NUMERIC(10, 4) NOT NULL DEFAULT 0,
  open NUMERIC(18, 4),
  high NUMERIC(18, 4),
  low NUMERIC(18, 4),
  previous_close NUMERIC(18, 4),
  volume BIGINT DEFAULT 0,
  market_cap BIGINT,
  pe_ratio NUMERIC(10, 2),
  fifty_two_week_high NUMERIC(18, 4),
  fifty_two_week_low NUMERIC(18, 4),
  dividend_yield NUMERIC(10, 4) DEFAULT 0,
  last_updated TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_market_data_symbol ON market_data(symbol);

-- 5. HISTORICAL_MARKET_DATA TABLE (Candles / OHLCV)
CREATE TABLE IF NOT EXISTS historical_market_data (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_id UUID NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
  symbol VARCHAR(20) NOT NULL,
  date DATE NOT NULL,
  open NUMERIC(18, 4) NOT NULL,
  high NUMERIC(18, 4) NOT NULL,
  low NUMERIC(18, 4) NOT NULL,
  close NUMERIC(18, 4) NOT NULL,
  volume BIGINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(asset_id, date)
);
CREATE INDEX IF NOT EXISTS idx_historical_symbol_date ON historical_market_data(symbol, date DESC);

-- 6. WATCHLISTS TABLE
CREATE TABLE IF NOT EXISTS watchlists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(150) NOT NULL,
  description TEXT,
  is_default BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_watchlists_user ON watchlists(user_id);

-- 7. WATCHLIST_ITEMS TABLE
CREATE TABLE IF NOT EXISTS watchlist_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  watchlist_id UUID NOT NULL REFERENCES watchlists(id) ON DELETE CASCADE,
  asset_id UUID NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
  notes TEXT,
  target_price NUMERIC(18, 4),
  display_order INT DEFAULT 0,
  added_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(watchlist_id, asset_id)
);
CREATE INDEX IF NOT EXISTS idx_watchlist_items_wl ON watchlist_items(watchlist_id);

-- 8. PORTFOLIOS TABLE
CREATE TABLE IF NOT EXISTS portfolios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(150) NOT NULL,
  description TEXT,
  initial_cash NUMERIC(18, 4) NOT NULL DEFAULT 100000.00,
  cash_balance NUMERIC(18, 4) NOT NULL DEFAULT 100000.00,
  currency VARCHAR(10) DEFAULT 'USD',
  is_default BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_portfolios_user ON portfolios(user_id);

-- 9. PORTFOLIO_ITEMS TABLE (Holdings)
CREATE TABLE IF NOT EXISTS portfolio_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  portfolio_id UUID NOT NULL REFERENCES portfolios(id) ON DELETE CASCADE,
  asset_id UUID NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
  shares NUMERIC(18, 6) NOT NULL,
  average_buy_price NUMERIC(18, 4) NOT NULL,
  total_invested NUMERIC(18, 4) NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(portfolio_id, asset_id)
);
CREATE INDEX IF NOT EXISTS idx_portfolio_items_port ON portfolio_items(portfolio_id);

-- 10. TRANSACTIONS TABLE
CREATE TABLE IF NOT EXISTS transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  portfolio_id UUID NOT NULL REFERENCES portfolios(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  asset_id UUID NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
  type VARCHAR(20) NOT NULL CHECK(type IN ('BUY', 'SELL', 'DIVIDEND', 'DEPOSIT', 'WITHDRAWAL')),
  shares NUMERIC(18, 6) NOT NULL DEFAULT 0,
  price_per_share NUMERIC(18, 4) NOT NULL DEFAULT 0,
  total_amount NUMERIC(18, 4) NOT NULL,
  fee NUMERIC(18, 4) NOT NULL DEFAULT 0,
  notes TEXT,
  executed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_transactions_port ON transactions(portfolio_id, executed_at DESC);
CREATE INDEX IF NOT EXISTS idx_transactions_user ON transactions(user_id);

-- 11. ALERTS TABLE
CREATE TABLE IF NOT EXISTS alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  asset_id UUID NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
  symbol VARCHAR(20) NOT NULL,
  condition_type VARCHAR(50) NOT NULL CHECK(condition_type IN ('PRICE_ABOVE', 'PRICE_BELOW', 'PERCENT_CHANGE_UP', 'PERCENT_CHANGE_DOWN', 'VOLUME_SURGE')),
  threshold NUMERIC(18, 4) NOT NULL,
  reference_price NUMERIC(18, 4),
  is_active BOOLEAN NOT NULL DEFAULT true,
  is_triggered BOOLEAN NOT NULL DEFAULT false,
  triggered_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_alerts_user ON alerts(user_id);
CREATE INDEX IF NOT EXISTS idx_alerts_active ON alerts(is_active, symbol);

-- 12. NOTIFICATIONS TABLE
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  type VARCHAR(50) NOT NULL DEFAULT 'ALERT' CHECK(type IN ('ALERT', 'ORDER', 'PORTFOLIO', 'MARKET', 'SYSTEM')),
  severity VARCHAR(20) NOT NULL DEFAULT 'INFO' CHECK(severity IN ('INFO', 'SUCCESS', 'WARNING', 'ERROR')),
  related_symbol VARCHAR(20),
  is_read BOOLEAN NOT NULL DEFAULT false,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read, created_at DESC);

-- 13. API_LOGS TABLE
CREATE TABLE IF NOT EXISTS api_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  method VARCHAR(10) NOT NULL,
  path VARCHAR(500) NOT NULL,
  status_code INT NOT NULL,
  duration_ms INT NOT NULL,
  user_id UUID,
  ip_address VARCHAR(100),
  user_agent TEXT,
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_api_logs_created ON api_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_api_logs_path ON api_logs(path);

-- 14. USER_PREFERENCES TABLE
CREATE TABLE IF NOT EXISTS user_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  theme VARCHAR(50) DEFAULT 'deep-space',
  default_chart_type VARCHAR(50) DEFAULT 'candlestick',
  default_timeframe VARCHAR(20) DEFAULT '1M',
  sound_alerts BOOLEAN DEFAULT true,
  push_notifications BOOLEAN DEFAULT true,
  realtime_frequency_seconds INT DEFAULT 5,
  show_volume_ma BOOLEAN DEFAULT true,
  active_indicators JSONB DEFAULT '{"sma20": true, "sma50": true, "rsi": true, "macd": true, "volume": true}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_user_preferences_user ON user_preferences(user_id);

-- 15. FAVORITES TABLE
CREATE TABLE IF NOT EXISTS favorites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  asset_id UUID NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, asset_id)
);
CREATE INDEX IF NOT EXISTS idx_favorites_user ON favorites(user_id);

-- 16. EXCHANGES TABLE
CREATE TABLE IF NOT EXISTS exchanges (
  code VARCHAR(20) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  country VARCHAR(10) NOT NULL DEFAULT 'IN',
  currency VARCHAR(10) NOT NULL DEFAULT 'INR',
  timezone VARCHAR(50) NOT NULL DEFAULT 'Asia/Kolkata',
  is_open BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 17. INSTRUMENTS TABLE
CREATE TABLE IF NOT EXISTS instruments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  symbol VARCHAR(50) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  exchange VARCHAR(20) NOT NULL REFERENCES exchanges(code),
  asset_class VARCHAR(50) NOT NULL DEFAULT 'EQUITY',
  sector VARCHAR(100),
  industry VARCHAR(100),
  currency VARCHAR(10) DEFAULT 'INR',
  lot_size INT DEFAULT 1,
  tick_size NUMERIC(10, 4) DEFAULT 0.05,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_instruments_sym ON instruments(symbol);
CREATE INDEX IF NOT EXISTS idx_instruments_class ON instruments(asset_class);

-- 18. QUOTES TABLE
CREATE TABLE IF NOT EXISTS quotes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  instrument_id UUID REFERENCES instruments(id),
  symbol VARCHAR(50) NOT NULL,
  price NUMERIC(18, 4) NOT NULL,
  change NUMERIC(18, 4) NOT NULL DEFAULT 0,
  change_percent NUMERIC(10, 4) NOT NULL DEFAULT 0,
  open NUMERIC(18, 4),
  high NUMERIC(18, 4),
  low NUMERIC(18, 4),
  previous_close NUMERIC(18, 4),
  volume BIGINT DEFAULT 0,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_quotes_symbol ON quotes(symbol);

-- 19. CANDLES TABLE
CREATE TABLE IF NOT EXISTS candles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  instrument_id UUID REFERENCES instruments(id),
  symbol VARCHAR(50) NOT NULL,
  timeframe VARCHAR(20) NOT NULL DEFAULT '1D',
  date VARCHAR(50) NOT NULL,
  open NUMERIC(18, 4) NOT NULL,
  high NUMERIC(18, 4) NOT NULL,
  low NUMERIC(18, 4) NOT NULL,
  close NUMERIC(18, 4) NOT NULL,
  volume BIGINT NOT NULL DEFAULT 0,
  vwap NUMERIC(18, 4),
  UNIQUE(symbol, timeframe, date)
);
CREATE INDEX IF NOT EXISTS idx_candles_lookup_pg ON candles(symbol, timeframe, date DESC);

-- 20. MARKET DEPTH TABLE
CREATE TABLE IF NOT EXISTS market_depth (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  symbol VARCHAR(50) NOT NULL,
  exchange VARCHAR(20) NOT NULL,
  bids_json JSONB NOT NULL,
  asks_json JSONB NOT NULL,
  total_buy BIGINT NOT NULL,
  total_sell BIGINT NOT NULL,
  spread NUMERIC(18, 4) NOT NULL,
  spread_percent NUMERIC(10, 4) NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 21. OPTION CHAINS TABLE
CREATE TABLE IF NOT EXISTS option_chains (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  underlying VARCHAR(50) NOT NULL,
  expiry VARCHAR(50) NOT NULL,
  strike_price NUMERIC(18, 4) NOT NULL,
  option_type VARCHAR(10) NOT NULL CHECK(option_type IN ('CE', 'PE')),
  ltp NUMERIC(18, 4) NOT NULL,
  oi BIGINT NOT NULL,
  change_in_oi BIGINT NOT NULL,
  iv NUMERIC(10, 4) NOT NULL,
  delta NUMERIC(10, 4),
  gamma NUMERIC(10, 6),
  theta NUMERIC(10, 4),
  vega NUMERIC(10, 4),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_option_chains_lookup ON option_chains(underlying, expiry, strike_price);

-- 22. FUTURES CONTRACTS TABLE
CREATE TABLE IF NOT EXISTS futures_contracts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  underlying VARCHAR(50) NOT NULL,
  contract_symbol VARCHAR(100) NOT NULL UNIQUE,
  exchange VARCHAR(20) NOT NULL,
  expiry VARCHAR(50) NOT NULL,
  expiry_type VARCHAR(20) NOT NULL CHECK(expiry_type IN ('NEAR', 'NEXT', 'FAR')),
  last_price NUMERIC(18, 4) NOT NULL,
  basis NUMERIC(18, 4) NOT NULL,
  open_interest BIGINT NOT NULL,
  lot_size INT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 23. PORTFOLIO POSITIONS TABLE
CREATE TABLE IF NOT EXISTS portfolio_positions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  portfolio_id UUID NOT NULL REFERENCES portfolios(id) ON DELETE CASCADE,
  symbol VARCHAR(50) NOT NULL,
  exchange VARCHAR(20) NOT NULL,
  product VARCHAR(20) NOT NULL CHECK(product IN ('CNC', 'MIS', 'NRML')),
  quantity NUMERIC(18, 4) NOT NULL,
  average_price NUMERIC(18, 4) NOT NULL,
  last_price NUMERIC(18, 4) NOT NULL,
  unrealized_pnl NUMERIC(18, 4) NOT NULL DEFAULT 0,
  realized_pnl NUMERIC(18, 4) NOT NULL DEFAULT 0,
  trading_mode VARCHAR(20) NOT NULL DEFAULT 'PAPER' CHECK(trading_mode IN ('PAPER', 'REAL')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 24. ORDERS TABLE
CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  symbol VARCHAR(50) NOT NULL,
  exchange VARCHAR(20) NOT NULL,
  side VARCHAR(10) NOT NULL CHECK(side IN ('BUY', 'SELL')),
  order_type VARCHAR(20) NOT NULL CHECK(order_type IN ('MARKET', 'LIMIT', 'SL', 'SL_MARKET')),
  product VARCHAR(20) NOT NULL CHECK(product IN ('CNC', 'MIS', 'NRML')),
  quantity NUMERIC(18, 4) NOT NULL,
  filled_quantity NUMERIC(18, 4) NOT NULL DEFAULT 0,
  price NUMERIC(18, 4) NOT NULL,
  trigger_price NUMERIC(18, 4),
  status VARCHAR(50) NOT NULL CHECK(status IN ('PENDING', 'TRIGGER_PENDING', 'OPEN', 'COMPLETE', 'CANCELLED', 'REJECTED')),
  trading_mode VARCHAR(20) NOT NULL DEFAULT 'PAPER' CHECK(trading_mode IN ('PAPER', 'REAL')),
  charges_json JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_orders_user_pg ON orders(user_id, created_at DESC);

-- 25. NEWS TABLE
CREATE TABLE IF NOT EXISTS news (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  headline TEXT NOT NULL,
  summary TEXT,
  source VARCHAR(100) NOT NULL,
  url TEXT,
  related_symbol VARCHAR(50),
  sentiment VARCHAR(20) CHECK(sentiment IN ('BULLISH', 'BEARISH', 'NEUTRAL')),
  published_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 26. AI CONVERSATIONS & MESSAGES
CREATE TABLE IF NOT EXISTS ai_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ai_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES ai_conversations(id) ON DELETE CASCADE,
  role VARCHAR(20) NOT NULL CHECK(role IN ('user', 'assistant', 'system')),
  content TEXT NOT NULL,
  context_json JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 27. ANALYTICS SNAPSHOTS TABLE
CREATE TABLE IF NOT EXISTS analytics_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  symbol VARCHAR(50) NOT NULL,
  timeframe VARCHAR(20) NOT NULL,
  indicators_json JSONB NOT NULL,
  trend_bias VARCHAR(50) NOT NULL,
  trend_score NUMERIC(10, 2) NOT NULL,
  calculated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 28. AUDIT LOGS TABLE
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID,
  action VARCHAR(100) NOT NULL,
  resource VARCHAR(100) NOT NULL,
  details_json JSONB,
  ip_address VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_pg ON audit_logs(created_at DESC);

