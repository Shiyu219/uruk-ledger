import type { CloudEnv } from "../cloud/types";
import type { CreateOrderResult, JsapiPayParams, PaymentProvider } from "./types";
import {
  buildJsapiPayParams,
  createJsapiTransaction,
  decryptNotifyResource,
  isWeChatPayFullyConfigured,
  verifyWeChatPayNotifySignature,
} from "./wechatV3Client";

export function isWeChatPayConfigured(env: CloudEnv): boolean {
  return isWeChatPayFullyConfigured(env);
}

export function createWeChatPaymentProvider(env: CloudEnv): PaymentProvider {
  return {
    id: "wechat",
    isConfigured: () => isWeChatPayConfigured(env),
    async createJsapiOrder(input) {
      if (!isWeChatPayConfigured(env)) {
        return {
          orderId: input.orderId,
          amountCents: input.amountCents,
          planId: input.planId,
          configured: false,
          message: "微信支付尚未配置",
        };
      }

      const prepayId = await createJsapiTransaction(env, {
        outTradeNo: input.orderId,
        description: input.description,
        amountCents: input.amountCents,
        openid: input.openid,
      });

      const jsapi: JsapiPayParams = await buildJsapiPayParams(env, prepayId);

      return {
        orderId: input.orderId,
        amountCents: input.amountCents,
        planId: input.planId,
        configured: true,
        prepayId,
        jsapi,
      };
    },
    async verifyNotify(headers, body) {
      if (!isWeChatPayConfigured(env)) return false;
      return verifyWeChatPayNotifySignature(env, headers, body);
    },
    async parseNotifyPayload(body) {
      const decrypted = await decryptNotifyResource(env, body);
      if (!decrypted) {
        throw new Error("无法解密回调 resource");
      }
      return {
        outTradeNo: decrypted.out_trade_no,
        transactionId: decrypted.transaction_id,
        tradeState: decrypted.trade_state,
        raw: body,
      };
    },
  };
}

export function getPaymentProvider(env: CloudEnv, provider = "wechat"): PaymentProvider {
  if (provider === "wechat") return createWeChatPaymentProvider(env);
  throw new Error(`不支持的支付: ${provider}`);
}
