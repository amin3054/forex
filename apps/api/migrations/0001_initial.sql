-- Forex Intelligence Cockpit — initial D1 schema
-- Architecture-only migration. Validate locally before applying to any remote database.
PRAGMA foreign_keys = ON;

CREATE TABLE admin_account (
  singleton_id INTEGER PRIMARY KEY CHECK (singleton_id = 1),
  email TEXT NOT NULL,
  email_verified_at INTEGER,
  totp_secret_ciphertext TEXT,
  totp_enabled_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE UNIQUE INDEX admin_account_email_unique ON admin_account(lower(email));

CREATE TABLE app_settings (
  singleton_id INTEGER PRIMARY KEY CHECK (singleton_id = 1),
  timezone TEXT NOT NULL DEFAULT 'Asia/Tehran',
  quiet_start_local TEXT NOT NULL DEFAULT '23:00',
  quiet_end_local TEXT NOT NULL DEFAULT '11:30',
  alert_info_enabled INTEGER NOT NULL DEFAULT 1 CHECK (alert_info_enabled IN (0, 1)),
  alert_warning_enabled INTEGER NOT NULL DEFAULT 1 CHECK (alert_warning_enabled IN (0, 1)),
  alert_critical_enabled INTEGER NOT NULL DEFAULT 1 CHECK (alert_critical_enabled IN (0, 1)),
  updated_at INTEGER NOT NULL
);
INSERT INTO app_settings (singleton_id, updated_at) VALUES (1, unixepoch());

CREATE TABLE auth_challenges (
  challenge_id TEXT PRIMARY KEY,
  otp_hmac TEXT NOT NULL,
  otp_salt TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  attempt_count INTEGER NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
  consumed_at INTEGER,
  created_at INTEGER NOT NULL,
  request_fingerprint_hash TEXT
);
CREATE INDEX auth_challenges_expiry_idx ON auth_challenges(expires_at);

CREATE TABLE auth_sessions (
  session_token_hash TEXT PRIMARY KEY,
  csrf_token_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  last_seen_at INTEGER NOT NULL,
  revoked_at INTEGER
);
CREATE INDEX auth_sessions_expiry_idx ON auth_sessions(expires_at);

CREATE TABLE sources (
  source_id TEXT PRIMARY KEY,
  display_name TEXT NOT NULL,
  source_kind TEXT NOT NULL CHECK (source_kind IN ('official', 'news', 'calendar')),
  primary_language TEXT NOT NULL CHECK (primary_language IN ('en', 'fa', 'zh', 'ja', 'und')),
  access_mode TEXT NOT NULL DEFAULT 'unverified' CHECK (access_mode IN ('unverified', 'public_feed', 'public_api', 'licensed', 'disabled')),
  access_approved_at INTEGER,
  requested_poll_seconds INTEGER NOT NULL DEFAULT 60 CHECK (requested_poll_seconds >= 60),
  approved_poll_seconds INTEGER CHECK (approved_poll_seconds IS NULL OR approved_poll_seconds >= 60),
  is_enabled INTEGER NOT NULL DEFAULT 0 CHECK (is_enabled IN (0, 1)),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX sources_enabled_kind_idx ON sources(is_enabled, source_kind);

INSERT INTO sources (source_id, display_name, source_kind, primary_language, created_at, updated_at) VALUES
  ('fed', 'FED', 'official', 'en', unixepoch(), unixepoch()),
  ('ecb', 'ECB', 'official', 'en', unixepoch(), unixepoch()),
  ('boj', 'BOJ', 'official', 'en', unixepoch(), unixepoch()),
  ('bls', 'BLS', 'official', 'en', unixepoch(), unixepoch()),
  ('bea', 'BEA', 'official', 'en', unixepoch(), unixepoch()),
  ('eia', 'EIA', 'official', 'en', unixepoch(), unixepoch()),
  ('fred', 'FRED', 'official', 'en', unixepoch(), unixepoch()),
  ('bis', 'BIS', 'official', 'en', unixepoch(), unixepoch()),
  ('opec', 'OPEC', 'official', 'en', unixepoch(), unixepoch()),
  ('reuters', 'Reuters', 'news', 'en', unixepoch(), unixepoch()),
  ('bloomberg', 'Bloomberg', 'news', 'en', unixepoch(), unixepoch()),
  ('cnbc', 'CNBC', 'news', 'en', unixepoch(), unixepoch()),
  ('ap', 'AP', 'news', 'en', unixepoch(), unixepoch()),
  ('financial-times', 'Financial Times', 'news', 'en', unixepoch(), unixepoch()),
  ('forex-factory', 'Forex Factory', 'calendar', 'en', unixepoch(), unixepoch()),
  ('trading-economics', 'Trading Economics', 'calendar', 'en', unixepoch(), unixepoch()),
  ('quants-wire', 'Quants Wire', 'news', 'en', unixepoch(), unixepoch());

CREATE TABLE source_health (
  source_id TEXT PRIMARY KEY REFERENCES sources(source_id) ON DELETE CASCADE,
  last_checked_at INTEGER,
  last_success_at INTEGER,
  last_http_status INTEGER,
  last_error_code TEXT,
  consecutive_failures INTEGER NOT NULL DEFAULT 0 CHECK (consecutive_failures >= 0),
  etag TEXT,
  last_modified TEXT,
  updated_at INTEGER NOT NULL
);

CREATE TABLE news_items (
  news_id TEXT PRIMARY KEY,
  source_id TEXT NOT NULL REFERENCES sources(source_id),
  source_item_key TEXT,
  canonical_url TEXT NOT NULL,
  title_original TEXT NOT NULL,
  language TEXT NOT NULL CHECK (language IN ('en', 'fa', 'zh')),
  published_at INTEGER,
  fetched_at INTEGER NOT NULL,
  content_hash TEXT NOT NULL,
  authorized_excerpt TEXT,
  title_fa TEXT,
  summary_fa TEXT CHECK (summary_fa IS NULL OR length(summary_fa) <= 1200),
  relevance_bp INTEGER CHECK (relevance_bp IS NULL OR relevance_bp BETWEEN 0 AND 10000),
  translation_model_id TEXT,
  analysis_schema_version TEXT,
  created_at INTEGER NOT NULL,
  UNIQUE (source_id, canonical_url)
);
CREATE INDEX news_items_published_idx ON news_items(published_at DESC, news_id);
CREATE INDEX news_items_source_published_idx ON news_items(source_id, published_at DESC);

CREATE TABLE stories (
  story_id TEXT PRIMARY KEY,
  title_fa TEXT NOT NULL CHECK (length(title_fa) <= 240),
  state TEXT NOT NULL DEFAULT 'active' CHECK (state IN ('active', 'quiet', 'closed')),
  first_seen_at INTEGER NOT NULL,
  last_updated_at INTEGER NOT NULL,
  last_member_published_at INTEGER
);
CREATE INDEX stories_activity_idx ON stories(state, last_updated_at DESC);

CREATE TABLE story_news (
  story_id TEXT NOT NULL REFERENCES stories(story_id) ON DELETE CASCADE,
  news_id TEXT NOT NULL REFERENCES news_items(news_id) ON DELETE CASCADE,
  membership_bp INTEGER NOT NULL CHECK (membership_bp BETWEEN 0 AND 10000),
  linked_at INTEGER NOT NULL,
  PRIMARY KEY (story_id, news_id)
) WITHOUT ROWID;
CREATE INDEX story_news_by_news_idx ON story_news(news_id);

CREATE TABLE market_assets (
  asset_id INTEGER PRIMARY KEY,
  symbol TEXT NOT NULL UNIQUE,
  asset_class TEXT NOT NULL CHECK (asset_class IN ('forex', 'index', 'metal', 'energy', 'indicator')),
  base_currency TEXT CHECK (base_currency IS NULL OR base_currency IN ('USD', 'EUR', 'JPY')),
  quote_currency TEXT CHECK (quote_currency IS NULL OR quote_currency IN ('USD', 'EUR', 'JPY')),
  broker_symbol TEXT,
  price_scale INTEGER CHECK (price_scale IS NULL OR price_scale > 0),
  is_enabled INTEGER NOT NULL DEFAULT 1 CHECK (is_enabled IN (0, 1)),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

INSERT INTO market_assets (asset_id, symbol, asset_class, base_currency, quote_currency, created_at, updated_at) VALUES
  (1, 'EURUSD', 'forex', 'EUR', 'USD', unixepoch(), unixepoch()),
  (2, 'USDJPY', 'forex', 'USD', 'JPY', unixepoch(), unixepoch()),
  (3, 'EURJPY', 'forex', 'EUR', 'JPY', unixepoch(), unixepoch()),
  (4, 'US30', 'index', 'USD', NULL, unixepoch(), unixepoch()),
  (5, 'NAS100', 'index', 'USD', NULL, unixepoch(), unixepoch()),
  (6, 'SPX500', 'index', 'USD', NULL, unixepoch(), unixepoch()),
  (7, 'XAUUSD', 'metal', NULL, 'USD', unixepoch(), unixepoch()),
  (8, 'XAGUSD', 'metal', NULL, 'USD', unixepoch(), unixepoch()),
  (9, 'WTI', 'energy', NULL, 'USD', unixepoch(), unixepoch()),
  (10, 'Brent', 'energy', NULL, 'USD', unixepoch(), unixepoch()),
  (11, 'DXY', 'indicator', 'USD', NULL, unixepoch(), unixepoch()),
  (12, 'VIX', 'indicator', 'USD', NULL, unixepoch(), unixepoch());

CREATE TABLE news_asset_links (
  news_id TEXT NOT NULL REFERENCES news_items(news_id) ON DELETE CASCADE,
  asset_id INTEGER NOT NULL REFERENCES market_assets(asset_id),
  currency_code TEXT CHECK (currency_code IS NULL OR currency_code IN ('USD', 'EUR', 'JPY')),
  impact TEXT NOT NULL CHECK (impact IN ('bullish', 'bearish', 'neutral', 'unknown')),
  horizon TEXT NOT NULL CHECK (horizon IN ('immediate', 'multi_day', 'both', 'unknown')),
  confidence_bp INTEGER NOT NULL CHECK (confidence_bp BETWEEN 0 AND 10000),
  PRIMARY KEY (news_id, asset_id, horizon)
) WITHOUT ROWID;
CREATE INDEX news_asset_by_asset_idx ON news_asset_links(asset_id, news_id);

CREATE TABLE economic_events (
  event_id TEXT PRIMARY KEY,
  source_id TEXT NOT NULL REFERENCES sources(source_id),
  provider_event_key TEXT NOT NULL,
  event_name_original TEXT NOT NULL,
  country_code TEXT,
  currency_code TEXT CHECK (currency_code IS NULL OR currency_code IN ('USD', 'EUR', 'JPY')),
  importance TEXT NOT NULL DEFAULT 'unknown' CHECK (importance IN ('low', 'medium', 'high', 'unknown')),
  scheduled_at INTEGER NOT NULL,
  actual_value TEXT,
  forecast_value TEXT,
  previous_value TEXT,
  unit_label TEXT,
  source_url TEXT,
  fetched_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE (source_id, provider_event_key)
);
CREATE INDEX economic_events_schedule_idx ON economic_events(scheduled_at, importance);

CREATE TABLE market_bars_1m (
  asset_id INTEGER NOT NULL REFERENCES market_assets(asset_id),
  bucket_ts INTEGER NOT NULL,
  open_scaled INTEGER NOT NULL,
  high_scaled INTEGER NOT NULL,
  low_scaled INTEGER NOT NULL,
  close_scaled INTEGER NOT NULL,
  quote_count INTEGER NOT NULL DEFAULT 0 CHECK (quote_count >= 0),
  last_source_ts INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  CHECK (high_scaled >= open_scaled AND high_scaled >= close_scaled),
  CHECK (low_scaled <= open_scaled AND low_scaled <= close_scaled),
  PRIMARY KEY (asset_id, bucket_ts)
) WITHOUT ROWID;
CREATE INDEX market_bars_expiry_idx ON market_bars_1m(bucket_ts);

CREATE TABLE alert_events (
  alert_id TEXT PRIMARY KEY,
  level TEXT NOT NULL CHECK (level IN ('info', 'warning', 'critical')),
  alert_type TEXT NOT NULL,
  title_fa TEXT NOT NULL CHECK (length(title_fa) <= 240),
  body_fa TEXT NOT NULL CHECK (length(body_fa) <= 1200),
  related_type TEXT CHECK (related_type IS NULL OR related_type IN ('story', 'asset', 'event', 'source', 'system')),
  related_id TEXT,
  created_at INTEGER NOT NULL,
  acknowledged_at INTEGER,
  expires_at INTEGER NOT NULL
);
CREATE INDEX alert_events_created_idx ON alert_events(created_at DESC, alert_id);

CREATE TABLE push_subscriptions (
  subscription_id TEXT PRIMARY KEY,
  endpoint_ciphertext TEXT NOT NULL,
  p256dh_ciphertext TEXT NOT NULL,
  auth_ciphertext TEXT NOT NULL,
  encryption_key_version TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  last_success_at INTEGER,
  revoked_at INTEGER
);

CREATE TABLE system_logs (
  log_id INTEGER PRIMARY KEY AUTOINCREMENT,
  occurred_at INTEGER NOT NULL,
  level TEXT NOT NULL CHECK (level IN ('debug', 'info', 'warning', 'error')),
  component TEXT NOT NULL,
  event_code TEXT NOT NULL,
  redacted_details_json TEXT NOT NULL DEFAULT '{}'
);
CREATE INDEX system_logs_occurred_idx ON system_logs(occurred_at);

CREATE TABLE audit_events (
  audit_id INTEGER PRIMARY KEY AUTOINCREMENT,
  occurred_at INTEGER NOT NULL,
  event_code TEXT NOT NULL,
  actor_kind TEXT NOT NULL CHECK (actor_kind IN ('admin', 'system', 'relay')),
  actor_ref_hash TEXT,
  outcome TEXT NOT NULL CHECK (outcome IN ('success', 'denied', 'error'))
);
CREATE INDEX audit_events_occurred_idx ON audit_events(occurred_at);

CREATE TABLE backup_runs (
  backup_id TEXT PRIMARY KEY,
  started_at INTEGER NOT NULL,
  completed_at INTEGER,
  status TEXT NOT NULL CHECK (status IN ('started', 'complete', 'failed', 'skipped')),
  r2_object_key TEXT,
  encrypted_bytes INTEGER CHECK (encrypted_bytes IS NULL OR encrypted_bytes >= 0),
  checksum_sha256 TEXT,
  error_code TEXT,
  restore_tested_at INTEGER
);
CREATE INDEX backup_runs_started_idx ON backup_runs(started_at DESC);
