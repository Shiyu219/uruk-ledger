import type { PagesFunction } from "@cloudflare/workers-types";
import { json, error } from "../../../lib/cloud/responses";
import { requireUser } from "../../../lib/cloud/auth";
import { getDatabase } from "../../../lib/db/adapter";
import { getOrderById, getSubscriptionByPaymentOrderId } from "../../../lib/db/repos/orders";
import { getPlanById } from "../../../lib/db/repos/plans";
import type { CloudEnv } from "../../../lib/cloud/types";

export const onRequestGet: PagesFunction<CloudEnv> = async ({ request, env, params }) => {
  if (!env.DB) return error("数据库未配置", 503);
  const user = await requireUser(env, request);
  if (user instanceof Response) return user;

  const orderId = params.orderId as string;
  const db = getDatabase(env);
  const order = await getOrderById(db, orderId);
  if (!order) return error("订单不存在", 404);
  if (order.user_id !== user.id) return error("无权查看", 403);

  const plan = await getPlanById(db, order.plan_id);
  const subscription = await getSubscriptionByPaymentOrderId(db, orderId);

  return json({
    id: order.id,
    status: order.status,
    planId: order.plan_id,
    amountCents: order.amount,
    currency: order.currency,
    provider: order.provider,
    createdAt: order.created_at,
    paidAt: order.paid_at,
    plan: plan
      ? {
          id: plan.id,
          name: plan.name,
          priceCents: plan.price_cents,
          durationDays: plan.duration_days,
        }
      : null,
    subscription: subscription
      ? {
          id: subscription.id,
          planId: subscription.plan_id,
          startedAt: subscription.started_at,
          expiresAt: subscription.expires_at,
          status: subscription.status,
        }
      : null,
  });
};
