import type { PagesFunction } from "@cloudflare/workers-types";
import { json, error } from "../../lib/cloud/responses";
import { requireUser } from "../../lib/cloud/auth";
import { newId } from "../../lib/cloud/id";
import type { CloudEnv } from "../../lib/cloud/types";

/** 微信支付预留：创建订阅意向，不实际扣款 */
export const onRequestPost: PagesFunction<CloudEnv> = async ({ request, env }) => {
  if (!env.DB) return error("数据库未配置", 503);
  const user = await requireUser(env, request);
  if (user instanceof Response) return user;

  const body = (await request.json()) as { plan: "monthly" | "lifetime" };
  const subId = newId("sub");
  const now = new Date().toISOString();

  await env.DB.prepare(
    `INSERT INTO subscriptions (id, user_id, plan, status, created_at, updated_at) VALUES (?, ?, ?, 'pending', ?, ?)`
  )
    .bind(subId, user.id, body.plan ?? "monthly", now, now)
    .run();

  return json({
    subscriptionId: subId,
    status: "pending",
    message: "微信支付尚未接入。可使用兑换码开通权益。",
    wechatPayAvailable: Boolean(env.WECHAT_MCH_ID),
  });
};
