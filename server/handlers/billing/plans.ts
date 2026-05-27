import type { PagesFunction } from "@cloudflare/workers-types";
import { json, error } from "../../lib/cloud/responses";
import { getDatabase } from "../../lib/db/adapter";
import { listEnabledPlans } from "../../lib/db/repos/plans";
import { isWeChatPayConfigured } from "../../lib/payment/wechat";
import type { CloudEnv } from "../../lib/cloud/types";

export const onRequestGet: PagesFunction<CloudEnv> = async ({ env }) => {
  if (!env.DB) return error("数据库未配置", 503);
  const db = getDatabase(env);
  const plans = await listEnabledPlans(db);
  return json({
    plans: plans.map((p) => ({
      id: p.id,
      name: p.name,
      priceCents: p.price_cents,
      durationDays: p.duration_days,
      aiQuota: p.ai_quota,
      maxLedgers: p.max_ledgers,
    })),
    wechatPayConfigured: isWeChatPayConfigured(env),
  });
};
