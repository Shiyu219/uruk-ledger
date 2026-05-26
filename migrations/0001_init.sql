-- Applied via wrangler d1 migrations; mirrors schema.sql

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY NOT NULL,
  nickname TEXT NOT NULL,
  avatar_url TEXT DEFAULT '/logo.png',
  wechat_openid TEXT UNIQUE,
  role TEXT NOT NULL DEFAULT 'user',
  disabled_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

CREATE TABLE IF NOT EXISTS user_entitlements (
  user_id TEXT PRIMARY KEY NOT NULL,
  tier TEXT NOT NULL DEFAULT 'free',
  monthly_expires_at TEXT,
  ai_quota_remaining INTEGER NOT NULL DEFAULT 20,
  ai_quota_month TEXT,
  max_ledgers INTEGER NOT NULL DEFAULT 3,
  lifetime INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS user_api_keys (
  user_id TEXT PRIMARY KEY NOT NULL,
  encrypted_key TEXT NOT NULL,
  key_hint TEXT,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS ledgers (
  id TEXT PRIMARY KEY NOT NULL,
  owner_user_id TEXT NOT NULL,
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  forest_coin_name TEXT NOT NULL DEFAULT '森林币',
  forest_coin_icon TEXT NOT NULL DEFAULT '🌾',
  cny_per_unit REAL NOT NULL DEFAULT 500,
  is_sample INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_ledgers_owner ON ledgers(owner_user_id);

CREATE TABLE IF NOT EXISTS ledger_members (
  id TEXT PRIMARY KEY NOT NULL,
  ledger_id TEXT NOT NULL,
  user_id TEXT,
  display_name TEXT NOT NULL,
  avatar_url TEXT DEFAULT '/logo.png',
  role TEXT NOT NULL DEFAULT 'member',
  joined_at TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_ledger_members_user ON ledger_members(ledger_id, user_id);
CREATE INDEX IF NOT EXISTS idx_ledger_members_ledger ON ledger_members(ledger_id);

CREATE TABLE IF NOT EXISTS invite_tokens (
  token TEXT PRIMARY KEY NOT NULL,
  ledger_id TEXT NOT NULL,
  created_by TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  revoked_at TEXT,
  max_uses INTEGER NOT NULL DEFAULT 2,
  used_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_invite_ledger ON invite_tokens(ledger_id);

CREATE TABLE IF NOT EXISTS records (
  id TEXT PRIMARY KEY NOT NULL,
  ledger_id TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_records_ledger ON records(ledger_id);

CREATE TABLE IF NOT EXISTS service_rates (
  id TEXT PRIMARY KEY NOT NULL,
  ledger_id TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_rates_ledger ON service_rates(ledger_id);

CREATE TABLE IF NOT EXISTS daily_reports (
  id TEXT PRIMARY KEY NOT NULL,
  ledger_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_reports_ledger ON daily_reports(ledger_id);

CREATE TABLE IF NOT EXISTS redemption_codes (
  code TEXT PRIMARY KEY NOT NULL,
  type TEXT NOT NULL,
  value_json TEXT NOT NULL,
  max_uses INTEGER NOT NULL DEFAULT 1,
  used_count INTEGER NOT NULL DEFAULT 0,
  expires_at TEXT,
  created_by TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS redemption_logs (
  id TEXT PRIMARY KEY NOT NULL,
  code TEXT NOT NULL,
  user_id TEXT NOT NULL,
  redeemed_at TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_redeem_once ON redemption_logs(code, user_id);

CREATE TABLE IF NOT EXISTS subscriptions (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL,
  plan TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  starts_at TEXT,
  ends_at TEXT,
  wechat_prepay_id TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sub_user ON subscriptions(user_id);

CREATE TABLE IF NOT EXISTS ai_usage_logs (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL,
  action TEXT NOT NULL,
  ledger_id TEXT,
  used_own_key INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_ai_usage_user ON ai_usage_logs(user_id, created_at);
