import type { CloudEnv } from "./types";
import { getDatabase } from "../db/adapter";
import {
  getOrderById,
  markOrderPaid,
  createSubscription,
  getSubscriptionByPaymentOrderId,
} from "../db/repos/orders";
import { getPlanById } from "../db/repos/plans";
import { applyPlanToEntitlements } from "./subscriptionGrant";
import { ensureUserEntitlements } from "./auth";

export async function fulfillPaidOrder(
  env: CloudEnv,
  orderId: string,
  providerTransactionId: string,
  rawNotify: string
): Promise<boolean> {
  const db = getDatabase(env);
  const order = await getOrderById(db, orderId);
  if (!order) return false;
  if (order.status === "paid") {
    const existing = await getSubscriptionByPaymentOrderId(db, orderId);
    return Boolean(existing);
  }

  await markOrderPaid(db, orderId, providerTransactionId, rawNotify);
  const plan = await getPlanById(db, order.plan_id);
  if (!plan) return false;

  await ensureUserEntitlements(env, order.user_id);
  const started = new Date().toISOString();
  const expires = new Date(Date.now() + plan.duration_days * 86400000).toISOString();
  await createSubscription(db, {
    userId: order.user_id,
    planId: plan.id,
    startedAt: started,
    expiresAt: expires,
    paymentOrderId: orderId,
  });
  await applyPlanToEntitlements(env, order.user_id, plan);
  return true;
}
