import type { PagesFunction } from "@cloudflare/workers-types";
import { json, error } from "../../lib/cloud/responses";
import { requireUser, isAdmin } from "../../lib/cloud/auth";
import type { CloudEnv } from "../../lib/cloud/types";

export const onRequestPatch: PagesFunction<CloudEnv> = async ({ request, env }) => {
  if (!env.DB) return error("数据库未配置", 503);
  const user = await requireUser(env, request);
  if (user instanceof Response) return user;
  if (!isAdmin(env, user.id)) return error("需要管理员权限", 403);

  const body = (await request.json()) as { userId: string; disabled?: boolean };
  if (!body.userId) return error("缺少 userId");

  const now = new Date().toISOString();
  await env.DB.prepare(
    `UPDATE users SET disabled_at = ?, updated_at = ? WHERE id = ?`
  )
    .bind(body.disabled ? now : null, now, body.userId)
    .run();

  return json({ ok: true });
};
