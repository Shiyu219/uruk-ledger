import type { CloudEnv } from "./types";
import { getDatabase } from "../db/adapter";
import type { SubscriptionPlanRow } from "../db/repos/plans";

/** 支付成功或兑换后，按套餐写入 user_entitlements */
export async function applyPlanToEntitlements(
  env: CloudEnv,
  userId: string,
  plan: SubscriptionPlanRow
): Promise<void> {
  const db = getDatabase(env);
  const now = new Date();
  const expires = new Date(now.getTime() + plan.duration_days * 86400000).toISOString();
  const month = now.toISOString().slice(0, 7);
  const isLifetime = plan.duration_days >= 3650;

  if (isLifetime) {
    await db.run(
      `UPDATE user_entitlements SET tier = 'lifetime', lifetime = 1, max_ledgers = ?, ai_quota_remaining = ?,
       ai_quota_month = ?, monthly_expires_at = NULL, updated_at = ? WHERE user_id = ?`,
      plan.max_ledgers,
      plan.ai_quota,
      month,
      now.toISOString(),
      userId
    );
    return;
  }

  await db.run(
    `UPDATE user_entitlements SET tier = 'monthly', lifetime = 0, max_ledgers = ?, ai_quota_remaining = ?,
     ai_quota_month = ?, monthly_expires_at = ?, updated_at = ? WHERE user_id = ?`,
    plan.max_ledgers,
    plan.ai_quota,
    month,
    expires,
    now.toISOString(),
    userId
  );
}
