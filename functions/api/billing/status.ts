import type { PagesFunction } from "@cloudflare/workers-types";
import { json, error } from "../../lib/cloud/responses";
import { requireUser } from "../../lib/cloud/auth";
import { getEntitlements } from "../../lib/cloud/entitlements";
import type { CloudEnv } from "../../lib/cloud/types";

export const onRequestGet: PagesFunction<CloudEnv> = async ({ request, env }) => {
  if (!env.DB) return error("数据库未配置", 503);
  const user = await requireUser(env, request);
  if (user instanceof Response) return user;
  const entitlements = await getEntitlements(env, user.id);
  return json({
    entitlements,
    plans: {
      free: { maxLedgers: env.FREE_MAX_LEDGERS, aiQuota: env.FREE_AI_QUOTA_MONTHLY },
      monthly: { maxLedgers: env.MONTHLY_MAX_LEDGERS, aiQuota: env.MONTHLY_AI_QUOTA_MONTHLY },
      lifetime: { description: "买断 + 自带 API Key" },
    },
    wechatPayAvailable: Boolean(env.WECHAT_MCH_ID),
  });
};
