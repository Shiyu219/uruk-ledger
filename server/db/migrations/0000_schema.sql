-- 乌鲁克的账本 · Cloud D1 Schema (SQLite)

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY NOT NULL,
  nickname TEXT NOT NULL,
  avatar_url TEXT DEFAULT '/logo.png',
  wechat_openid TEXT UNIQUE,
  wechat_unionid TEXT,
  role TEXT NOT NULL DEFAULT 'user',
  disabled_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  last_login_at TEXT,
  default_ledger_id TEXT
);

CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id),
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

CREATE TABLE IF NOT EXISTS user_entitlements (
  user_id TEXT PRIMARY KEY NOT NULL REFERENCES users(id),
  tier TEXT NOT NULL DEFAULT 'free',
  monthly_expires_at TEXT,
  ai_quota_remaining INTEGER NOT NULL DEFAULT 20,
  ai_quota_month TEXT,
  max_ledgers INTEGER NOT NULL DEFAULT 3,
  lifetime INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS user_api_keys (
  user_id TEXT PRIMARY KEY NOT NULL REFERENCES users(id),
  encrypted_key TEXT NOT NULL,
  key_hint TEXT,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS ledgers (
  id TEXT PRIMARY KEY NOT NULL,
  owner_user_id TEXT NOT NULL REFERENCES users(id),
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('single', 'dual')),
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
  ledger_id TEXT NOT NULL REFERENCES ledgers(id) ON DELETE CASCADE,
  user_id TEXT REFERENCES users(id),
  display_name TEXT NOT NULL,
  avatar_url TEXT DEFAULT '/logo.png',
  role TEXT NOT NULL DEFAULT 'member',
  joined_at TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_ledger_members_user ON ledger_members(ledger_id, user_id);
CREATE INDEX IF NOT EXISTS idx_ledger_members_ledger ON ledger_members(ledger_id);

CREATE TABLE IF NOT EXISTS invite_tokens (
  token TEXT PRIMARY KEY NOT NULL,
  ledger_id TEXT NOT NULL REFERENCES ledgers(id) ON DELETE CASCADE,
  created_by TEXT NOT NULL REFERENCES users(id),
  expires_at TEXT NOT NULL,
  revoked_at TEXT,
  max_uses INTEGER NOT NULL DEFAULT 2,
  used_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_invite_ledger ON invite_tokens(ledger_id);

CREATE TABLE IF NOT EXISTS records (
  id TEXT PRIMARY KEY NOT NULL,
  ledger_id TEXT NOT NULL REFERENCES ledgers(id) ON DELETE CASCADE,
  payload_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_records_ledger ON records(ledger_id);

CREATE TABLE IF NOT EXISTS service_rates (
  id TEXT PRIMARY KEY NOT NULL,
  ledger_id TEXT NOT NULL REFERENCES ledgers(id) ON DELETE CASCADE,
  payload_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_rates_ledger ON service_rates(ledger_id);

CREATE TABLE IF NOT EXISTS daily_reports (
  id TEXT PRIMARY KEY NOT NULL,
  ledger_id TEXT NOT NULL REFERENCES ledgers(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id),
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
  code TEXT NOT NULL REFERENCES redemption_codes(code),
  user_id TEXT NOT NULL REFERENCES users(id),
  redeemed_at TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_redeem_once ON redemption_logs(code, user_id);

CREATE TABLE IF NOT EXISTS subscription_plans (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  price_cents INTEGER NOT NULL,
  duration_days INTEGER NOT NULL DEFAULT 30,
  ai_quota INTEGER NOT NULL DEFAULT 500,
  max_ledgers INTEGER NOT NULL DEFAULT 20,
  enabled INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS payment_orders (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id),
  plan_id TEXT NOT NULL,
  amount INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'CNY',
  status TEXT NOT NULL DEFAULT 'pending',
  provider TEXT NOT NULL DEFAULT 'wechat',
  provider_transaction_id TEXT,
  created_at TEXT NOT NULL,
  paid_at TEXT,
  raw_notify TEXT
);
CREATE INDEX IF NOT EXISTS idx_payment_orders_user ON payment_orders(user_id);

CREATE TABLE IF NOT EXISTS subscriptions (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id),
  plan_id TEXT NOT NULL,
  started_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  payment_order_id TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_subscriptions_user ON subscriptions(user_id);

CREATE TABLE IF NOT EXISTS ai_usage_logs (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id),
  action TEXT NOT NULL,
  ledger_id TEXT,
  used_own_key INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_ai_usage_user ON ai_usage_logs(user_id, created_at);

CREATE TABLE IF NOT EXISTS wechat_message_logs (
  id TEXT PRIMARY KEY NOT NULL,
  msg_id TEXT NOT NULL UNIQUE,
  openid TEXT NOT NULL,
  user_id TEXT,
  ledger_id TEXT,
  content TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'processing',
  created_at TEXT NOT NULL,
  processed_at TEXT,
  error TEXT
);
CREATE INDEX IF NOT EXISTS idx_wechat_msg_openid ON wechat_message_logs(openid, created_at);

CREATE TABLE IF NOT EXISTS wechat_drafts (
  id TEXT PRIMARY KEY NOT NULL,
  ledger_id TEXT NOT NULL REFERENCES ledgers(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id),
  msg_id TEXT,
  source_text TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'raw_text',
  items_json TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_wechat_drafts_ledger ON wechat_drafts(ledger_id, status, created_at);
