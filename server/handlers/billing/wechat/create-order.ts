import type { PagesFunction } from "@cloudflare/workers-types";
import { json, error } from "../../../lib/cloud/responses";
import { requireUser } from "../../../lib/cloud/auth";
import { getDatabase } from "../../../lib/db/adapter";
import { getPlanById } from "../../../lib/db/repos/plans";
import { createPaymentOrder, setOrderPrepayId } from "../../../lib/db/repos/orders";
import { findUserById } from "../../../lib/db/repos/users";
import { getPaymentProvider, isWeChatPayConfigured } from "../../../lib/payment/wechat";
import type { CloudEnv } from "../../../lib/cloud/types";

export const onRequestPost: PagesFunction<CloudEnv> = async ({ request, env }) => {
  if (!env.DB) return error("数据库未配置", 503);
  const user = await requireUser(env, request);
  if (user instanceof Response) return user;

  const body = (await request.json().catch(() => ({}))) as { planId?: string };
  const planId = body.planId?.trim();
  if (!planId) return error("缺少 planId");

  if (!isWeChatPayConfigured(env)) {
    return error("微信支付尚未配置", 503, "PAY_NOT_CONFIGURED");
  }

  const db = getDatabase(env);
  const plan = await getPlanById(db, planId);
  if (!plan) return error("套餐不存在或已下架", 404);

  const row = await findUserById(db, user.id);
  if (!row?.wechat_openid) {
    return error("请先使用微信授权登录", 400, "NO_OPENID");
  }

  const order = await createPaymentOrder(db, {
    userId: user.id,
    planId: plan.id,
    amountCents: plan.price_cents,
  });

  try {
    const pay = getPaymentProvider(env);
    const result = await pay.createJsapiOrder({
      orderId: order.id,
      planId: plan.id,
      description: `乌鲁克的账本 · ${plan.name}`,
      amountCents: plan.price_cents,
      openid: row.wechat_openid,
    });

    if (!result.configured || !result.jsapi || !result.prepayId) {
      return error(result.message ?? "微信支付尚未配置", 503);
    }

    await setOrderPrepayId(db, order.id, result.prepayId);

    return json({
      orderId: order.id,
      amountCents: order.amount,
      planId: plan.id,
      configured: true,
      jsapi: result.jsapi,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "微信下单失败";
    return error(msg, 502, "WECHAT_PAY_ERROR");
  }
};
