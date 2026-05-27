import type { PagesFunction } from "@cloudflare/workers-types";
import { json, error } from "../../lib/cloud/responses";
import { requireUser } from "../../lib/cloud/auth";
import { encryptSecret, keyHint } from "../../lib/cloud/crypto";
import { getEntitlements } from "../../lib/cloud/entitlements";
import type { CloudEnv } from "../../lib/cloud/types";

export const onRequestGet: PagesFunction<CloudEnv> = async ({ request, env }) => {
  if (!env.DB) return error("数据库未配置", 503);
  const user = await requireUser(env, request);
  if (user instanceof Response) return user;
  const ent = await getEntitlements(env, user.id);
  return json({
    configured: ent.hasOwnApiKey,
    hint: ent.apiKeyHint,
  });
};

export const onRequestPut: PagesFunction<CloudEnv> = async ({ request, env }) => {
  if (!env.DB) return error("数据库未配置", 503);
  const user = await requireUser(env, request);
  if (user instanceof Response) return user;

  const body = (await request.json()) as { apiKey: string };
  const key = body.apiKey?.trim();
  if (!key || key.length < 8) return error("API Key 无效");

  const encrypted = await encryptSecret(key, env.ENCRYPTION_KEY);
  if (!encrypted) return error("服务端未配置 ENCRYPTION_KEY，无法保存", 503);

  const now = new Date().toISOString();
  await env.DB.prepare(
    `INSERT INTO user_api_keys (user_id, encrypted_key, key_hint, updated_at) VALUES (?, ?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET encrypted_key = excluded.encrypted_key, key_hint = excluded.key_hint, updated_at = excluded.updated_at`
  )
    .bind(user.id, encrypted, keyHint(key), now)
    .run();

  return json({ configured: true, hint: keyHint(key) });
};

export const onRequestDelete: PagesFunction<CloudEnv> = async ({ request, env }) => {
  if (!env.DB) return error("数据库未配置", 503);
  const user = await requireUser(env, request);
  if (user instanceof Response) return user;
  await env.DB.prepare(`DELETE FROM user_api_keys WHERE user_id = ?`).bind(user.id).run();
  return json({ configured: false });
};
