import type { PagesFunction } from "@cloudflare/workers-types";
import { json, error } from "../../lib/cloud/responses";
import { requireUser } from "../../lib/cloud/auth";
import { userCanAccessLedger } from "../../lib/cloud/permissions";
import { newToken } from "../../lib/cloud/id";
import type { CloudEnv } from "../../lib/cloud/types";

export const onRequestPost: PagesFunction<CloudEnv> = async ({ request, env }) => {
  if (!env.DB) return error("数据库未配置", 503);
  const user = await requireUser(env, request);
  if (user instanceof Response) return user;

  const body = (await request.json()) as { ledgerId: string; expiresInDays?: number };
  if (!body.ledgerId) return error("缺少 ledgerId");

  const ledger = await env.DB.prepare(`SELECT type, owner_user_id FROM ledgers WHERE id = ?`)
    .bind(body.ledgerId)
    .first<{ type: string; owner_user_id: string }>();
  if (!ledger || ledger.type !== "dual") return error("仅双人账本可邀请", 400);
  if (ledger.owner_user_id !== user.id && !(await userCanAccessLedger(env, user.id, body.ledgerId))) {
    return error("无权操作", 403);
  }

  const token = newToken();
  const days = body.expiresInDays ?? 7;
  const expires = new Date(Date.now() + days * 86400000).toISOString();
  const now = new Date().toISOString();

  await env.DB.prepare(
    `INSERT INTO invite_tokens (token, ledger_id, created_by, expires_at, max_uses, used_count, created_at)
     VALUES (?, ?, ?, ?, 2, 0, ?)`
  )
    .bind(token, body.ledgerId, user.id, expires, now)
    .run();

  const base = env.APP_PUBLIC_URL ?? new URL(request.url).origin;
  const inviteUrl = `${base}/join?ledgerId=${encodeURIComponent(body.ledgerId)}&token=${encodeURIComponent(token)}`;

  return json({ token, inviteUrl, expiresAt: expires });
};
