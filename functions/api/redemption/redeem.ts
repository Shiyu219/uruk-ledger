import type { PagesFunction } from "@cloudflare/workers-types";
import { json, error } from "../../lib/cloud/responses";
import { requireUser } from "../../lib/cloud/auth";
import { getEntitlements } from "../../lib/cloud/entitlements";
import { newId } from "../../lib/cloud/id";
import type { CloudEnv } from "../../lib/cloud/types";

interface CodeValue {
  days?: number;
  lifetime?: boolean;
  aiPack?: number;
  beta?: boolean;
}

export const onRequestPost: PagesFunction<CloudEnv> = async ({ request, env }) => {
  if (!env.DB) return error("数据库未配置", 503);
  const user = await requireUser(env, request);
  if (user instanceof Response) return user;

  const body = (await request.json()) as { code: string };
  const code = body.code?.trim().toUpperCase();
  if (!code) return error("请输入兑换码");

  const row = await env.DB.prepare(`SELECT * FROM redemption_codes WHERE code = ?`)
    .bind(code)
    .first<{
      type: string;
      value_json: string;
      max_uses: number;
      used_count: number;
      expires_at: string | null;
    }>();

  if (!row) return error("兑换码无效", 404);
  if (row.expires_at && new Date(row.expires_at) < new Date()) return error("兑换码已过期", 410);
  if (row.used_count >= row.max_uses) return error("兑换码已用完", 410);

  const redeemed = await env.DB.prepare(
    `SELECT 1 FROM redemption_logs WHERE code = ? AND user_id = ?`
  )
    .bind(code, user.id)
    .first();
  if (redeemed) return error("您已使用过该兑换码", 409);

  const value = JSON.parse(row.value_json) as CodeValue;
  const now = new Date().toISOString();

  if (row.type === "monthly_days" && value.days) {
    const expires = new Date(Date.now() + value.days * 86400000).toISOString();
    await env.DB.prepare(
      `UPDATE user_entitlements SET tier = 'monthly', monthly_expires_at = ?, max_ledgers = ?, updated_at = ? WHERE user_id = ?`
    )
      .bind(
        expires,
        parseInt(env.MONTHLY_MAX_LEDGERS ?? "20", 10),
        now,
        user.id
      )
      .run();
  } else if (row.type === "lifetime" || value.lifetime) {
    await env.DB.prepare(
      `UPDATE user_entitlements SET tier = 'lifetime', lifetime = 1, max_ledgers = 99, updated_at = ? WHERE user_id = ?`
    )
      .bind(now, user.id)
      .run();
  } else if (row.type === "ai_pack" && value.aiPack) {
    await env.DB.prepare(
      `UPDATE user_entitlements SET ai_quota_remaining = ai_quota_remaining + ?, updated_at = ? WHERE user_id = ?`
    )
      .bind(value.aiPack, now, user.id)
      .run();
  }

  await env.DB.prepare(
    `INSERT INTO redemption_logs (id, code, user_id, redeemed_at) VALUES (?, ?, ?, ?)`
  )
    .bind(newId("rdm"), code, user.id, now)
    .run();

  await env.DB.prepare(`UPDATE redemption_codes SET used_count = used_count + 1 WHERE code = ?`)
    .bind(code)
    .run();

  const entitlements = await getEntitlements(env, user.id);
  return json({ ok: true, entitlements, type: row.type });
};
