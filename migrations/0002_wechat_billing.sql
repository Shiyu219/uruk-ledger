-- WeChat user fields + subscription plans + payment orders

ALTER TABLE users ADD COLUMN wechat_unionid TEXT;
ALTER TABLE users ADD COLUMN last_login_at TEXT;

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

-- Replace legacy subscriptions shape
DROP TABLE IF EXISTS subscriptions;

CREATE TABLE subscriptions (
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

INSERT OR IGNORE INTO subscription_plans (id, name, price_cents, duration_days, ai_quota, max_ledgers, enabled, created_at)
VALUES
  ('monthly_standard', '月会员', 1800, 30, 500, 20, 1, datetime('now')),
  ('lifetime_basic', '买断版', 9800, 36500, 9999, 99, 1, datetime('now'));
