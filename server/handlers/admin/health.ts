import type { PagesFunction } from "@cloudflare/workers-types";
import { json, error } from "../../lib/cloud/responses";
import { requireUser, isAdmin } from "../../lib/cloud/auth";
import { isWeChatOAuthConfigured, getOAuthProvider } from "../../lib/oauth/wechat";
import {
  isWeChatPayFullyConfigured,
  testMerchantRsaSign,
  getNotifyUrlForDisplay,
} from "../../lib/payment/wechatV3Client";
import { getWeChatPayNotifyUrl } from "../../lib/payment/wechatNotifyUrl";
import type { CloudEnv } from "../../lib/cloud/types";

type HealthStatus = "ok" | "warn" | "error";

interface HealthCheckItem {
  id: string;
  label: string;
  status: HealthStatus;
  configured: boolean;
  hint: string;
  detail?: string;
}

function item(
  id: string,
  label: string,
  status: HealthStatus,
  configured: boolean,
  hint: string,
  detail?: string
): HealthCheckItem {
  return { id, label, status, configured, hint, detail };
}

function configured(val?: string): boolean {
  return Boolean(val?.trim());
}

export const onRequestGet: PagesFunction<CloudEnv> = async ({ request, env }) => {
  if (!env.DB) return error("数据库未配置", 503);
  const user = await requireUser(env, request);
  if (user instanceof Response) return user;
  if (!isAdmin(env, user.id)) return error("需要管理员权限", 403);

  const checks: HealthCheckItem[] = [];
  const url = new URL(request.url);
  const requestOrigin = url.origin;

  const appUrl = env.APP_PUBLIC_URL?.trim() ?? "";
  checks.push(
    item(
      "app_public_url",
      "APP_PUBLIC_URL",
      configured(appUrl) ? (appUrl.startsWith("https://") ? "ok" : "warn") : "error",
      configured(appUrl),
      configured(appUrl)
        ? appUrl.startsWith("https://")
          ? "生产环境应使用 https 备案域名"
          : "请改为 https 域名（微信要求）"
        : "在 Cloudflare / 服务器环境变量中设置站点根 URL",
      appUrl || undefined
    )
  );

  if (appUrl && requestOrigin) {
    const pubHost = tryHost(appUrl);
    const reqHost = url.host;
    checks.push(
      item(
        "domain_match",
        "访问域名与 APP_PUBLIC_URL",
        pubHost === reqHost ? "ok" : "warn",
        true,
        pubHost === reqHost
          ? "当前访问域名与配置一致"
          : `当前访问 ${reqHost}，配置为 ${pubHost}，邀请/回调可能异常`,
        `request=${reqHost} config=${pubHost}`
      )
    );
  }

  checks.push(
    item(
      "session_secret",
      "SESSION_SECRET",
      configured(env.SESSION_SECRET) ? "ok" : "error",
      configured(env.SESSION_SECRET),
      "设置随机长字符串用于会话"
    ),
    item(
      "encryption_key",
      "ENCRYPTION_KEY",
      configured(env.ENCRYPTION_KEY) ? "ok" : "error",
      configured(env.ENCRYPTION_KEY),
      "32 字节随机密钥（hex 64 字符），用于加密用户 API Key"
    )
  );

  let dbOk = false;
  let migrationsHint = "执行 npm run db:migrate:local 或 wrangler d1 migrations apply";
  try {
    await env.DB.prepare(`SELECT 1 as v`).first();
    dbOk = true;
    const tables = ["users", "subscription_plans", "payment_orders", "subscriptions"];
    for (const t of tables) {
      const row = await env.DB.prepare(
        `SELECT name FROM sqlite_master WHERE type='table' AND name=?`
      )
        .bind(t)
        .first();
      if (!row) {
        dbOk = false;
        migrationsHint = `缺少表 ${t}，请运行 D1 migrations`;
        break;
      }
    }
  } catch {
    dbOk = false;
  }
  checks.push(
    item(
      "d1",
      "D1 数据库",
      dbOk ? "ok" : "error",
      dbOk,
      dbOk ? "读写正常，关键表已存在" : migrationsHint
    )
  );

  checks.push(
    item(
      "token_dance",
      "TOKEN_DANCE_API_KEY",
      configured(env.TOKEN_DANCE_API_KEY) ? "ok" : "warn",
      configured(env.TOKEN_DANCE_API_KEY),
      configured(env.TOKEN_DANCE_API_KEY)
        ? "平台 AI 已配置（健康检查不发起真实请求以节省额度）"
        : "未配置时仅支持用户自带 API Key"
    )
  );

  const tokenOk = configured(env.WECHAT_TOKEN);
  checks.push(
    item(
      "wechat_token",
      "WECHAT_TOKEN（消息服务器）",
      tokenOk ? "ok" : "error",
      tokenOk,
      tokenOk
        ? "与公众号服务器配置 Token 一致即可接收聊天消息"
        : "设置随机 Token，并填入公众号服务器配置 URL"
    )
  );

  const oauthOk = isWeChatOAuthConfigured(env);
  let oauthDetail: string | undefined;
  if (oauthOk) {
    try {
      const oauth = getOAuthProvider(env);
      oauthDetail = oauth.buildAuthorizeUrl("health_check");
    } catch {
      oauthDetail = "无法生成授权 URL";
    }
  }
  checks.push(
    item(
      "wechat_oauth",
      "微信网页授权",
      oauthOk ? "ok" : "error",
      oauthOk && configured(env.WECHAT_APP_ID) && configured(env.WECHAT_APP_SECRET),
      oauthOk
        ? "AppID / AppSecret 已配置"
        : "配置 WECHAT_APP_ID 与 WECHAT_APP_SECRET",
      oauthDetail ? "授权 URL 可生成（路径 /api/auth/wechat/start）" : undefined
    )
  );

  const payVars =
    configured(env.WECHAT_MCH_ID) &&
    configured(env.WECHAT_API_V3_KEY) &&
    configured(env.WECHAT_MERCHANT_SERIAL_NO) &&
    configured(env.WECHAT_PRIVATE_KEY);

  const rsaTest = payVars ? await testMerchantRsaSign(env) : { ok: false, error: "未配置" };
  checks.push(
    item(
      "wechat_pay_mch",
      "微信支付商户号 / APIv3",
      payVars ? "ok" : "error",
      payVars,
      payVars ? "商户号与 APIv3 密钥已配置" : "填写 WECHAT_MCH_ID、WECHAT_API_V3_KEY 等"
    ),
    item(
      "wechat_pay_rsa",
      "商户私钥 RSA 签名",
      rsaTest.ok ? "ok" : payVars ? "error" : "error",
      rsaTest.ok,
      rsaTest.ok
        ? "WECHAT_PRIVATE_KEY 可正常签名"
        : rsaTest.error ?? "检查 PEM 格式（PKCS#8 BEGIN PRIVATE KEY）",
      rsaTest.ok ? undefined : rsaTest.error
    )
  );

  let notifyUrl: string | null = null;
  try {
    if (isWeChatPayFullyConfigured(env) || appUrl) {
      notifyUrl = getNotifyUrlForDisplay(env) ?? getWeChatPayNotifyUrl(env);
    }
  } catch {
    notifyUrl = null;
  }
  checks.push(
    item(
      "wechat_pay_notify",
      "支付回调 URL",
      notifyUrl ? (notifyUrl.startsWith("https://") ? "ok" : "warn") : "error",
      Boolean(notifyUrl),
      notifyUrl
        ? "复制到微信支付商户平台 → 支付回调"
        : "配置 WECHAT_PAY_NOTIFY_URL 或 APP_PUBLIC_URL",
      notifyUrl ?? undefined
    )
  );

  const summary = {
    ok: checks.filter((c) => c.status === "ok").length,
    warn: checks.filter((c) => c.status === "warn").length,
    error: checks.filter((c) => c.status === "error").length,
  };

  return json({
    checkedAt: new Date().toISOString(),
    requestOrigin,
    summary,
    checks,
  });
};

function tryHost(urlStr: string): string {
  try {
    return new URL(urlStr).host;
  } catch {
    return "";
  }
}
