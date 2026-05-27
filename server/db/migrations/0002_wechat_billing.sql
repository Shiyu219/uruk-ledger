-- 历史迁移：表结构已合并至 0000_schema.sql，此处仅补种套餐数据

INSERT OR IGNORE INTO subscription_plans (id, name, price_cents, duration_days, ai_quota, max_ledgers, enabled, created_at)
VALUES
  ('monthly_standard', '月会员', 1800, 30, 500, 20, 1, datetime('now')),
  ('lifetime_basic', '买断版', 9800, 36500, 9999, 99, 1, datetime('now'));
