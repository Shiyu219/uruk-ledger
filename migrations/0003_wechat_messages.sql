-- 微信服务号消息记账

ALTER TABLE users ADD COLUMN default_ledger_id TEXT REFERENCES ledgers(id);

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
