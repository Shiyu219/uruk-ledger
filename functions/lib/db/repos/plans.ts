import type { DatabaseAdapter } from "../adapter";

export interface SubscriptionPlanRow {
  id: string;
  name: string;
  price_cents: number;
  duration_days: number;
  ai_quota: number;
  max_ledgers: number;
  enabled: number;
}

export async function listEnabledPlans(db: DatabaseAdapter): Promise<SubscriptionPlanRow[]> {
  return db.all<SubscriptionPlanRow>(
    `SELECT id, name, price_cents, duration_days, ai_quota, max_ledgers, enabled
     FROM subscription_plans WHERE enabled = 1 ORDER BY price_cents ASC`
  );
}

export async function getPlanById(
  db: DatabaseAdapter,
  planId: string
): Promise<SubscriptionPlanRow | null> {
  return db.first<SubscriptionPlanRow>(
    `SELECT id, name, price_cents, duration_days, ai_quota, max_ledgers, enabled
     FROM subscription_plans WHERE id = ? AND enabled = 1`,
    planId
  );
}
