import type { PagesFunction } from "@cloudflare/workers-types";
import { getPaymentProvider, isWeChatPayConfigured } from "../../../lib/payment/wechat";
import { fulfillPaidOrder } from "../../../lib/cloud/fulfillOrder";
import type { CloudEnv } from "../../../lib/cloud/types";

function wechatAck(ok: boolean, message: string, status = 200): Response {
  return new Response(JSON.stringify({ code: ok ? "SUCCESS" : "FAIL", message }), {
    status: ok ? status : status === 200 ? 500 : status,
    headers: { "Content-Type": "application/json" },
  });
}

/** POST /api/billing/wechat/notify — 微信支付 V3 回调 */
export const onRequestPost: PagesFunction<CloudEnv> = async ({ request, env }) => {
  if (!env.DB) {
    return wechatAck(false, "no db", 503);
  }

  const bodyText = await request.text();

  if (!isWeChatPayConfigured(env)) {
    return wechatAck(false, "pay not configured", 503);
  }

  const pay = getPaymentProvider(env);

  const verified = await pay.verifyNotify(request.headers, bodyText);
  if (!verified) {
    console.warn("wechat notify: signature verification failed");
    return wechatAck(false, "invalid signature", 401);
  }

  try {
    const payload = await pay.parseNotifyPayload(bodyText);

    if (payload.tradeState !== "SUCCESS") {
      return wechatAck(true, "ignored non-success");
    }

    if (!payload.outTradeNo) {
      return wechatAck(false, "missing out_trade_no", 400);
    }

    await fulfillPaidOrder(
      env,
      payload.outTradeNo,
      payload.transactionId,
      payload.raw
    );

    return wechatAck(true, "成功");
  } catch (e) {
    console.warn("wechat notify error", e instanceof Error ? e.message : "unknown");
    return wechatAck(false, "parse error", 500);
  }
};
