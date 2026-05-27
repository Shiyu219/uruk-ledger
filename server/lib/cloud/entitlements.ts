import type { CloudEnv } from "./types";
import { decryptSecret } from "./crypto";
import { newId } from "./id";

export interface UserEntitlementView {
  tier: "free" | "monthly" | "lifetime";
  monthlyExpiresAt: string | null;
  aiQuotaRemaining: number;
  maxLedgers: number;
  lifetime: boolean;
  hasOwnApiKey: boolean;
  apiKeyHint: string | null;
}

export async function getEntitlements(env: CloudEnv, userId: string): Promise<UserEntitlementView> {
  const row = await env.DB.prepare(
    `SELECT tier, monthly_expires_at, ai_quota_remaining, ai_quota_month, max_ledgers, lifetime
     FROM user_entitlements WHERE user_id = ?`
  )
    .bind(userId)
    .first<{
      tier: string;
      monthly_expires_at: string | null;
      ai_quota_remaining: number;
      ai_quota_month: string | null;
      max_ledgers: number;
      lifetime: number;
    }>();

  const keyRow = await env.DB.prepare(`SELECT key_hint FROM user_api_keys WHERE user_id = ?`)
    .bind(userId)
    .first<{ key_hint: string | null }>();

  const month = new Date().toISOString().slice(0, 7);
  let tier = (row?.tier ?? "free") as UserEntitlementView["tier"];
  let aiRemaining = row?.ai_quota_remaining ?? parseInt(env.FREE_AI_QUOTA_MONTHLY ?? "20", 10);
  let maxLedgers = row?.max_ledgers ?? parseInt(env.FREE_MAX_LEDGERS ?? "3", 10);
  const lifetime = Boolean(row?.lifetime);

  if (row && row.ai_quota_month !== month) {
    const quota =
      tier === "monthly"
        ? parseInt(env.MONTHLY_AI_QUOTA_MONTHLY ?? "500", 10)
        : parseInt(env.FREE_AI_QUOTA_MONTHLY ?? "20", 10);
    aiRemaining = quota;
    await env.DB.prepare(
      `UPDATE user_entitlements SET ai_quota_remaining = ?, ai_quota_month = ?, updated_at = ? WHERE user_id = ?`
    )
      .bind(quota, month, new Date().toISOString(), userId)
      .run();
  }

  if (tier === "monthly" && row?.monthly_expires_at) {
    if (new Date(row.monthly_expires_at) < new Date()) tier = "free";
  }

  if (lifetime) {
    tier = "lifetime";
    maxLedgers = 99;
  }

  if (tier === "monthly") {
    maxLedgers = parseInt(env.MONTHLY_MAX_LEDGERS ?? "20", 10);
  }

  return {
    tier,
    monthlyExpiresAt: row?.monthly_expires_at ?? null,
    aiQuotaRemaining: aiRemaining,
    maxLedgers,
    lifetime,
    hasOwnApiKey: Boolean(keyRow),
    apiKeyHint: keyRow?.key_hint ?? null,
  };
}

export type AiGateResult =
  | { ok: true; apiKey: string; usedOwnKey: boolean }
  | { ok: false; reason: string; code: "NO_QUOTA" | "NO_KEY" | "RATE_LIMIT" };

export async function resolveAiApiKey(env: CloudEnv, userId: string): Promise<AiGateResult> {
  const ent = await getEntitlements(env, userId);

  const keyRow = await env.DB.prepare(`SELECT encrypted_key FROM user_api_keys WHERE user_id = ?`)
    .bind(userId)
    .first<{ encrypted_key: string }>();

  if (keyRow?.encrypted_key) {
    const decrypted = await decryptSecret(keyRow.encrypted_key, env.ENCRYPTION_KEY);
    if (decrypted) return { ok: true, apiKey: decrypted, usedOwnKey: true };
  }

  if (ent.lifetime && !keyRow) {
    return { ok: false, reason: "买断用户请配置自己的 API Key，或联系支持", code: "NO_KEY" };
  }

  if (ent.tier === "monthly" || ent.tier === "lifetime") {
    if (ent.aiQuotaRemaining <= 0) {
      return { ok: false, reason: "本月 AI 额度已用完，可配置自己的 API Key 或等待下月", code: "NO_QUOTA" };
    }
  } else if (ent.aiQuotaRemaining <= 0) {
    return {
      ok: false,
      reason: "免费 AI 次数已用完，可升级会员、兑换码或配置自己的 API Key",
      code: "NO_QUOTA",
    };
  }

  const platformKey = env.TOKEN_DANCE_API_KEY;
  if (!platformKey) {
    return { ok: false, reason: "平台 AI 未配置，请配置自己的 API Key", code: "NO_KEY" };
  }

  return { ok: true, apiKey: platformKey, usedOwnKey: false };
}

export async function consumeAiQuota(
  env: CloudEnv,
  userId: string,
  action: string,
  ledgerId: string | null,
  usedOwnKey: boolean
): Promise<void> {
  await env.DB.prepare(
    `INSERT INTO ai_usage_logs (id, user_id, action, ledger_id, used_own_key, created_at) VALUES (?, ?, ?, ?, ?, ?)`
  )
    .bind(newId("ai"), userId, action, ledgerId, usedOwnKey ? 1 : 0, new Date().toISOString())
    .run();

  if (usedOwnKey) return;

  await env.DB.prepare(
    `UPDATE user_entitlements SET ai_quota_remaining = MAX(0, ai_quota_remaining - 1), updated_at = ? WHERE user_id = ?`
  )
    .bind(new Date().toISOString(), userId)
    .run();
}

export async function countUserLedgers(env: CloudEnv, userId: string): Promise<number> {
  const row = await env.DB.prepare(
    `SELECT COUNT(DISTINCT l.id) as c FROM ledgers l
     JOIN ledger_members m ON m.ledger_id = l.id WHERE m.user_id = ?`
  )
    .bind(userId)
    .first<{ c: number }>();
  return row?.c ?? 0;
}
