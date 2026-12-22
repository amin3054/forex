-- Local API runtime state. Apply only with Wrangler's local D1 target.
ALTER TABLE auth_challenges ADD COLUMN email_failed_at INTEGER;

CREATE TABLE relay_sequences (
  relay_id TEXT PRIMARY KEY,
  last_sequence INTEGER NOT NULL CHECK (last_sequence >= 0),
  updated_at INTEGER NOT NULL
);

CREATE TABLE market_quotes (
  symbol TEXT PRIMARY KEY REFERENCES market_assets(symbol),
  broker_symbol TEXT NOT NULL,
  source_ts_ms INTEGER NOT NULL,
  bid REAL NOT NULL CHECK (bid > 0),
  ask REAL NOT NULL CHECK (ask >= bid),
  last REAL CHECK (last IS NULL OR last > 0),
  relay_id TEXT NOT NULL,
  sequence INTEGER NOT NULL CHECK (sequence > 0),
  received_at INTEGER NOT NULL
);
CREATE INDEX market_quotes_source_ts_idx ON market_quotes(source_ts_ms);

CREATE TABLE ai_daily_quota (
  quota_date TEXT PRIMARY KEY,
  reserved_neurons INTEGER NOT NULL DEFAULT 0 CHECK (reserved_neurons >= 0 AND reserved_neurons <= 8000),
  updated_at INTEGER NOT NULL
);
